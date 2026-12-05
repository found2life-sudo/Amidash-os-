import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Shop2Ami — Shop The World', description: 'Shop The World. One Global Marketplace.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
