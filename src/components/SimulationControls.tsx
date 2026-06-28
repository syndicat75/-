import React from "react";
import { Play, RotateCw, ShieldCheck, Zap } from "lucide-react";
import { SimulationModel } from "../lib/simulation/types";

interface SimulationControlsProps {
  iterations: number;
  onIterationsChange: (iters: number) => void;
  model: SimulationModel;
  onModelChange: (model: SimulationModel) => void;
  useFixedSeed: boolean;
  onUseFixedSeedChange: (use: boolean) => void;
  onRunSimulation: () => void;
  onRefreshData: () => void;
  isLoading: boolean;
  isSimulating: boolean;
  lastUpdated?: string;
}

export default function SimulationControls({
  iterations,
  onIterationsChange,
  model,
  onModelChange,
  useFixedSeed,
  onUseFixedSeedChange,
  onRunSimulation,
  onRefreshData,
  isLoading,
  isSimulating,
  lastUpdated,
}: SimulationControlsProps) {
  const models = [
    {
      id: "winRate" as SimulationModel,
      name: "승률 기반",
      desc: "현재 팀 승률 및 홈 이점 가산",
    },
    {
      id: "hybrid" as SimulationModel,
      name: "하이브리드",
      desc: "승률(60%) + 상대전적(25%) + 최근10경기(15%) 복합",
    },
    {
      id: "basic" as SimulationModel,
      name: "동등 확률",
      desc: "양 팀 50:50 중립 경기 확률 반영",
    },
  ];

  const itersOptions = [10000, 50000, 100000];

  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "N/A";

  return (
    <div className="flex flex-col gap-6 bg-slate-900 border border-slate-800 rounded-2xl p-6">
      {/* 1. Model selection */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-slate-400 font-display flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-400" />
          승리확률 예측 모델
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {models.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={isLoading || isSimulating}
              onClick={() => onModelChange(m.id)}
              className={`flex flex-col text-left p-4 rounded-xl border transition-all ${
                model === m.id
                  ? "bg-emerald-500/10 border-emerald-500 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400"
              }`}
            >
              <span className="font-bold text-sm text-slate-100">{m.name}</span>
              <span className="text-xs mt-1 leading-relaxed">{m.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Iteration limit and Seed setting */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Iteration limits */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-slate-400 font-display">
            시뮬레이션 반복 횟수 (Monte Carlo)
          </label>
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            {itersOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={isLoading || isSimulating}
                onClick={() => onIterationsChange(opt)}
                className={`flex-1 py-2 text-xs font-bold font-mono rounded-lg transition-all ${
                  iterations === opt
                    ? "bg-slate-800 text-slate-100 shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {opt.toLocaleString()}회
              </button>
            ))}
          </div>
        </div>

        {/* Seed reproduction settings */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-slate-400 font-display">
            결과 재현성 및 난수 관리
          </label>
          <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800 h-11">
            <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              동일 시드 고정 (재현 가능)
            </span>
            <button
              type="button"
              disabled={isLoading || isSimulating}
              onClick={() => onUseFixedSeedChange(!useFixedSeed)}
              className={`w-10 h-6 flex items-center rounded-full p-1 transition-all ${
                useFixedSeed ? "bg-emerald-500" : "bg-slate-800"
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                  useFixedSeed ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Operational Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-4 pt-2 border-t border-slate-800/60">
        <button
          type="button"
          disabled={isLoading || isSimulating}
          onClick={onRunSimulation}
          className="w-full sm:flex-1 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] disabled:opacity-50 disabled:scale-100 text-slate-950 font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-500/20 font-display"
        >
          <Play className="w-5 h-5 fill-slate-950" />
          {isSimulating ? "확률 분석 시뮬레이션 중..." : "진출 확률 계산 실행"}
        </button>

        <button
          type="button"
          disabled={isLoading || isSimulating}
          onClick={onRefreshData}
          className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 disabled:opacity-50 active:scale-95 text-slate-200 font-bold p-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-700"
          title="공식 KBO 데이터 강제 갱신"
        >
          <RotateCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
          <span className="sm:hidden">KBO 데이터 새로고침</span>
        </button>

        <div className="text-center sm:text-right text-xs text-slate-500 font-mono mt-1 sm:mt-0 sm:ml-auto">
          마지막 데이터 수집: <span className="text-slate-400">{formattedTime}</span>
        </div>
      </div>
    </div>
  );
}
