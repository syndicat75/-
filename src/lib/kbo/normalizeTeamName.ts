export type TeamCode =
  | "LG"
  | "SAMSUNG"
  | "KT"
  | "KIA"
  | "DOOSAN"
  | "HANWHA"
  | "NC"
  | "LOTTE"
  | "SSG"
  | "KIWOOM";

export const TEAM_CODES: TeamCode[] = [
  "LG",
  "SAMSUNG",
  "KT",
  "KIA",
  "DOOSAN",
  "HANWHA",
  "NC",
  "LOTTE",
  "SSG",
  "KIWOOM",
];

export const TEAM_KOREAN_NAMES: Record<TeamCode, string> = {
  LG: "LG",
  SAMSUNG: "삼성",
  KT: "KT",
  KIA: "KIA",
  DOOSAN: "두산",
  HANWHA: "한화",
  NC: "NC",
  LOTTE: "롯데",
  SSG: "SSG",
  KIWOOM: "키움",
};

export function normalizeTeamName(raw: string): TeamCode {
  const clean = raw.trim().toUpperCase();

  if (clean.includes("LG") || clean.includes("엘지")) return "LG";
  if (clean.includes("SAMSUNG") || clean.includes("삼성")) return "SAMSUNG";
  if (clean.includes("KT") || clean.includes("케이티") || clean === "K") return "KT"; // sometimes abbreviated as K in some contexts or KT
  if (clean.includes("KIA") || clean.includes("기아") || clean === "HT" || clean === "해태") return "KIA"; // HT for KIA Tigers historically or in some English KBO data
  if (clean.includes("DOOSAN") || clean.includes("두산") || clean === "OB") return "DOOSAN";
  if (clean.includes("HANWHA") || clean.includes("한화") || clean === "빙그레") return "HANWHA";
  if (clean.includes("NC") || clean.includes("엔씨")) return "NC";
  if (clean.includes("LOTTE") || clean.includes("롯데")) return "LOTTE";
  if (clean.includes("SSG") || clean.includes("슥") || clean.includes("SK") || clean.includes("에스케이")) return "SSG";
  if (clean.includes("KIWOOM") || clean.includes("키움") || clean.includes("NEXEN") || clean.includes("넥센") || clean.includes("우리") || clean.includes("히어로즈") || clean === "WO") return "KIWOOM"; // WO for Heroes in some schedules

  // Fallback check by characters
  if (clean.includes("두")) return "DOOSAN";
  if (clean.includes("삼")) return "SAMSUNG";
  if (clean.includes("한")) return "HANWHA";
  if (clean.includes("롯")) return "LOTTE";
  if (clean.includes("키")) return "KIWOOM";
  if (clean.includes("기")) return "KIA";

  // Try to find if any key matches
  for (const code of TEAM_CODES) {
    if (clean.includes(code)) return code;
  }

  throw new Error(`Unknown team name: ${raw}`);
}
