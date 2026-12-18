import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import PwaInit from '@/components/pwa-init'
import GoogleAnalytics from '@/components/analytics/google-analytics'
import SiteJsonLd from '@/components/seo/site-json-ld'

// Same voice as the landing page: Fredoka display + Nunito body.
// Self-hosted (works offline, no network round-trip at build time).
// Paths are relative to this file (app/layout.tsx).
const fredoka = localFont({
  src: '../public/fonts/fredoka_latin.woff2',
  variable: '--font-display',
  weight: '500 700',
  display: 'swap',
})

const nunito = localFont({
  src: '../public/fonts/nunito_latin.woff2',
  variable: '--font-sans',
  weight: '400 800',
  display: 'swap',
})

import { siteUrl as getSiteUrl } from '@/lib/site-url'

const siteUrl = getSiteUrl()
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
  : null

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Free JAMB Past Questions & Post-UTME Mock Exams | Propeida',
    template: '%s | Propeida',
  },
  description:
    'Free JAMB past questions and Post-UTME past questions with a real CBT simulator, timed mock exams, step-by-step explanations, and progress tracking',
  keywords: [
    'free JAMB past questions',
    'JAMB past questions',
    'Post UTME past questions',
    'UNILORIN Post UTME past questions',
    'JAMB mock exam',
    'JAMB CBT',
    'CBT exam simulator Nigeria',
    'exam preparation app Nigeria',
  ],
  openGraph: {
    title: 'Free JAMB Past Questions & Post-UTME Mock Exams | Propeida',
    description:
      'Free JAMB past questions and Post-UTME past questions with a real CBT simulator, timed mock exams, step-by-step explanations, and progress tracking',
    url: siteUrl,
    siteName: 'Propeida',
    type: 'website',
    locale: 'en_NG',
    images: [{ url: '/opengraph-image', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free JAMB Past Questions & Post-UTME Mock Exams | Propeida',
    description:
      'Free JAMB past questions and Post-UTME past questions with a real CBT simulator, timed mock exams, step-by-step explanations, and progress tracking',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, title: 'Propeida' },
}

export const viewport: Viewport = {
  themeColor: '#f5f0e6',
}

/**
 * Comfort settings must be in place before the first paint. Doing this only
 * in a React effect shows the default theme for a frame on every reload.
 * The values are checked here too, so a bad stored value is simply ignored.
 */
const APPLY_PREFERENCES = `
(function () {
  try {
    var font = localStorage.getItem('propeida-font');
    if (font === 'large' || font === 'xlarge' || font === 'standard') document.documentElement.dataset.font = font;
    var lineHeight = localStorage.getItem('propeida-line-height');
    if (lineHeight === 'snug' || lineHeight === 'relaxed') document.documentElement.dataset.lineHeight = lineHeight;
    var width = localStorage.getItem('propeida-reading-width');
    if (width === 'narrow' || width === 'wide') document.documentElement.dataset.readingWidth = width;
    var theme = localStorage.getItem('propeida-theme');
    if (theme === 'cream' || theme === 'sunlight' || theme === 'default') document.body.dataset.theme = theme;
  } catch (e) {}
})();
`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <head>
        {supabaseOrigin ? <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" /> : null}
      </head>
      <body className="font-sans antialiased">
        <script dangerouslySetInnerHTML={{ __html: APPLY_PREFERENCES }} />
        <SiteJsonLd siteUrl={siteUrl} />
        {children}
        <PwaInit />
        <GoogleAnalytics />
      </body>
    </html>
  )
}
