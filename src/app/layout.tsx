import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteUrl, WEDDING_CONFIG } from "@/config/wedding";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: WEDDING_CONFIG.site.title,
    template: `%s | ${WEDDING_CONFIG.site.coupleShortName}`,
  },
  description: WEDDING_CONFIG.site.description,
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: WEDDING_CONFIG.site.title,
    title: WEDDING_CONFIG.site.title,
    description: WEDDING_CONFIG.site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: WEDDING_CONFIG.site.title,
    description: WEDDING_CONFIG.site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF8F5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-bg text-ink antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
