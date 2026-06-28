import { TeamCode, TEAM_CODES } from "../kbo/normalizeTeamName";
import { KBO_2024_GAMES } from "../kbo/kbo2024Data";
import {
  Game,
  StandingsData,
  ScheduleData,
  SimulationModel,
  TeamSimulationResult,
  SimulationResponse,
} from "./types";
import { getGameProbability, calculateRecent10WinRates } from "./probabilityModel";
import { computeRankings, SimulatedTeam } from "./ranking";

// Linear Congruential Generator for reproducible seeded pseudorandom numbers
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  // Returns a float between 0 and 1
  next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }
}

/**
 * Generates synthetic games for teams that won't reach the 144-game limit
 * based on remaining slots in their 16-game head-to-head match-ups.
 */
export function generateSyntheticGames(
  standings: StandingsData,
  scheduledGames: Game[]
): Game[] {
  const syntheticGames: Game[] = [];

  // 1. Calculate how many matches between each pair have already occurred + are scheduled
  const matchCounts: Record<TeamCode, Record<TeamCode, number>> = {} as any;
  for (const t1 of TEAM_CODES) {
    matchCounts[t1] = {} as any;
    for (const t2 of TEAM_CODES) {
      matchCounts[t1][t2] = 0;
    }
  }

  // Account for historical head-to-head matches
  for (const t1 of TEAM_CODES) {
    for (const t2 of TEAM_CODES) {
      if (t1 === t2) continue;
      const h2h = standings.headToHead[t1]?.[t2];
      if (h2h) {
        const played = h2h.wins + h2h.losses + h2h.draws;
        matchCounts[t1][t2] += played;
      }
    }
  }

  // Account for already scheduled remaining games
  for (const game of scheduledGames) {
    matchCounts[game.away][game.home] += 1;
    matchCounts[game.home][game.away] += 1;
  }

  // 2. Count projected total games per team
  const projectedGames: Record<TeamCode, number> = {} as any;
  for (const code of TEAM_CODES) {
    const current = standings.teams.find((t) => t.team === code)?.games || 0;
    const scheduled = scheduledGames.filter((g) => g.away === code || g.home === code).length;
    projectedGames[code] = current + scheduled;
  }

  // 3. For any team pair with less than 16 head-to-head matches and under the 144-game cap,
  // create synthetic matchups to balance out the schedule.
  for (let i = 0; i < TEAM_CODES.length; i++) {
    const t1 = TEAM_CODES[i];
    if (projectedGames[t1] >= 144) continue;

    for (let j = i + 1; j < TEAM_CODES.length; j++) {
      const t2 = TEAM_CODES[j];
      if (projectedGames[t2] >= 144) continue;

      const currentMatchupCount = matchCounts[t1][t2];
      const maxMatchups = 16;
      let slotsAvailable = maxMatchups - currentMatchupCount;

      // Limit by how many games each team actually needs to reach 144
      const t1Needed = 144 - projectedGames[t1];
      const t2Needed = 144 - projectedGames[t2];
      const gamesToCreate = Math.min(slotsAvailable, t1Needed, t2Needed);

      if (gamesToCreate > 0) {
        for (let k = 0; k < gamesToCreate; k++) {
          // Alternative home and away
          const isHomeT1 = k % 2 === 0;
          syntheticGames.push({
            date: "SYNTHETIC",
            time: "18:30",
            away: isHomeT1 ? t2 : t1,
            home: isHomeT1 ? t1 : t2,
            stadium: "NEUTRAL",
            status: "scheduled",
            synthetic: true,
            reason: "unresolved postponed game",
          });
        }
        projectedGames[t1] += gamesToCreate;
        projectedGames[t2] += gamesToCreate;
        matchCounts[t1][t2] += gamesToCreate;
        matchCounts[t2][t1] += gamesToCreate;
      }
    }
  }

  return syntheticGames;
}

