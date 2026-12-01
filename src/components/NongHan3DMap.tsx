'use client';

import React, { useMemo, useState } from 'react';

export interface Area3DItem {
  name: string;
  ปกติ: number;
  เฝ้าระวัง: number;
  พบแพทย์: number;
  total: number;
}

interface NongHan3DMapProps {
  areaData: Area3DItem[];
  rawRecords?: Array<{
    subDistrict?: string;
    addressMoo?: string;
    levelLabel?: string;
  }>;
}

// Geographic layout on a 100x100% plane (x = West->East, y = North->South)
// Matches real relative geography of Nong Han District, Udon Thani
const SUB_DISTRICT_POS: Record<string, { x: number; y: number; short: string }> = {
  'ตำบลบ้านยา': { x: 46, y: 15, short: 'บ้านยา' },
  'ตำบลหนองสระปลา': { x: 66, y: 14, short: 'หนองสระปลา' },
  'ตำบลสร้อยพร้าว': { x: 32, y: 24, short: 'สร้อยพร้าว' },
  'ตำบลบ้านเชียง': { x: 85, y: 26, short: 'บ้านเชียง' },
  'ตำบลหนองไผ่': { x: 24, y: 44, short: 'หนองไผ่' },
  'ตำบลหนองหาน': { x: 48, y: 46, short: 'หนองหาน' },
  'ตำบลหนองเม็ก': { x: 74, y: 48, short: 'หนองเม็ก' },
  'ตำบลผักตบ': { x: 14, y: 62, short: 'ผักตบ' },
  'ตำบลโพนงาม': { x: 24, y: 80, short: 'โพนงาม' },
  'ตำบลพังงู': { x: 44, y: 82, short: 'พังงู' },
  'ตำบลดอนหายโศก': { x: 58, y: 74, short: 'ดอนหายโศก' },
  'ตำบลสะแบง': { x: 74, y: 76, short: 'สะแบง' },
};

function normalizeSubDistrict(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed || trimmed === 'ไม่ระบุ') return 'ไม่ระบุ';
  const clean = trimmed.replace(/^ต\./, '').replace(/^ตำบล/, '').trim();
  return `ตำบล${clean}`;
}

