import type { Metadata, Viewport } from "next";
import NewsLayoutClient from "./NewsLayoutClient";
import "../globals.css";

export const metadata: Metadata = {
  title: "iNEWS - Decentralized Creator Economy",
  description: "AI-powered news aggregation, cryptocurrency market intelligence, and decentralized content creation platform.",
  manifest: "/news/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "iNEWS",
  },
  icons: {
    icon: [
      { url: "/inews-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/inews-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/inews-apple-touch-icon.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#84cc16",
};

export default function NewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NewsLayoutClient>{children}</NewsLayoutClient>;
}