export function simulateSeason(
  standings: StandingsData,
  schedule: ScheduleData,
  iterations: number = 50000,
  model: SimulationModel = "winRate",
  seed?: number
): SimulationResponse {
  // 1. Incorporate synthetic game corrections for unresolved postponed games
  const syntheticGames = generateSyntheticGames(standings, schedule.games);
  const allScheduledGames = [...schedule.games, ...syntheticGames];

  // 2. Pre-calculate recent 10-game win rates from mock/real completed games (last 100 finished games)
  // We can fetch completed games from history
  const recent10Rates = calculateRecent10WinRates(KBO_2024_GAMES.filter(g => g.status === "completed"), standings.teams);

  // Initialize accumulators for each team
  const playOffCounts: Record<TeamCode, number> = {} as any;
  const rankSums: Record<TeamCode, number> = {} as any;
  const winSums: Record<TeamCode, number> = {} as any;
  const rankDistributions: Record<TeamCode, Record<number, number>> = {} as any;

  for (const code of TEAM_CODES) {
    playOffCounts[code] = 0;
    rankSums[code] = 0;
    winSums[code] = 0;
    rankDistributions[code] = {};
    for (let r = 1; r <= 10; r++) {
      rankDistributions[code][r] = 0;
    }
  }

  // Instantiate PRNG
  const rng = new SeededRandom(seed !== undefined ? seed : 42); // Default fixed seed for reproducibility if none provided

  // 3. Monte Carlo Loop
  for (let iter = 0; iter < iterations; iter++) {
    // Clone starting season state
    const simTeams: Record<TeamCode, SimulatedTeam> = {} as any;
    for (const t of standings.teams) {
      simTeams[t.team] = {
        team: t.team,
        wins: t.wins,
        losses: t.losses,
        draws: t.draws,
        winRate: t.winRate,
      };
    }

    // Play remaining scheduled & synthetic games
    for (const game of allScheduledGames) {
      const prob = getGameProbability(
        game.home,
        game.away,
        standings.teams,
        standings.headToHead,
        recent10Rates,
        model
      );

      const roll = rng.next();

      if (roll < prob.homeWin) {
        // Home Win
        simTeams[game.home].wins += 1;
        simTeams[game.away].losses += 1;
      } else if (roll < prob.homeWin + prob.awayWin) {
        // Away Win
        simTeams[game.away].wins += 1;
        simTeams[game.home].losses += 1;
      } else {
        // Draw
        simTeams[game.home].draws += 1;
        simTeams[game.away].draws += 1;
      }
    }

    // Calculate final win rates for this iteration
    const listToRank: SimulatedTeam[] = TEAM_CODES.map((code) => {
      const t = simTeams[code];
      const den = t.wins + t.losses;
      t.winRate = den > 0 ? t.wins / den : 0;
      return t;
    });

    // Compute rankings & playoff fractional entries
    const rankings = computeRankings(listToRank, standings.headToHead);

    // Accumulate results
    for (const rankInfo of rankings) {
      const code = rankInfo.team;
      playOffCounts[code] += rankInfo.playoffShare;
      rankSums[code] += rankInfo.finalRank;
      winSums[code] += simTeams[code].wins;
      
      // Accumulate rank distribution
      // Round decimal rankings to closest integer rank for distribution display
      const roundedRank = Math.round(rankInfo.finalRank);
      if (roundedRank >= 1 && roundedRank <= 10) {
        rankDistributions[code][roundedRank] += 1;
      }
    }
  }

  // 4. Summarize and build final response object
  const results: TeamSimulationResult[] = standings.teams.map((t) => {
    const code = t.team;
    const poProb = parseFloat(((playOffCounts[code] / iterations) * 100).toFixed(2));
    const avgRank = parseFloat((rankSums[code] / iterations).toFixed(2));
    const avgWins = parseFloat((winSums[code] / iterations).toFixed(2));

    const dist: Record<string, number> = {};
    for (let r = 1; r <= 10; r++) {
      dist[r] = parseFloat(((rankDistributions[code][r] / iterations) * 100).toFixed(2));
    }

    return {
      team: code,
      playoffProbability: poProb,
      averageFinalRank: avgRank,
      rankDistribution: dist as any,
      averageFinalWins: avgWins,
      currentRank: t.rank,
      currentWins: t.wins,
      currentLosses: t.losses,
      currentDraws: t.draws,
    };
  });

  // Sort results descending by playoff probability, then average final wins, then current rank
  results.sort((a, b) => {
    if (b.playoffProbability !== a.playoffProbability) {
      return b.playoffProbability - a.playoffProbability;
    }
    if (b.averageFinalWins !== a.averageFinalWins) {
      return b.averageFinalWins - a.averageFinalWins;
    }
    return a.currentRank - b.currentRank;
  });

  return {
    date: standings.asOfDate,
    iterations,
    model,
    results,
  };
}
