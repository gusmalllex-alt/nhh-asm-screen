'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { fetchGoogleSheetData } from '@/utils/googleSheets';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  LabelList,
} from 'recharts';
import NongHan3DMap from '@/components/NongHan3DMap';
import { maskName, maskPhone } from '@/utils/security';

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

const RED_FLAG_KEYWORDS = [
  { key: 'หอบเหนื่อย', label: 'หอบเหนื่อย / หายใจลำบาก', severity: 'red' as const },
  { key: 'ซึม', label: 'ซึม / ไม่รู้สึกตัว / หมดสติ / เพ้อ', severity: 'red' as const },
  { key: 'ความดันโลหิตต่ำ', label: 'ความดันโลหิตต่ำ < 90', severity: 'red' as const },
  { key: 'หนาวสั่น', label: 'หนาวสั่น', severity: 'yellow' as const },
  { key: 'อายุ > 60', label: 'อายุ > 60 ปี', severity: 'yellow' as const },
  { key: 'โรคประจำตัว', label: 'มีโรคประจำตัว (เบาหวาน/ความดัน/ไต)', severity: 'yellow' as const },
];

function formatPhone(phone?: string): string {
  if (!phone) return '';
  let p = String(phone).trim();
  if (p.startsWith("'")) p = p.substring(1);
  if (p.length === 9 && !p.startsWith('0')) return `0${p}`;
  return p;
}

function getDateStr(d: Date): string {
  return d.toISOString().split('T')[0];
}

