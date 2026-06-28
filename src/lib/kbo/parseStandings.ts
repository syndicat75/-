import * as cheerio from "cheerio";
import { TeamCode, normalizeTeamName } from "./normalizeTeamName";
import { TeamRecord, HeadToHeadRecord, StandingsData } from "../simulation/types";

export function parseStandings(html: string, dateStr: string): StandingsData {
  const $ = cheerio.load(html);

  // 1. Parse Standings Table (Table index 0 usually, let's verify by checking header content)
  let standingsTable: cheerio.Cheerio<any> | null = null;
  let h2hTable: cheerio.Cheerio<any> | null = null;

  $("table").each((_, table) => {
    const summary = $(table).attr("summary") || "";
    const headersText = $(table).find("th").text();
    
    if (summary.includes("순위") || headersText.includes("순위") || headersText.includes("승률")) {
      standingsTable = $(table);
    } else if (summary.includes("팀간승패표") || headersText.includes("승-패-무")) {
      h2hTable = $(table);
    }
  });

  // Fallbacks if not found by specific summary keywords
  if (!standingsTable) standingsTable = $("table").eq(0);
  if (!h2hTable) h2hTable = $("table").eq(1);

  if (!standingsTable || standingsTable.length === 0) {
    throw new Error("Could not find standings table in KBO page");
  }

  // Find column indices in standings table based on headers
  const standingsHeaders: string[] = [];
  standingsTable.find("th").each((_, th) => {
    standingsHeaders.push($(th).text().trim());
  });

  const colIndexMap = {
    rank: standingsHeaders.findIndex(h => h.includes("순위")),
    team: standingsHeaders.findIndex(h => h.includes("팀명") || h.includes("팀")),
    games: standingsHeaders.findIndex(h => h.includes("경기")),
    wins: standingsHeaders.findIndex(h => h === "승"),
    losses: standingsHeaders.findIndex(h => h === "패"),
    draws: standingsHeaders.findIndex(h => h === "무"),
    winRate: standingsHeaders.findIndex(h => h.includes("승률")),
  };

  // Log error if critical columns are not found
  if (colIndexMap.team === -1 || colIndexMap.wins === -1 || colIndexMap.losses === -1) {
    throw new Error(`Critical standings headers not found. Headers found: ${standingsHeaders.join(", ")}`);
  }

  const teams: TeamRecord[] = [];
  standingsTable.find("tbody tr").each((_, tr) => {
    const tds = $(tr).find("td");
    if (tds.length === 0) return;

    try {
      const rawTeamName = tds.eq(colIndexMap.team).text().trim();
      if (!rawTeamName) return;

      const teamCode = normalizeTeamName(rawTeamName);
      const rankVal = colIndexMap.rank !== -1 ? parseInt(tds.eq(colIndexMap.rank).text().trim(), 10) : 0;
      const gamesVal = colIndexMap.games !== -1 ? parseInt(tds.eq(colIndexMap.games).text().trim(), 10) : 0;
      const winsVal = parseInt(tds.eq(colIndexMap.wins).text().trim(), 10);
      const lossesVal = parseInt(tds.eq(colIndexMap.losses).text().trim(), 10);
      const drawsVal = colIndexMap.draws !== -1 ? parseInt(tds.eq(colIndexMap.draws).text().trim(), 10) : 0;
      const winRateVal = colIndexMap.winRate !== -1 ? parseFloat(tds.eq(colIndexMap.winRate).text().trim()) : 0;

      teams.push({
        team: teamCode,
        rank: isNaN(rankVal) ? 0 : rankVal,
        games: isNaN(gamesVal) ? 0 : gamesVal,
        wins: isNaN(winsVal) ? 0 : winsVal,
        losses: isNaN(lossesVal) ? 0 : lossesVal,
        draws: isNaN(drawsVal) ? 0 : drawsVal,
        winRate: isNaN(winRateVal) ? 0 : winRateVal,
      });
    } catch (e) {
      console.warn("Error parsing standings row:", e);
    }
  });

  // Sort teams by actual rank
  teams.sort((a, b) => a.rank - b.rank);

  // 2. Parse Head-to-Head Table
  const headToHead: HeadToHeadRecord = {};

  // Initialize h2h map with empty records for safety
  for (const t1 of teams) {
    headToHead[t1.team] = {};
    for (const t2 of teams) {
      if (t1.team !== t2.team) {
        headToHead[t1.team][t2.team] = { wins: 0, losses: 0, draws: 0 };
      }
    }
  }

  if (h2hTable && h2hTable.length > 0) {
    const h2hHeaders: string[] = [];
    h2hTable.find("th").each((_, th) => {
      h2hHeaders.push($(th).text().trim());
    });

    // Map column index to opponent team code
    const colToOpponentMap: { [colIndex: number]: TeamCode } = {};
    h2hHeaders.forEach((header, index) => {
      if (index === 0 || header.includes("합계")) return;
      try {
        // Extract team name from headers like "LG(승-패-무)" or "LG"
        const cleanHeader = header.split("(")[0].trim();
        const oppCode = normalizeTeamName(cleanHeader);
        colToOpponentMap[index] = oppCode;
      } catch (e) {
        // Skip headers that are not team codes
      }
    });

    h2hTable.find("tbody tr").each((_, tr) => {
      const tds = $(tr).find("td");
      if (tds.length === 0) return;

      try {
        const rawTeamName = tds.eq(0).text().trim();
        const teamCode = normalizeTeamName(rawTeamName);

        tds.each((colIdx, td) => {
          if (colIdx === 0) return;
          const oppCode = colToOpponentMap[colIdx];
          if (!oppCode || oppCode === teamCode) return;

          const text = $(td).text().trim();
          // Skip identity diagonal marker e.g. "■" or empty cells
          if (text.includes("■") || text === "-" || !text) {
            return;
          }

          // Format is typically "W-L-D" e.g., "7-4-0"
          const parts = text.split("-").map(p => parseInt(p, 10));
          if (parts.length >= 2) {
            const w = parts[0] || 0;
            const l = parts[1] || 0;
            const d = parts[2] || 0;

            if (!headToHead[teamCode]) headToHead[teamCode] = {};
            headToHead[teamCode][oppCode] = { wins: w, losses: l, draws: d };
          }
        });
      } catch (e) {
        console.warn("Error parsing h2h row:", e);
      }
    });
  }

  return {
    asOfDate: dateStr,
    source: "official-kbo",
    teams,
    headToHead,
    lastUpdated: new Date().toISOString(),
  };
}
