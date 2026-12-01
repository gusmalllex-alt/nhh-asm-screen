'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  deleteGoogleSheetData,
  fetchGoogleSheetData,
  updateGoogleSheetData,
} from '@/utils/googleSheets';
import { SUB_DISTRICT_OPTIONS } from '@/components/PatientInfoForm';
import {
  maskAddressNo,
  maskName,
  maskPhone,
  sanitizeForSpreadsheet,
  sanitizePhoneNumber,
  sanitizeTextInput,
} from '@/utils/security';

interface DataRow {
  id: string;
  firstName: string;
  lastName: string;
  assessDate: string;
  score: number;
  addressNo?: string;
  addressMoo?: string;
  subDistrict?: string;
  phoneNumber?: string;
  selectedItems: string;
  levelLabel: string;
  recommendation: string;
  createdAt: string;
}

function formatPhone(phone?: string): string {
  if (!phone) return '';
  let p = String(phone).trim();
  if (p.startsWith("'")) p = p.substring(1);
  if (p.length === 9 && !p.startsWith('0')) return `0${p}`;
  return p;
}

function getLevelStyle(levelLabel?: string) {
  const label = levelLabel || '';
  if (label.includes('พบแพทย์')) {
    return {
      key: 'red',
      short: 'ส่งพบแพทย์',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      accent: 'border-l-rose-500',
    };
  }
  if (label.includes('เฝ้าระวัง')) {
    return {
      key: 'yellow',
      short: 'เฝ้าระวัง',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-400',
      accent: 'border-l-amber-400',
    };
  }
  return {
    key: 'green',
    short: 'ปกติ',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    accent: 'border-l-emerald-500',
  };
}

