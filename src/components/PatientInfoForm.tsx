'use client';

import React, { useRef } from 'react';
import { formatThaiDate } from '@/utils/dateUtils';
import { sanitizePhoneNumber } from '@/utils/security';

export const SUB_DISTRICT_OPTIONS = [
  'ตำบลหนองหาน',
  'ตำบลหนองเม็ก',
  'ตำบลพังงู',
  'ตำบลสะแบง',
  'ตำบลสร้อยพร้าว',
  'ตำบลบ้านเชียง',
  'ตำบลบ้านยา',
  'ตำบลโพนงาม',
  'ตำบลผักตบ',
  'ตำบลหนองไผ่',
  'ตำบลหนองสระปลา',
  'ตำบลดอนหายโศก',
] as const;

interface PatientInfoFormProps {
  firstName: string;
  lastName: string;
  assessDate: string;
  addressNo: string;
  addressMoo: string;
  subDistrict: string;
  phoneNumber: string;
  onFirstNameChange: (val: string) => void;
  onLastNameChange: (val: string) => void;
  onAssessDateChange: (val: string) => void;
  onAddressNoChange: (val: string) => void;
  onAddressMooChange: (val: string) => void;
  onSubDistrictChange: (val: string) => void;
  onPhoneNumberChange: (val: string) => void;
}

export default function PatientInfoForm({
  firstName,
  lastName,
  assessDate,
  addressNo,
  addressMoo,
  subDistrict,
  phoneNumber,
  onFirstNameChange,
  onLastNameChange,
  onAssessDateChange,
  onAddressNoChange,
  onAddressMooChange,
  onSubDistrictChange,
  onPhoneNumberChange,
}: PatientInfoFormProps) {
  const dateInputRef = useRef<HTMLInputElement>(null);

  const openDatePicker = () => {
    dateInputRef.current?.showPicker?.();
    dateInputRef.current?.focus();
  };

  return (
    <section className="app-card p-4 sm:p-6 mb-4" aria-labelledby="patient-info-heading">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-sky-100 text-sky-700 text-xs font-bold">
            1
          </span>
          <h2 id="patient-info-heading" className="text-base sm:text-lg font-bold text-slate-900">
            ข้อมูลผู้รับการคัดกรอง
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          <span className="text-rose-500">*</span> จำเป็น
        </span>
      </div>

      {/* ชื่อ - นามสกุล */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3.5">
        <div>
          <label htmlFor="first_name" className="block text-xs font-semibold text-slate-600 mb-1.5">
            ชื่อ <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            id="first_name"
            className="form-input"
            placeholder="กรอกชื่อจริง"
            autoComplete="off"
            maxLength={80}
            value={firstName}
            onChange={(e) => onFirstNameChange(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="last_name" className="block text-xs font-semibold text-slate-600 mb-1.5">
            นามสกุล <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            id="last_name"
            className="form-input"
            placeholder="กรอกนามสกุล"
            autoComplete="off"
            maxLength={80}
            value={lastName}
            onChange={(e) => onLastNameChange(e.target.value)}
            required
          />
        </div>
      </div>

      {/* บ้านเลขที่ + หมู่ที่ */}
      <div className="grid grid-cols-2 gap-3 mb-3.5">
        <div>
          <label htmlFor="address_no" className="block text-xs font-semibold text-slate-600 mb-1.5">
            บ้านเลขที่
          </label>
          <input
            type="text"
            id="address_no"
            className="form-input"
            placeholder="เช่น 123/4"
            autoComplete="off"
            maxLength={30}
            value={addressNo}
            onChange={(e) => onAddressNoChange(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="address_moo" className="block text-xs font-semibold text-slate-600 mb-1.5">
            หมู่ที่
          </label>
          <input
            type="text"
            inputMode="numeric"
            id="address_moo"
            className="form-input"
            placeholder="เช่น 5"
            autoComplete="off"
            maxLength={10}
            value={addressMoo}
            onChange={(e) => onAddressMooChange(e.target.value)}
          />
        </div>
      </div>

      {/* ตำบล */}
      <div className="mb-3.5">
        <label htmlFor="sub_district" className="block text-xs font-semibold text-slate-600 mb-1.5">
          ตำบล (อ.หนองหาน จ.อุดรธานี)
        </label>
        <div className="relative">
          <select
            id="sub_district"
            className="form-input appearance-none pr-10 cursor-pointer"
            value={subDistrict}
            onChange={(e) => onSubDistrictChange(e.target.value)}
          >
            <option value="">-- เลือกตำบล --</option>
            {SUB_DISTRICT_OPTIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* เบอร์โทร + วันที่ประเมิน */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="phone_number" className="block text-xs font-semibold text-slate-600 mb-1.5">
            เบอร์โทรศัพท์ติดต่อ
          </label>
          <input
            type="tel"
            inputMode="tel"
            id="phone_number"
            className="form-input"
            placeholder="08xxxxxxxx"
            autoComplete="off"
            maxLength={10}
            value={phoneNumber}
            onChange={(e) => onPhoneNumberChange(sanitizePhoneNumber(e.target.value))}
          />
        </div>

        <div>
          <label htmlFor="assess_date" className="block text-xs font-semibold text-slate-600 mb-1.5">
            วันที่ประเมิน <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <div
              className="form-input cursor-pointer flex items-center justify-between"
              onClick={openDatePicker}
            >
              <span className={assessDate ? 'text-slate-900 font-medium' : 'text-slate-400'}>
                {assessDate ? formatThaiDate(assessDate) : 'วว/ดด/ปปปป'}
              </span>
              <svg className="w-5 h-5 text-sky-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <input
              ref={dateInputRef}
              type="date"
              id="assess_date"
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              value={assessDate}
              onChange={(e) => onAssessDateChange(e.target.value)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
