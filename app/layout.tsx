import './globals.css'
import type { Metadata } from 'next'
import { Providers } from '@/components/Providers'

import { Inter, Space_Grotesk } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })

export const metadata: Metadata = {
  title: 'NetuAdvertise',
  description: 'AI-Powered Amazon Ads Management Platform',
  icons: {
    icon: [
      { url: '/netuadvertise-icon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/netuadvertise-icon.png',
    apple: '/netuadvertise-icon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased bg-slate-50 text-slate-900" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
