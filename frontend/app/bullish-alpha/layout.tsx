import type { Metadata, Viewport } from "next";
import NewsLayoutClient from "./NewsLayoutClient";
import "../globals.css";

export const metadata: Metadata = {
  title: "BullishAlpha - Crypto Market Intelligence",
  description: "If it isn't bullish alpha, I'm charging gas fees! Real-time cryptocurrency market intelligence and trading signals.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BullishAlpha",
  },
  icons: {
    icon: [
      { url: "/bullish-alpha-logo.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/bullish-alpha-logo.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#D4A017",
};

export default function BullishAlphaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NewsLayoutClient>{children}</NewsLayoutClient>;
}
