import type { Metadata, Viewport } from "next";
import HubLayoutClient from "./HubLayoutClient";

export const metadata: Metadata = {
  title: "iHub - Interchained Ecosystem Portal",
  description: "Access the Interchained ecosystem featuring radio, games, and community applications all in one place.",
  manifest: "/hub/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "iHub",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#84cc16",
};

export default function HubLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="iHub" />
      </head>
      <body suppressHydrationWarning>
        <HubLayoutClient>{children}</HubLayoutClient>
      </body>
    </html>
  );
}
