import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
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
        <Analytics
          beforeSend={(event) => {
            const path = new URL(event.url, 'https://ekhayatech.co.za').pathname;
            if (path === '/owner' || path.startsWith('/owner/') || path.startsWith('/api/')) {
              return null;
            }
            return event;
          }}
        />
      </body>
    </html>
  );
}
