'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Marker,
  Popup,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Coordinates for all 12 sub-districts in Nong Han, Udon Thani
const SUB_DISTRICT_COORDS: Record<string, [number, number]> = {
  'ตำบลหนองหาน': [17.362, 103.095],
  'ตำบลหนองเม็ก': [17.350, 103.175],
  'ตำบลพังงู': [17.275, 103.075],
  'ตำบลสะแบง': [17.292, 103.145],
  'ตำบลสร้อยพร้าว': [17.415, 103.085],
  'ตำบลบ้านเชียง': [17.408, 103.238],
  'ตำบลบ้านยา': [17.425, 103.115],
  'ตำบลโพนงาม': [17.280, 103.012],
  'ตำบลผักตบ': [17.322, 102.990],
  'ตำบลหนองไผ่': [17.342, 103.042],
  'ตำบลหนองสระปลา': [17.432, 103.165],
  'ตำบลดอนหายโศก': [17.292, 103.110],
};

const HOSPITAL_COORD: [number, number] = [17.3615, 103.0975];
const DEFAULT_CENTER: [number, number] = [17.352, 103.115];

export interface AreaMapItem {
  name: string;
  ปกติ: number;
  เฝ้าระวัง: number;
  พบแพทย์: number;
  total: number;
}

interface MapComponentProps {
  areaData: AreaMapItem[];
}

function normalizeSubDistrict(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed || trimmed === 'ไม่ระบุ') return 'ไม่ระบุ';
  const clean = trimmed.replace(/^ต\./, '').replace(/^ตำบล/, '').trim();
  return `ตำบล${clean}`;
}

function MapFlyController({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo(target, 13, { duration: 0.7 });
    }
  }, [map, target]);
  return null;
}

