"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Download, RefreshCw, X } from "lucide-react";
import { formatKrw, type AgentOrder, type Store } from "@/lib/types";

export default function DashboardPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [orders, setOrders] = useState<AgentOrder[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [storesRes, ordersRes] = await Promise.all([
        fetch("/api/stores", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);
      const storesJson = await storesRes.json();
      const ordersJson = await ordersRes.json();
      setStores(storesJson.stores ?? []);
      setOrders(ordersJson.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleDecision(orderId: string, decision: "ACCEPT" | "REJECT") {
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? data.order : o))
        );
      }
    } finally {
      setBusyOrderId(null);
    }
  }

  const filteredOrders =
    selectedStoreId === "all"
      ? orders
      : orders.filter((o) => o.storeId === selectedStoreId);

  const pendingCount = filteredOrders.filter(
    (o) => o.merchantStatus === "PENDING_APPROVAL"
  ).length;
  const settledTotal = filteredOrders
    .filter((o) => o.escrowStatus === "SETTLED")
    .reduce((acc, o) => acc + o.finalAmountKrw, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            사장님 알림톡 원클릭 승인 대시보드
          </h1>
          <p className="mt-2 text-base text-slate-600">
            외부 AI 비서가 에스크로 예치 후 접수한 주문·예약을 카카오톡 알림톡 화면에서 원클릭으로 수락(정산 확정)하거나 거절(즉시 환불)합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/orders?format=csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-[background-color] duration-150 ease-out hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            회계 영수증 CSV
          </a>
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            새로고침
          </button>
        </div>
      </div>

      {/* Store Filter + Summary Strip */}
      <div className="mt-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label
            htmlFor="merchant-store-filter"
            className="text-sm font-semibold text-slate-800"
          >
            입점사 선택
          </label>
          <select
            id="merchant-store-filter"
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-blue-700 focus:outline-none"
          >
            <option value="all">전체 입점사 ({orders.length}건)</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-slate-700">
          <div>
            승인 대기{" "}
            <strong className="tabular-nums-metric text-blue-700">
              {pendingCount}건
            </strong>
          </div>
          <div>
            에스크로 정산 확정액{" "}
            <strong className="tabular-nums-metric text-emerald-700">
              {formatKrw(settledTotal)}
            </strong>
          </div>
        </div>
      </div>

      {/* KakaoTalk AlimTalk Style Order Cards */}
      {loading ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          주문 내역을 불러오는 중입니다...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base text-slate-600">
            아직 접수된 AI 에이전트 주문이 없습니다.
          </p>
          <Link
            href="/simulator"
            className="mt-4 inline-block rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            AI 시뮬레이터에서 주문 발생시키기 →
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {filteredOrders.map((order) => {
            const isPending = order.merchantStatus === "PENDING_APPROVAL";
            const isAccepted = order.merchantStatus === "ACCEPTED";

            return (
              <article
                key={order.id}
                data-order-number={order.orderNumber}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                {/* KakaoTalk AlimTalk Signature Top Bar */}
                <div className="flex items-center justify-between bg-[#FEE500] px-5 py-3 text-[#191919]">
                  <span className="text-sm font-bold">
                    알림톡 도착 · AI 비서 주문 접수
                  </span>
                  <span className="tabular-nums-metric text-sm font-semibold">
                    {order.orderNumber}
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-600">
                        {order.storeName}
                      </div>
                      <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                        {order.offeringName} × {order.quantity}
                      </h2>
                    </div>
                    <div className="text-right">
                      <div className="tabular-nums-metric text-lg font-bold text-slate-900">
                        {formatKrw(order.finalAmountKrw)}
                      </div>
                      <div className="font-mono text-xs text-slate-500">
                        {order.escrowStatus}
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">호출 에이전트</dt>
                      <dd className="font-medium text-slate-900">
                        {order.agentName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">발주 목적</dt>
                      <dd className="max-w-[65%] text-right text-slate-800">
                        {order.buyerPromptSummary}
                      </dd>
                    </div>
                    {order.specialRequest && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">요청사항</dt>
                        <dd className="max-w-[65%] text-right text-slate-800">
                          {order.specialRequest}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">결제·계정과목</dt>
                      <dd className="text-right text-slate-800">
                        {order.paymentMethod} · {order.taxReceipt.accountCategory}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">사장님 정산 예정액</dt>
                      <dd className="tabular-nums-metric font-semibold text-emerald-700">
                        {formatKrw(order.taxReceipt.merchantPayoutKrw)} (수수료{" "}
                        {formatKrw(order.taxReceipt.platformFeeKrw)})
                      </dd>
                    </div>
                  </dl>

                  {/* Action Buttons */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    {isPending ? (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleDecision(order.id, "ACCEPT")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          수락 (에스크로 확정)
                        </button>
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => handleDecision(order.id, "REJECT")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-[background-color] duration-150 ease-out hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <X className="h-4 w-4" />
                          거절 (예치금 환불)
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`rounded-lg px-4 py-2.5 text-center text-sm font-bold ${
                          isAccepted
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-red-50 text-red-800"
                        }`}
                      >
                        {isAccepted
                          ? `수락 완료 · 에스크로 정산 확정 (영수증 ${order.taxReceipt.receiptId})`
                          : "거절 처리됨 · 에스크로 예치금 전액 환불 완료"}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
