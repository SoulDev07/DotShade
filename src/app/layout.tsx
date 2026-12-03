import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { DEFAULT_THEME, THEMES } from "@/theme/tokens";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dotshade.vercel.app";

export const viewport: Viewport = {
  themeColor: THEMES[DEFAULT_THEME].surface,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "DotShade",
    template: "%s | DotShade",
  },
  description:
    "In-browser hardware-accelerated dithering for images, video, webcams, and procedural patterns. Ordered dithering on WebGL2 and error diffusion on the CPU.",
  applicationName: "DotShade",
  keywords: [
    "dithering",

    "webgl",
    "webgl2",
    "bayer matrix",
    "ordered dithering",
    "error diffusion",
    "floyd steinberg",
    "atkinson dither",
    "halftone",
    "retro shaders",
    "pixel art generator",
    "1-bit",
    "game boy palette",
    "video dithering",
    "webcam shader",
  ],
  authors: [{ name: "DotShade" }],
  creator: "DotShade",
  publisher: "DotShade",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "DotShade",
    title: "DotShade | WebGL & Error-Diffusion Dithering",
    description:
      "In-browser hardware-accelerated dithering for images, video, webcams, and procedural patterns. Ordered dithering on WebGL2 and error diffusion on the CPU.",
    images: [
      {
        url: "/banner.svg",
        width: 850,
        height: 180,
        alt: "DotShade Dithering Engine",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DotShade",
    description:
      "In-browser hardware-accelerated dithering for images, video, webcams, and procedural patterns.",
    images: ["/banner.svg"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "DotShade",
  url: siteUrl,
  description:
    "In-browser hardware-accelerated dithering tool for images, video, webcams, and procedural patterns.",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "All",
  browserRequirements: "Requires WebGL2 and HTML5 Canvas support",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList: [
    "Hardware-accelerated WebGL2 fragment shaders",
    "Resolution-independent dither grid: shared styles and exports look identical everywhere",
    "Error diffusion (Floyd-Steinberg, Atkinson, Sierra, Burkes, Stucki, Jarvis)",
    "Bayer ordered matrices (2x2, 4x4, 8x8, 16x16)",
    "Rotatable halftone dot screen and diagonal crosshatch",
    "Authentic vintage hardware palettes (Macintosh 1-bit, Game Boy, Commodore 64, CGA, PICO-8)",
    "Live webcam and video dithering",
    "Full-resolution PNG, WebP and JPEG export, frame-accurate MP4/WebM with audio, and animated GIF",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD built from constants
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className="bg-surface text-fg min-h-screen"
        style={{
          fontFamily: "'Courier New', Courier, monospace",
          imageRendering: "pixelated",
        }}
      >
        {children}
        <Toaster
          theme="dark"
          position="bottom-left"
          closeButton
          toastOptions={{
            style: {
              background: "var(--surface-raised)",
              border: "1px solid var(--line-strong)",
              color: "var(--fg)",
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: "12px",
              borderRadius: "0",
              boxShadow: "var(--shadow-hard-lg)",
            },
          }}
        />
      </body>
    </html>
  );
}
