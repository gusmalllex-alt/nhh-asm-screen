'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import PatientInfoForm, { SUB_DISTRICT_OPTIONS } from '@/components/PatientInfoForm';
import SymptomChecklist from '@/components/SymptomChecklist';
import ScoreGuide from '@/components/ScoreGuide';
import ResultModal from '@/components/ResultModal';
import {
  calculateScreening,
  clearAllHistory,
  deleteScreeningResult,
  getScreeningHistory,
  saveScreeningResult,
  updateSyncStatus,
  type ScreeningResult,
} from '@/data/screeningData';
import { getGoogleSheetUrl, sendToGoogleSheet } from '@/utils/googleSheets';
import { formatThaiDateLong } from '@/utils/dateUtils';
import {
  generateSecureId,
  isValidIsoDate,
  sanitizePhoneNumber,
  sanitizeTextInput,
} from '@/utils/security';

function getTodayDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function HomePage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [assessDate, setAssessDate] = useState(getTodayDate());
  const [addressNo, setAddressNo] = useState('');
  const [addressMoo, setAddressMoo] = useState('');
  const [subDistrict, setSubDistrict] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ScreeningResult[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setHistory(getScreeningHistory());
  }, []);

  const refreshHistory = () => {
    setHistory(getScreeningHistory());
  };

  const handleToggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    const cleanFirst = sanitizeTextInput(firstName, 80);
    const cleanLast = sanitizeTextInput(lastName, 80);
    const cleanAddressNo = sanitizeTextInput(addressNo, 30);
    const cleanAddressMoo = sanitizeTextInput(addressMoo, 10);
    const cleanPhone = sanitizePhoneNumber(phoneNumber);
    const validSubDistrict = (SUB_DISTRICT_OPTIONS as readonly string[]).includes(subDistrict)
      ? subDistrict
      : '';

    if (!cleanFirst || !cleanLast) {
      setError('กรุณากรอกชื่อและนามสกุลให้ครบถ้วน');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!assessDate || !isValidIsoDate(assessDate)) {
      setError('กรุณาเลือกวันที่ประเมินให้ถูกต้อง');
      return;
    }
    if (cleanPhone && cleanPhone.length < 9) {
      setError('กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก หรือเว้นว่างไว้');
      return;
    }

    setError('');

    const screening = calculateScreening(selectedIds);
    const sheetUrl = getGoogleSheetUrl();

    const newResult: ScreeningResult = {
      id: generateSecureId('scr'),
      firstName: cleanFirst,
      lastName: cleanLast,
      assessDate,
      addressNo: cleanAddressNo,
      addressMoo: cleanAddressMoo,
      subDistrict: validSubDistrict,
      phoneNumber: cleanPhone,
      selectedItems: [...selectedIds],
      score: screening.score,
      level: screening.level,
      levelLabel: screening.levelLabel,
      recommendation: screening.recommendation,
      createdAt: new Date().toISOString(),
      syncStatus: sheetUrl ? 'pending' : undefined,
    };

    saveScreeningResult(newResult);
    refreshHistory();
    setResult(newResult);
    setIsModalOpen(true);

    if (sheetUrl) {
      sendToGoogleSheet(newResult, sheetUrl).then((success) => {
        const finalStatus = success ? 'synced' : 'failed';
        updateSyncStatus(newResult.id, finalStatus);
        refreshHistory();
        setResult((prev) =>
          prev && prev.id === newResult.id ? { ...prev, syncStatus: finalStatus } : prev
        );
      });
    }
  };

  const handleReset = () => {
    setFirstName('');
    setLastName('');
    setAssessDate(getTodayDate());
    setAddressNo('');
    setAddressMoo('');
    setSubDistrict('');
    setPhoneNumber('');
    setSelectedIds([]);
    setResult(null);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewScreening = () => {
    setIsModalOpen(false);
    handleReset();
  };

  const handleRetrySync = async (item: ScreeningResult) => {
    setSyncingId(item.id);
    const success = await sendToGoogleSheet(item);
    updateSyncStatus(item.id, success ? 'synced' : 'failed');
    refreshHistory();
    setSyncingId(null);
  };

  const handleDeleteHistory = (id: string) => {
    deleteScreeningResult(id);
    refreshHistory();
  };

  const liveLevel =
    selectedIds.length >= 4
      ? { label: 'ส่งพบแพทย์', dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 border-rose-200' }
      : selectedIds.length >= 2
        ? { label: 'เฝ้าระวัง', dot: 'bg-amber-400', pill: 'bg-amber-50 text-amber-800 border-amber-200' }
        : { label: 'ปกติ', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' };

  return (
    <div className="min-h-[100dvh] pb-36">
      <main className="max-w-lg mx-auto px-3.5 sm:px-4 pt-3 sm:pt-5">
        <Header
          historyCount={history.length}
          onOpenHistory={() => setIsHistoryOpen(true)}
        />

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium flex items-center gap-2.5 shadow-sm"
          >
            <svg className="w-5 h-5 text-rose-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <PatientInfoForm
          firstName={firstName}
          lastName={lastName}
          assessDate={assessDate}
          addressNo={addressNo}
          addressMoo={addressMoo}
          subDistrict={subDistrict}
          phoneNumber={phoneNumber}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          onAssessDateChange={setAssessDate}
          onAddressNoChange={setAddressNo}
          onAddressMooChange={setAddressMoo}
          onSubDistrictChange={setSubDistrict}
          onPhoneNumberChange={setPhoneNumber}
        />

        <SymptomChecklist selectedIds={selectedIds} onToggle={handleToggle} />

        <ScoreGuide />
      </main>

      {/* Sticky Thumb-Friendly Mobile Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]">
        <div className="max-w-lg mx-auto px-3.5 sm:px-4 pt-2.5 pb-safe">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">
              คะแนนประเมินปัจจุบัน
            </span>
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${liveLevel.pill}`}>
              <span className={`w-2 h-2 rounded-full ${liveLevel.dot}`} />
              <span>{selectedIds.length} คะแนน</span>
              <span className="opacity-50">·</span>
              <span>{liveLevel.label}</span>
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              className="btn-secondary shrink-0"
              onClick={handleReset}
              id="btn-reset"
              aria-label="ล้างข้อมูลฟอร์ม"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>ล้าง</span>
            </button>
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={handleSubmit}
              id="btn-submit"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>ประเมินผลและบันทึก</span>
            </button>
          </div>
        </div>
      </div>

      {/* Result Bottom Sheet / Modal */}
      <ResultModal
        result={result}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onNewScreening={handleNewScreening}
      />

      {/* Local Screening History Drawer */}
      {isHistoryOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center"
          onClick={() => setIsHistoryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="ประวัติการคัดกรองในเครื่อง"
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-scale-in" />
          <div
            className="relative w-full max-w-lg mx-auto bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3 sm:hidden" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  ประวัติการคัดกรอง ({history.length})
                </h2>
                <p className="text-xs text-slate-500">รายการที่บันทึกไว้ในเครื่องนี้</p>
              </div>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('ต้องการล้างประวัติในเครื่องทั้งหมดหรือไม่?')) {
                        clearAllHistory();
                        refreshHistory();
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
                  >
                    ล้างทั้งหมด
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
                  aria-label="ปิดหน้าต่างประวัติ"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2.5 pb-safe">
              {history.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  ยังไม่มีประวัติการคัดกรองในเครื่อง
                </div>
              ) : (
                history.map((item) => {
                  const badge =
                    item.level === 'red'
                      ? 'bg-rose-100 text-rose-800'
                      : item.level === 'yellow'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800';
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-bold text-sm text-slate-900">
                            {item.firstName} {item.lastName}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badge}`}>
                            {item.score} คะแนน · {item.level === 'red' ? 'ส่งพบแพทย์' : item.level === 'yellow' ? 'เฝ้าระวัง' : 'ปกติ'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatThaiDateLong(item.assessDate)}
                          {item.subDistrict ? ` · ${item.subDistrict}` : ''}
                        </p>
                        {item.syncStatus === 'failed' && (
                          <button
                            type="button"
                            onClick={() => handleRetrySync(item)}
                            disabled={syncingId === item.id}
                            className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-semibold"
                          >
                            {syncingId === item.id ? 'กำลังส่ง...' : 'ส่งข้อมูลซ้ำ'}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(item.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 text-xs"
                        aria-label="ลบรายการ"
                      >
                        ลบ
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
