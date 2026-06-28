import React from "react";
import { TeamSimulationResult } from "../lib/simulation/types";
import { TEAM_KOREAN_NAMES } from "../lib/kbo/normalizeTeamName";

interface RankDistributionProps {
  results: TeamSimulationResult[];
  highlightTeam?: string;
  onHighlightTeam?: (team: string) => void;
}

export default function RankDistribution({
  results,
  highlightTeam,
  onHighlightTeam,
}: RankDistributionProps) {
  const ranks = Array.from({ length: 10 }, (_, i) => i + 1);

  // Helper to get heatmap color intensity based on percentage
  const getCellBg = (percentage: number) => {
    if (percentage === 0) return "transparent";
    // Color: emerald green or blue based on magnitude
    const alpha = Math.min(percentage / 100, 1.0);
    return `rgba(16, 185, 129, ${alpha})`; // emerald
  };

  const getTextColor = (percentage: number) => {
    if (percentage > 40) return "text-slate-950 font-black";
    if (percentage > 10) return "text-slate-100 font-bold";
    if (percentage > 0) return "text-slate-400 font-medium";
    return "text-slate-700 font-normal";
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-800">
        <h3 className="text-lg font-bold text-slate-100 font-display">
          최종 순위 분포도 확률 분석 (Heatmap Matrix)
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          가로 행은 해당 구단이 최종 1위부터 10위까지 기록할 확률 분포를 나타냅니다. (숫자가 클수록 높은 빈도)
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-slate-950 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono border-b border-slate-800">
              <th className="py-4 px-4 text-left w-24">구단 / 순위</th>
              {ranks.map((r) => (
                <th key={r} className="py-4 px-2 text-center font-black">
                  {r}위
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40">
            {results.map((r) => {
              const krName = TEAM_KOREAN_NAMES[r.team] || r.team;
              const isHighlighted = highlightTeam === r.team;
              const hasHighlightSelected = !!highlightTeam;

              return (
                <tr
                  key={r.team}
                  onClick={() => onHighlightTeam?.(r.team)}
                  className={`group cursor-pointer transition-all ${
                    isHighlighted
                      ? "bg-emerald-500/5 ring-1 ring-emerald-500/20"
                      : hasHighlightSelected
                      ? "opacity-40 hover:opacity-100"
                      : "hover:bg-slate-800/30"
                  }`}
                >
                  {/* Team Name and Code */}
                  <td className="py-3 px-4 text-left font-bold border-r border-slate-800 bg-slate-950/20 font-display">
                    <div className="flex flex-col">
                      <span className="text-slate-200 text-sm">{krName}</span>
                      <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">
                        {r.team}
                      </span>
                    </div>
                  </td>

                  {/* Distribution values (1st to 10th) */}
                  {ranks.map((rank) => {
                    const prob = r.rankDistribution[rank] || 0;
                    const isPlayoffRank = rank <= 5;
                    const bgStyle = getCellBg(prob);
                    const textClass = getTextColor(prob);

                    return (
                      <td
                        key={rank}
                        style={{
                          backgroundColor: bgStyle,
                        }}
                        className={`py-3 px-2 text-xs font-mono border-r border-slate-800/40 transition-all ${textClass} ${
                          isPlayoffRank ? "border-b border-b-emerald-500/5" : ""
                        }`}
                        title={`${krName} ${rank}위 확률: ${prob}%`}
                      >
                        {prob > 0 ? `${prob.toFixed(1)}%` : "-"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Heatmap Legend */}
      <div className="px-6 py-4 bg-slate-950/40 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span>확률 분포 밀도:</span>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-500">낮음 (-)</span>
            <div className="w-12 h-4 rounded border border-slate-800 bg-emerald-500/5" />
            <div className="w-12 h-4 rounded border border-slate-800 bg-emerald-500/25" />
            <div className="w-12 h-4 rounded border border-slate-800 bg-emerald-500/50" />
            <div className="w-12 h-4 rounded border border-slate-800 bg-emerald-500/90" />
            <span className="text-[10px] text-slate-500">높음 (100%)</span>
          </div>
        </div>
        <div className="font-mono text-[10px] text-emerald-400/80">
          * 초록색 영역이 조밀하게 뭉칠수록 최종 예측 순위의 편차가 좁고 확실함을 의미합니다.
        </div>
      </div>
    </div>
  );
}