export default function NongHan3DMap({ areaData, rawRecords = [] }: NongHan3DMapProps) {
  const [rotateZ, setRotateZ] = useState(-24);
  const [tiltX, setTiltX] = useState(56);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'risk'>('all');

  const maxTotal = useMemo(
    () => Math.max(1, ...areaData.map((a) => a.total)),
    [areaData]
  );

  // Build map of all 12 sub-districts merged with actual data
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

      // Collect village (Moo) breakdown for this sub-district
      const mooMap: Record<string, { total: number; red: number; yellow: number }> = {};
      rawRecords.forEach((r) => {
        if (normalizeSubDistrict(r.subDistrict || '') === fullName) {
          const moo = r.addressMoo ? `หมู่ ${r.addressMoo}` : 'ไม่ระบุหมู่';
          if (!mooMap[moo]) mooMap[moo] = { total: 0, red: 0, yellow: 0 };
          mooMap[moo].total += 1;
          if (r.levelLabel?.includes('พบแพทย์')) mooMap[moo].red += 1;
          else if (r.levelLabel?.includes('เฝ้าระวัง')) mooMap[moo].yellow += 1;
        }
      });

      const villages = Object.entries(mooMap)
        .map(([moo, v]) => ({ moo, ...v }))
        .sort((a, b) => b.red - a.red || b.total - a.total);

      return {
        fullName,
        short: pos.short,
        x: pos.x,
        y: pos.y,
        ...stat,
        riskCount,
        riskPct,
        villages,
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
    // Default to highest-risk sub-district with data
    const withData = [...nodes].filter((n) => n.total > 0);
    withData.sort((a, b) => b.พบแพทย์ - a.พบแพทย์ || b.total - a.total);
    return withData[0] || nodes[5]; // fallback หนองหาน
  }, [nodes, selectedName]);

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
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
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
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            🔴🟡 เฉพาะพื้นที่เสี่ยง
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTiltX(56);
              setRotateZ(-24);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700"
          >
            มุมมอง 3D
          </button>
          <button
            type="button"
            onClick={() => {
              setTiltX(22);
              setRotateZ(0);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700"
          >
            มุมสูง
          </button>
        </div>
      </div>

      {/* 3D Isometric Stage */}
      <div className="relative w-full h-[360px] sm:h-[420px] rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 border border-slate-800 shadow-inner select-none">
        {/* Ambient 3D Stage Glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(14,165,233,0.18),transparent_70%)]" />

        {/* Stage Title Badge */}
        <div className="absolute top-3 left-3 z-20 bg-slate-900/75 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-1.5 text-white">
          <p className="text-[11px] font-bold text-sky-300">🧊 แผนที่ 3D อ.หนองหาน</p>
          <p className="text-[10px] text-slate-300">แตะเสาตำบลเพื่อดูรายละเอียดรายหมู่บ้าน</p>
        </div>

        {/* 3D Perspective Plane */}
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ perspective: '950px' }}
        >
          <div
            className="relative w-[290px] h-[250px] sm:w-[400px] sm:h-[310px] transition-transform duration-300 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${tiltX}deg) rotateZ(${rotateZ}deg)`,
            }}
          >
            {/* Nong Han District Base Plate */}
            <div
              className="absolute inset-0 rounded-[36px] border-2 border-sky-400/35 shadow-[0_25px_60px_rgba(0,0,0,0.65)]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(12,74,110,0.65) 55%, rgba(15,23,42,0.95) 100%)',
                backgroundImage:
                  'linear-gradient(rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.12) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                transform: 'translateZ(0px)',
              }}
            />

            {/* Hospital Hub Landmark */}
            <div
              className="pointer-events-none absolute flex flex-col items-center"
              style={{
                left: '51%',
                top: '50%',
                transform: `translate(-50%, -50%) translateZ(4px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <div className="px-2 py-0.5 rounded-full bg-sky-500/90 border border-white/60 text-[9px] font-bold text-white shadow-lg whitespace-nowrap">
                🏥 รพ.หนองหาน
              </div>
            </div>

            {/* 3D Sub-district Pillars */}
            {visibleNodes.map((node) => {
              const isSelected = selectedNode?.fullName === node.fullName;
              const heightPx = node.total === 0 ? 10 : Math.round(18 + (node.total / maxTotal) * 86);

              let topColor = '#10b981';
              let sideColor = '#059669';
              let glowColor = 'rgba(16,185,129,0.45)';
              if (node.total === 0) {
                topColor = '#475569';
                sideColor = '#334155';
                glowColor = 'rgba(71,85,105,0.25)';
              } else if (node.พบแพทย์ > 0) {
                topColor = '#fb7185';
                sideColor = '#e11d48';
                glowColor = 'rgba(244,63,94,0.65)';
              } else if (node.เฝ้าระวัง > 0) {
                topColor = '#fbbf24';
                sideColor = '#d97706';
                glowColor = 'rgba(245,158,11,0.55)';
              }

              return (
                <button
                  key={node.fullName}
                  type="button"
                  onClick={() => setSelectedName(node.fullName)}
                  className="group absolute cursor-pointer focus:outline-none"
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    transform: 'translate(-50%, -50%)',
                    transformStyle: 'preserve-3d',
                  }}
                  aria-label={`${node.fullName} ${node.total} ราย`}
                >
                  {/* Ground Pulse Ring */}
                  {node.พบแพทย์ > 0 && (
                    <span
                      className="absolute -inset-2 rounded-full animate-ping opacity-40"
                      style={{ backgroundColor: topColor, transform: 'translateZ(1px)' }}
                    />
                  )}

                  {/* Selected Ring */}
                  {isSelected && (
                    <span
                      className="absolute -inset-2.5 rounded-full border-2 border-white shadow-[0_0_16px_rgba(255,255,255,0.8)]"
                      style={{ transform: 'translateZ(2px)' }}
                    />
                  )}

                  {/* 3D Extruded Pillar */}
                  <div
                    className="relative w-5 h-5 sm:w-6 sm:h-6 transition-all duration-300"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `translateZ(${heightPx / 2}px)`,
                    }}
                  >
                    {/* Top Face */}
                    <div
                      className="absolute inset-0 rounded-md border border-white/60 flex items-center justify-center text-[9px] font-extrabold text-white"
                      style={{
                        backgroundColor: topColor,
                        boxShadow: `0 0 18px ${glowColor}`,
                        transform: `translateZ(${heightPx / 2}px)`,
                      }}
                    >
                      {node.total > 0 ? node.total : ''}
                    </div>

                    {/* Front / Side Faces */}
                    <div
                      className="absolute left-0 right-0 bottom-0 rounded-b-sm opacity-90"
                      style={{
                        height: `${heightPx}px`,
                        backgroundColor: sideColor,
                        transformOrigin: 'bottom center',
                        transform: `rotateX(-90deg) translateY(${heightPx / 2}px)`,
                      }}
                    />
                  </div>

                  {/* Floating Label facing camera */}
                  <div
                    className="pointer-events-none absolute left-1/2 -top-3 whitespace-nowrap"
                    style={{
                      transform: `translate(-50%, -100%) translateZ(${heightPx + 14}px) rotateZ(${-rotateZ}deg) rotateX(${-tiltX}deg)`,
                    }}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold shadow-md border ${
                        isSelected
                          ? 'bg-white text-slate-900 border-sky-400'
                          : 'bg-slate-900/80 text-white border-white/20'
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

        {/* Bottom Rotation / Tilt Sliders inside 3D stage */}
        <div className="absolute bottom-2.5 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-2 text-[11px] text-white">
          <label className="flex items-center gap-2 flex-1 min-w-[120px]">
            <span className="text-slate-300 shrink-0">หมุน:</span>
            <input
              type="range"
              min={-65}
              max={65}
              value={rotateZ}
              onChange={(e) => setRotateZ(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </label>
          <label className="flex items-center gap-2 flex-1 min-w-[120px]">
            <span className="text-slate-300 shrink-0">เอียง:</span>
            <input
              type="range"
              min={15}
              max={72}
              value={tiltX}
              onChange={(e) => setTiltX(Number(e.target.value))}
              className="w-full accent-teal-400 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Selected Sub-district 3D Detail Panel */}
      {selectedNode && (
        <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                📍 {selectedNode.fullName} (อ.หนองหาน)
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

          {selectedNode.villages.length > 0 ? (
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
                          : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>{v.moo}:</span>
                    <span>{v.total} ราย</span>
                    {v.red > 0 && <span className="text-[10px]">(🔴{v.red})</span>}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {selectedNode.total === 0
                ? 'ยังไม่มีข้อมูลผู้ป่วยในตำบลนี้ในช่วงเวลาที่เลือก'
                : 'ไม่มีข้อมูลเลขหมู่บ้านในรายการที่เลือก'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
