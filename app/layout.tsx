import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Noto_Sans_Bengali } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const head = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-head", display: "swap" });
const body = Noto_Sans_Bengali({ subsets: ["bengali", "latin"], variable: "--font-body", display: "swap" });
/** Shown as a demo, and hidden from search engines, until SITE_LIVE=1 is set. */
const demo = process.env.SITE_LIVE !== "1";
export const metadata: Metadata = {
  robots: demo ? { index: false, follow: false } : undefined,
  title: { default: "কালীগঞ্জ প্রাথমিক বিদ্যালয় মানচিত্র", template: "%s | কালীগঞ্জ প্রাথমিক বিদ্যালয়" },
  description: "গাজীপুরের কালীগঞ্জ উপজেলার ১২৯টি সরকারি প্রাথমিক বিদ্যালয়ের জরিপের তথ্য: মানচিত্র, শিক্ষার্থী, অবকাঠামো, চাহিদা ও মন্তব্য।",
};
export const viewport: Viewport = { themeColor: "#0b5d53" };
const NAV = [["/", "মানচিত্র"], ["/parts", "বিষয়ভিত্তিক তথ্য"], ["/schools", "সব বিদ্যালয়"], ["/comments", "চাহিদা ও মন্তব্য"], ["/about", "তথ্যসূত্র"]];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${head.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">মূল অংশে যান</a>
        {demo && <p className="demo">ডেমো সংস্করণ: পরীক্ষামূলক, এটি উপজেলা প্রশাসনের আনুষ্ঠানিক ওয়েবসাইট নয়</p>}
        <header className="top"><div>
          <Link href="/" className="brand"><Image src="/logo.png" alt="" width={48} height={48} priority /><span><b>কালীগঞ্জ প্রাথমিক বিদ্যালয়</b><small>উপজেলা প্রশাসন, কালীগঞ্জ, গাজীপুর</small></span></Link>
          <nav aria-label="প্রধান মেনু">{NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
        </div></header>
        <main id="main">{children}</main>
        <footer><div>
          <p>Sustainable Campus Initiative (SCI) জরিপ, আগস্ট ২০২৬</p>
          <p><Link href="/about">তথ্যসূত্র ও সীমাবদ্ধতা</Link><Link href="/admin">প্রশাসন লগইন</Link></p>
        </div></footer>
      </body>
    </html>
  );
}
