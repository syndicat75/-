import { TeamCode } from "../kbo/normalizeTeamName";

export interface TeamRecord {
  team: TeamCode;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  rank: number;
  gamesBehind?: number; // Optional, for visual display
}

export interface HeadToHeadRecord {
  [teamA: string]: {
    [teamB: string]: {
      wins: number;
      losses: number;
      draws: number;
    };
  };
}

export interface StandingsData {
  asOfDate: string;
  source: "official-kbo" | "sample-fallback";
  teams: TeamRecord[];
  headToHead: HeadToHeadRecord;
  lastUpdated?: string;
}

export interface Game {
  date: string;
  time: string;
  away: TeamCode;
  home: TeamCode;
  stadium: string;
  status: "scheduled" | "completed" | "postponed" | "cancelled";
  awayScore?: number;
  homeScore?: number;
  synthetic?: boolean;
  reason?: string;
}

export interface ScheduleData {
  from: string;
  games: Game[];
  unresolvedGames: Game[];
}

export type SimulationModel = "basic" | "winRate" | "hybrid";

export interface TeamSimulationResult {
  team: TeamCode;
  playoffProbability: number; // 0 - 100
  averageFinalRank: number;
  rankDistribution: Record<number, number>; // rank (1-10) -> percentage
  averageFinalWins: number;
  currentRank: number;
  currentWins: number;
  currentLosses: number;
  currentDraws: number;
}

export interface SimulationResponse {
  date: string;
  iterations: number;
  model: SimulationModel;
  results: TeamSimulationResult[];
}
