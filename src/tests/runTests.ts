import { parseStandings } from "../lib/kbo/parseStandings";
import { parseSchedule } from "../lib/kbo/parseSchedule";
import { normalizeTeamName } from "../lib/kbo/normalizeTeamName";
import { computeRankings, SimulatedTeam } from "../lib/simulation/ranking";
import { simulateSeason } from "../lib/simulation/simulateSeason";
import { buildSnapshotByDate } from "../lib/kbo/buildSnapshotByDate";

async function runTests() {
  console.log("=== STARTING KBO PLAYOFF CALCULATOR TEST SUITE ===");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Team Name Normalization Test
  try {
    assert(normalizeTeamName("LG 트윈스") === "LG", "LG Twins Normalization");
    assert(normalizeTeamName("삼성 라이온즈") === "SAMSUNG", "Samsung Lions Normalization");
    assert(normalizeTeamName("두산") === "DOOSAN", "Doosan Bears Normalization");
    assert(normalizeTeamName("KIWOOM") === "KIWOOM", "Kiwoom Heroes Normalization");
  } catch (e: any) {
    assert(false, `Team Normalization Exception: ${e.message}`);
  }

  // 2. Schedule parsing validation with Mock HTML
  try {
    const mockScheduleHtml = `
      <table>
        <tbody>
          <tr>
            <td>06.02(TUE)</td>
            <td>REGULAR</td>
            <td>18:30</td>
            <td>HANWHA</td>
            <td>3:5</td>
            <td>DOOSAN</td>
            <td>KN-T</td>
            <td></td>
            <td>JAMSIL</td>
            <td>-</td>
          </tr>
          <tr>
            <td>18:30</td>
            <td>NC</td>
            <td>vs</td>
            <td>SAMSUNG</td>
            <td>SS-T</td>
            <td></td>
            <td>DAEGU</td>
            <td>POSTPONED</td>
          </tr>
        </tbody>
      </table>
    `;
    const parsedGames = parseSchedule(mockScheduleHtml, 2024);
    assert(parsedGames.length === 2, "Parsed two mock games");
    assert(parsedGames[0].away === "HANWHA" && parsedGames[0].home === "DOOSAN", "Correct game 1 matchups");
    assert(parsedGames[0].status === "completed" && parsedGames[0].awayScore === 3 && parsedGames[0].homeScore === 5, "Completed score parsed");
    assert(parsedGames[1].status === "postponed", "Postponed status identified from note");
  } catch (e: any) {
    assert(false, `Schedule Parse Exception: ${e.message}`);
  }

  // 3. Standings and Head-to-head parsing validation with Mock HTML
  try {
    const mockStandingsHtml = `
      <table summary="순위, 팀명,승,패,무,승률,승차,최근10경기,연속,홈,방문">
        <thead>
          <tr>
            <th>순위</th>
            <th>팀명</th>
            <th>경기</th>
            <th>승</th>
            <th>패</th>
            <th>무</th>
            <th>승률</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>LG</td>
            <td>76</td>
            <td>48</td>
            <td>28</td>
            <td>0</td>
            <td>0.632</td>
          </tr>
          <tr>
            <td>2</td>
            <td>삼성</td>
            <td>75</td>
            <td>43</td>
            <td>30</td>
            <td>2</td>
            <td>0.589</td>
          </tr>
        </tbody>
      </table>
      <table summary="팀간승패표">
        <thead>
          <tr>
            <th>팀명</th>
            <th>LG(승-패-무)</th>
            <th>삼성(승-패-무)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>LG</td>
            <td>■</td>
            <td>4-4-0</td>
          </tr>
          <tr>
            <td>삼성</td>
            <td>4-4-0</td>
            <td>■</td>
          </tr>
        </tbody>
      </table>
    `;
    const data = parseStandings(mockStandingsHtml, "2024-06-28");
    assert(data.teams.length === 2, "Parsed two teams standings");
    assert(data.teams[0].team === "LG" && data.teams[0].wins === 48, "First place team details correct");
    assert(data.headToHead["LG"]["SAMSUNG"].wins === 4, "Head-to-head records correct");
  } catch (e: any) {
    assert(false, `Standings Parse Exception: ${e.message}`);
  }

  // 4. Playoff cut-off fractional tie break test
  try {
    const mockSimulatedTeams: SimulatedTeam[] = [
      { team: "LG", wins: 80, losses: 64, draws: 0, winRate: 0.556 },
      { team: "SAMSUNG", wins: 80, losses: 64, draws: 0, winRate: 0.556 },
      { team: "KIA", wins: 80, losses: 64, draws: 0, winRate: 0.556 },
      { team: "DOOSAN", wins: 80, losses: 64, draws: 0, winRate: 0.556 },
      { team: "KT", wins: 72, losses: 72, draws: 0, winRate: 0.500 },
      { team: "LOTTE", wins: 72, losses: 72, draws: 0, winRate: 0.500 }, // KT and LOTTE tied for 5th (5-6)
      { team: "SSG", wins: 60, losses: 84, draws: 0, winRate: 0.417 },
      { team: "HANWHA", wins: 60, losses: 84, draws: 0, winRate: 0.417 },
      { team: "NC", wins: 60, losses: 84, draws: 0, winRate: 0.417 },
      { team: "KIWOOM", wins: 50, losses: 94, draws: 0, winRate: 0.347 },
    ];

    const results = computeRankings(mockSimulatedTeams);
    const ktRes = results.find(r => r.team === "KT");
    const lotteRes = results.find(r => r.team === "LOTTE");

    assert(ktRes?.finalRank === 5.5 && lotteRes?.finalRank === 5.5, "KT and LOTTE share average rank of 5.5");
    // Since top 4 have 100% playoff, 5th spot is shared between KT and LOTTE
    assert(ktRes?.playoffShare === 0.5 && lotteRes?.playoffShare === 0.5, "KT and LOTTE share playoff probability equally (0.5 each)");
  } catch (e: any) {
    assert(false, `Ranking tie-break Exception: ${e.message}`);
  }

  // 5. Seeded Simulation reproducibility test
  try {
    const { standings, schedule } = await buildSnapshotByDate("2026-06-28");
    const sim1 = simulateSeason(standings, schedule, 1000, "winRate", 1004);
    const sim2 = simulateSeason(standings, schedule, 1000, "winRate", 1004);
    
    let identical = true;
    for (let i = 0; i < sim1.results.length; i++) {
      if (sim1.results[i].playoffProbability !== sim2.results[i].playoffProbability) {
        identical = false;
        break;
      }
    }
    assert(identical, "Seeded simulations yield identical, reproducible results");
  } catch (e: any) {
    assert(false, `Simulation reproducibility Exception: ${e.message}`);
  }

  console.log(`\n=== TEST SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
