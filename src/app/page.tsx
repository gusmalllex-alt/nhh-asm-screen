'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import PatientInfoForm, { SUB_DISTRICT_OPTIONS } from '@/components/PatientInfoForm';
import SymptomChecklist from '@/components/SymptomChecklist';
import ScoreGuide from '@/components/ScoreGuide';
import ResultModal from '@/components/ResultModal';
import PdpaNoticeModal from '@/components/PdpaNoticeModal';
import {
  calculateScreening,
  saveScreeningResult,
  updateSyncStatus,
  type ScreeningResult,
} from '@/data/screeningData';
import { getGoogleSheetUrl, sendToGoogleSheet } from '@/utils/googleSheets';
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
  const [pdpaConsent, setPdpaConsent] = useState(false);
  const [isPdpaOpen, setIsPdpaOpen] = useState(false);
  const [error, setError] = useState('');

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
    if (!pdpaConsent) {
      setError('กรุณาติ๊กยินยอมตามประกาศความเป็นส่วนตัว (PDPA) ก่อนบันทึกข้อมูล');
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
    setResult(newResult);
    setIsModalOpen(true);

    if (sheetUrl) {
      sendToGoogleSheet(newResult, sheetUrl).then((success) => {
        const finalStatus = success ? 'synced' : 'failed';
        updateSyncStatus(newResult.id, finalStatus);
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
    setPdpaConsent(false);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewScreening = () => {
    setIsModalOpen(false);
    handleReset();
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
        <Header />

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

        {/* PDPA Explicit Consent Card */}
        <section className="app-card p-4 mb-4 border-sky-200/80 bg-sky-50/40" aria-label="ความยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={pdpaConsent}
              onChange={(e) => setPdpaConsent(e.target.checked)}
              className="mt-0.5 w-5 h-5 rounded-md border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0 cursor-pointer"
              id="pdpa_consent"
            />
            <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              ข้าพเจ้า (ผู้รับการคัดกรอง/ผู้แทน) ได้รับทราบและ<strong className="text-slate-900">ยินยอม</strong>ให้โรงพยาบาลหนองหานและ อสม. เก็บรวบรวมและใช้ข้อมูลส่วนบุคคลและข้อมูลสุขภาพ เพื่อการคัดกรองและติดตามดูแลรักษาตาม{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setIsPdpaOpen(true);
                }}
                className="text-sky-700 font-bold underline hover:text-sky-800"
              >
                ประกาศความเป็นส่วนตัว (PDPA)
              </button>
            </span>
          </label>
        </section>

        {/* Modern Footer */}
        <footer className="mt-6 mb-4 rounded-2xl bg-white/80 border border-slate-200/80 px-4 py-3.5 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-slate-800">
              โรงพยาบาลหนองหาน จังหวัดอุดรธานี
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            พัฒนาโดย <span className="font-semibold text-sky-700">นายศุภชัย สุนารักษ์</span> · นักวิชาการสถิติ · กลุ่มงานสุขภาพดิจิทัล
          </p>
        </footer>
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

      {/* PDPA Privacy Notice Modal */}
      <PdpaNoticeModal
        isOpen={isPdpaOpen}
        onClose={() => setIsPdpaOpen(false)}
        onAccept={() => setPdpaConsent(true)}
      />
    </div>
  );
}
