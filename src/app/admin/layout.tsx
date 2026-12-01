'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import logoImg from '../../../logo.png';
import {
  clearAdminSession,
  constantTimeEqual,
  createAdminSession,
  getLoginLockoutRemainingMs,
  isAdminSessionValid,
  recordFailedLoginAttempt,
  sanitizeTextInput,
  sha256Hex,
} from '@/utils/security';

const EXPECTED_ADMIN_USER = process.env.NEXT_PUBLIC_ADMIN_USER || 'admin';
// SHA-256 of "nhh-admin-salt:<password>" (override via NEXT_PUBLIC_ADMIN_PASS_HASH in CI/env)
const EXPECTED_ADMIN_PASS_HASH =
  process.env.NEXT_PUBLIC_ADMIN_PASS_HASH ||
  '409f7b5db631c76d3eafb0e10838b44a09a606d9d9b1abfe368fbba4cd12d875';
const ADMIN_SALT = 'nhh-admin-salt:';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [lockoutSec, setLockoutSec] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setIsAuthenticated(isAdminSessionValid());
    const remaining = getLoginLockoutRemainingMs();
    if (remaining > 0) {
      setLockoutSec(Math.ceil(remaining / 1000));
    }
    setIsChecking(false);
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = setInterval(() => {
      const remaining = getLoginLockoutRemainingMs();
      if (remaining <= 0) {
        setLockoutSec(0);
      } else {
        setLockoutSec(Math.ceil(remaining / 1000));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSec]);

  // PDPA Idle Auto-Lock (15 minutes of inactivity)
  useEffect(() => {
    if (!isAuthenticated) return;
    const IDLE_LIMIT_MS = 15 * 60 * 1000;
    let idleTimer: ReturnType<typeof setTimeout>;

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        clearAdminSession();
        setIsAuthenticated(false);
        setError('เซสชันหมดอายุอัตโนมัติ (ไม่มีการใช้งาน 15 นาที) เพื่อความปลอดภัยตาม PDPA');
      }, IDLE_LIMIT_MS);
    };

    const events = ['mousemove', 'keydown', 'touchstart', 'click'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (getLoginLockoutRemainingMs() > 0) {
      setError(`บัญชีถูกล็อกชั่วคราว กรุณารอ ${lockoutSec} วินาที`);
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanUser = sanitizeTextInput(username, 40);
      const passHash = await sha256Hex(`${ADMIN_SALT}${password}`);
      const userMatch = constantTimeEqual(cleanUser, EXPECTED_ADMIN_USER);
      const passMatch = constantTimeEqual(passHash, EXPECTED_ADMIN_PASS_HASH);

      if (userMatch && passMatch) {
        createAdminSession(cleanUser);
        setIsAuthenticated(true);
        setPassword('');
        setError('');
      } else {
        const lockResult = recordFailedLoginAttempt();
        if (lockResult.locked) {
          const secs = Math.ceil(lockResult.remainingMs / 1000);
          setLockoutSec(secs);
          setError(`กรอกรหัสผิดเกินกำหนด ถูกล็อกชั่วคราว ${secs} วินาที`);
        } else {
          setError(`ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (เหลือโอกาสอีก ${lockResult.attemptsLeft} ครั้ง)`);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    setIsAuthenticated(false);
    router.push('/admin');
  };

  if (isChecking) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -left-20 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 w-80 h-80 bg-teal-500/20 rounded-full blur-3xl" />

        <div className="relative w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 p-6 sm:p-8 rounded-[28px] shadow-2xl">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/15 border border-white/25 mb-4 p-2">
              <Image src={logoImg} alt="Logo" width={48} height={48} className="rounded-xl object-contain" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              ระบบผู้ดูแล · SOS Score 3 สี
            </h1>
            <p className="text-xs sm:text-sm text-sky-200/80 mt-1">
              โรงพยาบาลหนองหาน จังหวัดอุดรธานี
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-user" className="block text-xs font-semibold text-sky-100 mb-1.5">
                ชื่อผู้ใช้ (Username)
              </label>
              <input
                id="admin-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                maxLength={40}
                className="w-full min-h-[48px] px-4 py-3 bg-white/10 border border-white/15 rounded-2xl text-white placeholder-white/40 text-base focus:outline-none focus:ring-2 focus:ring-sky-400"
                placeholder="กรอกชื่อผู้ใช้"
                required
              />
            </div>
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-semibold text-sky-100 mb-1.5">
                รหัสผ่าน (Password)
              </label>
              <input
                id="admin-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                maxLength={64}
                className="w-full min-h-[48px] px-4 py-3 bg-white/10 border border-white/15 rounded-2xl text-white placeholder-white/40 text-base focus:outline-none focus:ring-2 focus:ring-sky-400"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div role="alert" className="p-3 bg-rose-500/20 border border-rose-400/40 rounded-xl">
                <p className="text-rose-100 text-xs sm:text-sm font-medium text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || lockoutSec > 0}
              className="w-full min-h-[50px] py-3 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-400 hover:to-teal-400 disabled:opacity-50 text-white rounded-2xl font-bold text-base shadow-lg shadow-sky-500/25 transition-all active:scale-[0.98]"
            >
              {lockoutSec > 0 ? `รอ ${lockoutSec} วินาที` : isSubmitting ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs sm:text-sm text-sky-200/75 hover:text-white transition-colors">
              &larr; กลับไปหน้าประเมินคัดกรอง
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { name: 'แดชบอร์ด', path: '/admin', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { name: 'ข้อมูลทั้งหมด', path: '/admin/data', icon: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
    { name: 'แผนที่ 3D เชิงพื้นที่', path: '/admin/3d', icon: 'M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9' },
  ];

  return (
    <div className="min-h-[100dvh] bg-slate-50/80 flex flex-col md:flex-row">
      {/* Sidebar on Desktop / Light Clinical App Header + Nav on Mobile */}
      <aside className="w-full md:w-72 bg-gradient-to-b from-white via-sky-50/40 to-teal-50/30 text-slate-800 border-b md:border-b-0 md:border-r border-slate-200/80 z-20 shrink-0 flex flex-col shadow-sm">
        <div className="px-4 py-3.5 md:p-6 border-b border-slate-200/70 flex items-center justify-between gap-3 bg-white/80 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 p-1 flex items-center justify-center shrink-0 shadow-xs">
              <Image src={logoImg} alt="Logo" width={34} height={34} className="rounded-xl object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                  SOS Score 3 สี
                </h2>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-sky-700/80 truncate">
                โรงพยาบาลหนองหาน · Admin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 text-xs font-semibold"
          >
            ออกจากระบบ
          </button>
        </div>

        <nav className="px-3 py-2.5 md:p-4 flex md:flex-col gap-1.5 overflow-x-auto flex-1">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 md:py-3 rounded-2xl whitespace-nowrap text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-100 to-teal-50 text-sky-800 border border-sky-200/90 shadow-xs'
                    : 'text-slate-600 hover:bg-white/90 hover:text-sky-700 border border-transparent'
                }`}
              >
                <svg
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-600' : 'text-slate-400'}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                </svg>
                {item.name}
              </Link>
            );
          })}

          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-2.5 md:py-3 rounded-2xl whitespace-nowrap text-xs sm:text-sm font-semibold text-slate-600 hover:bg-white/90 hover:text-sky-700 border border-transparent transition-all"
          >
            <svg className="w-4 h-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            หน้าคัดกรอง อสม.
          </Link>

          <div className="hidden md:block md:mt-auto pt-4 border-t border-slate-200/70 space-y-3">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/90 border border-sky-100 shadow-xs">
              <p className="text-[11px] font-bold text-sky-800">ระบบเฝ้าระวังเชิงรุก</p>
              <p className="text-[10px] text-slate-500 mt-0.5">อ.หนองหาน จ.อุดรธานี (12 ตำบล)</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 rounded-2xl text-rose-600 hover:bg-rose-50 transition-all font-semibold text-sm w-full text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              ออกจากระบบ
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-3.5 sm:p-6 md:p-8 overflow-y-auto w-full flex flex-col">
        <div className="w-full flex-grow max-w-7xl mx-auto">{children}</div>
        <footer className="w-full pt-8 pb-4 mt-auto max-w-7xl mx-auto">
          <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 shadow-sm">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>SOS Score 3 สี · โรงพยาบาลหนองหาน</span>
            </div>
            <div>
              พัฒนาโดย <span className="text-sky-700 font-bold">นายศุภชัย สุนารักษ์</span> · นักวิชาการสถิติ · กลุ่มงานสุขภาพดิจิทัล
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
