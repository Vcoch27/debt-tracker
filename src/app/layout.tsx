import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sổ nợ Xì dách',
  description: 'Ghi nợ nhanh cho nhóm chơi bài',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
