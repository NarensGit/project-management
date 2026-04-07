import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Extraordinary PM App',
  description: 'Assign and manage all works',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