export default function AdminDashboard() {
  const [data, setData] = useState<DataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [areaTab, setAreaTab] = useState<'table' | '3d'>('table');
  const [privacyMode, setPrivacyMode] = useState(false);

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const rows = await fetchGoogleSheetData();
    setData(Array.isArray(rows) ? rows : []);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const applyDatePreset = (preset: 'all' | '7d' | '30d' | 'month') => {
    const today = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }
    setEndDate(getDateStr(today));
    if (preset === '7d') {
      const d = new Date(today);
      d.setDate(d.getDate() - 6);
      setStartDate(getDateStr(d));
    } else if (preset === '30d') {
      const d = new Date(today);
      d.setDate(d.getDate() - 29);
      setStartDate(getDateStr(d));
    } else if (preset === 'month') {
      const d = new Date(today.getFullYear(), today.getMonth(), 1);
      setStartDate(getDateStr(d));
    }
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

  // Trend comparison: last 7 days vs previous 7 days (from full dataset)
  const trendStats = useMemo(() => {
    const now = new Date();
    const todayStr = getDateStr(now);
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 6);
    const d14 = new Date(now);
    d14.setDate(d14.getDate() - 13);

    let todayCount = 0;
    let last7Total = 0;
    let prev7Total = 0;
    let last7HighRisk = 0;
    let prev7HighRisk = 0;

    data.forEach((item) => {
      const datePart = item.assessDate ? item.assessDate.split('T')[0] : '';
      if (!datePart) return;
      const dt = new Date(datePart);
      const isHighRisk =
        item.levelLabel?.includes('พบแพทย์') || item.levelLabel?.includes('เฝ้าระวัง');

      if (datePart === todayStr) todayCount += 1;
      if (dt >= d7 && dt <= now) {
        last7Total += 1;
        if (isHighRisk) last7HighRisk += 1;
      } else if (dt >= d14 && dt < d7) {
        prev7Total += 1;
        if (isHighRisk) prev7HighRisk += 1;
      }
    });

    const calcPctChange = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    return {
      todayCount,
      last7Total,
      prev7Total,
      totalChangePct: calcPctChange(last7Total, prev7Total),
      last7HighRisk,
      prev7HighRisk,
      riskChangePct: calcPctChange(last7HighRisk, prev7HighRisk),
    };
  }, [data]);

  const analytics = useMemo(() => {
    const total = filteredData.length;
    const greenCount = filteredData.filter((d) => d.levelLabel?.includes('ปกติ')).length;
    const yellowCount = filteredData.filter((d) => d.levelLabel?.includes('เฝ้าระวัง')).length;
    const redCount = filteredData.filter((d) => d.levelLabel?.includes('พบแพทย์')).length;

    const greenPct = total ? Math.round((greenCount / total) * 100) : 0;
    const yellowPct = total ? Math.round((yellowCount / total) * 100) : 0;
    const redPct = total ? Math.round((redCount / total) * 100) : 0;
    const highRiskPct = total ? Math.round(((redCount + yellowCount) / total) * 100) : 0;

    const avgScore = total
      ? (filteredData.reduce((sum, d) => sum + (Number(d.score) || 0), 0) / total).toFixed(1)
      : '0.0';

    // Urgent Triage Queue: Red cases + Yellow with score >= 3, sorted by severity & date desc
    const urgentPatients = filteredData
      .filter((d) => d.levelLabel?.includes('พบแพทย์') || (Number(d.score) || 0) >= 3)
      .sort((a, b) => {
        const scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
        if (scoreDiff !== 0) return scoreDiff;
        return String(b.assessDate || '').localeCompare(String(a.assessDate || ''));
      })
      .slice(0, 8);

    // Red-Flag & Risk Factor breakdown
    const redFlagCounts = RED_FLAG_KEYWORDS.map((rf) => {
      const count = filteredData.filter((d) => d.selectedItems?.includes(rf.key)).length;
      const pct = total ? Math.round((count / total) * 100) : 0;
      return { ...rf, count, pct };
    }).sort((a, b) => b.count - a.count);

    // Area (Sub-district) Analysis Data
    const areaMap = filteredData.reduce(
      (acc, curr) => {
        const area = curr.subDistrict || 'ไม่ระบุ';
        if (!acc[area]) {
          acc[area] = { name: area, ปกติ: 0, เฝ้าระวัง: 0, พบแพทย์: 0, total: 0, scoreSum: 0 };
        }
        acc[area].total += 1;
        acc[area].scoreSum += Number(curr.score) || 0;
        if (curr.levelLabel?.includes('ปกติ')) acc[area].ปกติ += 1;
        else if (curr.levelLabel?.includes('เฝ้าระวัง')) acc[area].เฝ้าระวัง += 1;
        else if (curr.levelLabel?.includes('พบแพทย์')) acc[area].พบแพทย์ += 1;
        return acc;
      },
      {} as Record<string, { name: string; ปกติ: number; เฝ้าระวัง: number; พบแพทย์: number; total: number; scoreSum: number }>
    );

    const areaData = Object.values(areaMap)
      .map((a) => ({
        ...a,
        riskRate: a.total > 0 ? Math.round(((a.พบแพทย์ + a.เฝ้าระวัง) / a.total) * 100) : 0,
        avgScore: a.total > 0 ? (a.scoreSum / a.total).toFixed(1) : '0.0',
      }))
      .sort((a, b) => b.total - a.total);

    // Area Hotspot Ranking: sort by red cases, then high-risk %
    const areaHotspots = Object.values(areaMap)
      .map((a) => ({
        ...a,
        highRisk: a.พบแพทย์ + a.เฝ้าระวัง,
        riskRate: a.total > 0 ? Math.round(((a.พบแพทย์ + a.เฝ้าระวัง) / a.total) * 100) : 0,
      }))
      .sort((a, b) => b.พบแพทย์ - a.พบแพทย์ || b.highRisk - a.highRisk)
      .slice(0, 5);

    // Pie Data
    const pieData = [
      { name: 'ปกติ', value: greenCount, color: '#10b981' },
      { name: 'เฝ้าระวัง', value: yellowCount, color: '#f59e0b' },
      { name: 'ส่งพบแพทย์', value: redCount, color: '#f43f5e' },
    ].filter((item) => item.value > 0);

    // Daily Trend Data (14 days)
    const dailyMap = filteredData.reduce(
      (acc, curr) => {
        const date = curr.assessDate ? curr.assessDate.split('T')[0] : 'Unknown';
        if (date === 'Unknown') return acc;
        if (!acc[date]) {
          acc[date] = { date, ปกติ: 0, เฝ้าระวัง: 0, พบแพทย์: 0, total: 0 };
        }
        acc[date].total += 1;
        if (curr.levelLabel?.includes('ปกติ')) acc[date].ปกติ += 1;
        else if (curr.levelLabel?.includes('เฝ้าระวัง')) acc[date].เฝ้าระวัง += 1;
        else if (curr.levelLabel?.includes('พบแพทย์')) acc[date].พบแพทย์ += 1;
        return acc;
      },
      {} as Record<string, { date: string; ปกติ: number; เฝ้าระวัง: number; พบแพทย์: number; total: number }>
    );

    const dailyData = Object.values(dailyMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((d) => ({
        ...d,
        dateShort: d.date.split('-').slice(1).join('/'),
      }));

    // Top Symptoms
    const symptomsMap = filteredData.reduce((acc, curr) => {
      if (curr.selectedItems && curr.selectedItems !== 'ไม่มีอาการ') {
        const items = curr.selectedItems
          .split(',')
          .map((i) => i.trim())
          .filter((i) => i !== 'ไม่มีอาการ' && i !== '');
        items.forEach((item) => {
          acc[item] = (acc[item] || 0) + 1;
        });
      }
      return acc;
    }, {} as Record<string, number>);

    const topSymptoms = Object.entries(symptomsMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    // Score Distribution
    const scoreMap = filteredData.reduce((acc, curr) => {
      const score = Number(curr.score) || 0;
      acc[score] = (acc[score] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    const scoreDistribution = Object.entries(scoreMap)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([score, count]) => ({ score: `${score} คะแนน`, count }));

    return {
      total,
      greenCount,
      yellowCount,
      redCount,
      greenPct,
      yellowPct,
      redPct,
      highRiskPct,
      avgScore,
      urgentPatients,
      redFlagCounts,
      areaData,
      areaHotspots,
      pieData,
      dailyData,
      topSymptoms,
      scoreDistribution,
    };
  }, [filteredData]);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-72 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
        <p className="text-sm text-slate-500 font-medium">กำลังโหลดข้อมูลสถิติ...</p>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ color?: string; name?: string; value?: number }>; label?: string }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 backdrop-blur-sm p-3 border border-slate-200 shadow-xl rounded-xl text-xs sm:text-sm">
          <p className="font-bold text-slate-800 mb-1.5">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 font-medium">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-slate-600">{entry.name}:</span>
              <span className="font-bold" style={{ color: entry.color }}>
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5">
      {/* Header & Date Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              ภาพรวมสถิติ &amp; วิเคราะห์ความเสี่ยง (Dashboard)
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              ติดตามแนวโน้ม พื้นที่เสี่ยง และคิวผู้ป่วยเร่งด่วนสำหรับแพทย์และ อสม.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
          >
            <svg className={`w-4 h-4 ${refreshing ? 'animate-spin text-sky-600' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? 'กำลังอัปเดต...' : 'รีเฟรช'}
          </button>
        </div>

        {/* Presets + Date Picker */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400 mr-1">ช่วงเวลา:</span>
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: '7d', label: '7 วันล่าสุด' },
              { id: '30d', label: '30 วันล่าสุด' },
              { id: 'month', label: 'เดือนนี้' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyDatePreset(p.id as 'all' | '7d' | '30d' | 'month')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="ตั้งแต่วันที่"
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs sm:text-sm bg-slate-50 outline-none focus:border-sky-500"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span className="text-slate-400 text-xs">ถึง</span>
            <input
              type="date"
              aria-label="ถึงวันที่"
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs sm:text-sm bg-slate-50 outline-none focus:border-sky-500"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => applyDatePreset('all')}
                className="px-2.5 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold"
              >
                ล้าง
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Primary KPI Grid (Mobile 2 cols, Desktop 6 cols) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-sky-600 to-blue-700 rounded-2xl p-4 text-white shadow-md shadow-sky-600/15">
          <p className="text-sky-100 text-xs font-medium mb-1">คัดกรองทั้งหมด</p>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold">{analytics.total}</span>
            <span className="text-xs text-sky-100">ราย</span>
          </div>
          <p className="text-[11px] text-sky-100/90 mt-1.5">วันนี้ +{trendStats.todayCount} ราย</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white shadow-md shadow-emerald-600/15">
          <p className="text-emerald-50 text-xs font-medium mb-1">ปกติ (เขียว)</p>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold">{analytics.greenCount}</span>
            <span className="text-xs text-emerald-100">({analytics.greenPct}%)</span>
          </div>
          <p className="text-[11px] text-emerald-50/90 mt-1.5">ดูแลตัวเองที่บ้าน</p>
        </div>

        <div className="bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl p-4 text-white shadow-md shadow-amber-500/15">
          <p className="text-amber-50 text-xs font-medium mb-1">เฝ้าระวัง (เหลือง)</p>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold">{analytics.yellowCount}</span>
            <span className="text-xs text-amber-100">({analytics.yellowPct}%)</span>
          </div>
          <p className="text-[11px] text-amber-50/90 mt-1.5">ติดตามใกล้ชิด 24 ชม.</p>
        </div>

        <div className="bg-gradient-to-br from-rose-500 to-red-600 rounded-2xl p-4 text-white shadow-md shadow-rose-600/20">
          <p className="text-rose-50 text-xs font-medium mb-1">ส่งพบแพทย์ (แดง)</p>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold">{analytics.redCount}</span>
            <span className="text-xs text-rose-100">({analytics.redPct}%)</span>
          </div>
          <p className="text-[11px] text-rose-50/90 mt-1.5">ต้องประเมินเร่งด่วน</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <p className="text-slate-500 text-xs font-semibold mb-1">ค่าเฉลี่ย SOS Score</p>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{analytics.avgScore}</span>
            <span className="text-xs text-slate-500">คะแนน</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            กลุ่มเสี่ยงรวม <span className="font-bold text-rose-600">{analytics.highRiskPct}%</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
          <p className="text-slate-500 text-xs font-semibold mb-1">แนวโน้ม 7 วันล่าสุด</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{trendStats.last7Total}</span>
            <span
              className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                trendStats.totalChangePct > 0
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {trendStats.totalChangePct > 0 ? `+${trendStats.totalChangePct}%` : `${trendStats.totalChangePct}%`}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            เคสเสี่ยงสูง:{' '}
            <span className={`font-bold ${trendStats.riskChangePct > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {trendStats.last7HighRisk} ราย ({trendStats.riskChangePct > 0 ? `+${trendStats.riskChangePct}%` : `${trendStats.riskChangePct}%`})
            </span>
          </p>
        </div>
      </div>

      {/* Clinical Triage Queue + Red-Flag Symptoms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Urgent Triage Queue for Doctors/Nurses */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-4 sm:p-6 border border-rose-200/70 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  รายชื่อผู้ป่วยเร่งด่วนสำหรับแพทย์ติดตาม
                </h2>
                <p className="text-xs text-slate-500">
                  เรียงตามคะแนน SOS สูงสุด (ระดับแดง และเหลือง ≥ 3 คะแนน)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPrivacyMode((v) => !v)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all ${
                  privacyMode
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {privacyMode ? '🔒 ปิดบังชื่อ-เบอร์ (PDPA)' : '👁️ แสดงข้อมูลเต็ม'}
              </button>
              <Link
                href="/admin/data"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 bg-sky-50 px-3 py-1.5 rounded-xl"
              >
                ดูทั้งหมด &rarr;
              </Link>
            </div>
          </div>

          {analytics.urgentPatients.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl text-slate-400 text-sm">
              ไม่พบผู้ป่วยระดับเร่งด่วนในช่วงเวลานี้
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {analytics.urgentPatients.map((p) => {
                const isRed = p.levelLabel?.includes('พบแพทย์');
                const phone = formatPhone(p.phoneNumber);
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isRed
                        ? 'bg-rose-50/60 border-rose-200'
                        : 'bg-amber-50/50 border-amber-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isRed ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white'
                          }`}
                        >
                          {p.score} คะแนน · {isRed ? 'ส่งพบแพทย์' : 'เฝ้าระวังสูง'}
                        </span>
                        <span className="font-bold text-sm text-slate-900">
                          {privacyMode
                            ? `${maskName(p.firstName)} ${maskName(p.lastName)}`
                            : `${p.firstName} ${p.lastName}`}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {p.assessDate ? p.assessDate.split('T')[0] : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-2 mb-1">
                        <span className="font-semibold">อาการ:</span> {p.selectedItems || '-'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.subDistrict || 'ไม่ระบุตำบล'}
                        {p.addressMoo ? ` หมู่ ${p.addressMoo}` : ''}
                        {!privacyMode && p.addressNo ? ` บ้านเลขที่ ${p.addressNo}` : ''}
                      </p>
                    </div>

                    {phone ? (
                      <a
                        href={`tel:${phone}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-sky-700 hover:bg-sky-50 shadow-sm shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        โทร {privacyMode ? maskPhone(phone) : phone}
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400 shrink-0">ไม่มีเบอร์โทร</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Red-Flag & Area Hotspot Panel */}
        <div className="space-y-5">
          {/* Red-Flag Symptoms */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              สัญญาณอันตราย &amp; ปัจจัยเสี่ยง
            </h2>
            <div className="space-y-3">
              {analytics.redFlagCounts.map((rf) => (
                <div key={rf.key}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 truncate pr-2">{rf.label}</span>
                    <span className="font-bold text-slate-900 shrink-0">
                      {rf.count} คน ({rf.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        rf.severity === 'red' ? 'bg-rose-500' : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.min(100, rf.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Area Hotspot Ranking */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              พื้นที่แนวโน้มเสี่ยงสูง (Top 5)
            </h2>
            {analytics.areaHotspots.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">ไม่มีข้อมูลพื้นที่</p>
            ) : (
              <div className="space-y-2.5">
                {analytics.areaHotspots.map((area, idx) => (
                  <div
                    key={area.name}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                          {area.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ทั้งหมด {area.total} · แดง {area.พบแพทย์} · เหลือง {area.เฝ้าระวัง}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
                        area.riskRate >= 50
                          ? 'bg-rose-100 text-rose-700'
                          : area.riskRate >= 25
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      เสี่ยง {area.riskRate}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            สัดส่วนระดับความรุนแรง
          </h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={82}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                  label={({ value, percent }) => `${value} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                >
                  {analytics.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={32} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col lg:col-span-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            แนวโน้มการคัดกรองรายวัน (14 วันล่าสุด)
          </h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorYellow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="dateShort" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="พบแพทย์" stackId="1" stroke="#f43f5e" fill="url(#colorRed)" strokeWidth={2} />
                <Area type="monotone" dataKey="เฝ้าระวัง" stackId="1" stroke="#f59e0b" fill="url(#colorYellow)" strokeWidth={2} />
                <Area type="monotone" dataKey="ปกติ" stackId="1" stroke="#10b981" fill="url(#colorGreen)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Symptoms & Score Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            10 อันดับอาการที่พบมากที่สุด
          </h2>
          <div className="h-[360px] w-full">
            {analytics.topSymptoms.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.topSymptoms} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} width={150} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="จำนวน (คน)" fill="#0284c7" radius={[0, 8, 8, 0]} barSize={18}>
                    <LabelList dataKey="count" position="right" fill="#475569" fontSize={11} fontWeight={600} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                ไม่พบข้อมูลอาการในช่วงเวลานี้
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            การกระจายของคะแนน SOS Score
          </h2>
          <div className="h-[360px] w-full">
            {analytics.scoreDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.scoreDistribution} margin={{ top: 20, right: 16, left: -16, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="score" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11 }} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="จำนวน (คน)" radius={[8, 8, 0, 0]} barSize={32}>
                    <LabelList dataKey="count" position="top" fill="#475569" fontSize={11} fontWeight={600} />
                    {analytics.scoreDistribution.map((entry, index) => {
                      const scoreNum = parseInt(entry.score, 10);
                      let fill = '#10b981';
                      if (scoreNum >= 4) fill = '#f43f5e';
                      else if (scoreNum >= 2) fill = '#f59e0b';
                      return <Cell key={`cell-${index}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                ไม่พบข้อมูลคะแนน
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Area Bar Chart & Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
            จำนวนผู้ป่วยแยกตามตำบล
          </h2>
          <div className="h-[380px] w-full">
            {analytics.areaData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.areaData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }} width={105} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={32} iconType="circle" />
                  <Bar dataKey="ปกติ" stackId="a" fill="#10b981" barSize={20} />
                  <Bar dataKey="เฝ้าระวัง" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="พบแพทย์" stackId="a" fill="#f43f5e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                ไม่พบข้อมูลพื้นที่
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              ตารางสรุปข้อมูลรายตำบล (อ.หนองหาน)
            </h2>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setAreaTab('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  areaTab === 'table'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📋 ตารางสรุป
              </button>
              <button
                type="button"
                onClick={() => setAreaTab('3d')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  areaTab === '3d'
                    ? 'bg-gradient-to-r from-sky-600 to-teal-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🧊 มุมมอง 3D
              </button>
            </div>
          </div>

          <div className="flex-1 w-full relative">
            {areaTab === 'table' ? (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                <table className="w-full text-left border-collapse min-w-[520px]">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-3 text-xs font-bold text-slate-600">ตำบล</th>
                      <th className="px-3 py-3 text-xs font-bold text-slate-600 text-center">ทั้งหมด</th>
                      <th className="px-3 py-3 text-xs font-bold text-emerald-700 text-center">ปกติ</th>
                      <th className="px-3 py-3 text-xs font-bold text-amber-700 text-center">เฝ้าระวัง</th>
                      <th className="px-3 py-3 text-xs font-bold text-rose-700 text-center">พบแพทย์</th>
                      <th className="px-3 py-3 text-xs font-bold text-slate-600 text-center">Avg Score</th>
                      <th className="px-3.5 py-3 text-xs font-bold text-slate-600 text-right">อัตราเสี่ยง</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {analytics.areaData.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          ไม่พบข้อมูลพื้นที่
                        </td>
                      </tr>
                    ) : (
                      analytics.areaData.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-3.5 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-3 py-2.5 text-center font-bold text-slate-900">
                            {row.total}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs">
                              {row.ปกติ}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold text-xs">
                              {row.เฝ้าระวัง}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-block min-w-[28px] px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs">
                              {row.พบแพทย์}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold text-slate-700">
                            {row.avgScore}
                          </td>
                          <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                                row.riskRate >= 50
                                  ? 'bg-rose-100 text-rose-700'
                                  : row.riskRate >= 25
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {row.riskRate}%
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {analytics.areaData.length > 0 && (
                    <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-xs sm:text-sm">
                      <tr>
                        <td className="px-3.5 py-2.5 text-slate-900">รวมทั้งหมด</td>
                        <td className="px-3 py-2.5 text-center text-slate-900">{analytics.total}</td>
                        <td className="px-3 py-2.5 text-center text-emerald-700">{analytics.greenCount}</td>
                        <td className="px-3 py-2.5 text-center text-amber-700">{analytics.yellowCount}</td>
                        <td className="px-3 py-2.5 text-center text-rose-700">{analytics.redCount}</td>
                        <td className="px-3 py-2.5 text-center text-slate-700">{analytics.avgScore}</td>
                        <td className="px-3.5 py-2.5 text-right text-rose-700">{analytics.highRiskPct}%</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            ) : (
              <NongHan3DMap areaData={analytics.areaData} rawRecords={filteredData} privacyMode={privacyMode} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
