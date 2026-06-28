import React, { useState, useEffect, useCallback } from "react";
import {
  Trophy,
  Activity,
  AlertCircle,
  HelpCircle,
  Calendar,
  Layers,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import DateControl from "./components/DateControl";
import SimulationControls from "./components/SimulationControls";
import ProbabilityCards from "./components/ProbabilityCards";
import ProbabilityTable from "./components/ProbabilityTable";
import RankDistribution from "./components/RankDistribution";
import DataQualityNotice from "./components/DataQualityNotice";
import { StandingsData, ScheduleData, SimulationResponse, SimulationModel } from "./lib/simulation/types";

export default function App() {
  const TODAY_DATE = "2026-06-27"; // Based on context local time (2026-06-27)

  // Configuration States
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_DATE);
  const [iterations, setIterations] = useState<number>(50000);
  const [model, setModel] = useState<SimulationModel>("winRate");
  const [useFixedSeed, setUseFixedSeed] = useState<boolean>(true);
  const [highlightTeam, setHighlightTeam] = useState<string>("");

  // Data States
  const [standings, setStandings] = useState<StandingsData | null>(null);
  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);

  // Status States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Fetch data snapshot & run simulation in a single go for speed and consistency
  const fetchDataAndSimulate = useCallback(async (dateToFetch: string, force: boolean = false) => {
    setIsLoading(true);
    setError(null);
    try {
      // Step A: Fetch Standings & Schedule snapshot from backend
      const standingsRes = await fetch(`/api/kbo/standings?date=${dateToFetch}&force=${force}`);
      if (!standingsRes.ok) throw new Error("KBO 순위 데이터를 불러오는 데 실패했습니다.");
      const standingsData: StandingsData = await standingsRes.json();

      const scheduleRes = await fetch(`/api/kbo/schedule?from=${dateToFetch}&force=${force}`);
      if (!scheduleRes.ok) throw new Error("KBO 일정 데이터를 불러오는 데 실패했습니다.");
      const scheduleData: ScheduleData = await scheduleRes.json();

      setStandings(standingsData);
      setSchedule(scheduleData);

      // Step B: Automatically run simulation based on current configuration
      setIsSimulating(true);
      const seedParam = useFixedSeed ? "&seed=42" : "";
      const simRes = await fetch(
        `/api/simulate?date=${dateToFetch}&iterations=${iterations}&model=${model}${seedParam}&force=${force}`
      );
      if (!simRes.ok) throw new Error("시뮬레이션 연산 중 오류가 발생했습니다.");
      const simData: SimulationResponse = await simRes.json();
      setSimulation(simData);
    } catch (err: any) {
      console.error(err);
      setError(
        err.message || "공식 KBO 데이터 수집에 실패했습니다. 잠시 후 다시 시도하거나 오프라인 모의 데이터를 사용하세요."
      );
    } finally {
      setIsLoading(false);
      setIsSimulating(false);
    }
  }, [iterations, model, useFixedSeed]);

  // Trigger on initial mount and date configuration change
  useEffect(() => {
    fetchDataAndSimulate(selectedDate, false);
  }, [selectedDate, fetchDataAndSimulate]);

  // Trigger manual simulation rerun (e.g. model or iterations changes)
  const handleRunSimulationOnly = async () => {
    if (!selectedDate) return;
    setIsSimulating(true);
    setError(null);
    try {
      const seedParam = useFixedSeed ? "&seed=42" : "";
      const simRes = await fetch(
        `/api/simulate?date=${selectedDate}&iterations=${iterations}&model=${model}${seedParam}`
      );
      if (!simRes.ok) throw new Error("시뮬레이션 연산 중 오류가 발생했습니다.");
      const simData: SimulationResponse = await simRes.json();
      setSimulation(simData);
    } catch (err: any) {
      console.error(err);
      setError("시뮬레이션 재생성에 실패했습니다. 파라미터를 다시 확인하세요.");
    } finally {
      setIsSimulating(false);
    }
  };

  const handleRefreshAll = () => {
    fetchDataAndSimulate(selectedDate, true);
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 selection:bg-emerald-500 selection:text-slate-900 pb-16 font-sans">
      
      {/* HEADER BAR */}
      <header className="border-b border-slate-800 bg-[#0f1424]/90 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-emerald-500 to-teal-400 p-2.5 rounded-xl shadow-lg shadow-emerald-500/10">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight font-display flex items-center gap-1.5 text-white">
                KBO 가을야구 진출 확률 계산기
              </h1>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider font-mono">
                MONTE CARLO PROBABILITY STAGE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full font-mono text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            LIVE SIMULATION ONLINE
          </div>
        </div>
      </header>

      {/* CORE BODY CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 flex flex-col gap-8">
        
        {/* Welcome Section */}
        <div className="flex flex-col gap-1">
          <div className="text-xs font-bold text-emerald-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-400" />
            Monte Carlo Season Projection
          </div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white font-display">
            통계 기반 가을야구 진출 예측
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
            공식 KBO 순위/일정 데이터를 기준으로 잔여 경기 예측을 <strong>최대 100,000회</strong> 반복 시뮬레이션하여 각 구단의 최종 정규시즌 5위 이내 진입(포스트시즌) 확률을 도출합니다.
          </p>
        </div>

        {/* TOP INTERACTIVE CONTROL PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left: Date Selection */}
          <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-6 h-full flex flex-col justify-between min-h-[190px]">
            <DateControl
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              maxDate={TODAY_DATE}
              isLoading={isLoading}
            />
          </div>

          {/* Right: Simulation Parameters */}
          <div className="lg:col-span-3">
            <SimulationControls
              iterations={iterations}
              onIterationsChange={setIterations}
              model={model}
              onModelChange={setModel}
              useFixedSeed={useFixedSeed}
              onUseFixedSeedChange={setUseFixedSeed}
              onRunSimulation={handleRunSimulationOnly}
              onRefreshData={handleRefreshAll}
              isLoading={isLoading}
              isSimulating={isSimulating}
              lastUpdated={standings?.lastUpdated}
            />
          </div>
        </div>

        {/* ERROR MESSAGE DISPLAY */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl p-5 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 mt-0.5 text-rose-400 shrink-0" />
            <div>
              <h4 className="font-bold text-sm text-rose-200">데이터 처리 실패 알림</h4>
              <p className="text-xs mt-1 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* LOADING OVERLAY OR RESULTS DASHBOARD */}
        {(isLoading || isSimulating) && !simulation ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-16 flex flex-col items-center justify-center gap-4 text-center">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-emerald-500 animate-spin" />
            </div>
            <div>
              <h4 className="font-bold text-slate-200 font-display text-lg">KBO 실시간 전력 분석 데이터 연산 중</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed font-mono">
                {iterations.toLocaleString()}회차 정규 구도 분해, 팀간 16차 교차 한도 보정, 무승부 승률 보정 적용 루프 구동...
              </p>
            </div>
          </div>
        ) : (
          simulation && standings && schedule && (
            <div className="flex flex-col gap-8">
              
              {/* SECTION: TOP 5 PREVIEW CARDS */}
              <div className="flex flex-col gap-3">
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  포스트시즌 가상 경쟁권 TOP 5
                </h3>
                <ProbabilityCards results={simulation.results} />
              </div>

              {/* DATA QUALITY VALIDATION NOTICES */}
              <DataQualityNotice standings={standings} schedule={schedule} />

              {/* SECTION: DETAILED SUMMARY TABLE */}
              <div className="grid grid-cols-1 gap-8">
                <ProbabilityTable
                  results={simulation.results}
                  highlightTeam={highlightTeam}
                  onHighlightTeam={setHighlightTeam}
                />
              </div>

              {/* SECTION: DETAILED Rank HEATMAP */}
              <div className="grid grid-cols-1 gap-8">
                <RankDistribution
                  results={simulation.results}
                  highlightTeam={highlightTeam}
                  onHighlightTeam={setHighlightTeam}
                />
              </div>
            </div>
          )
        )}

        {/* FOOTER NOTICES AND FORMULAS */}
        <footer className="border-t border-slate-800/60 pt-8 mt-4 text-center max-w-3xl mx-auto flex flex-col gap-4">
          <div className="text-[11px] text-slate-500 leading-relaxed font-mono">
            <strong>승률 계산 방식:</strong> 승률 = 승 / (승 + 패) • 무승부는 KBO 정규 규정에 의거하여 분모에서 완전 제외됩니다. 
            <br />
            <strong>동률 처리 가이드:</strong> 정규시즌 종료 시점 공동 5위 등 순위 타이(Tie) 발생 시, 공동 5위 팀의 숫자에 비례하여 잔여 진출 자리를 분할(Fractional Playoff count) 배분함으로써 통계적 무결성을 보존합니다.
          </div>
          <div className="text-[11px] text-slate-400 bg-slate-900/40 p-4 border border-slate-800/40 rounded-xl leading-relaxed">
            ⚠️ <strong>시뮬레이션 주의 문구:</strong> 본 가을야구 진출 확률은 공식 KBO 순위 및 일정 데이터를 활용하여 몬테카를로 통계 시뮬레이션 모델로 연산된 예측치입니다. 실제 경기 결과, 현장 우천 취소 취합 지연, 핵심 선수 부상 및 엔트리 교체, 감독의 구단 운영 변수에 따라 실제 포스트시즌 진출 확률은 달라질 수 있습니다.
          </div>
        </footer>
      </main>
    </div>
  );
}
