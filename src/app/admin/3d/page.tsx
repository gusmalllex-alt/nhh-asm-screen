'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { fetchGoogleSheetData } from '@/utils/googleSheets';
import NongHan3DMap, { type RawRecord3D } from '@/components/NongHan3DMap';

function getDateStr(d: Date): string {
  return d.toISOString().split('T')[0];
}

export default function Admin3DMapPage() {
  const [data, setData] = useState<RawRecord3D[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadData = async () => {
    setLoading(true);
    const rows = await fetchGoogleSheetData();
    setData(Array.isArray(rows) ? rows : []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const applyPreset = (preset: 'all' | '7d' | '30d') => {
    const today = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }
    setEndDate(getDateStr(today));
    const d = new Date(today);
    d.setDate(d.getDate() - (preset === '7d' ? 6 : 29));
    setStartDate(getDateStr(d));
  };

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      let matchDate = true;
      if (startDate && item.assessDate) {
        matchDate = matchDate && new Date(item.assessDate) >= new Date(startDate);
      }
      if (endDate && item.assessDate) {
        matchDate =
          matchDate && new Date(item.assessDate) <= new Date(`${endDate}T23:59:59.999Z`);
      }
      return matchDate;
    });
  }, [data, startDate, endDate]);

  const areaData = useMemo(() => {
    const map: Record<
      string,
      { name: string; ปกติ: number; เฝ้าระวัง: number; พบแพทย์: number; total: number }
    > = {};
    filteredData.forEach((curr) => {
      const area = curr.subDistrict || 'ไม่ระบุ';
      if (!map[area]) {
        map[area] = { name: area, ปกติ: 0, เฝ้าระวัง: 0, พบแพทย์: 0, total: 0 };
      }
      map[area].total += 1;
      if (curr.levelLabel?.includes('ปกติ')) map[area].ปกติ += 1;
      else if (curr.levelLabel?.includes('เฝ้าระวัง')) map[area].เฝ้าระวัง += 1;
      else if (curr.levelLabel?.includes('พบแพทย์')) map[area].พบแพทย์ += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filteredData]);

  const summary = useMemo(() => {
    const total = filteredData.length;
    const red = filteredData.filter((d) => d.levelLabel?.includes('พบแพทย์')).length;
    const yellow = filteredData.filter((d) => d.levelLabel?.includes('เฝ้าระวัง')).length;
    const green = filteredData.filter((d) => d.levelLabel?.includes('ปกติ')).length;
    return { total, red, yellow, green };
  }, [filteredData]);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-72 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
        <p className="text-sm text-slate-500 font-medium">กำลังสร้างโมเดล 3D อำเภอหนองหาน...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Quick Filter */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            🧊 แผนที่ 3D เชิงพื้นที่ · อำเภอหนองหาน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            แสดงการกระจายตัวของผู้ป่วยทั้ง 12 ตำบล และรายหมู่บ้านแบบ 3 มิติสมจริง
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('all')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-xs font-semibold text-slate-700"
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => applyPreset('7d')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-xs font-semibold text-slate-700"
          >
            7 วันล่าสุด
          </button>
          <button
            type="button"
            onClick={() => applyPreset('30d')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-xs font-semibold text-slate-700"
          >
            30 วันล่าสุด
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 text-xs font-semibold shadow-sm"
          >
            รีเฟรช
          </button>
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">ทั้งหมดในพื้นที่</p>
          <p className="text-2xl font-extrabold text-slate-900">{summary.total} ราย</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-3.5 border border-emerald-200/80">
          <p className="text-[11px] font-semibold text-emerald-700">🟢 ปกติ</p>
          <p className="text-2xl font-extrabold text-emerald-800">{summary.green} ราย</p>
        </div>
        <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200/80">
          <p className="text-[11px] font-semibold text-amber-800">🟡 เฝ้าระวัง</p>
          <p className="text-2xl font-extrabold text-amber-900">{summary.yellow} ราย</p>
        </div>
        <div className="bg-rose-50 rounded-2xl p-3.5 border border-rose-200/80">
          <p className="text-[11px] font-semibold text-rose-700">🔴 ส่งพบแพทย์</p>
          <p className="text-2xl font-extrabold text-rose-800">{summary.red} ราย</p>
        </div>
      </div>

      {/* Full-Stage 3D Map */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm">
        <NongHan3DMap areaData={areaData} rawRecords={filteredData} tall />
      </div>
    </div>
  );
}
