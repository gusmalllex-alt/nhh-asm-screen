'use client';

import React from 'react';
import { screeningItems, type ScreeningItem } from '@/data/screeningData';

interface SymptomChecklistProps {
  selectedIds: string[];
  onToggle: (id: string) => void;
}

const GROUP_META: Record<
  'green' | 'yellow' | 'red',
  {
    title: string;
    subtitle: string;
    dotClass: string;
    badgeClass: string;
    headerBg: string;
    checkedBorder: string;
    checkedBg: string;
    checkColor: string;
  }
> = {
  green: {
    title: 'กลุ่มเขียว — มีลักษณะติดเชื้อ',
    subtitle: 'อาการติดเชื้อเบื้องต้น',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    headerBg: 'bg-emerald-50/80 border-emerald-200/70',
    checkedBorder: 'border-emerald-500',
    checkedBg: 'bg-emerald-50/70',
    checkColor: 'bg-emerald-600 border-emerald-600',
  },
  yellow: {
    title: 'กลุ่มเหลือง — อาการรุนแรงปานกลาง',
    subtitle: 'อาการเฝ้าระวัง / ปัจจัยเสี่ยง',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-100 text-amber-800',
    headerBg: 'bg-amber-50/80 border-amber-200/70',
    checkedBorder: 'border-amber-500',
    checkedBg: 'bg-amber-50/70',
    checkColor: 'bg-amber-500 border-amber-500',
  },
  red: {
    title: 'กลุ่มแดง — อาการรุนแรงมาก',
    subtitle: 'สัญญาณอันตรายฉุกเฉิน',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-100 text-rose-800',
    headerBg: 'bg-rose-50/80 border-rose-200/70',
    checkedBorder: 'border-rose-500',
    checkedBg: 'bg-rose-50/70',
    checkColor: 'bg-rose-600 border-rose-600',
  },
};

export default function SymptomChecklist({
  selectedIds,
  onToggle,
}: SymptomChecklistProps) {
  const groups: Array<'green' | 'yellow' | 'red'> = ['green', 'yellow', 'red'];

  const renderItem = (item: ScreeningItem) => {
    const isChecked = selectedIds.includes(item.id);
    const meta = GROUP_META[item.group];

    return (
      <div
        key={item.id}
        role="checkbox"
        aria-checked={isChecked}
        tabIndex={0}
        onClick={() => onToggle(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle(item.id);
          }
        }}
        className={`flex items-center gap-3.5 min-h-[56px] p-3.5 sm:p-4 rounded-2xl border-2 cursor-pointer select-none active:scale-[0.985] transition-all duration-150 ${
          isChecked
            ? `${meta.checkedBorder} ${meta.checkedBg} shadow-sm`
            : 'border-slate-200/80 bg-white hover:border-slate-300'
        }`}
      >
        <div
          className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${
            isChecked ? `${meta.checkColor} scale-105` : 'bg-slate-50 border-slate-300'
          }`}
        >
          {isChecked && (
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        <span className={`text-[15px] sm:text-base leading-snug ${isChecked ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
          {item.label}
        </span>
      </div>
    );
  };

  return (
    <section className="app-card p-4 sm:p-6 mb-4" aria-labelledby="symptom-heading">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-sky-100 text-sky-700 text-xs font-bold">
            2
          </span>
          <h2 id="symptom-heading" className="text-base sm:text-lg font-bold text-slate-900">
            แบบประเมินอาการ
          </h2>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
          เลือกแล้ว {selectedIds.length} ข้อ
        </span>
      </div>
      <p className="text-xs sm:text-sm text-slate-500 mb-4">
        แตะเลือกอาการหรือภาวะที่พบจริง ระบบจะคำนวณคะแนนอัตโนมัติ
      </p>

      <div className="space-y-4">
        {groups.map((group) => {
          const items = screeningItems.filter((i) => i.group === group);
          const meta = GROUP_META[group];
          const groupSelectedCount = items.filter((i) => selectedIds.includes(i.id)).length;

          return (
            <div key={group} className="space-y-2">
              <div className={`flex items-center justify-between px-3 py-2 rounded-xl border ${meta.headerBg}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`} />
                  <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                    {meta.title}
                  </span>
                </div>
                {groupSelectedCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${meta.badgeClass}`}>
                    {groupSelectedCount}/{items.length}
                  </span>
                )}
              </div>
              <div className="space-y-2">{items.map(renderItem)}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
