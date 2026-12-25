"use client";
export default function Failed({ reset }: { reset: () => void }) {
  return <div className="wrap"><h1>তথ্য আনা যায়নি</h1><p className="lead">ডেটাবেসের সাথে সংযোগ হয়নি। একটু পরে আবার চেষ্টা করুন।</p><button className="btn" onClick={reset}>আবার চেষ্টা করুন</button></div>;
}
