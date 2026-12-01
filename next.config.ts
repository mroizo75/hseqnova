import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { LEGACY_PUBLIC_REDIRECTS } from "./src/lib/seo-redirects";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Cloudflare R2 presigned URLs
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
      },
      // Valgfritt: eget R2-domene om satt opp
      ...(process.env.NEXT_PUBLIC_R2_PUBLIC_URL
        ? [{ protocol: "https" as const, hostname: new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL).hostname }]
        : []),
    ],
  },
  // jsPDF → fflate bruker dynamisk Worker-sti; Turbopack klarer ikke å bundle det. Last fra node_modules på serveren.
  serverExternalPackages: ["jspdf", "jspdf-autotable", "fflate"],
  async redirects() {
    const toDashboard = (source: string) => [
      { source, destination: "/dashboard", permanent: false },
      { source: `${source}/:path*`, destination: "/dashboard", permanent: false },
    ];
    return [
      // Social quiz (Netlify). Temporary while the video is live; sign-ups stay on Make.
      { source: "/talks", destination: "https://hseqnova-talks.netlify.app", permanent: false },
      ...LEGACY_PUBLIC_REDIRECTS,
      {
        source: "/dashboard/hms-handbok",
        destination: "/dashboard/health-safety-policy",
        permanent: true,
      },
      { source: "/dashboard/procedures", destination: "/dashboard/documents", permanent: false },
      { source: "/dashboard/procedures/:path*", destination: "/dashboard/documents", permanent: false },
      { source: "/dashboard/rutiner", destination: "/dashboard/documents", permanent: false },
      { source: "/dashboard/rutiner/:path*", destination: "/dashboard/documents", permanent: false },
      { source: "/dashboard/juridisk-register", destination: "/dashboard/legal-register", permanent: false },
      { source: "/dashboard/risk-register", destination: "/dashboard/risks", permanent: false },
      { source: "/dashboard/incidents/statistics", destination: "/dashboard/incidents", permanent: false },
      ...toDashboard("/dashboard/wellbeing"),
      ...toDashboard("/dashboard/complaints"),
      ...toDashboard("/dashboard/feedback"),
      ...toDashboard("/dashboard/bcm"),
      ...toDashboard("/dashboard/annual-hms-plan"),
      ...toDashboard("/dashboard/time-registration"),
      ...toDashboard("/dashboard/medarbeidersamtale"),
      ...toDashboard("/dashboard/hms-cockpit"),
      ...toDashboard("/dashboard/benchmark"),
      ...toDashboard("/dashboard/transport"),
      ...toDashboard("/dashboard/bht-nattarbeid"),
      ...toDashboard("/dashboard/ik-mat"),
      ...toDashboard("/dashboard/aktivitetssikkerhet"),
      ...toDashboard("/dashboard/beredskap-reiseliv"),
      ...toDashboard("/dashboard/samsvarserklaringer"),
      ...toDashboard("/dashboard/ruh"),
      ...toDashboard("/dashboard/hms-pulse"),
      { source: "/ansatt/rutiner", destination: "/ansatt", permanent: false },
      { source: "/ansatt/rutiner/:path*", destination: "/ansatt", permanent: false },
      { source: "/ansatt/medarbeidersamtale", destination: "/ansatt", permanent: false },
      { source: "/ansatt/medarbeidersamtale/:path*", destination: "/ansatt", permanent: false },
      { source: "/ansatt/ruh", destination: "/ansatt/avvik", permanent: false },
      { source: "/ansatt/ruh/:path*", destination: "/ansatt/avvik", permanent: false },
      { source: "/ansatt/timeregistrering", destination: "/ansatt", permanent: false },
      { source: "/ansatt/samsvarserklaringer", destination: "/ansatt", permanent: false },
      { source: "/admin/bht", destination: "/admin", permanent: false },
      { source: "/admin/bht/:path*", destination: "/admin", permanent: false },
      { source: "/admin/intelligence", destination: "/admin", permanent: false },
      { source: "/admin/intelligence/:path*", destination: "/admin", permanent: false },
      { source: "/admin/blog", destination: "/admin/news", permanent: false },
      { source: "/admin/routine-library", destination: "/admin", permanent: false },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb", // Øk til 50MB for dokumentopplasting
    },
    // First paint must include CSS. Turbopack's default FS cache on Windows/OneDrive
    // often serves an incomplete stylesheet until a manual refresh.
    inlineCss: true,
    turbopackFileSystemCacheForDev: false,
  },
  outputFileTracingExcludes: {
    "*": ["**/storage/**"],
  },
  output: "standalone",
};

export default withNextIntl(nextConfig);