export default function AdminDataPage() {
  const [data, setData] = useState<DataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [privacyMode, setPrivacyMode] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [searchSubDistrict, setSearchSubDistrict] = useState('');
  const [searchLevel, setSearchLevel] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = viewMode === 'card' ? 12 : 10;

  // Edit Modal State
  const [editingRow, setEditingRow] = useState<DataRow | null>(null);
  const [editForm, setEditForm] = useState<Partial<DataRow>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Default to Card on mobile, Table on desktop
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setViewMode(window.innerWidth < 768 ? 'card' : 'table');
      setShowFilters(window.innerWidth >= 768);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, searchSubDistrict, searchLevel, startDate, endDate, viewMode]);

  const loadData = async () => {
    setLoading(true);
    const rows = await fetchGoogleSheetData();
    setData(Array.isArray(rows) ? rows : []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('คุณแน่ใจหรือไม่ที่จะลบข้อมูลผู้ป่วยรายนี้?')) return;
    const success = await deleteGoogleSheetData(id);
    if (success) {
      loadData();
    } else {
      alert('ลบข้อมูลล้มเหลว กรุณาลองใหม่อีกครั้ง');
    }
  };

  const openEditModal = (row: DataRow) => {
    setEditingRow(row);
    setEditForm({
      ...row,
      assessDate: row.assessDate ? row.assessDate.split('T')[0] : '',
      phoneNumber: formatPhone(row.phoneNumber),
    });
  };

  const closeEditModal = () => {
    setEditingRow(null);
    setEditForm({});
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.id) return;
    setSavingEdit(true);

    const payload = {
      ...editForm,
      firstName: sanitizeTextInput(editForm.firstName, 80),
      lastName: sanitizeTextInput(editForm.lastName, 80),
      addressNo: sanitizeTextInput(editForm.addressNo, 30),
      addressMoo: sanitizeTextInput(editForm.addressMoo, 10),
      phoneNumber: sanitizePhoneNumber(editForm.phoneNumber),
      selectedItems: sanitizeTextInput(editForm.selectedItems, 500),
      recommendation: sanitizeTextInput(editForm.recommendation, 500),
      score: Number(editForm.score) || 0,
    };

    const success = await updateGoogleSheetData(payload as never);
    setSavingEdit(false);
    if (success) {
      closeEditModal();
      loadData();
    } else {
      alert('บันทึกการแก้ไขล้มเหลว');
    }
  };

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return data.filter((item) => {
      const fullName = `${item.firstName || ''} ${item.lastName || ''}`.toLowerCase();
      const phone = formatPhone(item.phoneNumber);
      const matchSearch =
        !q ||
        fullName.includes(q) ||
        String(item.id || '').toLowerCase().includes(q) ||
        phone.includes(q);

      let matchDate = true;
      if (startDate && item.assessDate) {
        matchDate = matchDate && new Date(item.assessDate) >= new Date(startDate);
      }
      if (endDate && item.assessDate) {
        matchDate =
          matchDate && new Date(item.assessDate) <= new Date(`${endDate}T23:59:59.999Z`);
      }

      const matchSubDistrict = !searchSubDistrict || item.subDistrict === searchSubDistrict;
      const matchLevel = !searchLevel || Boolean(item.levelLabel?.includes(searchLevel));

      return matchSearch && matchDate && matchSubDistrict && matchLevel;
    });
  }, [data, searchTerm, searchSubDistrict, searchLevel, startDate, endDate]);

  const counts = useMemo(() => {
    return {
      all: data.length,
      green: data.filter((d) => d.levelLabel?.includes('ปกติ')).length,
      yellow: data.filter((d) => d.levelLabel?.includes('เฝ้าระวัง')).length,
      red: data.filter((d) => d.levelLabel?.includes('พบแพทย์')).length,
    };
  }, [data]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const paginatedData = useMemo(() => {
    return filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const handleExportCsv = () => {
    const confirmed = window.confirm(
      'คำเตือนด้านความปลอดภัย (PDPA):\nไฟล์ CSV ที่ส่งออกมีข้อมูลส่วนบุคคลและข้อมูลสุขภาพอ่อนไหว กรุณาเก็บรักษาในอุปกรณ์ที่ปลอดภัยและห้ามเผยแพร่ต่อบุคคลภายนอก\n\nยืนยันการส่งออกข้อมูลหรือไม่?'
    );
    if (!confirmed) return;

    const headers = [
      'ID',
      'วันที่ประเมิน',
      'ชื่อ',
      'นามสกุล',
      'บ้านเลขที่',
      'หมู่ที่',
      'ตำบล',
      'เบอร์โทร',
      'คะแนน',
      'ระดับความรุนแรง',
      'อาการที่พบ',
      'คำแนะนำ',
    ];
    const escapeCsv = (v: unknown) => {
      const safe = sanitizeForSpreadsheet(String(v ?? ''), 500).replace(/"/g, '""');
      return `"${safe}"`;
    };
    const rows = filteredData.map((r) => [
      escapeCsv(r.id),
      escapeCsv(r.assessDate ? r.assessDate.split('T')[0] : ''),
      escapeCsv(r.firstName),
      escapeCsv(r.lastName),
      escapeCsv(r.addressNo || ''),
      escapeCsv(r.addressMoo || ''),
      escapeCsv(r.subDistrict || ''),
      escapeCsv(formatPhone(r.phoneNumber)),
      escapeCsv(r.score),
      escapeCsv(r.levelLabel),
      escapeCsv(r.selectedItems),
      escapeCsv(r.recommendation),
    ]);
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sos-screening-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-72 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
        <p className="text-sm text-slate-500 font-medium">กำลังโหลดข้อมูลผู้ป่วย...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Header + Controls */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              ข้อมูลผู้ป่วยทั้งหมด
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              แสดงผล {filteredData.length} จาก {data.length} รายการ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPrivacyMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                privacyMode
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {privacyMode ? '🔒 ปิดบัง PII (PDPA)' : '👁️ แสดงข้อมูลเต็ม'}
            </button>

            {/* Card / Table Switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70">
              <button
                type="button"
                onClick={() => setViewMode('card')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'card'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                การ์ด
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'table'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                ตาราง
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </button>

            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              รีเฟรช
            </button>
          </div>
        </div>

        {/* Quick Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: `ทั้งหมด (${counts.all})`, cls: 'bg-slate-100 text-slate-700 border-slate-200' },
            { value: 'พบแพทย์', label: `🔴 ส่งพบแพทย์ (${counts.red})`, cls: 'bg-rose-50 text-rose-700 border-rose-200' },
            { value: 'เฝ้าระวัง', label: `🟡 เฝ้าระวัง (${counts.yellow})`, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
            { value: 'ปกติ', label: `🟢 ปกติ (${counts.green})`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          ].map((pill) => {
            const active = searchLevel === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => setSearchLevel(pill.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  active ? `${pill.cls} ring-2 ring-sky-500/30 shadow-sm` : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {pill.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="ml-auto md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200"
          >
            {showFilters ? 'ซ่อนตัวกรอง ▲' : 'ตัวกรองเพิ่มเติม ▼'}
          </button>
        </div>

        {/* Search & Filter Inputs */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                ค้นหา (ชื่อ / เบอร์โทร / ID)
              </label>
              <input
                type="text"
                placeholder="พิมพ์ชื่อ หรือเบอร์โทร..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-sky-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ตำบล</label>
              <select
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-sky-500"
                value={searchSubDistrict}
                onChange={(e) => setSearchSubDistrict(e.target.value)}
              >
                <option value="">ทั้งหมด</option>
                {SUB_DISTRICT_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ตั้งแต่วันที่</label>
              <input
                type="date"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-sky-500"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ถึงวันที่</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-sky-500"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
                {(searchTerm || searchSubDistrict || searchLevel || startDate || endDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setSearchSubDistrict('');
                      setSearchLevel('');
                      setStartDate('');
                      setEndDate('');
                    }}
                    className="px-3 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold shrink-0"
                  >
                    ล้าง
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {paginatedData.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 text-slate-400">
          <p className="text-sm font-medium">ไม่พบข้อมูลผู้ป่วยที่ตรงกับเงื่อนไขการค้นหา</p>
        </div>
      ) : viewMode === 'card' ? (
        /* CARD VIEW (Mobile & Desktop friendly) */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {paginatedData.map((row) => {
            const st = getLevelStyle(row.levelLabel);
            const phone = formatPhone(row.phoneNumber);
            const dateStr = row.assessDate ? row.assessDate.split('T')[0] : '-';

            return (
              <div
                key={row.id}
                className={`bg-white rounded-2xl border border-slate-200/80 border-l-4 ${st.accent} p-4 shadow-sm flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2.5">
                  {/* Top Row: Name & Score */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {privacyMode
                          ? `${maskName(row.firstName)} ${maskName(row.lastName)}`
                          : `${row.firstName} ${row.lastName}`}
                      </h3>
                      <p className="text-xs text-slate-500">วันที่ประเมิน: {dateStr}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${st.badge}`}>
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        {row.score} คะแนน · {st.short}
                      </span>
                    </div>
                  </div>

                  {/* Address & Phone */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 text-xs text-slate-600">
                    <span className="truncate">
                      {row.subDistrict || 'ไม่ระบุตำบล'}
                      {row.addressMoo ? ` ม.${row.addressMoo}` : ''}
                      {row.addressNo
                        ? ` เลขที่ ${privacyMode ? maskAddressNo(row.addressNo) : row.addressNo}`
                        : ''}
                    </span>
                    {phone && (
                      <a
                        href={`tel:${phone}`}
                        className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {privacyMode ? maskPhone(phone) : phone}
                      </a>
                    )}
                  </div>

                  {/* Symptoms */}
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-0.5">อาการที่พบ</p>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {row.selectedItems || 'ไม่มีอาการ'}
                    </p>
                  </div>

                  {/* Recommendation */}
                  {row.recommendation && (
                    <p className="text-xs text-slate-500 bg-slate-50/70 rounded-xl p-2.5 border border-slate-100 leading-relaxed">
                      <span className="font-semibold text-slate-600">คำแนะนำ:</span> {row.recommendation}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(row)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold"
                  >
                    แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(row.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold"
                  >
                    ลบ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600">วันที่</th>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600">ที่อยู่ / เบอร์โทร</th>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600">อาการที่พบ</th>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600">คะแนน / สถานะ</th>
                  <th className="px-4 py-3.5 text-xs font-bold text-slate-600 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedData.map((row) => {
                  const st = getLevelStyle(row.levelLabel);
                  const phone = formatPhone(row.phoneNumber);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap align-top">
                        {row.assessDate ? row.assessDate.split('T')[0] : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-sm font-bold text-slate-900 whitespace-nowrap align-top">
                        {privacyMode
                          ? `${maskName(row.firstName)} ${maskName(row.lastName)}`
                          : `${row.firstName} ${row.lastName}`}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 align-top">
                        <div>
                          {row.addressNo
                            ? `${privacyMode ? maskAddressNo(row.addressNo) : row.addressNo} `
                            : ''}
                          {row.addressMoo ? `ม.${row.addressMoo} ` : ''}
                          {row.subDistrict || '-'}
                        </div>
                        {phone && (
                          <a href={`tel:${phone}`} className="text-sky-700 font-semibold hover:underline">
                            {privacyMode ? maskPhone(phone) : phone}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 max-w-[320px] align-top">
                        {row.selectedItems || 'ไม่มีอาการ'}
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${st.badge}`}>
                          <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                          {row.score} · {st.short}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold"
                          >
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold"
                          >
                            ลบ
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="bg-white rounded-2xl px-4 py-3 border border-slate-200/80 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            หน้า <strong className="text-slate-900">{currentPage}</strong> / {totalPages} ({filteredData.length} รายการ)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50"
            >
              ก่อนหน้า
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50"
            >
              ถัดไป
            </button>
          </div>
        </div>
      )}

      {/* Responsive Edit Modal / Bottom Sheet */}
      {editingRow && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
          onClick={closeEditModal}
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl animate-slide-up"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">แก้ไขข้อมูลผู้ป่วย</h2>
              <button
                type="button"
                onClick={closeEditModal}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อ</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.firstName || ''}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">นามสกุล</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.lastName || ''}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">บ้านเลขที่</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.addressNo || ''}
                    onChange={(e) => setEditForm({ ...editForm, addressNo: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">หมู่ที่</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.addressMoo || ''}
                    onChange={(e) => setEditForm({ ...editForm, addressMoo: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ตำบล</label>
                  <select
                    className="form-input"
                    value={editForm.subDistrict || ''}
                    onChange={(e) => setEditForm({ ...editForm, subDistrict: e.target.value })}
                  >
                    <option value="">-- เลือกตำบล --</option>
                    {SUB_DISTRICT_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เบอร์โทรศัพท์</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phoneNumber || ''}
                    onChange={(e) => setEditForm({ ...editForm, phoneNumber: sanitizePhoneNumber(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">วันที่ประเมิน</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.assessDate || ''}
                    onChange={(e) => setEditForm({ ...editForm, assessDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">คะแนน</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    className="form-input"
                    value={editForm.score ?? 0}
                    onChange={(e) => setEditForm({ ...editForm, score: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ระดับความรุนแรง</label>
                <select
                  className="form-input"
                  value={editForm.levelLabel || ''}
                  onChange={(e) => setEditForm({ ...editForm, levelLabel: e.target.value })}
                >
                  <option value="ปกติ — ดูแลตัวเองที่บ้าน">ปกติ — ดูแลตัวเองที่บ้าน</option>
                  <option value="เฝ้าระวัง — ติดตามอาการ">เฝ้าระวัง — ติดตามอาการ</option>
                  <option value="อาการรุนแรง — ส่งพบแพทย์">อาการรุนแรง — ส่งพบแพทย์</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">อาการที่พบ</label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={editForm.selectedItems || ''}
                  onChange={(e) => setEditForm({ ...editForm, selectedItems: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">คำแนะนำ</label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={editForm.recommendation || ''}
                  onChange={(e) => setEditForm({ ...editForm, recommendation: e.target.value })}
                />
              </div>
            </div>

            <div className="p-4 pb-safe border-t border-slate-100 flex gap-2.5 bg-white">
              <button type="button" onClick={closeEditModal} className="btn-secondary">
                ยกเลิก
              </button>
              <button type="submit" disabled={savingEdit} className="btn-primary flex-1">
                {savingEdit ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
