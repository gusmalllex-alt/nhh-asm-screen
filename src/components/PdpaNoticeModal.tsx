'use client';

import React from 'react';

interface PdpaNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
}

export default function PdpaNoticeModal({
  isOpen,
  onClose,
  onAccept,
}: PdpaNoticeModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdpa-modal-title"
    >
      <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm animate-scale-in" />

      <div
        className="relative w-full max-w-lg mx-auto bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between bg-sky-50/70">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center text-sm shrink-0">
              🛡️
            </span>
            <div>
              <h2 id="pdpa-modal-title" className="text-base font-bold text-slate-900">
                ประกาศความเป็นส่วนตัว (PDPA)
              </h2>
              <p className="text-[11px] text-slate-500">
                พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white text-slate-600 border border-slate-200 flex items-center justify-center text-sm"
            aria-label="ปิดประกาศความเป็นส่วนตัว"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed flex-1">
          <div>
            <h3 className="font-bold text-slate-900 mb-1">1. ผู้ควบคุมข้อมูลส่วนบุคคล</h3>
            <p>
              โรงพยาบาลหนองหาน อำเภอหนองหาน จังหวัดอุดรธานี ร่วมกับเครือข่ายอาสาสมัครสาธารณสุขประจำหมู่บ้าน (อสม.)
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-1">2. ข้อมูลที่เก็บรวบรวม (รวมถึงข้อมูลสุขภาพอ่อนไหว)</h3>
            <p>
              ชื่อ-นามสกุล, ที่อยู่ (บ้านเลขที่/หมู่ที่/ตำบล), เบอร์โทรศัพท์, วันที่ประเมิน และข้อมูลอาการทางสุขภาพตามแบบคัดกรอง SOS Score 3 สี (ข้อมูลอ่อนไหวตามมาตรา 26 แห่ง พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล)
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-1">3. วัตถุประสงค์ในการเก็บและใช้ข้อมูล</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>เพื่อคัดกรองและประเมินความเสี่ยงภาวะติดเชื้อในกระแสโลหิตเบื้องต้น</li>
              <li>เพื่อประสานส่งต่อและติดตามดูแลรักษาผู้ป่วยโดยแพทย์ พยาบาล และเจ้าหน้าที่สาธารณสุขได้ทันท่วงที</li>
              <li>เพื่อวิเคราะห์สถิติเชิงพื้นที่ทางสาธารณสุขของอำเภอหนองหาน (ไม่เปิดเผยตัวตนต่อสาธารณะ)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-1">4. การรักษาความปลอดภัยและระยะเวลาจัดเก็บ</h3>
            <p>
              ระบบส่งข้อมูลผ่านการเข้ารหัส HTTPS และปิดบังข้อมูลส่วนบุคคลในหน่วยความจำชั่วคราวของเครื่อง (ลบอัตโนมัติภายใน 24 ชั่วโมง) ส่วนข้อมูลที่ส่งเข้าระบบโรงพยาบาลจะจัดเก็บตามมาตรฐานความปลอดภัยด้านสารสนเทศทางการแพทย์
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-1">5. สิทธิของเจ้าของข้อมูลส่วนบุคคล</h3>
            <p>
              ท่านมีสิทธิขอเข้าถึง ขอรับสำเนา ขอแก้ไขข้อมูลให้ถูกต้อง ขอให้ลบหรือระงับการใช้ และถอนความยินยอมได้ตลอดเวลา โดยติดต่อกลุ่มงานสุขภาพดิจิทัล โรงพยาบาลหนองหาน
            </p>
          </div>
        </div>

        <div className="p-4 pb-safe border-t border-slate-100 bg-white flex gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            ปิด
          </button>
          <button
            type="button"
            onClick={() => {
              onAccept();
              onClose();
            }}
            className="btn-primary flex-1"
          >
            รับทราบและยินยอม
          </button>
        </div>
      </div>
    </div>
  );
}
