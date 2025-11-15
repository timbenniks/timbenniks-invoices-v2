import type { Metadata } from 'next'
import './globals.css'
import { inter, plusJakarta, manrope } from './fonts'

export const metadata: Metadata = {
  title: 'TinyInvoices',
  description: 'Minimal invoice management',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable} ${manrope.variable}`}>
      <body className="font-body">{children}</body>
    </html>
  )
}

