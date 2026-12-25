import type { Metadata } from "next";
import Link from "next/link";
import { getSchools } from "@/lib/data";
import { bn, LOC } from "@/lib/meta";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "তথ্যসূত্র" };
export default async function About() {
  const schools = await getSchools(), open = schools.filter((s) => !["survey", "admin"].includes(s.loc));
  return (
    <div className="wrap prose">
      <h1>তথ্যসূত্র ও সীমাবদ্ধতা</h1>
      <h2>জরিপ</h2><p>Sustainable Campus Initiative (SCI) জরিপে কোবোটুলবক্সের মাধ্যমে আগস্ট ২০২৬-এ কালীগঞ্জ উপজেলার ১২৯টি সরকারি প্রাথমিক বিদ্যালয়ের তথ্য নেওয়া হয়। এখন ওয়েবসাইটে {bn(schools.length)}টি বিদ্যালয়ের তথ্য আছে। উত্তরগুলো বিদ্যালয় থেকে পাওয়া। পরে উপজেলা প্রশাসন প্রয়োজনে কোনো তথ্য হালনাগাদ করতে পারে।</p>
      <h2>যা প্রকাশ করা হয়নি</h2><p>শিক্ষার্থীর নাম ও আলাদা নম্বর, ফোন নম্বর, ইমেইল, তথ্য সংগ্রহকারীর নাম এবং বিদ্যালয়ভিত্তিক বিশেষ চাহিদার ধরন ও মন্তব্য এই ওয়েবসাইটে নেই।</p>
      <h2>কীভাবে পড়বেন</h2><p>কিছু প্রশ্নে “হ্যাঁ” মানে সমস্যা, যেমন ভবনে ফাটল আছে কি না। সেসব প্রশ্নে “হ্যাঁ” লাল রঙে দেখানো হয়। রঙের এই ভাগ ওয়েবসাইট তৈরির সময় প্রশ্ন পড়ে ঠিক করা হয়েছে।</p>
      <h2>মানচিত্র</h2><p>ইউনিয়নের সীমানা: বাংলাদেশ পরিসংখ্যান ব্যুরো ও OCHA, geoBoundaries (CC BY 3.0 IGO), সরলীকৃত। এটি আইনি সীমানা নয়।</p>
      {open.length > 0 && <><p>{bn(open.length)}টি বিদ্যালয়ের অবস্থান এখনো যাচাই করা দরকার:</p><ul>{open.map((s) => <li key={s.id}><Link href={`/schools/${s.id}`}>{s.name}</Link>, {LOC[s.loc]}</li>)}</ul></>}
    </div>
  );
}
