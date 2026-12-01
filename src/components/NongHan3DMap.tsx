'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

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
}

interface SubDistrictShape {
  fullName: string;
  short: string;
  eng: string;
  path: string;
  cx: number; // % of 600 width
  cy: number; // % of 420 height
  mapColor: string;
  sideColor: string;
}

// Exact 12 sub-district polygons matching the Nong Han District map layout (viewBox 0 0 600 420)
const SUB_DISTRICTS: SubDistrictShape[] = [
  {
    fullName: 'ตำบลสะแบง',
    short: 'ต.สะแบง',
    eng: 'Sabaeng',
    path: 'M 255 28 L 285 16 L 315 28 L 352 46 L 356 84 L 306 96 L 266 94 L 250 62 Z',
    cx: 50.5,
    cy: 14.5,
    mapColor: '#d92662',
    sideColor: '#9f1239',
  },
  {
    fullName: 'ตำบลดอนหายโศก',
    short: 'ต.ดอนหายโศก',
    eng: 'Don Hai Sok',
    path: 'M 68 88 L 118 76 L 166 78 L 184 96 L 176 178 L 146 218 L 114 196 L 78 168 L 62 126 Z',
    cx: 20.5,
    cy: 33.5,
    mapColor: '#9353a6',
    sideColor: '#6b21a8',
  },
  {
    fullName: 'ตำบลสร้อยพร้าว',
    short: 'ต.สร้อยพร้าว',
    eng: 'Soi Phrao',
    path: 'M 184 96 L 222 86 L 266 94 L 254 152 L 224 192 L 210 226 L 146 218 L 176 178 Z',
    cx: 34.5,
    cy: 36.5,
    mapColor: '#f7c57c',
    sideColor: '#d97706',
  },
  {
    fullName: 'ตำบลโพนงาม',
    short: 'ต.โพนงาม',
    eng: 'Phon Ngam',
    path: 'M 62 126 L 78 168 L 114 196 L 146 218 L 122 252 L 42 262 L 48 205 Z',
    cx: 15.2,
    cy: 52.5,
    mapColor: '#0f6838',
    sideColor: '#064e3b',
  },
  {
    fullName: 'ตำบลผักตบ',
    short: 'ต.ผักตบ',
    eng: 'Phak Top',
    path: 'M 146 218 L 210 226 L 228 242 L 204 294 L 180 318 L 96 292 L 66 260 L 122 252 Z',
    cx: 26.5,
    cy: 63.5,
    mapColor: '#f3b24a',
    sideColor: '#b45309',
  },
  {
    fullName: 'ตำบลหนองหาน',
    short: 'ต.หนองหาน',
    eng: 'Nong Han',
    path: 'M 266 94 L 306 96 L 356 84 L 380 128 L 366 196 L 348 274 L 318 292 L 258 272 L 204 294 L 228 242 L 210 226 L 224 192 L 254 152 Z',
    cx: 49.0,
    cy: 47.0,
    mapColor: '#e85a34',
    sideColor: '#9a3412',
  },
  {
    fullName: 'ตำบลหนองไผ่',
    short: 'ต.หนองไผ่',
    eng: 'Nong Phai',
    path: 'M 204 294 L 258 272 L 318 292 L 324 328 L 250 326 L 180 318 Z',
    cx: 42.5,
    cy: 72.0,
    mapColor: '#f2a7b8',
    sideColor: '#be185d',
  },
  {
    fullName: 'ตำบลพังงู',
    short: 'ต.พังงู',
    eng: 'Phang Ngu',
    path: 'M 244 326 L 324 328 L 358 312 L 378 338 L 378 378 L 288 398 L 258 408 L 246 376 Z',
    cx: 51.5,
    cy: 85.5,
    mapColor: '#0e6939',
    sideColor: '#064e3b',
  },
  {
    fullName: 'ตำบลหนองเม็ก',
    short: 'ต.หนองเม็ก',
    eng: 'Nong Mek',
    path: 'M 366 196 L 424 198 L 434 252 L 428 286 L 398 308 L 378 338 L 358 312 L 324 328 L 318 292 L 348 274 Z',
    cx: 63.0,
    cy: 62.5,
    mapColor: '#1a85c8',
    sideColor: '#075985',
  },
  {
    fullName: 'ตำบลบ้านเชียง',
    short: 'ต.บ้านเชียง',
    eng: 'Ban Chiang',
    path: 'M 380 128 L 432 106 L 472 78 L 512 88 L 494 148 L 486 198 L 424 198 L 366 196 Z',
    cx: 73.5,
    cy: 35.5,
    mapColor: '#a66832',
    sideColor: '#78350f',
  },
  {
    fullName: 'ตำบลบ้านยา',
    short: 'ต.บ้านยา',
    eng: 'Ban Ya',
    path: 'M 512 88 L 548 112 L 568 158 L 542 194 L 486 198 L 494 148 Z',
    cx: 86.5,
    cy: 36.5,
    mapColor: '#f7ea2c',
    sideColor: '#ca8a04',
  },
  {
    fullName: 'ตำบลหนองสระปลา',
    short: 'ต.หนองสระปลา',
    eng: 'Nong Sa Pla',
    path: 'M 424 198 L 486 198 L 542 194 L 564 218 L 546 258 L 478 278 L 434 252 Z',
    cx: 81.0,
    cy: 55.0,
    mapColor: '#5c2d91',
    sideColor: '#3b0764',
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
}: NongHan3DMapProps) {
  const [rotateZ, setRotateZ] = useState(-10);
  const [tiltX, setTiltX] = useState(48);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(false);
  const [colorMode, setColorMode] = useState<'risk' | 'district'>('risk');
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startRot: number;
    startTilt: number;
  }>({ active: false, startX: 0, startY: 0, startRot: -10, startTilt: 48 });

  useEffect(() => {
    if (!autoRotate) return;
    const id = setInterval(() => {
      setRotateZ((prev) => {
        const next = prev + 0.35;
        return next > 180 ? next - 360 : next;
      });
    }, 30);
    return () => clearInterval(id);
  }, [autoRotate]);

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

      let riskFill = '#cbd5e1';
      let riskSide = '#94a3b8';
      if (stat.total > 0) {
        if (stat.พบแพทย์ > 0) {
          riskFill = '#f43f5e';
          riskSide = '#be123c';
        } else if (stat.เฝ้าระวัง > 0) {
          riskFill = '#f59e0b';
          riskSide = '#b45309';
        } else {
          riskFill = '#10b981';
          riskSide = '#047857';
        }
      }

      return {
        ...shape,
        ...stat,
        riskCount,
        riskPct,
        riskFill,
        riskSide,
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
    setAutoRotate(false);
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
    setRotateZ(Math.max(-180, Math.min(180, dragRef.current.startRot + dx * 0.4)));
    setTiltX(Math.max(12, Math.min(72, dragRef.current.startTilt - dy * 0.3)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setColorMode('risk')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              colorMode === 'risk'
                ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🚦 สีตามระดับความเสี่ยง
          </button>
          <button
            type="button"
            onClick={() => setColorMode('district')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              colorMode === 'district'
                ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🗺️ สีตามเขตตำบลจริง
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              autoRotate
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {autoRotate ? '⏸ หยุดหมุน' : '🔄 หมุนอัตโนมัติ'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setTiltX(48);
              setRotateZ(-10);
              setZoom(1);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
          >
            รีเซ็ตมุม
          </button>
        </div>
      </div>

      {/* 3D Isometric Map Stage (Warm Parchment / Topographic Relief Aesthetic) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full ${
          tall ? 'h-[450px] sm:h-[540px]' : 'h-[390px] sm:h-[450px]'
        } rounded-3xl overflow-hidden border border-amber-200/80 shadow-xl select-none touch-none cursor-grab active:cursor-grabbing`}
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #fdf8ee 0%, #f5ebd6 60%, #eadbbf 100%)',
        }}
      >
        {/* Subtle Paper Topographic Lines Overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 20% 25%, transparent 0, transparent 28px, rgba(180,140,90,0.22) 29px, transparent 30px)',
          }}
        />

        {/* HUD Top Left */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 bg-white/90 backdrop-blur-md border border-amber-200 rounded-2xl px-3.5 py-2 shadow-sm">
          <p className="text-xs font-bold text-slate-900">
            🧊 แผนที่ 3D เขตอำเภอหนองหาน (12 ตำบล)
          </p>
          <p className="text-[10px] text-slate-500">
            ลากเพื่อหมุนมุมมอง · แตะตำบลหรือเสาเพื่อดูข้อมูลคนไข้
          </p>
        </div>

        {/* Zoom Controls Top Right */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white/95 hover:bg-white text-slate-800 font-bold text-sm shadow-md border border-slate-200 flex items-center justify-center"
            aria-label="ซูมเข้า"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white/95 hover:bg-white text-slate-800 font-bold text-sm shadow-md border border-slate-200 flex items-center justify-center"
            aria-label="ซูมออก"
          >
            −
          </button>
        </div>

        {/* Compass Rose (Bottom Left above sliders) */}
        <div className="pointer-events-none absolute bottom-14 left-4 z-10 hidden sm:flex flex-col items-center opacity-75">
          <span className="text-[10px] font-extrabold text-amber-900">N</span>
          <div className="w-9 h-9 rounded-full border-2 border-amber-800/50 flex items-center justify-center text-amber-900 text-sm font-bold bg-white/40">
            ✦
          </div>
        </div>

        {/* 3D Perspective Viewport */}
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ perspective: '1150px' }}
        >
          <div
            className="relative w-[320px] h-[225px] sm:w-[540px] sm:h-[378px] transition-transform duration-150 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `scale(${zoom}) rotateX(${tiltX}deg) rotateZ(${rotateZ}deg)`,
            }}
          >
            {/* 3D Extruded Depth Layers of the 12 Sub-district Polygons */}
            {[14, 10, 6].map((depth, idx) => (
              <svg
                key={depth}
                viewBox="0 0 600 420"
                className="pointer-events-none absolute inset-0 w-full h-full"
                style={{
                  transform: `translateZ(${-depth}px) translateY(${depth * 0.45}px)`,
                  filter: idx === 0 ? 'drop-shadow(0 18px 20px rgba(60,40,20,0.42))' : undefined,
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

            {/* Top Interactive Sub-district Polygons */}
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
                    fillOpacity={isSelected ? 1 : 0.9}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 3.5 : 1.8}
                    className="cursor-pointer transition-all duration-200 hover:brightness-110"
                    onClick={() => setSelectedName(n.fullName)}
                  />
                );
              })}

              {/* Nong Han Lake Landmark */}
              <path
                d="M 244 176 Q 268 164 282 182 Q 292 198 270 212 Q 248 214 242 195 Z"
                fill="#38bdf8"
                stroke="#e0f2fe"
                strokeWidth="1.5"
                className="pointer-events-none"
              />

              {/* Highway 22 (West to East) */}
              <path
                d="M 48 242 Q 180 228 292 232 T 552 204"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="pointer-events-none opacity-90"
              />
              <g transform="translate(232, 224)" className="pointer-events-none">
                <rect x="0" y="0" width="22" height="14" rx="3" fill="#ffffff" stroke="#334155" strokeWidth="1" />
                <text x="11" y="10.5" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#0f172a">
                  22
                </text>
              </g>
            </svg>

            {/* Landmarks: Hospital in Nong Han & Ban Chiang */}
            <div
              className="pointer-events-none absolute"
              style={{
                left: '51%',
                top: '50%',
                transform: `translate(-50%, -50%) translateZ(8px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
              }}
            >
              <span className="px-1.5 py-0.5 rounded-full bg-sky-600 text-white text-[9px] font-bold border border-white shadow-md whitespace-nowrap">
                🏥 รพ.หนองหาน
              </span>
            </div>

            <div
              className="pointer-events-none absolute"
              style={{
                left: '74%',
                top: '41%',
                transform: `translate(-50%, -50%) translateZ(6px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
              }}
            >
              <span className="text-sm drop-shadow">🏺</span>
            </div>

            {/* 3D Volumetric Patient Pillars rising from each Sub-district */}
            {nodes.map((node) => {
              const isSelected = selectedNode?.fullName === node.fullName;
              const pillarSize = 15;
              const totalH =
                node.total === 0 ? 6 : Math.round(16 + (node.total / maxTotal) * 86);

              const redH = node.total > 0 ? Math.round((node.พบแพทย์ / node.total) * totalH) : 0;
              const yellowH =
                node.total > 0 ? Math.round((node.เฝ้าระวัง / node.total) * totalH) : 0;
              const greenH = Math.max(0, totalH - redH - yellowH);

              const greenPctEnd = totalH > 0 ? Math.round((greenH / totalH) * 100) : 100;
              const yellowPctEnd =
                totalH > 0 ? Math.round(((greenH + yellowH) / totalH) * 100) : 100;

              const wallGrad =
                node.total === 0
                  ? '#94a3b8'
                  : `linear-gradient(to top, #10b981 0%, #10b981 ${greenPctEnd}%, #f59e0b ${greenPctEnd}%, #f59e0b ${yellowPctEnd}%, #f43f5e ${yellowPctEnd}%, #f43f5e 100%)`;

              const sideGrad =
                node.total === 0
                  ? '#64748b'
                  : `linear-gradient(to top, #047857 0%, #047857 ${greenPctEnd}%, #b45309 ${greenPctEnd}%, #b45309 ${yellowPctEnd}%, #be123c ${yellowPctEnd}%, #be123c 100%)`;

              const capColor =
                node.total === 0
                  ? '#cbd5e1'
                  : node.พบแพทย์ > 0
                    ? '#f43f5e'
                    : node.เฝ้าระวัง > 0
                      ? '#f59e0b'
                      : '#10b981';

              return (
                <button
                  key={`pillar-${node.fullName}`}
                  type="button"
                  onClick={() => setSelectedName(node.fullName)}
                  className="absolute cursor-pointer focus:outline-none"
                  style={{
                    left: `${node.cx}%`,
                    top: `${node.cy}%`,
                    width: `${pillarSize}px`,
                    height: `${pillarSize}px`,
                    transform: 'translate(-50%, -50%)',
                    transformStyle: 'preserve-3d',
                  }}
                  aria-label={`${node.fullName} ${node.total} ราย`}
                >
                  {/* Pulse Beacon for Red cases */}
                  {node.พบแพทย์ > 0 && (
                    <span
                      className="absolute -inset-2 rounded-full animate-ping opacity-50 bg-rose-500"
                      style={{ transform: 'translateZ(2px)' }}
                    />
                  )}

                  {/* Volumetric 4-sided 3D Bar */}
                  {node.total > 0 && (
                    <div
                      className="relative w-full h-full"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <div
                        className="absolute inset-0 rounded-[3px] border border-white flex items-center justify-center text-[8px] font-extrabold text-white shadow-md"
                        style={{
                          backgroundColor: capColor,
                          transform: `translateZ(${totalH}px)`,
                        }}
                      >
                        {node.total}
                      </div>
                      <div
                        className="absolute left-0 right-0 bottom-0"
                        style={{
                          height: `${totalH}px`,
                          background: wallGrad,
                          transformOrigin: 'bottom center',
                          transform: 'rotateX(-90deg)',
                        }}
                      />
                      <div
                        className="absolute left-0 right-0 top-0"
                        style={{
                          height: `${totalH}px`,
                          background: sideGrad,
                          transformOrigin: 'top center',
                          transform: 'rotateX(90deg)',
                        }}
                      />
                      <div
                        className="absolute top-0 bottom-0 right-0"
                        style={{
                          width: `${totalH}px`,
                          background: sideGrad,
                          transformOrigin: 'right center',
                          transform: 'rotateY(-90deg)',
                        }}
                      />
                      <div
                        className="absolute top-0 bottom-0 left-0"
                        style={{
                          width: `${totalH}px`,
                          background: wallGrad,
                          transformOrigin: 'left center',
                          transform: 'rotateY(90deg)',
                        }}
                      />
                    </div>
                  )}

                  {/* Floating Thai Sub-district Label */}
                  <div
                    className="pointer-events-none absolute left-1/2 -top-1.5 whitespace-nowrap"
                    style={{
                      transform: `translate(-50%, -100%) translateZ(${(node.total > 0 ? totalH : 4) + 12}px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                    }}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold shadow border ${
                        isSelected
                          ? 'bg-slate-900 text-white border-white scale-110'
                          : 'bg-white/95 text-slate-800 border-slate-300/80'
                      }`}
                    >
                      {node.short}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Sliders & Legend */}
        <div className="absolute bottom-2.5 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 backdrop-blur-md border border-white/15 rounded-2xl px-3.5 py-2 text-[11px] text-white">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <label className="flex items-center gap-1.5 flex-1">
              <span className="text-slate-300 shrink-0">หมุน:</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={rotateZ}
                onChange={(e) => {
                  setAutoRotate(false);
                  setRotateZ(Number(e.target.value));
                }}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5 flex-1">
              <span className="text-slate-300 shrink-0">เอียง:</span>
              <input
                type="range"
                min={12}
                max={72}
                value={tiltX}
                onChange={(e) => setTiltX(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </label>
          </div>
          <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-slate-200 shrink-0">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> ปกติ
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> เฝ้าระวัง
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> ส่งพบแพทย์
            </span>
          </div>
        </div>
      </div>

      {/* Selected Sub-district Detail Card */}
      {selectedNode && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                📍 {selectedNode.fullName} ({selectedNode.eng}) · อ.หนองหาน
              </h3>
              <p className="text-xs text-slate-500">
                ผู้รับการคัดกรองทั้งหมด {selectedNode.total} ราย · อัตราเสี่ยง {selectedNode.riskPct}%
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                🟢 {selectedNode.ปกติ}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                🟡 {selectedNode.เฝ้าระวัง}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800">
                🔴 {selectedNode.พบแพทย์}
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
                        {c.firstName} {c.lastName}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {c.addressMoo ? `หมู่ ${c.addressMoo}` : ''} · {c.score} คะแนน
                      </p>
                    </div>
                    {c.phoneNumber && (
                      <a
                        href={`tel:${String(c.phoneNumber).replace(/^'/, '')}`}
                        className="px-2 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-bold text-sky-700 shrink-0"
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
