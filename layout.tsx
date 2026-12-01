import React from 'react'
import type { Metadata } from 'next'
import './styles.css'

const title = 'Menta — A little practice. A sharper you.'
const description =
  'A calmer daily ritual for a sharper mind. Practice mental math, find your focus, and watch your progress.'

export const metadata: Metadata = {
  title,
  description,
  icons: { icon: '/favicon.svg' },
  openGraph: { title, description },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}
