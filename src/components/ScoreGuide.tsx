'use client';

import React from 'react';

export default function ScoreGuide() {
  return (
    <section className="app-card p-4 sm:p-5 mb-4" aria-label="เกณฑ์คะแนนการคัดกรอง">
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <svg className="w-4 h-4 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        เกณฑ์การแปรผลคะแนน
      </h3>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-emerald-800">0–1 คะแนน</span>
          </div>
          <p className="text-[11px] font-semibold text-emerald-700">ปกติ</p>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-xs font-bold text-amber-800">2–3 คะแนน</span>
          </div>
          <p className="text-[11px] font-semibold text-amber-700">เฝ้าระวัง</p>
        </div>

        <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span className="text-xs font-bold text-rose-800">≥ 4 คะแนน</span>
          </div>
          <p className="text-[11px] font-semibold text-rose-700">ส่งพบแพทย์</p>
        </div>
      </div>
    </section>
  );
}
