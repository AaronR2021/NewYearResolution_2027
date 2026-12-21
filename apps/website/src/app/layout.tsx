import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { listPublishedReports } from "@/lib/data";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Life OS",
  description: "Public journey and progress for Life OS.",
  icons: {
    icon: "/assets/branding/app-icon.svg",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  let showReports = false;

  try {
    showReports = (await listPublishedReports()).length > 0;
  } catch {
    showReports = true;
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <SiteHeader showReports={showReports} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
