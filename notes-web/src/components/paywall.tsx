import Link from "next/link";

export function Paywall() {
  return (
    <div className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
      <p className="text-sm">该笔记全文需要付费解锁。</p>
      <Link href="/pricing" className="mt-2 inline-block rounded bg-black px-3 py-2 text-sm text-white">去解锁</Link>
    </div>
  );
}
