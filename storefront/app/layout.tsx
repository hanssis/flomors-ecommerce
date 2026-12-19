import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSite } from "@/lib/site";
import { SiteProvider } from "@/components/site-context";
import { commerce } from "@/lib/commerce";
import Providers from "@/components/providers";
import Masthead from "@/components/chrome/Masthead";
import Footer from "@/components/chrome/Footer";
import { CartDrawer, Loader, MenuDrawer, NewsletterModal, Reveal, RouteWatcher, Scrim, SearchPanel, Toast } from "@/components/chrome/Drawers";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    title: { default: `${site.name} — ${site.tagline}`, template: `%s` },
    description: site.description,
    icons: site.favicon ? { icon: site.favicon, apple: site.favicon } : undefined,
    openGraph: { title: site.name, description: site.description, siteName: site.name, images: site.shareImage ? [site.shareImage] : undefined },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [products, site] = await Promise.all([commerce.listProducts(), getSite()]);
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Lora:ital@0;1&display=swap" rel="stylesheet" />
      </head>
      <body>
        <SiteProvider site={site}>
        <Providers>
          <Loader />
          <a className="vh" href="#main">Skip to content</a>
          <Masthead />
          {children}
          <Footer />
          <Scrim />
          <MenuDrawer />
          <CartDrawer />
          <SearchPanel products={products} />
          <NewsletterModal />
          <Toast />
          <Reveal />
          <RouteWatcher />
        </Providers>
        </SiteProvider>
      </body>
    </html>
  );
}
