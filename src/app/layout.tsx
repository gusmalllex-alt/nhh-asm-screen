import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SOS Score 3 สี — คัดกรองโรคติดเชื้อในกระแสโลหิต รพ.หนองหาน',
  description:
    'ระบบคัดกรองผู้ป่วยโรคติดเชื้อในกระแสโลหิต (SOS Score 3 สี) สำหรับอาสาสมัครสาธารณสุขประจำหมู่บ้าน (อสม.) โรงพยาบาลหนองหาน จังหวัดอุดรธานี',
  keywords: ['SOS Score', 'คัดกรอง', 'อสม', 'โรงพยาบาลหนองหาน', '3 สี', 'สาธารณสุข'],
  authors: [{ name: 'โรงพยาบาลหนองหาน' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0284c7',
};

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com",
  "connect-src 'self' https://script.google.com https://script.googleusercontent.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP_POLICY} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">
        <div className="min-h-[100dvh] flex flex-col">
          <div className="flex-1">{children}</div>
        </div>
      </body>
    </html>
  );
}
