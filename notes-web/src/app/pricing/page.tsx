import { PricingClient } from "@/components/pricing-client";
import { ALLOW_MOCK_PAYMENT, NOTES_ACCESS_PRICE_CNY } from "@/lib/env";

export default function PricingPage() {
  return <PricingClient price={NOTES_ACCESS_PRICE_CNY} allowMock={ALLOW_MOCK_PAYMENT} />;
}
