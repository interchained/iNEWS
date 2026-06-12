import type { Metadata, Viewport } from "next";
import NewsLayoutClient from "./NewsLayoutClient";
import "../globals.css";

export const metadata: Metadata = {
  title: "AlphaDesk - Professional Trading Intelligence",
  description: "If you don't believe me or don't get it, I don't have time to try to convince you. - Satoshi Nakamoto. Professional-grade cryptocurrency market analysis.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AlphaDesk",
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
  themeColor: "#C9B896",
};

export default function AlphaDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NewsLayoutClient>{children}</NewsLayoutClient>;
}
