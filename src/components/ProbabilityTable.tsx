import React from "react";
import { TeamSimulationResult } from "../lib/simulation/types";
import { TEAM_KOREAN_NAMES } from "../lib/kbo/normalizeTeamName";
import { getProbabilityStatus } from "./ProbabilityCards";

interface ProbabilityTableProps {
  results: TeamSimulationResult[];
  highlightTeam?: string;
  onHighlightTeam?: (team: string) => void;
}

export default function ProbabilityTable({
  results,
  highlightTeam,
  onHighlightTeam,
}: ProbabilityTableProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      {/* Table Header / Title */}
      <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-100 font-display">
            구단별 포스트시즌 진출 확률 (시뮬레이션 전체 요약)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            구단을 클릭하면 하단에서 상세 1위~10위 최종 예측 순위 분포가 강조됩니다.
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
          *동률 확률 균등 분할
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950 text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800">
              <th className="py-4 px-6 text-center w-12">순위</th>
              <th className="py-4 px-4">구단</th>
              <th className="py-4 px-4 text-center">현재 순위</th>
              <th className="py-4 px-4 text-center">현재 전적</th>
              <th className="py-4 px-4 text-center">현재 승률</th>
              <th className="py-4 px-4 text-center bg-slate-900/50">예상 평균 순위</th>
              <th className="py-4 px-4 text-center bg-slate-900/50">예상 평균 승수</th>
              <th className="py-4 px-4">가을야구 진출 확률 및 추이</th>
              <th className="py-4 px-6 text-center w-28">안정성</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {results.map((r, index) => {
              const krName = TEAM_KOREAN_NAMES[r.team] || r.team;
              const status = getProbabilityStatus(r.playoffProbability);
              const isHighlighted = highlightTeam === r.team;

              // Current winrate format e.g. 0.583
              const formattedWinRate = r.currentWins + r.currentLosses > 0
                ? (r.currentWins / (r.currentWins + r.currentLosses)).toFixed(3)
                : "0.000";

              return (
                <tr
                  key={r.team}
                  onClick={() => onHighlightTeam?.(r.team)}
                  className={`group cursor-pointer hover:bg-slate-800/40 transition-colors ${
                    isHighlighted ? "bg-slate-800/60 ring-2 ring-emerald-500/50 ring-inset" : ""
                  }`}
                >
                  {/* Probability Rank */}
                  <td className="py-4 px-6 text-center font-mono font-black text-slate-400 text-sm group-hover:text-slate-200">
                    {index + 1}
                  </td>

                  {/* Team Code and Name */}
                  <td className="py-4 px-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-slate-100 text-base font-display">
                        {krName}
                      </span>
                      <span className="text-xs text-slate-500 font-mono font-medium uppercase group-hover:text-slate-400">
                        {r.team}
                      </span>
                    </div>
                  </td>

                  {/* Current Rank */}
                  <td className="py-4 px-4 text-center font-bold text-slate-300 font-mono text-sm">
                    {r.currentRank}위
                  </td>

                  {/* Current Record */}
                  <td className="py-4 px-4 text-center text-slate-400 font-mono text-xs">
                    {r.currentWins}승 {r.currentDraws}무 {r.currentLosses}패
                  </td>

                  {/* Current Win rate */}
                  <td className="py-4 px-4 text-center text-slate-400 font-mono text-xs">
                    {formattedWinRate}
                  </td>

                  {/* Simulated Average Rank */}
                  <td className="py-4 px-4 text-center font-semibold text-slate-300 bg-slate-950/20 font-mono text-sm">
                    {r.averageFinalRank}위
                  </td>

                  {/* Simulated Average Wins */}
                  <td className="py-4 px-4 text-center font-semibold text-slate-300 bg-slate-950/20 font-mono text-sm">
                    {r.averageFinalWins}승
                  </td>

                  {/* Progress bar visualizer */}
                  <td className="py-4 px-4 min-w-[200px]">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                        <div
                          style={{ width: `${r.playoffProbability}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            r.playoffProbability >= 90
                              ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                              : r.playoffProbability >= 50
                              ? "bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.4)]"
                              : r.playoffProbability >= 10
                              ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]"
                              : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]"
                          }`}
                        />
                      </div>
                      <span className="font-mono font-black text-slate-100 text-sm tracking-tight w-14 text-right">
                        {r.playoffProbability.toFixed(1)}%
                      </span>
                    </div>
                  </td>

                  {/* Status Tag */}
                  <td className="py-4 px-6 text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-black tracking-wide border rounded-full px-2.5 py-1 ${status.badgeClass}`}
                    >
                      {status.icon}
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
