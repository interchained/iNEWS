import type { Metadata, Viewport } from "next";
import NewsLayoutClient from "./NewsLayoutClient";
import "../globals.css";

export const metadata: Metadata = {
  title: "Alpha Desk - Premium Market Intelligence",
  description: "Your gateway to premium cryptocurrency market intelligence. Real-time VWAP data from 67+ exchanges, breaking news, and institutional-grade analytics.",
  keywords: "crypto news, market intelligence, cryptocurrency, bitcoin price, ethereum, trading signals, VWAP, exchange data, crypto analytics",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Alpha Desk",
  },
  openGraph: {
    title: "Alpha Desk - Premium Market Intelligence",
    description: "Real-time cryptocurrency market data and breaking news from 67+ exchanges",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/alpha-desk-logo.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/alpha-desk-logo.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#D4AF63",
};

export default function AlphaDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NewsLayoutClient>{children}</NewsLayoutClient>;
}
