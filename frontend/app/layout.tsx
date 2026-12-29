import type { Metadata } from 'next';
import './globals.css';
import {Providers} from './providers';
export const metadata: Metadata = { title: 'ابرنما | مدیریت مشتریان', description: 'مدیریت مشتریان و سرویس‌های ابری' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fa" dir="rtl"><body><Providers>{children}</Providers></body></html> }
