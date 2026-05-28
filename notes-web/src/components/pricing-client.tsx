"use client";
import { API_BASE } from "@/lib/api-client";
import { useAuth } from "@/components/auth-provider";
import { useState } from "react";

export function PricingClient({ price, allowMock }: { price: string; allowMock: boolean }) {
  const { user, token, refresh } = useAuth();
  const [orderNo, setOrderNo] = useState("");
  const [msg, setMsg] = useState("");

  async function createOrder() {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/payment/create`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json();
    if (!res.ok) return setMsg(d.error || "失败");
    setOrderNo(d.order_no);
    setMsg(`订单创建成功：${d.order_no}`);
  }

  async function mockPay() {
    if (!token || !orderNo) return;
    const res = await fetch(`${API_BASE}/api/payment/mock-complete`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ orderNo }) });
    const d = await res.json();
    setMsg(d.message || d.error || "完成");
    await refresh();
  }

  if (user?.isPaid || user?.role === "admin") {
    return <div className="rounded bg-white p-6 shadow">你已解锁全部笔记。</div>;
  }

  return (
    <div className="rounded bg-white p-6 shadow">
      <h2 className="text-xl font-bold">解锁全部笔记</h2>
      <p className="mt-1 text-zinc-600">价格：¥{price}</p>
      <div className="mt-4 flex gap-2">
        <button className="rounded bg-black px-3 py-2 text-white" onClick={createOrder}>创建订单</button>
        {allowMock && <button className="rounded border px-3 py-2" onClick={mockPay} disabled={!orderNo}>模拟支付</button>}
      </div>
      {msg && <p className="mt-3 text-sm text-zinc-600">{msg}</p>}
    </div>
  );
}
