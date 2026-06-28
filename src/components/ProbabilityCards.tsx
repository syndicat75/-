import React from "react";
import { TeamSimulationResult } from "../lib/simulation/types";
import { TEAM_KOREAN_NAMES } from "../lib/kbo/normalizeTeamName";
import { ShieldCheck, TrendingUp, AlertTriangle, AlertCircle } from "lucide-react";

interface ProbabilityCardsProps {
  results: TeamSimulationResult[];
}

export function getProbabilityStatus(prob: number) {
  if (prob >= 90) {
    return {
      label: "안정권",
      colorClass: "border-emerald-500 bg-emerald-500/5 text-emerald-400",
      badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
    };
  }
  if (prob >= 50) {
    return {
      label: "경쟁권",
      colorClass: "border-sky-500 bg-sky-500/5 text-sky-400",
      badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/20",
      icon: <TrendingUp className="w-4 h-4 text-sky-400" />,
    };
  }
  if (prob >= 10) {
    return {
      label: "추격권",
      colorClass: "border-amber-500 bg-amber-500/5 text-amber-400",
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/20",
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
    };
  }
  return {
    label: "어려움",
    colorClass: "border-rose-500 bg-rose-500/5 text-rose-400",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/20",
    icon: <AlertCircle className="w-4 h-4 text-rose-400" />,
  };
}

export default function ProbabilityCards({ results }: ProbabilityCardsProps) {
  // Only highlight the top 5 playoff contenders first, or order them by probability
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {results.slice(0, 5).map((r, index) => {
        const status = getProbabilityStatus(r.playoffProbability);
        const krName = TEAM_KOREAN_NAMES[r.team] || r.team;

        return (
          <div
            key={r.team}
            className={`relative flex flex-col justify-between border rounded-2xl p-5 shadow-sm transition-all hover:scale-[1.01] hover:shadow-md ${status.colorClass}`}
          >
            {/* Top Indicator */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase font-mono tracking-widest text-slate-400">
                PROB RANK #{index + 1}
              </span>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-bold border flex items-center gap-1 ${status.badgeClass}`}
              >
                {status.icon}
                {status.label}
              </span>
            </div>

            {/* Team details */}
            <div className="my-2">
              <h3 className="text-2xl font-black text-slate-100 tracking-tight flex items-baseline gap-1.5 font-display">
                {krName}
                <span className="text-xs text-slate-500 font-mono uppercase">
                  {r.team}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                현재 {r.currentRank}위 • {r.currentWins}승 {r.currentDraws}무 {r.currentLosses}패
              </p>
            </div>

            {/* Simulated Probabilities */}
            <div className="mt-4 pt-3 border-t border-slate-800/40 flex flex-col gap-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-400">가을야구 확률</span>
                <span className="text-3xl font-black font-mono tracking-tight text-slate-100">
                  {r.playoffProbability}%
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono mt-1">
                <span>평균 승수: {r.averageFinalWins}승</span>
                <span>평균 순위: {r.averageFinalRank}위</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
