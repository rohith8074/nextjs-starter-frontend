"use client";

import React from "react";
import { Calendar } from "lucide-react";

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
}

export function DateRangePicker({ startDate, endDate, onChange }: DateRangePickerProps) {
  return (
    <div className="flex items-center gap-2 p-1.5 rounded-xl border border-border bg-card shadow-sm w-fit max-w-full overflow-x-auto">
      <div className="flex items-center gap-2 pl-3 pr-2 text-muted-foreground flex-shrink-0">
        <Calendar className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wide">Date Filter</span>
      </div>
      
      <div className="w-[1px] h-6 bg-border flex-shrink-0" />
      
      <div className="flex items-center">
        <input 
          type="date" 
          value={startDate}
          onChange={(e) => onChange(e.target.value, endDate)}
          className="bg-transparent border-none outline-none text-sm font-semibold px-3 py-1 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
        />
        <span className="text-muted-foreground mx-1 text-sm font-bold flex-shrink-0">→</span>
        <input 
          type="date" 
          value={endDate}
          onChange={(e) => onChange(startDate, e.target.value)}
          className="bg-transparent border-none outline-none text-sm font-semibold px-3 py-1 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
        />
      </div>
      
      {/* Quick Select Presets */}
      <div className="w-[1px] h-6 bg-border mx-1 hidden sm:block" />
      <div className="hidden sm:flex items-center gap-1 pr-1">
        <button 
          onClick={() => {
            const today = new Date();
            const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
            onChange(lastWeek.toISOString().split('T')[0], today.toISOString().split('T')[0]);
          }}
          className="text-xs font-semibold px-2 py-1.5 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors whitespace-nowrap"
        >
          Last 7d
        </button>
        <button 
          onClick={() => {
            const today = new Date();
            const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
            onChange(lastMonth.toISOString().split('T')[0], today.toISOString().split('T')[0]);
          }}
          className="text-xs font-semibold px-2 py-1.5 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors whitespace-nowrap"
        >
          30d
        </button>
      </div>
    </div>
  );
}
