const api = process.env.NEXT_PUBLIC_API_URL?.trim();
if (!api) {
  throw new Error("缺少 NEXT_PUBLIC_API_URL，请在 notes-web/.env 中设置并重启 npm run dev");
}

export const API_BASE = api;
export const TOKEN_COOKIE = process.env.NEXT_PUBLIC_TOKEN_COOKIE?.trim() || "notes_token";
export const NOTES_ACCESS_PRICE_CNY = process.env.NEXT_PUBLIC_PAYMENT_PRICE_NOTES_CNY?.trim() || "9.90";
const allow = (process.env.NEXT_PUBLIC_ALLOW_MOCK_PAYMENT || "true").toLowerCase();
export const ALLOW_MOCK_PAYMENT = ["1","true","yes","on"].includes(allow);
