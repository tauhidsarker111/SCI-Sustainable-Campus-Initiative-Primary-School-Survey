import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Noto_Sans_Bengali } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import Person from "@/components/Person";
import { getSite, SITE, type Site } from "@/lib/data";
import "./globals.css";

export const dynamic = "force-dynamic";
/** The page frame still appears when the database cannot be reached. */
const site = (): Promise<Site> => getSite().catch(() => ({ ...SITE, photos: {} }));

const head = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-head", display: "swap" });
const body = Noto_Sans_Bengali({ subsets: ["bengali", "latin"], variable: "--font-body", display: "swap" });
/** Hidden from search engines until SITE_LIVE=1 is set. */
const hidden = process.env.SITE_LIVE !== "1";
export async function generateMetadata(): Promise<Metadata> {
  const { title } = await site();
  return {
  robots: hidden ? { index: false, follow: false } : undefined,
  title: { default: `${title} | SCI`, template: "%s | কালীগঞ্জ প্রাথমিক বিদ্যালয়" },
  description: "গাজীপুরের কালীগঞ্জ উপজেলার সরকারি প্রাথমিক বিদ্যালয়ের জরিপের তথ্য: মানচিত্র, শিক্ষার্থী, অবকাঠামো, চাহিদা ও মন্তব্য।",
  };
}
export const viewport: Viewport = { themeColor: "#0b5d53" };
const NAV = [["/", "মানচিত্র"], ["/parts", "বিষয়ভিত্তিক তথ্য"], ["/schools", "সব বিদ্যালয়"], ["/comments", "চাহিদা ও মন্তব্য"], ["/about", "তথ্যসূত্র"], ["/admin", "প্রশাসন"]];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await site();
  const photo = (key: string, size = "") => (s.photos[key] ? `/api/asset/${key}?v=${s.photos[key]}` : `/${key}${size}.webp`);
  return (
    <html lang="bn" className={`${head.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">মূল অংশে যান</a>
        <header className="top"><div>
          <Link href="/" className="brand"><Image src="/bd-gov.png" alt="গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" width={52} height={52} priority /><Image src="/logo.png" alt="Sustainable Campus Initiative" width={52} height={52} priority /><span><small>{s.presenter}</small><b>{s.title}</b><small className="org">{s.org}</small></span></Link>
          <nav aria-label="প্রধান মেনু">{NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
        </div></header>
        <main id="main">{children}</main>
        <footer className="dock">
          <Person label={s.byLabel} name={s.byName} line={s.byLine} url={s.byUrl} small={photo("uno")} large={photo("uno", "-large")} />
          <Person dev label={s.devLabel} name={s.devName} url={s.devUrl} small={photo("developer")} large={photo("developer", "-large")} />
        </footer>
      </body>
    </html>
  );
}
