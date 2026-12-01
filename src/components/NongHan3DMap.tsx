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

// Geographic layout on a 100x100% plane (x = West->East, y = North->South)
const SUB_DISTRICT_POS: Record<string, { x: number; y: number; short: string }> = {
  'ตำบลบ้านยา': { x: 46, y: 16, short: 'บ้านยา' },
  'ตำบลหนองสระปลา': { x: 67, y: 15, short: 'หนองสระปลา' },
  'ตำบลสร้อยพร้าว': { x: 31, y: 24, short: 'สร้อยพร้าว' },
  'ตำบลบ้านเชียง': { x: 84, y: 27, short: 'บ้านเชียง' },
  'ตำบลหนองไผ่': { x: 24, y: 45, short: 'หนองไผ่' },
  'ตำบลหนองหาน': { x: 49, y: 47, short: 'หนองหาน' },
  'ตำบลหนองเม็ก': { x: 75, y: 49, short: 'หนองเม็ก' },
  'ตำบลผักตบ': { x: 14, y: 63, short: 'ผักตบ' },
  'ตำบลโพนงาม': { x: 24, y: 80, short: 'โพนงาม' },
  'ตำบลพังงู': { x: 44, y: 82, short: 'พังงู' },
  'ตำบลดอนหายโศก': { x: 59, y: 74, short: 'ดอนหายโศก' },
  'ตำบลสะแบง': { x: 75, y: 76, short: 'สะแบง' },
};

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
  const [rotateZ, setRotateZ] = useState(-26);
  const [tiltX, setTiltX] = useState(58);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(false);
  const [theme, setTheme] = useState<'night' | 'day'>('night');
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'risk'>('all');

  // Pointer drag-to-orbit state
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startRot: number;
    startTilt: number;
  }>({ active: false, startX: 0, startY: 0, startRot: -26, startTilt: 58 });

  useEffect(() => {
    if (!autoRotate) return;
    const id = setInterval(() => {
      setRotateZ((prev) => {
        const next = prev + 0.45;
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

    return Object.entries(SUB_DISTRICT_POS).map(([fullName, pos]) => {
      const stat = dataByNorm.get(fullName) || {
        name: fullName,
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
        if (normalizeSubDistrict(r.subDistrict || '') === fullName) {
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

      return {
        fullName,
        short: pos.short,
        x: pos.x,
        y: pos.y,
        ...stat,
        riskCount,
        riskPct,
        villages,
        urgentCases: urgentCases.slice(0, 5),
      };
    });
  }, [areaData, rawRecords]);

  const visibleNodes = useMemo(() => {
    if (filterMode === 'risk') {
      return nodes.filter((n) => n.พบแพทย์ > 0 || n.เฝ้าระวัง > 0 || n.total === 0);
    }
    return nodes;
  }, [nodes, filterMode]);

  const selectedNode = useMemo(() => {
    if (selectedName) {
      return nodes.find((n) => n.fullName === selectedName) || null;
    }
    const withData = [...nodes].filter((n) => n.total > 0);
    withData.sort((a, b) => b.พบแพทย์ - a.พบแพทย์ || b.total - a.total);
    return withData[0] || nodes[5];
  }, [nodes, selectedName]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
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
    setTiltX(Math.max(15, Math.min(75, dragRef.current.startTilt - dy * 0.3)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const isNight = theme === 'night';

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              filterMode === 'all'
                ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ทุกตำบล (12 ตำบล)
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('risk')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              filterMode === 'risk'
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            🔴🟡 เฉพาะพื้นที่เสี่ยง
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
            onClick={() => setTheme((t) => (t === 'night' ? 'day' : 'night'))}
            className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            {isNight ? '☀️ โหมดสว่าง' : '🌙 โหมด Command'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(false);
              setTiltX(58);
              setRotateZ(-26);
              setZoom(1);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
          >
            รีเซ็ตมุม
          </button>
        </div>
      </div>

      {/* 3D Isometric Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full ${
          tall ? 'h-[430px] sm:h-[520px]' : 'h-[370px] sm:h-[430px]'
        } rounded-3xl overflow-hidden border shadow-xl select-none touch-none cursor-grab active:cursor-grabbing transition-colors duration-300 ${
          isNight
            ? 'bg-gradient-to-br from-slate-950 via-sky-950 to-slate-900 border-slate-800'
            : 'bg-gradient-to-br from-sky-100 via-emerald-50 to-slate-100 border-slate-200'
        }`}
      >
        {/* Ambient Radial Lighting */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isNight
              ? 'radial-gradient(circle at 50% 45%, rgba(14,165,233,0.22), transparent 68%)'
              : 'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.85), transparent 72%)',
          }}
        />

        {/* HUD Top Left */}
        <div
          className={`pointer-events-none absolute top-3 left-3 z-20 backdrop-blur-md border rounded-2xl px-3.5 py-2 ${
            isNight
              ? 'bg-slate-900/75 border-white/15 text-white'
              : 'bg-white/85 border-slate-200 text-slate-800 shadow-sm'
          }`}
        >
          <p className={`text-xs font-bold ${isNight ? 'text-sky-300' : 'text-sky-700'}`}>
            🧊 โมเดล 3D พื้นที่ อ.หนองหาน
          </p>
          <p className={`text-[10px] ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
            ลากเพื่อหมุนมุมมอง · แตะเสาเพื่อดูรายละเอียด
          </p>
        </div>

        {/* Zoom Controls Top Right */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-sm shadow-md border border-slate-200 flex items-center justify-center"
            aria-label="ซูมเข้า"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
            className="w-8 h-8 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-sm shadow-md border border-slate-200 flex items-center justify-center"
            aria-label="ซูมออก"
          >
            −
          </button>
        </div>

        {/* 3D Perspective Viewport */}
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ perspective: '1100px' }}
        >
          <div
            className="relative w-[300px] h-[250px] sm:w-[430px] sm:h-[330px] transition-transform duration-150 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `scale(${zoom}) rotateX(${tiltX}deg) rotateZ(${rotateZ}deg)`,
            }}
          >
            {/* 3D Extruded Terrain Base Slab (Bottom shadow + Side walls + Top terrain) */}
            <div
              className="absolute inset-0 rounded-[40px]"
              style={{
                background: isNight ? '#020617' : '#94a3b8',
                transform: 'translateZ(-14px)',
                boxShadow: isNight
                  ? '0 30px 70px rgba(0,0,0,0.85)'
                  : '0 26px 55px rgba(15,23,42,0.28)',
              }}
            />
            <div
              className="absolute inset-0 rounded-[40px]"
              style={{
                background: isNight ? '#0f172a' : '#cbd5e1',
                transform: 'translateZ(-7px)',
              }}
            />

            {/* Top Realistic Terrain Surface */}
            <div
              className={`absolute inset-0 rounded-[40px] border-2 overflow-hidden ${
                isNight ? 'border-sky-400/40' : 'border-white'
              }`}
              style={{
                background: isNight
                  ? 'linear-gradient(145deg, #0b132b 0%, #0f2942 50%, #091e34 100%)'
                  : 'linear-gradient(145deg, #dcfce7 0%, #e0f2fe 52%, #ecfeff 100%)',
                transform: 'translateZ(0px)',
              }}
            >
              {/* Topographic Map SVG (Contour lines, Highway 22, Nong Han Lake, Compass) */}
              <svg
                viewBox="0 0 400 300"
                className="w-full h-full opacity-65 pointer-events-none"
                preserveAspectRatio="none"
              >
                {/* Grid */}
                <defs>
                  <pattern id="grid3d" width="25" height="25" patternUnits="userSpaceOnUse">
                    <path
                      d="M 25 0 L 0 0 0 25"
                      fill="none"
                      stroke={isNight ? 'rgba(56,189,248,0.12)' : 'rgba(14,116,144,0.1)'}
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="400" height="300" fill="url(#grid3d)" />

                {/* Topographic contour rings */}
                <ellipse
                  cx="200"
                  cy="145"
                  rx="155"
                  ry="110"
                  fill="none"
                  stroke={isNight ? 'rgba(56,189,248,0.18)' : 'rgba(16,185,129,0.2)'}
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <ellipse
                  cx="200"
                  cy="145"
                  rx="105"
                  ry="72"
                  fill="none"
                  stroke={isNight ? 'rgba(56,189,248,0.22)' : 'rgba(14,165,233,0.22)'}
                  strokeWidth="1.5"
                />

                {/* Nong Han Lake */}
                <path
                  d="M210,120 Q238,108 248,132 Q252,155 225,158 Q198,152 210,120 Z"
                  fill={isNight ? 'rgba(14,165,233,0.28)' : 'rgba(56,189,248,0.38)'}
                  stroke={isNight ? 'rgba(125,211,252,0.45)' : 'rgba(2,132,199,0.4)'}
                  strokeWidth="1.2"
                />

                {/* Highway 22 (West to East through Nong Han -> Nong Mek) */}
                <path
                  d="M 15 142 Q 120 135 196 142 T 388 148"
                  fill="none"
                  stroke={isNight ? 'rgba(250,204,21,0.45)' : 'rgba(245,158,11,0.55)'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* North-South Road */}
                <path
                  d="M 195 18 Q 192 90 196 142 T 182 282"
                  fill="none"
                  stroke={isNight ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.35)'}
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
              </svg>

              {/* North Compass Indicator */}
              <div
                className={`absolute top-3 right-4 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                  isNight
                    ? 'bg-slate-900/70 text-sky-300 border-sky-400/30'
                    : 'bg-white/80 text-sky-700 border-sky-200'
                }`}
              >
                N ▲ เหนือ
              </div>
            </div>

            {/* 3D Hospital Landmark Building (รพ.หนองหาน) */}
            <div
              className="pointer-events-none absolute"
              style={{
                left: '51%',
                top: '49%',
                transform: 'translate(-50%, -50%) translateZ(2px)',
                transformStyle: 'preserve-3d',
              }}
            >
              <div
                className="w-6 h-6 rounded-lg bg-sky-500 border border-white/80 shadow-[0_0_20px_rgba(14,165,233,0.8)] flex items-center justify-center text-[11px]"
                style={{ transform: 'translateZ(10px)' }}
              >
                🏥
              </div>
              <div
                className="absolute left-1/2 -top-2 whitespace-nowrap"
                style={{
                  transform: `translate(-50%, -100%) translateZ(22px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                }}
              >
                <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[9px] font-bold border border-white/60 shadow-md">
                  รพ.หนองหาน
                </span>
              </div>
            </div>

            {/* Volumetric 4-Sided 3D Sub-district Pillars */}
            {visibleNodes.map((node) => {
              const isSelected = selectedNode?.fullName === node.fullName;
              const pillarSize = 20; // px footprint
              const totalH =
                node.total === 0 ? 10 : Math.round(20 + (node.total / maxTotal) * 95);

              // Stacked proportions (Green bottom, Yellow middle, Red top)
              const redH = node.total > 0 ? Math.round((node.พบแพทย์ / node.total) * totalH) : 0;
              const yellowH =
                node.total > 0 ? Math.round((node.เฝ้าระวัง / node.total) * totalH) : 0;
              const greenH = Math.max(0, totalH - redH - yellowH);

              let topCapColor = '#10b981';
              let frontColor = '#059669';
              let sideColor = '#047857';
              let glowColor = 'rgba(16,185,129,0.5)';

              if (node.total === 0) {
                topCapColor = '#64748b';
                frontColor = '#475569';
                sideColor = '#334155';
                glowColor = 'rgba(100,116,139,0.2)';
              } else if (node.พบแพทย์ > 0) {
                topCapColor = '#fb7185';
                frontColor = '#e11d48';
                sideColor = '#be123c';
                glowColor = 'rgba(244,63,94,0.65)';
              } else if (node.เฝ้าระวัง > 0) {
                topCapColor = '#fbbf24';
                frontColor = '#d97706';
                sideColor = '#b45309';
                glowColor = 'rgba(245,158,11,0.55)';
              }

              // Gradient representing stacked 3D layers on the pillar walls
              const greenPctEnd = totalH > 0 ? Math.round((greenH / totalH) * 100) : 100;
              const yellowPctEnd =
                totalH > 0 ? Math.round(((greenH + yellowH) / totalH) * 100) : 100;

              const stackedWallGradient =
                node.total === 0
                  ? frontColor
                  : `linear-gradient(to top, #10b981 0%, #10b981 ${greenPctEnd}%, #f59e0b ${greenPctEnd}%, #f59e0b ${yellowPctEnd}%, #f43f5e ${yellowPctEnd}%, #f43f5e 100%)`;

              const stackedSideGradient =
                node.total === 0
                  ? sideColor
                  : `linear-gradient(to top, #047857 0%, #047857 ${greenPctEnd}%, #b45309 ${greenPctEnd}%, #b45309 ${yellowPctEnd}%, #be123c ${yellowPctEnd}%, #be123c 100%)`;

              return (
                <button
                  key={node.fullName}
                  type="button"
                  onClick={() => setSelectedName(node.fullName)}
                  className="absolute cursor-pointer focus:outline-none"
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    width: `${pillarSize}px`,
                    height: `${pillarSize}px`,
                    transform: 'translate(-50%, -50%)',
                    transformStyle: 'preserve-3d',
                  }}
                  aria-label={`${node.fullName} ${node.total} ราย`}
                >
                  {/* Ground Shadow + Radar Beacon */}
                  <span
                    className="absolute -inset-2 rounded-full blur-[3px] opacity-55"
                    style={{
                      backgroundColor: '#020617',
                      transform: 'translateZ(1px)',
                    }}
                  />
                  {node.พบแพทย์ > 0 && (
                    <span
                      className="absolute -inset-2.5 rounded-full animate-ping opacity-45"
                      style={{
                        backgroundColor: topCapColor,
                        transform: 'translateZ(2px)',
                      }}
                    />
                  )}
                  {isSelected && (
                    <span
                      className="absolute -inset-3 rounded-full border-2 border-white shadow-[0_0_16px_rgba(255,255,255,0.9)]"
                      style={{ transform: 'translateZ(3px)' }}
                    />
                  )}

                  {/* 4-Sided Volumetric 3D Prism */}
                  <div
                    className="relative w-full h-full transition-transform duration-300"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Top Cap */}
                    <div
                      className="absolute inset-0 rounded-[4px] border border-white/75 flex items-center justify-center text-[9px] font-extrabold text-white"
                      style={{
                        backgroundColor: topCapColor,
                        boxShadow: `0 0 18px ${glowColor}`,
                        transform: `translateZ(${totalH}px)`,
                      }}
                    >
                      {node.total > 0 ? node.total : ''}
                    </div>

                    {/* Front Face (South) */}
                    <div
                      className="absolute left-0 right-0 bottom-0"
                      style={{
                        height: `${totalH}px`,
                        background: stackedWallGradient,
                        transformOrigin: 'bottom center',
                        transform: 'rotateX(-90deg)',
                      }}
                    />

                    {/* Back Face (North) */}
                    <div
                      className="absolute left-0 right-0 top-0"
                      style={{
                        height: `${totalH}px`,
                        background: stackedSideGradient,
                        transformOrigin: 'top center',
                        transform: 'rotateX(90deg)',
                      }}
                    />

                    {/* Right Face (East) */}
                    <div
                      className="absolute top-0 bottom-0 right-0"
                      style={{
                        width: `${totalH}px`,
                        background: stackedSideGradient,
                        transformOrigin: 'right center',
                        transform: 'rotateY(-90deg)',
                      }}
                    />

                    {/* Left Face (West) */}
                    <div
                      className="absolute top-0 bottom-0 left-0"
                      style={{
                        width: `${totalH}px`,
                        background: stackedWallGradient,
                        transformOrigin: 'left center',
                        transform: 'rotateY(90deg)',
                      }}
                    />
                  </div>

                  {/* Billboard Sub-district Label */}
                  <div
                    className="pointer-events-none absolute left-1/2 -top-2 whitespace-nowrap"
                    style={{
                      transform: `translate(-50%, -100%) translateZ(${totalH + 14}px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                    }}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold shadow-md border ${
                        isSelected
                          ? 'bg-white text-slate-900 border-sky-500 scale-110'
                          : isNight
                            ? 'bg-slate-900/85 text-white border-white/20'
                            : 'bg-white/95 text-slate-800 border-slate-300'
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

        {/* Bottom Interactive Sliders & Legend */}
        <div className="absolute bottom-2.5 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-2xl px-3.5 py-2 text-[11px] text-white">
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
                min={15}
                max={75}
                value={tiltX}
                onChange={(e) => setTiltX(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </label>
          </div>
          <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-slate-300 shrink-0">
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

      {/* Selected Sub-district 3D Detail Panel */}
      {selectedNode && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                📍 {selectedNode.fullName} · อำเภอหนองหาน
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
