import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import { Providers } from '@/lib/providers/auth-provider';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Evo-Transport',
  description: 'Transport App',
  icons: {
    icon: '/eco-logo-nobg.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunito.variable} font-sans antialiased`}>
        <ToastProvider>
          <Providers>{children}</Providers>
        </ToastProvider>
      </body>
    </html>
  );
}
