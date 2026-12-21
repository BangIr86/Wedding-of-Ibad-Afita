import type { Metadata } from "next";
import { getSiteUrl } from "@/config/wedding";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Undangan",
  description:
    "Panel admin untuk mengelola data mempelai, tanggal, lokasi acara, kisah cinta, amplop digital, RSVP, dan link tamu.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminPage() {
  return <AdminClient baseSiteUrl={getSiteUrl()} />;
}
