import Link from "next/link";
export default function NotFound() { return <div className="py-20 text-center"><h1 className="text-3xl font-bold">404</h1><p className="mt-2">页面不存在</p><Link className="mt-4 inline-block underline" href="/">返回首页</Link></div>; }
