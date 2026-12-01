'use client';

import React, { useMemo, useRef, useState } from 'react';
import { maskName } from '@/utils/security';

export interface Area3DItem {
  name: string;
  ปกติ: number;
  เฝ้าระวัง: number;
  พบแพทย์: number;
  total: number;
}

export interface RawRecord3D {
  id?: string;
  firstName?: string;
  lastName?: string;
  subDistrict?: string;
  addressMoo?: string;
  addressNo?: string;
  phoneNumber?: string;
  score?: number;
  selectedItems?: string;
  levelLabel?: string;
  assessDate?: string;
}

interface NongHan3DMapProps {
  areaData: Area3DItem[];
  rawRecords?: RawRecord3D[];
  tall?: boolean;
  privacyMode?: boolean;
}

interface SubDistrictShape {
  fullName: string;
  short: string;
  eng: string;
  path: string;
  cx: number;
  cy: number;
  mapColor: string;
  sideColor: string;
  textDark?: boolean;
}

// Exact 12 sub-district polygons matching the Nong Han District map layout (viewBox 0 0 600 420)
const SUB_DISTRICTS: SubDistrictShape[] = [
  {
    fullName: 'ตำบลสะแบง',
    short: 'สะแบง',
    eng: 'Sabaeng',
    path: 'M 255 28 L 285 16 L 315 28 L 352 46 L 356 84 L 306 96 L 266 94 L 250 62 Z',
    cx: 50.5,
    cy: 14.5,
    mapColor: '#e11d48',
    sideColor: '#9f1239',
  },
  {
    fullName: 'ตำบลดอนหายโศก',
    short: 'ดอนหายโศก',
    eng: 'Don Hai Sok',
    path: 'M 68 88 L 118 76 L 166 78 L 184 96 L 176 178 L 146 218 L 114 196 L 78 168 L 62 126 Z',
    cx: 20.5,
    cy: 34.5,
    mapColor: '#9333ea',
    sideColor: '#6b21a8',
  },
  {
    fullName: 'ตำบลสร้อยพร้าว',
    short: 'สร้อยพร้าว',
    eng: 'Soi Phrao',
    path: 'M 184 96 L 222 86 L 266 94 L 254 152 L 224 192 L 210 226 L 146 218 L 176 178 Z',
    cx: 34.5,
    cy: 37.5,
    mapColor: '#fbbf24',
    sideColor: '#b45309',
    textDark: true,
  },
  {
    fullName: 'ตำบลโพนงาม',
    short: 'โพนงาม',
    eng: 'Phon Ngam',
    path: 'M 62 126 L 78 168 L 114 196 L 146 218 L 122 252 L 42 262 L 48 205 Z',
    cx: 15.0,
    cy: 53.0,
    mapColor: '#15803d',
    sideColor: '#064e3b',
  },
  {
    fullName: 'ตำบลผักตบ',
    short: 'ผักตบ',
    eng: 'Phak Top',
    path: 'M 146 218 L 210 226 L 228 242 L 204 294 L 180 318 L 96 292 L 66 260 L 122 252 Z',
    cx: 26.5,
    cy: 64.0,
    mapColor: '#f59e0b',
    sideColor: '#b45309',
    textDark: true,
  },
  {
    fullName: 'ตำบลหนองหาน',
    short: 'หนองหาน',
    eng: 'Nong Han',
    path: 'M 266 94 L 306 96 L 356 84 L 380 128 L 366 196 L 348 274 L 318 292 L 258 272 L 204 294 L 228 242 L 210 226 L 224 192 L 254 152 Z',
    cx: 49.0,
    cy: 47.0,
    mapColor: '#ea580c',
    sideColor: '#9a3412',
  },
  {
    fullName: 'ตำบลหนองไผ่',
    short: 'หนองไผ่',
    eng: 'Nong Phai',
    path: 'M 204 294 L 258 272 L 318 292 L 324 328 L 250 326 L 180 318 Z',
    cx: 42.5,
    cy: 72.5,
    mapColor: '#f472b6',
    sideColor: '#be185d',
    textDark: true,
  },
  {
    fullName: 'ตำบลพังงู',
    short: 'พังงู',
    eng: 'Phang Ngu',
    path: 'M 244 326 L 324 328 L 358 312 L 378 338 L 378 378 L 288 398 L 258 408 L 246 376 Z',
    cx: 51.5,
    cy: 86.0,
    mapColor: '#166534',
    sideColor: '#052e16',
  },
  {
    fullName: 'ตำบลหนองเม็ก',
    short: 'หนองเม็ก',
    eng: 'Nong Mek',
    path: 'M 366 196 L 424 198 L 434 252 L 428 286 L 398 308 L 378 338 L 358 312 L 324 328 L 318 292 L 348 274 Z',
    cx: 63.0,
    cy: 63.0,
    mapColor: '#0284c7',
    sideColor: '#075985',
  },
  {
    fullName: 'ตำบลบ้านเชียง',
    short: 'บ้านเชียง',
    eng: 'Ban Chiang',
    path: 'M 380 128 L 432 106 L 472 78 L 512 88 L 494 148 L 486 198 L 424 198 L 366 196 Z',
    cx: 73.5,
    cy: 36.0,
    mapColor: '#b45309',
    sideColor: '#78350f',
  },
  {
    fullName: 'ตำบลบ้านยา',
    short: 'บ้านยา',
    eng: 'Ban Ya',
    path: 'M 512 88 L 548 112 L 568 158 L 542 194 L 486 198 L 494 148 Z',
    cx: 87.0,
    cy: 37.0,
    mapColor: '#eab308',
    sideColor: '#a16207',
    textDark: true,
  },
  {
    fullName: 'ตำบลหนองสระปลา',
    short: 'หนองสระปลา',
    eng: 'Nong Sa Pla',
    path: 'M 424 198 L 486 198 L 542 194 L 564 218 L 546 258 L 478 278 L 434 252 Z',
    cx: 81.0,
    cy: 55.5,
    mapColor: '#6d28d9',
    sideColor: '#4c1d95',
  },
];

