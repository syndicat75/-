import React from "react";
import { Game, StandingsData, ScheduleData } from "../lib/simulation/types";
import { AlertTriangle, Info, CheckCircle } from "lucide-react";
import { TEAM_CODES } from "../lib/kbo/normalizeTeamName";

interface DataQualityNoticeProps {
  standings: StandingsData;
  schedule: ScheduleData;
}

export default function DataQualityNotice({ standings, schedule }: DataQualityNoticeProps) {
  // Check if each team has exactly 144 games in total (current + scheduled)
  const anomalies: { team: string; gamesShort: number }[] = [];
  const unresolvedCount = schedule.unresolvedGames.length;

  for (const code of TEAM_CODES) {
    const current = standings.teams.find((t) => t.team === code)?.games || 0;
    const remaining = schedule.games.filter((g) => g.away === code || g.home === code).length;
    const total = current + remaining;

    if (total < 144) {
      anomalies.push({
        team: code,
        gamesShort: 144 - total,
      });
    }
  }

  const isComplete = anomalies.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Main Warning if there are unresolved postponed games */}
      {unresolvedCount > 0 && (
        <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold block text-sm mb-1 text-amber-200">
              우천 취소 미편성 경기 보정 알림
            </span>
            KBO 공식 일정에 아직 재편성되지 않은 우천취소 경기(<span className="font-bold font-mono text-amber-200">{unresolvedCount}경기</span>)가 존재합니다. 
            시뮬레이션의 수학적 완결성을 위해, 해당 미편성 경기들은 구단별 총 144경기 조건과 팀간 상대전적 16경기 한도 조정을 감안하여 <span className="font-bold text-amber-200">중립 승률 기반의 가상 경기(Synthetic Match)</span>로 보정하여 시뮬레이션에 자동 산입되었습니다.
          </div>
        </div>
      )}

      {/* 2. Secondary Data Quality Status */}
      <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl p-4">
        {isComplete ? (
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
        ) : (
          <Info className="w-5 h-5 text-sky-400 shrink-0" />
        )}
        <div className="text-xs leading-relaxed text-slate-300 flex-1">
          {isComplete ? (
            <span>
              <strong className="text-slate-100">데이터 무결성 검증 완료</strong>: 모든 구단의 경기 수가 정확히 144경기 리그 표준 규격과 일치합니다.
            </span>
          ) : (
            <span>
              <strong className="text-slate-100">경기 수 검증</strong>: 일부 구단의 정규 일정 합계가 144경기에 미달하여 (<strong className="text-sky-300 font-mono">{anomalies.map(a => `${a.team}(-${a.gamesShort})`).join(", ")}</strong>) 몬테카를로 시뮬레이션 시 상대전적 제한조건을 맞춰주는 가상 매칭이 자동 적용되었습니다.
            </span>
          )}
          <span className="text-slate-500 block mt-1">
            * KBO 2024시즌 실제 경기 일정 및 공식 파서 데이터를 활용하여 오차 범위를 극소화하였습니다.
          </span>
        </div>
      </div>
    </div>
  );
}
