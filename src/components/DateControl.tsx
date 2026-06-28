import React from "react";
import { Calendar } from "lucide-react";

interface DateControlProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  maxDate: string;
  isLoading: boolean;
}

export default function DateControl({
  selectedDate,
  onDateChange,
  maxDate,
  isLoading,
}: DateControlProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-slate-400 flex items-center gap-1.5 font-display">
        <Calendar className="w-4 h-4 text-emerald-400" />
        분석 기준일 선택
      </label>
      <div className="relative">
        <input
          type="date"
          value={selectedDate}
          max={maxDate}
          disabled={isLoading}
          onChange={(e) => onDateChange(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-mono"
        />
      </div>
      <p className="text-xs text-slate-400">
        * 과거 날짜 선택 시 경기 결과를 누적하여 순위표가 자동 재구성됩니다.
      </p>
    </div>
  );
}
