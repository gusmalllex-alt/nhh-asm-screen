import { type ScreeningResult, screeningItems } from '@/data/screeningData';
import {
  isAdminSessionValid,
  isAllowedGoogleScriptUrl,
  sanitizeForSpreadsheet,
  sanitizePhoneNumber,
  sanitizeTextInput,
} from '@/utils/security';

const GAS_API_TOKEN = process.env.NEXT_PUBLIC_GAS_API_TOKEN || '';

const SHEETS_URL_KEY = 'nhh_asm_google_sheet_url';
const DEFAULT_SHEET_URL =
  'https://script.google.com/macros/s/AKfycbykyk6qL1mzlzkwpud04zBHIst54BHDhs0Ltzua9qPZnAjjGZUbEdMKO6f9arE6U7e4/exec';
const REQUEST_TIMEOUT_MS = 15000;

export function saveGoogleSheetUrl(url: string): boolean {
  if (typeof window === 'undefined') return false;
  const trimmed = url.trim();
  if (!isAllowedGoogleScriptUrl(trimmed)) {
    return false;
  }
  localStorage.setItem(SHEETS_URL_KEY, trimmed);
  return true;
}

export function getGoogleSheetUrl(): string {
  if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL) {
    const envUrl = process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL.trim();
    if (isAllowedGoogleScriptUrl(envUrl)) return envUrl;
  }
  return DEFAULT_SHEET_URL;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!isAllowedGoogleScriptUrl(url)) {
    throw new Error('Blocked disallowed endpoint URL');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } finally {
    clearTimeout(timer);
  }
}

function buildSanitizedPayload(result: ScreeningResult, action?: 'update') {
  const selectedLabels = screeningItems
    .filter((item) => result.selectedItems.includes(item.id))
    .map((item) => item.label)
    .join(', ');

  const cleanPhone = sanitizePhoneNumber(result.phoneNumber);

  return {
    ...(action ? { action } : {}),
    ...(GAS_API_TOKEN ? { apiToken: GAS_API_TOKEN } : {}),
    id: sanitizeTextInput(result.id, 80),
    firstName: sanitizeForSpreadsheet(result.firstName, 80),
    lastName: sanitizeForSpreadsheet(result.lastName, 80),
    assessDate: sanitizeTextInput(result.assessDate, 20),
    addressNo: sanitizeForSpreadsheet(result.addressNo || '', 30),
    addressMoo: sanitizeForSpreadsheet(result.addressMoo || '', 20),
    subDistrict: sanitizeForSpreadsheet(result.subDistrict || '', 60),
    phoneNumber: cleanPhone ? `'${cleanPhone}` : '',
    score: Number.isFinite(result.score) ? Math.max(0, Math.min(20, result.score)) : 0,
    selectedItems: sanitizeForSpreadsheet(selectedLabels || 'ไม่มีอาการ', 500),
    levelLabel: sanitizeForSpreadsheet(result.levelLabel, 100),
    recommendation: sanitizeForSpreadsheet(result.recommendation, 500),
    createdAt: action
      ? sanitizeTextInput(result.createdAt, 60)
      : new Date(result.createdAt).toLocaleString('th-TH'),
  };
}

