import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ui-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ui-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Color Palette Builder',
  description:
    'A dense desktop-grade color palette editor with an interactive HSV color wheel, ARGB hex codes, bidirectional entry transfer, filtering, and export tools.',
  openGraph: {
    title: 'Color Palette Builder',
    description:
      'A dense desktop-grade color palette editor with an interactive HSV color wheel, ARGB hex codes, bidirectional entry transfer, filtering, and export tools.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Color Palette Builder',
    description:
      'A dense desktop-grade color palette editor with an interactive HSV color wheel, ARGB hex codes, bidirectional entry transfer, filtering, and export tools.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="bg-black text-[#EAEAEA] font-sans antialiased overflow-hidden selection:bg-[#1E8285]/40 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
