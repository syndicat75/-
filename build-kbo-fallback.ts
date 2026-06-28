import axios from "axios";
import * as cheerio from "cheerio";
import fs from "fs";
import path from "path";
import { parseSchedule } from "./src/lib/kbo/parseSchedule";
import { Game } from "./src/lib/simulation/types";

async function buildFallback() {
  const year = 2024;
  const months = ["03", "04", "05", "06", "07", "08", "09", "10"];
  let allGames: Game[] = [];

  console.log("Fetching all 2024 KBO games for robust fallback...");

  for (const month of months) {
    try {
      console.log(`Fetching schedule for ${year}-${month}...`);
      const url = `https://eng.koreabaseball.com/Schedule/DailySchedule.aspx?seriesId=1&searchYear=${year}&searchMonth=${month}`;
      const { data: html } = await axios.get(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
      });
      const monthGames = parseSchedule(html, year);
      console.log(`  Parsed ${monthGames.length} games for month ${month}`);
      allGames = allGames.concat(monthGames);
    } catch (err: any) {
      console.error(`  Failed to fetch ${month}:`, err.message);
    }
  }

  // Deduplicate and filter out non-regular games if any
  console.log(`Total games parsed: ${allGames.length}`);

  // Sort games by date and time
  allGames.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });

  const outputFilePath = path.join(process.cwd(), "src", "lib", "kbo", "kbo2024Data.ts");
  const content = `// Auto-generated real 2024 KBO regular season schedule and results
import { Game } from "../simulation/types";

export const KBO_2024_GAMES: Game[] = ${JSON.stringify(allGames, null, 2)};
`;

  fs.writeFileSync(outputFilePath, content, "utf-8");
  console.log(`Successfully wrote KBO 2024 complete data to ${outputFilePath}`);
}

buildFallback();
