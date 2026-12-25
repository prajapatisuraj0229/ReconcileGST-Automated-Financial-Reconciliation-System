import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ReconcileGST — Client-Side GST ITC Reconciliation Terminal',
  description:
    'Client-side GST ITC reconciliation engine for GSTR-2B vs ERP purchase registers with fixed-point Paise arithmetic, fuzzy invoice matching, Rule 88D/37A checks, and Excel audit exports.',
  keywords: [
    'GST Reconciliation',
    'GSTR-2B',
    'GSTR-3B',
    'Rule 88D',
    'DRC-01C',
    'Rule 37A',
    'Section 170',
    'Section 16(2)(aa)',
    'Client-Side Finance',
  ],
  authors: [{ name: 'Team Binary Brains (SIH 2026)' }],
};

export const viewport: Viewport = {
  themeColor: '#090A0C',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body
        className="font-sans bg-terminal-void text-slate-100 antialiased min-h-screen overflow-x-hidden flex flex-col selection:bg-amber-500/30 selection:text-amber-200"
      >
        {children}
      </body>
    </html>
  );
}
