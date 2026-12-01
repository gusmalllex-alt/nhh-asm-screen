'use client';

import Image from 'next/image';
import Link from 'next/link';
import logoImg from '../../logo.png';

export default function Header() {
  return (
    <header className="hero-gradient relative overflow-hidden rounded-[26px] p-4 sm:p-6 text-white shadow-xl shadow-sky-900/20 mb-4 border border-white/15">
      {/* Decorative ambient glows & subtle grid */}
      <div className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-14 -left-10 w-40 h-40 rounded-full bg-teal-300/20 blur-2xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="shrink-0 w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 p-1.5 flex items-center justify-center shadow-lg">
            <Image
              src={logoImg}
              alt="โลโก้โรงพยาบาลหนองหาน"
              width={52}
              height={52}
              className="rounded-xl object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <div className="inline-flex items-center gap-1.5 bg-slate-950/25 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/15">
                <span className="traffic-dot green" />
                <span className="traffic-dot yellow" />
                <span className="traffic-dot red" />
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-100 bg-emerald-500/25 border border-emerald-300/30 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                อสม. อ.หนองหาน
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight drop-shadow-sm">
              SOS Score 3 สี
            </h1>
            <p className="text-xs sm:text-sm text-sky-50/95 leading-snug mt-0.5 font-medium">
              คัดกรองผู้ป่วยโรคติดเชื้อในกระแสโลหิต
            </p>
          </div>
        </div>

        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 border border-white/25 text-white text-xs font-semibold backdrop-blur-md shadow-sm transition-all shrink-0"
          aria-label="สำหรับเจ้าหน้าที่"
          title="เข้าสู่ระบบเจ้าหน้าที่ (Admin)"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span className="hidden sm:inline">เจ้าหน้าที่</span>
        </Link>
      </div>

      {/* Bottom Info Strip inside Hero */}
      <div className="relative mt-3.5 pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-sky-100/90">
        <span className="truncate">🏥 โรงพยาบาลหนองหาน จ.อุดรธานี</span>
        <span className="shrink-0 font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
          11 ข้อ · ประเมินไว 1 นาที
        </span>
      </div>
    </header>
  );
}
