import type { Metadata } from "next";
import { getSiteUrl } from "@/config/wedding";
import { getWeddingConfig } from "@/lib/settings-store";
import { GeneratorClient } from "@/components/generator/GeneratorClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Generator Link Tamu",
  description: "Alat internal untuk membuat tautan undangan personal & pesan WhatsApp.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default async function GeneratorPage() {
  const config = await getWeddingConfig();
  return <GeneratorClient baseSiteUrl={getSiteUrl()} config={config} />;
}