export default function MapComponent({ areaData }: MapComponentProps) {
  const [mounted, setMounted] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'risk' | 'red'>('all');
  const [tileStyle, setTileStyle] = useState<'voyager' | 'osm'>('voyager');
  const [focusCoord, setFocusCoord] = useState<[number, number] | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hospitalIcon = useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    return L.divIcon({
      className: 'custom-hospital-pin',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:12px;background:#0284c7;color:#fff;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(2,132,199,0.45);font-weight:800;font-size:15px;">🏥</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }, []);

  const plottedAreas = useMemo(() => {
    return areaData
      .map((area, idx) => {
        const normName = normalizeSubDistrict(area.name);
        // Deterministic fallback offset if sub-district is unknown
        const fallbackOffset = ((idx % 5) - 2) * 0.012;
        const coords: [number, number] =
          SUB_DISTRICT_COORDS[normName] || [
            DEFAULT_CENTER[0] + fallbackOffset,
            DEFAULT_CENTER[1] - fallbackOffset,
          ];

        const riskCount = area.พบแพทย์ + area.เฝ้าระวัง;
        const riskPct = area.total > 0 ? Math.round((riskCount / area.total) * 100) : 0;

        let color = '#10b981'; // Emerald
        let level: 'green' | 'yellow' | 'red' = 'green';
        if (area.พบแพทย์ > 0) {
          color = '#f43f5e'; // Rose
          level = 'red';
        } else if (area.เฝ้าระวัง > 0) {
          color = '#f59e0b'; // Amber
          level = 'yellow';
        }

        return {
          ...area,
          normName,
          coords,
          riskCount,
          riskPct,
          color,
          level,
        };
      })
      .filter((item) => {
        if (filterMode === 'red') return item.พบแพทย์ > 0;
        if (filterMode === 'risk') return item.พบแพทย์ > 0 || item.เฝ้าระวัง > 0;
        return true;
      });
  }, [areaData, filterMode]);

  if (!mounted) return null;

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Map Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `ทั้งหมด (${areaData.length})` },
            { id: 'risk', label: '🟡🔴 เฉพาะกลุ่มเสี่ยง' },
            { id: 'red', label: '🔴 เฉพาะส่งพบแพทย์' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilterMode(btn.id as 'all' | 'risk' | 'red')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                filterMode === btn.id
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
          <button
            type="button"
            onClick={() => setTileStyle('voyager')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
              tileStyle === 'voyager' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'
            }`}
          >
            แผนที่สะอาด
          </button>
          <button
            type="button"
            onClick={() => setTileStyle('osm')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
              tileStyle === 'osm' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'
            }`}
          >
            มาตรฐาน
          </button>
        </div>
      </div>

      {/* Quick Sub-district Jump Pills */}
      {plottedAreas.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-[11px] font-semibold text-slate-400 shrink-0">ซูมไปที่:</span>
          {plottedAreas.slice(0, 8).map((area) => (
            <button
              key={area.name}
              type="button"
              onClick={() => setFocusCoord([...area.coords])}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-sky-50 border border-slate-200 text-[11px] font-medium text-slate-700 shrink-0 transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: area.color }}
              />
              <span>{area.name.replace('ตำบล', 'ต.')}</span>
              <span className="font-bold text-slate-900">{area.total}</span>
            </button>
          ))}
        </div>
      )}

      {/* Map Container */}
      <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={11}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
        >
          <MapFlyController target={focusCoord} />

          {tileStyle === 'voyager' ? (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />
          ) : (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}

          {/* Hospital Hub Pin */}
          {hospitalIcon && (
            <Marker position={HOSPITAL_COORD} icon={hospitalIcon}>
              <Tooltip direction="top" offset={[0, -16]}>
                <div className="text-xs font-bold text-sky-700">โรงพยาบาลหนองหาน (ศูนย์รับส่งต่อ)</div>
              </Tooltip>
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-sky-700 text-sm">🏥 โรงพยาบาลหนองหาน</p>
                  <p className="text-slate-500 mt-0.5">ศูนย์รับส่งต่อผู้ป่วย SOS Score 3 สี</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Plotted Sub-district Bubbles */}
          {plottedAreas.map((area) => {
            const coreRadius = Math.min(Math.max(12 + area.total * 1.4, 14), 34);
            const haloRadius = coreRadius + (area.พบแพทย์ > 0 ? 10 : 6);
            const greenW = area.total ? (area.ปกติ / area.total) * 100 : 0;
            const yellowW = area.total ? (area.เฝ้าระวัง / area.total) * 100 : 0;
            const redW = area.total ? (area.พบแพทย์ / area.total) * 100 : 0;

            return (
              <React.Fragment key={area.name}>
                {/* Soft Outer Halo for Risk Areas */}
                {(area.พบแพทย์ > 0 || area.เฝ้าระวัง > 0) && (
                  <CircleMarker
                    center={area.coords}
                    radius={haloRadius}
                    fillColor={area.color}
                    color={area.color}
                    weight={1}
                    opacity={0.35}
                    fillOpacity={0.18}
                    interactive={false}
                  />
                )}

                {/* Core Data Bubble */}
                <CircleMarker
                  center={area.coords}
                  radius={coreRadius}
                  fillColor={area.color}
                  color="#ffffff"
                  weight={2.5}
                  opacity={1}
                  fillOpacity={0.85}
                >
                  <Tooltip direction="top" offset={[0, -coreRadius]} opacity={0.96}>
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">{area.name}</div>
                      <div className="text-slate-600">
                        รวม {area.total} ราย · เสี่ยง {area.riskPct}%
                      </div>
                    </div>
                  </Tooltip>

                  <Popup>
                    <div className="min-w-[190px] p-0.5">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-2">
                        <h3 className="font-bold text-slate-900 text-sm m-0">{area.name}</h3>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: area.color }}
                        >
                          เสี่ยง {area.riskPct}%
                        </span>
                      </div>

                      {/* Mini Stacked Progress Bar */}
                      <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-100 mb-2.5">
                        <div style={{ width: `${greenW}%` }} className="bg-emerald-500" />
                        <div style={{ width: `${yellowW}%` }} className="bg-amber-400" />
                        <div style={{ width: `${redW}%` }} className="bg-rose-500" />
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-emerald-700 font-medium">● ปกติ</span>
                          <span className="font-bold text-slate-900">{area.ปกติ} ราย</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-amber-600 font-medium">● เฝ้าระวัง</span>
                          <span className="font-bold text-slate-900">{area.เฝ้าระวัง} ราย</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-rose-600 font-medium">● ส่งพบแพทย์</span>
                          <span className="font-bold text-slate-900">{area.พบแพทย์} ราย</span>
                        </div>
                        <div className="border-t border-slate-100 pt-1.5 mt-1.5 flex justify-between font-bold text-slate-800">
                          <span>รวมทั้งหมด</span>
                          <span>{area.total} ราย</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              </React.Fragment>
            );
          })}
        </MapContainer>

        {/* Floating Map Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-white/92 backdrop-blur-md border border-slate-200/90 rounded-2xl px-3 py-2 shadow-md text-[11px] space-y-1">
          <div className="font-bold text-slate-700">สัญลักษณ์บนแผนที่</div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> มีเคสส่งพบแพทย์
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> มีเคสเฝ้าระวัง
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> ปกติทั้งหมด
            </span>
            <span className="inline-flex items-center gap-1">
              <span>🏥</span> รพ.หนองหาน
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
