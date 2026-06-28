import axios from "axios";
import * as cheerio from "cheerio";

async function run() {
  try {
    console.log("Fetching KBO English Schedule...");
    const scheduleUrl = "https://eng.koreabaseball.com/Schedule/DailySchedule.aspx?seriesId=1&searchYear=2024&searchMonth=06";
    const { data: html } = await axios.get(scheduleUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
    });
    const $ = cheerio.load(html);

    const firstTableRows = $("table").eq(0).find("tbody tr");
    console.log(`Total rows: ${firstTableRows.length}`);
    firstTableRows.slice(0, 10).each((i, el) => {
      const tds = $(el).find("td");
      const cells: string[] = [];
      tds.each((_, td) => {
        cells.push($(td).text().trim().replace(/\s+/g, " "));
      });
      console.log(`Row ${i} (tds: ${tds.length}): ${JSON.stringify(cells)}`);
    });

  } catch (err: any) {
    console.error("Error fetching KBO Schedule:", err.message);
  }
}

run();

