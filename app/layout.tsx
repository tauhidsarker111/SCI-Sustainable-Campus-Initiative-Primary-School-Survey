import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Noto_Sans_Bengali } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const head = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-head", display: "swap" });
const body = Noto_Sans_Bengali({ subsets: ["bengali", "latin"], variable: "--font-body", display: "swap" });
/** Hidden from search engines until SITE_LIVE=1 is set. */
const hidden = process.env.SITE_LIVE !== "1";
export const metadata: Metadata = {
  robots: hidden ? { index: false, follow: false } : undefined,
  title: { default: "এক নজরে কালীগঞ্জের সব প্রাথমিক বিদ্যালয় | SCI", template: "%s | কালীগঞ্জ প্রাথমিক বিদ্যালয়" },
  description: "গাজীপুরের কালীগঞ্জ উপজেলার ১২৯টি সরকারি প্রাথমিক বিদ্যালয়ের জরিপের তথ্য: মানচিত্র, শিক্ষার্থী, অবকাঠামো, চাহিদা ও মন্তব্য।",
};
export const viewport: Viewport = { themeColor: "#0b5d53" };
const NAV = [["/", "মানচিত্র"], ["/parts", "বিষয়ভিত্তিক তথ্য"], ["/schools", "সব বিদ্যালয়"], ["/comments", "চাহিদা ও মন্তব্য"], ["/about", "তথ্যসূত্র"], ["/admin", "প্রশাসন"]];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${head.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">মূল অংশে যান</a>
        <header className="top"><div>
          <Link href="/" className="brand"><Image src="/bd-gov.png" alt="গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" width={52} height={52} priority /><Image src="/logo.png" alt="Sustainable Campus Initiative" width={52} height={52} priority /><span><small>Sustainable Campus Initiative (SCI) presents</small><b>এক নজরে কালীগঞ্জের সব প্রাথমিক বিদ্যালয়</b><small className="org">উপজেলা প্রশাসন, কালীগঞ্জ, গাজীপুর</small></span></Link>
          <nav aria-label="প্রধান মেনু">{NAV.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
        </div></header>
        <main id="main">{children}</main>
        <footer className="dock">
          <div className="who"><Image src="/uno.webp" alt="" width={52} height={52} /><p><small>বাস্তবায়নে</small><b>A.T.M KAMRUL ISLAM</b><span>UNO, KALIGANJ, GAZIPUR</span></p></div>
          <div className="who dev"><Image src="/developer.webp" alt="" width={36} height={36} /><p><small>ডেভেলপার</small><b>TAUHID SARKER</b></p></div>
        </footer>
      </body>
    </html>
  );
}
