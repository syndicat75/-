import { TeamCode } from "../kbo/normalizeTeamName";
import { TeamRecord, HeadToHeadRecord, SimulationModel } from "./types";

export interface GameProbability {
  homeWin: number;
  awayWin: number;
  draw: number;
}

// Helper to calculate recent 10-game win rate for all teams dynamically
export function calculateRecent10WinRates(
  completedGames: any[],
  teams: TeamRecord[]
): Record<TeamCode, number> {
  const result: Record<TeamCode, number> = {} as any;

  // Sort games by date desc, then time desc
  const sortedGames = [...completedGames].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.time.localeCompare(a.time);
  });

  for (const t of teams) {
    const code = t.team;
    const teamGames = sortedGames.filter(g => g.away === code || g.home === code).slice(0, 10);
    
    let wins = 0;
    let losses = 0;

    for (const g of teamGames) {
      const isAway = g.away === code;
      const homeWon = g.homeScore > g.awayScore;
      const awayWon = g.awayScore > g.homeScore;
      const isDraw = g.homeScore === g.awayScore;

      if (isDraw) continue;

      if ((isAway && awayWon) || (!isAway && homeWon)) {
        wins++;
      } else {
        losses++;
      }
    }

    const denominator = wins + losses;
    result[code] = denominator > 0 ? wins / denominator : t.winRate; // Fallback to overall win rate if no decider games
  }

  return result;
}

export function getGameProbability(
  home: TeamCode,
  away: TeamCode,
  standings: TeamRecord[],
  h2h: HeadToHeadRecord,
  recent10Rates: Record<TeamCode, number>,
  model: SimulationModel
): GameProbability {
  const drawProb = 0.025; // 2.5% default draw rate
  const playableProb = 1.0 - drawProb; // 0.975

  const homeRecord = standings.find(t => t.team === home);
  const awayRecord = standings.find(t => t.team === away);

  const hRate = homeRecord ? homeRecord.winRate : 0.5;
  const aRate = awayRecord ? awayRecord.winRate : 0.5;

  if (model === "basic") {
    // 50:50 base, draw 2.5%
    return {
      homeWin: 0.5 * playableProb,
      awayWin: 0.5 * playableProb,
      draw: drawProb,
    };
  }

  // A. Win Rate base prediction
  let homeWinBase = 0.5;
  let awayWinBase = 0.5;
  
  if (hRate + aRate > 0) {
    homeWinBase = hRate / (hRate + aRate);
    awayWinBase = aRate / (hRate + aRate);
  }

  if (model === "winRate") {
    // Incorporate 2.5% home advantage bias
    let pHome = homeWinBase * playableProb + 0.025;
    let pAway = awayWinBase * playableProb - 0.025;

    // Clamp values
    if (pAway < 0) {
      pAway = 0;
      pHome = playableProb;
    }

    return {
      homeWin: pHome,
      awayWin: pAway,
      draw: drawProb,
    };
  }

  // B. Hybrid Model: 60% Overall Win Rate, 25% Head-to-Head, 15% Recent 10
  if (model === "hybrid") {
    // 1) Overall Win Rate Component
    const pOverallHome = homeWinBase;

    // 2) Head-to-head Component (default to overall win rate if no matchups)
    let pH2HHome = homeWinBase;
    const h2hMatch = h2h[home]?.[away];
    if (h2hMatch) {
      const totalMatchups = h2hMatch.wins + h2hMatch.losses;
      if (totalMatchups > 0) {
        pH2HHome = h2hMatch.wins / totalMatchups;
      }
    }

    // 3) Recent Form Component
    let pRecentHome = 0.5;
    const hRecent = recent10Rates[home] ?? hRate;
    const aRecent = recent10Rates[away] ?? aRate;
    if (hRecent + aRecent > 0) {
      pRecentHome = hRecent / (hRecent + aRecent);
    }

    // Weighted combination
    const pCombinedHome = 0.60 * pOverallHome + 0.25 * pH2HHome + 0.15 * pRecentHome;
    
    // Distribute on playable probability & apply home bias
    let pHome = pCombinedHome * playableProb + 0.025;
    let pAway = (1.0 - pCombinedHome) * playableProb - 0.025;

    // Clamp values
    if (pAway < 0) {
      pAway = 0;
      pHome = playableProb;
    }

    return {
      homeWin: pHome,
      awayWin: pAway,
      draw: drawProb,
    };
  }

  // Default fallback
  return {
    homeWin: 0.5 * playableProb,
    awayWin: 0.5 * playableProb,
    draw: drawProb,
  };
}
