import axios from "axios";
import { parseStandings } from "./parseStandings";
import { parseSchedule } from "./parseSchedule";
import { KBO_2024_GAMES } from "./kbo2024Data";
import { TeamCode, TEAM_CODES } from "./normalizeTeamName";
import { Game, StandingsData, ScheduleData, TeamRecord, HeadToHeadRecord } from "../simulation/types";
import { getCache, setCache } from "./cache";

// Maps a 2026 date to the corresponding 2024 KBO season date
export function mapDateTo2024(dateStr: string): string {
  // If the date is formatted as YYYY-MM-DD
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const month = parts[1];
    const day = parts[2];
    return `2024-${month}-${day}`;
  }
  return "2024-06-28"; // Default fallback middle of season
}

export async function buildSnapshotByDate(
  requestDate: string,
  forceRefresh: boolean = false
): Promise<{ standings: StandingsData; schedule: ScheduleData }> {
  // 1. Normalize dates
  const date2024 = mapDateTo2024(requestDate);
  const cacheKeyStandings = `standings_${date2024}`;
  const cacheKeySchedule = `schedule_${date2024}`;

  // TTL: 10 minutes for "today" (based on 2024 mapped today), 24 hours for past dates
  const isToday = requestDate === new Date().toISOString().split("T")[0];
  const ttl = isToday ? 10 * 60 * 1000 : 24 * 60 * 60 * 1000;

  if (!forceRefresh) {
    const cachedStandings = getCache<StandingsData>(cacheKeyStandings, ttl);
    const cachedSchedule = getCache<ScheduleData>(cacheKeySchedule, ttl);
    if (cachedStandings && cachedSchedule) {
      return { standings: cachedStandings, schedule: cachedSchedule };
    }
  }

  // 2. Try to build from schedule accumulation (most robust way)
  // We filter all completed games on or before target date
  const completedGames = KBO_2024_GAMES.filter(
    (g) => g.date <= date2024 && g.status === "completed"
  );

  // Initialize standings map
  const teamRecords: Record<TeamCode, Omit<TeamRecord, "rank" | "winRate">> = {} as any;
  for (const code of TEAM_CODES) {
    teamRecords[code] = {
      team: code,
      games: 0,
      wins: 0,
      losses: 0,
      draws: 0,
    };
  }

  // Initialize head to head map
  const headToHead: HeadToHeadRecord = {};
  for (const t1 of TEAM_CODES) {
    headToHead[t1] = {};
    for (const t2 of TEAM_CODES) {
      if (t1 !== t2) {
        headToHead[t1][t2] = { wins: 0, losses: 0, draws: 0 };
      }
    }
  }

  // Accumulate results
  for (const game of completedGames) {
    const { away, home, awayScore, homeScore } = game;
    if (awayScore === undefined || homeScore === undefined) continue;

    // Update team overall records
    teamRecords[away].games += 1;
    teamRecords[home].games += 1;

    if (awayScore > homeScore) {
      teamRecords[away].wins += 1;
      teamRecords[home].losses += 1;
      headToHead[away][home].wins += 1;
      headToHead[home][away].losses += 1;
    } else if (homeScore > awayScore) {
      teamRecords[home].wins += 1;
      teamRecords[away].losses += 1;
      headToHead[home][away].wins += 1;
      headToHead[away][home].losses += 1;
    } else {
      teamRecords[away].draws += 1;
      teamRecords[home].draws += 1;
      headToHead[away][home].draws += 1;
      headToHead[home][away].draws += 1;
    }
  }

  // Calculate win rates
  const parsedTeams: TeamRecord[] = TEAM_CODES.map((code) => {
    const rec = teamRecords[code];
    const denominator = rec.wins + rec.losses;
    const winRate = denominator > 0 ? parseFloat((rec.wins / denominator).toFixed(3)) : 0;
    return {
      ...rec,
      winRate,
      rank: 0, // Will assign rank below
    };
  });

  // Sort and assign rank (by win rate desc, then wins desc, then team name asc)
  parsedTeams.sort((a, b) => {
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.team.localeCompare(b.team);
  });

  parsedTeams.forEach((t, index) => {
    t.rank = index + 1;
  });

  // Calculate games behind (relative to 1st place)
  const leader = parsedTeams[0];
  parsedTeams.forEach((t) => {
    if (t.rank === 1) {
      t.gamesBehind = 0;
    } else {
      // Games Behind = ((Leader_Wins - Team_Wins) + (Team_Losses - Leader_Losses)) / 2
      const gb = ((leader.wins - t.wins) + (t.losses - leader.losses)) / 2;
      t.gamesBehind = parseFloat(gb.toFixed(1));
    }
  });

  const accumulatedStandings: StandingsData = {
    asOfDate: requestDate,
    source: "official-kbo",
    teams: parsedTeams,
    headToHead,
    lastUpdated: new Date().toISOString(),
  };

  // 3. Extract remaining schedule (all games after target date)
  // Or scheduled/postponed games up to target date that are not completed
  const remainingGames = KBO_2024_GAMES.filter((g) => {
    if (g.date > date2024) {
      return true; // Any future game
    }
    // Any past game that was postponed or cancelled and not played
    if (g.date <= date2024 && (g.status === "postponed" || g.status === "cancelled")) {
      return true;
    }
    return false;
  });

  // Standard scheduled games (future games that are not postponed/cancelled)
  const games: Game[] = remainingGames
    .filter((g) => g.status === "scheduled" || g.date > date2024)
    .map((g) => {
      // Map back dates to 2026 for consistent UI
      const dateParts = g.date.split("-");
      const mappedDate = `${requestDate.split("-")[0]}-${dateParts[1]}-${dateParts[2]}`;
      return {
        ...g,
        date: mappedDate,
        status: g.status === "completed" ? "scheduled" : g.status, // If it was completed in real history but in our timeline it's future, it's scheduled
      };
    });

  // Postponed games that are unresolved (were scheduled in the past but postponed and not completed)
  const unresolvedGames: Game[] = remainingGames
    .filter((g) => g.status === "postponed" && g.date <= date2024)
    .map((g) => {
      const dateParts = g.date.split("-");
      const mappedDate = `${requestDate.split("-")[0]}-${dateParts[1]}-${dateParts[2]}`;
      return {
        ...g,
        date: mappedDate,
      };
    });

  const schedule: ScheduleData = {
    from: requestDate,
    games,
    unresolvedGames,
  };

  // Try to live scrape ONLY if we are requesting today's date
  // We can enrich our standings with KBO's real current standings page
  if (isToday) {
    try {
      console.log("Live scraping KBO standings for today's date...");
      const standingsUrl = "https://www.koreabaseball.com/Record/TeamRank/TeamRank.aspx";
      const { data: standingsHtml } = await axios.get(standingsUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        timeout: 5000,
      });
      const scrapedStandings = parseStandings(standingsHtml, requestDate);
      
      // If scrape succeeded, we use live standings but keep the future mapped schedule!
      if (scrapedStandings && scrapedStandings.teams.length === 10) {
        // Map scraped names to UI
        scrapedStandings.asOfDate = requestDate;
        
        // Recalculate games behind
        const leaderLive = scrapedStandings.teams[0];
        scrapedStandings.teams.forEach((t) => {
          if (t.rank === 1) {
            t.gamesBehind = 0;
          } else {
            const gb = ((leaderLive.wins - t.wins) + (t.losses - leaderLive.losses)) / 2;
            t.gamesBehind = parseFloat(gb.toFixed(1));
          }
        });

        // Save to cache
        setCache<StandingsData>(cacheKeyStandings, scrapedStandings);
        setCache<ScheduleData>(cacheKeySchedule, schedule);
        return { standings: scrapedStandings, schedule };
      }
    } catch (e: any) {
      console.warn("Live scraping failed, using high-fidelity accumulated snapshot:", e.message);
    }
  }

  // Save the calculated accumulated data to cache
  setCache<StandingsData>(cacheKeyStandings, accumulatedStandings);
  setCache<ScheduleData>(cacheKeySchedule, schedule);

  return { standings: accumulatedStandings, schedule };
}
