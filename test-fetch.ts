import axios from "axios";
import * as cheerio from "cheerio";

async function run() {
  try {
    console.log("Fetching team standings...");
    const standingsUrl = "https://www.koreabaseball.com/Record/TeamRank/TeamRank.aspx";
    const { data: standingsHtml } = await axios.get(standingsUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
    });
    const $ = cheerio.load(standingsHtml);
    
    // Standings Table
    console.log("\n--- STANDINGS TABLE ---");
    const standingsRows = $("table.tData").eq(0).find("tbody tr");
    standingsRows.slice(0, 3).each((i, el) => {
      const cells: string[] = [];
      $(el).find("td").each((_, td) => {
        cells.push($(td).text().trim());
      });
      console.log(`Row ${i}: ${cells.join(" | ")}`);
    });

    // Head-to-Head Table
    console.log("\n--- HEAD-TO-HEAD TABLE ---");
    const h2hRows = $("table.tData").eq(1).find("tbody tr");
    h2hRows.slice(0, 3).each((i, el) => {
      const cells: string[] = [];
      $(el).find("td").each((_, td) => {
        cells.push($(td).text().trim());
      });
      console.log(`Row ${i}: ${cells.join(" | ")}`);
    });

  } catch (err: any) {
    console.error("Error fetching KBO:", err.message);
  }
}

run();

