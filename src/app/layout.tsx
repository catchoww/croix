import type { Metadata, Viewport } from 'next';
import { SerwistProvider } from '@serwist/turbopack/react';
import { Barlow_Condensed, Instrument_Sans } from 'next/font/google';
import './globals.css';
import { NouvelleVersion } from './nouvelle-version';
import { scriptTheme } from './theme';

const instrumentSans = Instrument_Sans({
  variable: '--font-instrument-sans',
  subsets: ['latin'],
});

const barlowCondensed = Barlow_Condensed({
  variable: '--font-barlow-condensed',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Croix',
  description: 'Carnet de grimpe, bloc et voie',
  appleWebApp: { capable: true, title: 'Croix', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#101214' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // le script du thème pose data-theme avant React : l'écart au premier rendu est voulu
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="flex min-h-full flex-col bg-fond text-encre lg:has-data-colonne:pl-60">
        {/* Pas de rechargement au retour du réseau : il couperait l'envoi de la file en cours,
            et la synchro repart d'elle-même sur l'événement online */}
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === 'development'}
          reloadOnOnline={false}
        >
          {children}
          <NouvelleVersion />
        </SerwistProvider>
      </body>
    </html>
  );
}