function normalizeSubDistrict(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed || trimmed === 'ไม่ระบุ') return 'ไม่ระบุ';
  const clean = trimmed.replace(/^ต\./, '').replace(/^ตำบล/, '').trim();
  return `ตำบล${clean}`;
}

export default function NongHan3DMap({
  areaData,
  rawRecords = [],
  tall = false,
  privacyMode = false,
}: NongHan3DMapProps) {
  // Clean, comfortable 3D angle by default so labels & shapes never overlap
  const [rotateZ, setRotateZ] = useState(0);
  const [tiltX, setTiltX] = useState(26);
  const [zoom, setZoom] = useState(1);
  const [colorMode, setColorMode] = useState<'district' | 'risk'>('district');
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startRot: number;
    startTilt: number;
  }>({ active: false, startX: 0, startY: 0, startRot: 0, startTilt: 26 });

  const maxTotal = useMemo(
    () => Math.max(1, ...areaData.map((a) => a.total)),
    [areaData]
  );

  const nodes = useMemo(() => {
    const dataByNorm = new Map<string, Area3DItem>();
    areaData.forEach((item) => {
      dataByNorm.set(normalizeSubDistrict(item.name), item);
    });

    return SUB_DISTRICTS.map((shape) => {
      const stat = dataByNorm.get(shape.fullName) || {
        name: shape.fullName,
        ปกติ: 0,
        เฝ้าระวัง: 0,
        พบแพทย์: 0,
        total: 0,
      };
      const riskCount = stat.พบแพทย์ + stat.เฝ้าระวัง;
      const riskPct = stat.total > 0 ? Math.round((riskCount / stat.total) * 100) : 0;

      const mooMap: Record<string, { total: number; red: number; yellow: number }> = {};
      const urgentCases: RawRecord3D[] = [];

      rawRecords.forEach((r) => {
        if (normalizeSubDistrict(r.subDistrict || '') === shape.fullName) {
          const moo = r.addressMoo ? `หมู่ ${r.addressMoo}` : 'ไม่ระบุหมู่';
          if (!mooMap[moo]) mooMap[moo] = { total: 0, red: 0, yellow: 0 };
          mooMap[moo].total += 1;
          if (r.levelLabel?.includes('พบแพทย์')) {
            mooMap[moo].red += 1;
            urgentCases.push(r);
          } else if (r.levelLabel?.includes('เฝ้าระวัง')) {
            mooMap[moo].yellow += 1;
            if ((Number(r.score) || 0) >= 3) urgentCases.push(r);
          }
        }
      });

      const villages = Object.entries(mooMap)
        .map(([moo, v]) => ({ moo, ...v }))
        .sort((a, b) => b.red - a.red || b.total - a.total);

      urgentCases.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));

      let riskFill = '#e2e8f0';
      let riskSide = '#94a3b8';
      let riskDot = '#94a3b8';
      if (stat.total > 0) {
        if (stat.พบแพทย์ > 0) {
          riskFill = '#fda4af';
          riskSide = '#e11d48';
          riskDot = '#e11d48';
        } else if (stat.เฝ้าระวัง > 0) {
          riskFill = '#fcd34d';
          riskSide = '#d97706';
          riskDot = '#d97706';
        } else {
          riskFill = '#6ee7b7';
          riskSide = '#059669';
          riskDot = '#059669';
        }
      }

      return {
        ...shape,
        ...stat,
        riskCount,
        riskPct,
        riskFill,
        riskSide,
        riskDot,
        villages,
        urgentCases: urgentCases.slice(0, 6),
      };
    });
  }, [areaData, rawRecords]);

  const selectedNode = useMemo(() => {
    if (selectedName) {
      return nodes.find((n) => n.fullName === selectedName) || null;
    }
    const withData = [...nodes].filter((n) => n.total > 0);
    withData.sort((a, b) => b.พบแพทย์ - a.พบแพทย์ || b.total - a.total);
    return withData[0] || nodes.find((n) => n.fullName === 'ตำบลหนองหาน') || nodes[0];
  }, [nodes, selectedName]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startRot: rotateZ,
      startTilt: tiltX,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotateZ(Math.max(-55, Math.min(55, dragRef.current.startRot + dx * 0.3)));
    setTiltX(Math.max(0, Math.min(52, dragRef.current.startTilt - dy * 0.25)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="space-y-4">
      {/* Simple, Clean Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setColorMode('district')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              colorMode === 'district'
                ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🗺️ สีแยกตำบล
          </button>
          <button
            type="button"
            onClick={() => setColorMode('risk')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              colorMode === 'risk'
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🚦 สีระดับความเสี่ยง
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTiltX(26);
              setRotateZ(0);
              setZoom(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              tiltX > 10
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            มุมมอง 3D
          </button>
          <button
            type="button"
            onClick={() => {
              setTiltX(0);
              setRotateZ(0);
              setZoom(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              tiltX === 0
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            มองจากด้านบน
          </button>
        </div>
      </div>

      {/* 3D Map Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full ${
          tall ? 'h-[420px] sm:h-[500px]' : 'h-[360px] sm:h-[420px]'
        } rounded-3xl overflow-hidden border border-amber-200/80 shadow-md select-none touch-none cursor-grab active:cursor-grabbing`}
        style={{
          background: 'linear-gradient(145deg, #fdfaf3 0%, #f5ebd7 100%)',
        }}
      >
        {/* Top Hint */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 bg-white/90 backdrop-blur-sm border border-amber-200/80 rounded-xl px-3 py-1.5 shadow-xs">
          <p className="text-xs font-bold text-slate-800">
            📍 แตะชื่อตำบลบนแผนที่เพื่อดูข้อมูลคนไข้
          </p>
        </div>

        {/* Zoom Buttons */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm shadow border border-slate-200 flex items-center justify-center"
            aria-label="ซูมเข้า"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm shadow border border-slate-200 flex items-center justify-center"
            aria-label="ซูมออก"
          >
            −
          </button>
        </div>

        {/* 3D Plane */}
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ perspective: '1200px' }}
        >
          <div
            className="relative w-[330px] h-[230px] sm:w-[560px] sm:h-[390px] transition-transform duration-200 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `scale(${zoom}) rotateX(${tiltX}deg) rotateZ(${rotateZ}deg)`,
            }}
          >
            {/* 3D Extruded Thickness Shadow */}
            {[14, 9, 4].map((depth, idx) => (
              <svg
                key={depth}
                viewBox="0 0 600 420"
                className="pointer-events-none absolute inset-0 w-full h-full"
                style={{
                  transform: `translateZ(${-depth}px) translateY(${depth * 0.45}px)`,
                  filter: idx === 0 ? 'drop-shadow(0 16px 18px rgba(60,40,20,0.32))' : undefined,
                }}
              >
                {nodes.map((n) => (
                  <path
                    key={`side-${depth}-${n.fullName}`}
                    d={n.path}
                    fill={colorMode === 'district' ? n.sideColor : n.riskSide}
                    stroke={colorMode === 'district' ? n.sideColor : n.riskSide}
                    strokeWidth={1.5}
                  />
                ))}
              </svg>
            ))}

            {/* Top Interactive 12 Sub-districts */}
            <svg
              viewBox="0 0 600 420"
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'translateZ(0px)' }}
            >
              {nodes.map((n) => {
                const isSelected = selectedNode?.fullName === n.fullName;
                const fill = colorMode === 'district' ? n.mapColor : n.riskFill;
                return (
                  <path
                    key={n.fullName}
                    d={n.path}
                    fill={fill}
                    fillOpacity={isSelected ? 1 : 0.88}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 4 : 2}
                    className="cursor-pointer transition-all duration-150 hover:brightness-105"
                    onClick={() => setSelectedName(n.fullName)}
                  />
                );
              })}

              {/* Nong Han Lake */}
              <path
                d="M 244 176 Q 268 164 282 182 Q 292 198 270 212 Q 248 214 242 195 Z"
                fill="#38bdf8"
                stroke="#e0f2fe"
                strokeWidth="1.5"
                className="pointer-events-none"
              />

              {/* Highway 22 */}
              <path
                d="M 48 242 Q 180 228 292 232 T 552 204"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3"
                strokeLinecap="round"
                className="pointer-events-none opacity-85"
              />
            </svg>

            {/* Clean, Non-Overlapping Sub-district Pills + Short 3D Elevation */}
            {nodes.map((node) => {
              const isSelected = selectedNode?.fullName === node.fullName;
              const liftZ =
                node.total === 0 ? 4 : Math.round(6 + (node.total / maxTotal) * 22);

              return (
                <button
                  key={`label-${node.fullName}`}
                  type="button"
                  onClick={() => setSelectedName(node.fullName)}
                  className="absolute cursor-pointer focus:outline-none group"
                  style={{
                    left: `${node.cx}%`,
                    top: `${node.cy}%`,
                    transform: `translate(-50%, -50%) translateZ(${liftZ}px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                  }}
                >
                  <div
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap shadow-md border transition-transform ${
                      isSelected
                        ? 'bg-slate-900 text-white border-white scale-110 ring-2 ring-sky-400'
                        : 'bg-white/95 text-slate-800 border-slate-200 group-hover:scale-105'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: node.riskDot }}
                    />
                    <span>{node.short}</span>
                    {node.total > 0 && (
                      <span
                        className={`px-1 rounded-full text-[9px] font-extrabold ${
                          isSelected
                            ? 'bg-sky-500 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {node.total}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Bottom Legend */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-xl px-3 py-1.5 text-[11px] text-slate-700 flex flex-wrap items-center gap-3 shadow-xs">
            <span className="inline-flex items-center gap-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> มีเคสส่งพบแพทย์
            </span>
            <span className="inline-flex items-center gap-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> มีเคสเฝ้าระวัง
            </span>
            <span className="inline-flex items-center gap-1 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> ปกติทั้งหมด
            </span>
          </div>
        </div>
      </div>

      {/* Quick Tap Grid of All 12 Sub-districts (Super Easy on Smartphones) */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {nodes.map((n) => {
          const isSelected = selectedNode?.fullName === n.fullName;
          return (
            <button
              key={`btn-${n.fullName}`}
              type="button"
              onClick={() => setSelectedName(n.fullName)}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold truncate">{n.short}</span>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected ? '#ffffff' : n.riskDot,
                  }}
                />
              </div>
              <p
                className={`text-[10px] mt-0.5 ${
                  isSelected ? 'text-sky-100' : 'text-slate-500'
                }`}
              >
                {n.total} ราย {n.พบแพทย์ > 0 ? `(🔴${n.พบแพทย์})` : ''}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Sub-district Detail Card */}
      {selectedNode && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                📍 {selectedNode.fullName} ({selectedNode.eng})
              </h3>
              <p className="text-xs text-slate-500">
                ผู้รับการคัดกรองทั้งหมด {selectedNode.total} ราย · อัตราเสี่ยง {selectedNode.riskPct}%
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                🟢 ปกติ {selectedNode.ปกติ}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                🟡 เฝ้าระวัง {selectedNode.เฝ้าระวัง}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800">
                🔴 พบแพทย์ {selectedNode.พบแพทย์}
              </span>
            </div>
          </div>

          {selectedNode.villages.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                กระจายตามหมู่บ้านใน{selectedNode.fullName}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedNode.villages.map((v) => (
                  <span
                    key={v.moo}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border ${
                      v.red > 0
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : v.yellow > 0
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>{v.moo}:</span>
                    <span>{v.total} ราย</span>
                    {v.red > 0 && <span className="text-[10px]">(🔴{v.red})</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {selectedNode.urgentCases.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <p className="text-[11px] font-bold text-rose-600 mb-1.5">
                🚨 เคสเร่งด่วนใน{selectedNode.fullName}:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedNode.urgentCases.map((c, idx) => (
                  <div
                    key={c.id || idx}
                    className="rounded-xl bg-rose-50/70 border border-rose-200/80 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {privacyMode
                          ? `${maskName(c.firstName)} ${maskName(c.lastName)}`
                          : `${c.firstName || ''} ${c.lastName || ''}`}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {c.addressMoo ? `หมู่ ${c.addressMoo}` : ''} · {c.score} คะแนน
                      </p>
                    </div>
                    {c.phoneNumber && (
                      <a
                        href={`tel:${String(c.phoneNumber).replace(/^'/, '')}`}
                        className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-bold text-sky-700 shrink-0"
                      >
                        โทร
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
