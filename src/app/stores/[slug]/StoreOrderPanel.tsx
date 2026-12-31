"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import {
  calculateOrderQuote,
  formatKrw,
  formatOfferingPriceLabel,
  type Offering,
  type Store,
} from "@/lib/types";

interface StoreOrderPanelProps {
  store: Store;
}

export function StoreOrderPanel({ store }: StoreOrderPanelProps) {
  const [selectedOfferingId, setSelectedOfferingId] = useState(
    store.offerings[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [specialRequest, setSpecialRequest] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"FIAT_TOKEN" | "USDC_X402">(
    "FIAT_TOKEN"
  );
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<{
    orderNumber: string;
    finalAmountKrw: number;
    escrowStatus: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedOffering: Offering | undefined = store.offerings.find(
    (o) => o.id === selectedOfferingId
  );
  const isInquiryOnly = Boolean(
    selectedOffering &&
      (selectedOffering.pricingType === "FREE_CONSULTATION" ||
        selectedOffering.pricingType === "QUOTE_INQUIRY" ||
        selectedOffering.priceKrw === 0)
  );
  const quote = selectedOffering
    ? calculateOrderQuote(selectedOffering, quantity)
    : null;

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOffering) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug: store.slug,
          offeringId: selectedOffering.id,
          quantity,
          buyerPromptSummary: `${store.name} - ${selectedOffering.name} ${quantity}개 즉시 주문`,
          specialRequest,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.reason || data.message || "주문 접수에 실패했습니다.");
        setSubmitting(false);
        return;
      }

      setCreatedOrder({
        orderNumber: data.order.orderNumber,
        finalAmountKrw: data.order.finalAmountKrw,
        escrowStatus: data.order.escrowStatus,
      });
    } catch {
      setErrorMsg("네트워크 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold text-slate-900">
        {isInquiryOnly ? "무료 상담·견적 접수" : "즉시 에스크로 주문·예약"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {isInquiryOnly
          ? "별도 결제 없이 무료로 접수되며 담당자가 확인 후 연락드립니다."
          : "대금은 에스크로에 예치되며 사장님 승인 후 정산됩니다."}
      </p>

      {createdOrder ? (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 font-bold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            주문이 안전하게 접수되었습니다
          </div>
          <dl className="mt-3 space-y-1 text-sm text-emerald-900">
            <div className="flex justify-between">
              <dt>접수번호</dt>
              <dd className="tabular-nums-metric font-semibold">
                {createdOrder.orderNumber}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>예치 금액</dt>
              <dd className="tabular-nums-metric font-semibold">
                {formatKrw(createdOrder.finalAmountKrw)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>에스크로 상태</dt>
              <dd className="font-mono font-semibold">{createdOrder.escrowStatus}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800"
            >
              사장님 대시보드에서 승인하기 →
            </Link>
            <button
              type="button"
              onClick={() => setCreatedOrder(null)}
              className="text-sm font-medium text-emerald-800 hover:underline"
            >
              추가 주문하기
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleOrder} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="offering-select"
              className="block text-sm font-semibold text-slate-800"
            >
              상품·서비스 선택
            </label>
            <select
              id="offering-select"
              value={selectedOfferingId}
              onChange={(e) => setSelectedOfferingId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {store.offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({formatOfferingPriceLabel(o)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="order-qty"
                className="block text-sm font-semibold text-slate-800"
              >
                수량
              </label>
              <input
                id="order-qty"
                type="number"
                min={1}
                max={100}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Number(e.target.value) || 1))
                }
                className="tabular-nums-metric mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            {!isInquiryOnly && (
              <div>
                <label
                  htmlFor="payment-method"
                  className="block text-sm font-semibold text-slate-800"
                >
                  결제 브릿지
                </label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as "FIAT_TOKEN" | "USDC_X402")
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                >
                  <option value="FIAT_TOKEN">원화 토큰 (에스크로)</option>
                  <option value="USDC_X402">USDC (x402 프로토콜)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="order-note"
              className="block text-sm font-semibold text-slate-800"
            >
              요청사항 (선택)
            </label>
            <input
              id="order-note"
              value={specialRequest}
              onChange={(e) => setSpecialRequest(e.target.value)}
              placeholder="방문 시간, 배송 메모 등"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {quote && selectedOffering && (
            <dl className="space-y-1.5 rounded-lg bg-slate-50 p-4 text-sm">
              {isInquiryOnly ? (
                <div className="flex justify-between font-bold text-emerald-700">
                  <dt>접수 비용</dt>
                  <dd>무료 (0원 · 상담 후 조건 확정)</dd>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600">
                    <dt>정가 합계</dt>
                    <dd className="tabular-nums-metric">{formatKrw(quote.subtotalKrw)}</dd>
                  </div>
                  {quote.agentDiscountKrw > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>에이전트 전용 할인</dt>
                      <dd className="tabular-nums-metric">
                        -{formatKrw(quote.agentDiscountKrw)}
                      </dd>
                    </div>
                  )}
                  {quote.bulkDiscountKrw > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>대량 구매 할인</dt>
                      <dd className="tabular-nums-metric">
                        -{formatKrw(quote.bulkDiscountKrw)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                    <dt>에스크로 예치액</dt>
                    <dd className="tabular-nums-metric">
                      {formatKrw(quote.finalAmountKrw)}
                    </dd>
                  </div>
                  <div className="text-right text-sm text-blue-700">
                    최종 환산 단가: {selectedOffering.normalizedUnitLabel}{" "}
                    <strong className="tabular-nums-metric">
                      {formatKrw(quote.effectiveUnitPriceKrw)}
                    </strong>
                  </div>
                </>
              )}
            </dl>
          )}

          {errorMsg && (
            <p className="text-sm font-medium text-red-700">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-700 px-4 py-3 text-base font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting
              ? "접수 중..."
              : isInquiryOnly
                ? "무료 상담·견적 접수하기"
                : "에스크로 안전 주문 접수"}
          </button>
        </form>
      )}
    </aside>
  );
}
