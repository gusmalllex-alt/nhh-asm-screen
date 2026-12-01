'use client';

import React from 'react';
import { screeningItems, type ScreeningResult } from '@/data/screeningData';
import { formatThaiDateLong } from '@/utils/dateUtils';

interface ResultModalProps {
  result: ScreeningResult | null;
  isOpen: boolean;
  onClose: () => void;
  onNewScreening: () => void;
}

export default function ResultModal({
  result,
  isOpen,
  onClose,
  onNewScreening,
}: ResultModalProps) {
  if (!isOpen || !result) return null;

  const colorConfig = {
    green: {
      bgLight: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      pulseClass: 'pulse-green',
      emoji: '✅',
      gradient: 'from-emerald-500 to-teal-600',
    },
    yellow: {
      bgLight: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      pulseClass: 'pulse-yellow',
      emoji: '⚠️',
      gradient: 'from-amber-400 to-orange-500',
    },
    red: {
      bgLight: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-200',
      pulseClass: 'pulse-red',
      emoji: '🚨',
      gradient: 'from-rose-500 to-red-600',
    },
  };

  const config = colorConfig[result.level];
  const selectedItemDetails = screeningItems.filter((item) =>
    result.selectedItems.includes(item.id)
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-scale-in" />

      <div
        className="relative w-full max-w-lg mx-auto bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Color Hero Header */}
        <div className={`bg-gradient-to-br ${config.gradient} px-5 pt-3 pb-6 sm:p-7 text-center relative shrink-0`}>
          {/* Mobile drag handle */}
          <div className="w-10 h-1 bg-white/40 rounded-full mx-auto mb-4 sm:hidden" />

          <div
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm mb-3"
            style={{ animation: `${config.pulseClass} 2s ease-in-out infinite` }}
          >
            <div className="w-14 h-14 rounded-full bg-white/95 flex items-center justify-center shadow-sm">
              <span className="text-3xl">{config.emoji}</span>
            </div>
          </div>

          <h2 id="result-modal-title" className="text-2xl sm:text-3xl font-bold text-white mb-1">
            คะแนน: {result.score}
          </h2>
          <p className="text-white/95 text-sm sm:text-base font-semibold">
            {result.levelLabel}
          </p>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* Patient Summary Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-1.5 font-semibold">
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>
                {result.firstName} {result.lastName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{formatThaiDateLong(result.assessDate)}</span>
            </div>
          </div>

          {/* Sync Status */}
          {result.syncStatus && (
            <div
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold border ${
                result.syncStatus === 'synced'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : result.syncStatus === 'pending'
                    ? 'bg-sky-50 text-sky-700 border-sky-200 animate-pulse'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  result.syncStatus === 'synced'
                    ? 'bg-emerald-500'
                    : result.syncStatus === 'pending'
                      ? 'bg-sky-500'
                      : 'bg-rose-500'
                }`}
              />
              <span>
                {result.syncStatus === 'synced'
                  ? 'ส่งข้อมูลเข้าระบบโรงพยาบาลสำเร็จแล้ว'
                  : result.syncStatus === 'pending'
                    ? 'กำลังส่งข้อมูลเข้าระบบ...'
                    : 'ส่งข้อมูลไม่สำเร็จ (บันทึกไว้ในเครื่องแล้ว)'}
              </span>
            </div>
          )}

          {/* Recommendation */}
          <div className={`${config.bgLight} ${config.border} border rounded-2xl p-4`}>
            <h3 className={`text-xs sm:text-sm font-bold ${config.text} mb-1.5 flex items-center gap-1.5`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              คำแนะนำในการดูแล
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{result.recommendation}</p>
          </div>

          {/* Selected Symptoms */}
          {selectedItemDetails.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                อาการที่พบ ({selectedItemDetails.length} ข้อ)
              </h3>
              <div className="space-y-1.5 bg-slate-50 rounded-2xl p-3 border border-slate-100">
                {selectedItemDetails.map((item) => {
                  const dotColor =
                    item.group === 'green'
                      ? 'bg-emerald-500'
                      : item.group === 'yellow'
                        ? 'bg-amber-400'
                        : 'bg-rose-500';
                  return (
                    <div key={item.id} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                      <span className={`w-2 h-2 rounded-full ${dotColor} mt-1.5 shrink-0`} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Buttons */}
        <div className="p-4 pb-safe bg-white border-t border-slate-100 flex gap-2.5 shrink-0">
          <button type="button" className="btn-primary flex-1" onClick={onNewScreening}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            คัดกรองรายต่อไป
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
