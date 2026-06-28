import { TeamCode } from "../kbo/normalizeTeamName";
import { HeadToHeadRecord } from "./types";

export interface SimulatedTeam {
  team: TeamCode;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface RankResult {
  team: TeamCode;
  finalRank: number; // Decimal allowed for tied average rank
  playoffShare: number; // 0 to 1 (fractional playoff entry)
}

/**
 * Computes rankings and playoff shares for a single simulated season result.
 * Supports decimal average ranks and fractional playoff shares for tied positions.
 * Extensible for direct head-to-head tie-breaker routing.
 */
export function computeRankings(
  simulatedTeams: SimulatedTeam[],
  h2h?: HeadToHeadRecord // Placeholder for 2nd stage H2H tie breakers if requested
): RankResult[] {
  // Sort teams primarily by win rate desc
  // In case of exact same win rates, we group them to handle fractional sharing.
  const sorted = [...simulatedTeams].sort((a, b) => b.winRate - a.winRate);

  // Group teams by winRate
  const groups: SimulatedTeam[][] = [];
  let currentGroup: SimulatedTeam[] = [];

  for (const team of sorted) {
    if (currentGroup.length === 0) {
      currentGroup.push(team);
    } else {
      // Use small epsilon for float comparison safety
      if (Math.abs(currentGroup[0].winRate - team.winRate) < 0.00001) {
        currentGroup.push(team);
      } else {
        groups.push(currentGroup);
        currentGroup = [team];
      }
    }
  }
  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  const results: RankResult[] = [];
  let currentRankOffset = 1;

  for (const group of groups) {
    const groupSize = group.length;
    const startRank = currentRankOffset;
    const endRank = currentRankOffset + groupSize - 1;

    // Average rank for the tied group
    const averageRank = (startRank + endRank) / 2;

    let playoffShare = 0;

    if (endRank <= 5) {
      // Whole group is within top 5
      playoffShare = 1.0;
    } else if (startRank > 5) {
      // Whole group is below top 5
      playoffShare = 0.0;
    } else {
      // Group straddles the 5th place boundary!
      // Number of available playoff spots remaining for this group
      const spotsAvailable = 5 - startRank + 1;
      playoffShare = spotsAvailable / groupSize;
    }

    for (const team of group) {
      results.push({
        team: team.team,
        finalRank: averageRank,
        playoffShare: playoffShare,
      });
    }

    currentRankOffset += groupSize;
  }

  return results;
}