export async function sendToGoogleSheet(
  result: ScreeningResult,
  urlOverride?: string
): Promise<boolean> {
  const url = urlOverride || getGoogleSheetUrl();
  if (!url || !isAllowedGoogleScriptUrl(url)) return false;

  try {
    const payload = buildSanitizedPayload(result);

    // Google Apps Script requires text/plain to bypass CORS preflight checks cleanly
    const response = await fetchWithTimeout(url, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const data = await response.json();
    return Boolean(data && data.status === 'success');
  } catch (error) {
    console.error('Failed to sync to Google Sheet:', error instanceof Error ? error.message : 'Unknown error');
    return false;
  }
}

export async function fetchGoogleSheetData() {
  if (!isAdminSessionValid()) return [];
  const url = getGoogleSheetUrl();
  if (!url || !isAllowedGoogleScriptUrl(url)) return [];

  try {
    const requestUrl = GAS_API_TOKEN
      ? `${url}?token=${encodeURIComponent(GAS_API_TOKEN)}`
      : url;
    const response = await fetchWithTimeout(requestUrl, { method: 'GET', mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
    const data = await response.json();
    if (data && data.status === 'success' && Array.isArray(data.data)) {
      return data.data.map((row: Record<string, unknown>) => {
        // Detect shifted 9-column response where row[4..8] are addressNo, addressMoo, subDistrict, phoneNumber, score
        const isShifted =
          row?.subDistrict === undefined &&
          (String(row?.levelLabel ?? '').startsWith('ตำบล') ||
            typeof row?.createdAt === 'number');

        if (isShifted) {
          const parsedScore = Number(row?.createdAt) || 0;
          const derivedLevel =
            parsedScore >= 4
              ? 'อาการรุนแรง — ส่งพบแพทย์'
              : parsedScore >= 2
                ? 'เฝ้าระวัง — ติดตามอาการ'
                : 'ปกติ — ดูแลตัวเองที่บ้าน';
          const derivedRec =
            parsedScore >= 4
              ? 'ควรนำส่งโรงพยาบาลหรือสถานพยาบาลใกล้บ้านทันที เพื่อพบแพทย์โดยเร็ว อาจมีภาวะฉุกเฉินที่ต้องรักษาอย่างเร่งด่วน'
              : parsedScore >= 2
                ? 'ควรติดตามอาการอย่างใกล้ชิด แนะนำพบแพทย์ภายใน 24 ชั่วโมง หากอาการแย่ลงให้นำส่งโรงพยาบาลทันที'
                : 'สามารถดูแลตัวเองที่บ้านได้ พักผ่อนให้เพียงพอ ดื่มน้ำสะอาดมากๆ';

          return {
            id: String(row?.id ?? ''),
            firstName: String(row?.firstName ?? ''),
            lastName: String(row?.lastName ?? ''),
            assessDate: String(row?.assessDate ?? ''),
            addressNo: String(row?.score ?? ''),
            addressMoo: String(row?.selectedItems ?? ''),
            subDistrict: String(row?.levelLabel ?? ''),
            phoneNumber: String(row?.recommendation ?? ''),
            score: parsedScore,
            selectedItems: '-',
            levelLabel: derivedLevel,
            recommendation: derivedRec,
            createdAt: '',
          };
        }

        return {
          id: String(row?.id ?? ''),
          firstName: String(row?.firstName ?? ''),
          lastName: String(row?.lastName ?? ''),
          assessDate: String(row?.assessDate ?? ''),
          score: Number(row?.score) || 0,
          addressNo: String(row?.addressNo ?? ''),
          addressMoo: String(row?.addressMoo ?? ''),
          subDistrict: String(row?.subDistrict ?? ''),
          phoneNumber: String(row?.phoneNumber ?? ''),
          selectedItems: String(row?.selectedItems ?? ''),
          levelLabel: String(row?.levelLabel ?? ''),
          recommendation: String(row?.recommendation ?? ''),
          createdAt: String(row?.createdAt ?? ''),
        };
      });
    }
    return [];
  } catch (error) {
    console.error('Failed to fetch data:', error instanceof Error ? error.message : 'Unknown error');
    return [];
  }
}

export async function deleteGoogleSheetData(id: string): Promise<boolean> {
  if (!isAdminSessionValid()) return false;
  const url = getGoogleSheetUrl();
  const cleanId = sanitizeTextInput(id, 80);
  if (!url || !cleanId || !isAllowedGoogleScriptUrl(url)) return false;

  try {
    const response = await fetchWithTimeout(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'delete',
        id: cleanId,
        ...(GAS_API_TOKEN ? { apiToken: GAS_API_TOKEN } : {}),
      }),
    });
    if (!response.ok) return false;
    const data = await response.json();
    return Boolean(data && data.status === 'success');
  } catch (error) {
    console.error('Failed to delete data:', error instanceof Error ? error.message : 'Unknown error');
    return false;
  }
}

export async function updateGoogleSheetData(result: ScreeningResult): Promise<boolean> {
  if (!isAdminSessionValid()) return false;
  const url = getGoogleSheetUrl();
  if (!url || !isAllowedGoogleScriptUrl(url)) return false;

  try {
    const payload = buildSanitizedPayload(result, 'update');
    const response = await fetchWithTimeout(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return false;
    const data = await response.json();
    return Boolean(data && data.status === 'success');
  } catch (error) {
    console.error('Failed to update data:', error instanceof Error ? error.message : 'Unknown error');
    return false;
  }
}
