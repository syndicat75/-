import * as cheerio from "cheerio";
import { TeamCode, normalizeTeamName } from "./normalizeTeamName";
import { Game } from "../simulation/types";

export function parseSchedule(html: string, year: number): Game[] {
  const $ = cheerio.load(html);
  const games: Game[] = [];

  const table = $("table").eq(0);
  if (!table || table.length === 0) {
    return [];
  }

  let currentDateStr = ""; // e.g., "06.02"
  let currentType = ""; // e.g., "REGULAR"

  table.find("tbody tr").each((_, tr) => {
    const tds = $(tr).find("td");
    if (tds.length === 0) return;

    try {
      let time = "";
      let awayRaw = "";
      let scoreRaw = "";
      let homeRaw = "";
      let stadium = "";
      let note = "";

      if (tds.length >= 10) {
        // Date row (has date and type)
        const dateRaw = tds.eq(0).text().trim(); // "06.02(TUE)"
        currentType = tds.eq(1).text().trim(); // "REGULAR"
        time = tds.eq(2).text().trim(); // "18:30"
        awayRaw = tds.eq(3).text().trim(); // "HANWHA"
        scoreRaw = tds.eq(4).text().trim(); // "3:5"
        homeRaw = tds.eq(5).text().trim(); // "DOOSAN"
        stadium = tds.eq(8).text().trim(); // "JAMSIL"
        note = tds.eq(9).text().trim(); // "-"

        // Extract MM.DD
        const dateMatch = dateRaw.match(/^(\d{2})\.(\d{2})/);
        if (dateMatch) {
          currentDateStr = `${dateMatch[1]}-${dateMatch[2]}`; // "06-02"
        }
      } else if (tds.length >= 8) {
        // Date omitted row (tds length typically 8)
        time = tds.eq(0).text().trim(); // "18:30"
        awayRaw = tds.eq(1).text().trim(); // "NC"
        scoreRaw = tds.eq(2).text().trim(); // "7:8"
        homeRaw = tds.eq(3).text().trim(); // "SAMSUNG"
        stadium = tds.eq(6).text().trim(); // "DAEGU"
        note = tds.eq(7).text().trim(); // "-"
      } else {
        // Unsupported row length
        return;
      }

      if (!currentDateStr || !awayRaw || !homeRaw) {
        return;
      }

      // Format date as "YYYY-MM-DD"
      const date = `${year}-${currentDateStr}`;

      const away = normalizeTeamName(awayRaw);
      const home = normalizeTeamName(homeRaw);

      let status: "scheduled" | "completed" | "postponed" | "cancelled" = "scheduled";
      let awayScore: number | undefined;
      let homeScore: number | undefined;

      const upperNote = note.toUpperCase();
      if (upperNote.includes("POSTPONED") || upperNote.includes("우천취소") || upperNote.includes("CANCEL")) {
        status = "postponed";
      } else {
        // Parse score
        // Score is typically "3:5" or "vs" or "VS"
        const cleanScore = scoreRaw.replace(/\s+/g, "");
        if (cleanScore.toLowerCase().includes("vs")) {
          status = "scheduled";
        } else {
          const scoreParts = cleanScore.split(":");
          if (scoreParts.length === 2) {
            const aScore = parseInt(scoreParts[0], 10);
            const hScore = parseInt(scoreParts[1], 10);
            if (!isNaN(aScore) && !isNaN(hScore)) {
              status = "completed";
              awayScore = aScore;
              homeScore = hScore;
            } else {
              status = "scheduled";
            }
          } else {
            status = "scheduled";
          }
        }
      }

      games.push({
        date,
        time,
        away,
        home,
        stadium,
        status,
        awayScore,
        homeScore,
      });
    } catch (e) {
      console.warn("Error parsing schedule row:", e);
    }
  });

  return games;
}
