import type { Metadata } from 'next';
import { SiteAnalytics } from './analytics';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Ekhaya Technologies | Thoughtful Technology. Practical Solutions.',
    template: '%s | Ekhaya Technologies',
  },
  description: 'Ekhaya Technologies creates digital products, business applications and practical technology solutions for growing businesses in South Africa.',
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg', apple: '/favicon.svg' },
  applicationName: 'Ekhaya Technologies',
  themeColor: '#071B31',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body>
        {children}
        <SiteAnalytics />
        <AnalyticsTracker />
      </body>
    </html>
  );
}
