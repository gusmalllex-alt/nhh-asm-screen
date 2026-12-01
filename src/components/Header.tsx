'use client';

import Image from 'next/image';
import Link from 'next/link';
import logoImg from '../../logo.png';

interface HeaderProps {
  historyCount?: number;
  onOpenHistory?: () => void;
}

export default function Header({ historyCount = 0, onOpenHistory }: HeaderProps) {
  return (
    <header className="hero-gradient relative overflow-hidden rounded-[24px] p-4 sm:p-6 text-white shadow-lg shadow-sky-900/15 mb-4">
      {/* Decorative subtle light orbs */}
      <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-8 w-32 h-32 rounded-full bg-teal-300/15 blur-2xl" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-1.5 flex items-center justify-center shadow-inner">
            <Image
              src={logoImg}
              alt="โลโก้โรงพยาบาลหนองหาน"
              width={48}
              height={48}
              className="rounded-xl object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <div className="flex items-center gap-1.5 bg-black/15 px-2 py-0.5 rounded-full">
                <span className="traffic-dot green" />
                <span className="traffic-dot yellow" />
                <span className="traffic-dot red" />
              </div>
              <span className="text-[11px] font-medium text-sky-100 tracking-wide truncate">
                รพ.หนองหาน · อสม.
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
              SOS Score 3 สี
            </h1>
            <p className="text-xs sm:text-sm text-sky-50/90 leading-snug mt-0.5">
              คัดกรองผู้ป่วยโรคติดเชื้อในกระแสโลหิต
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 border border-white/20 text-xs font-semibold text-white transition-all cursor-pointer"
              aria-label="ดูประวัติการคัดกรอง"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>ประวัติ</span>
              {historyCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-sky-700 text-[10px] font-bold">
                  {historyCount > 99 ? '99+' : historyCount}
                </span>
              )}
            </button>
          )}
          <Link
            href="/admin"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 border border-white/20 text-white transition-all"
            aria-label="สำหรับเจ้าหน้าที่"
            title="สำหรับเจ้าหน้าที่ (Admin)"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
