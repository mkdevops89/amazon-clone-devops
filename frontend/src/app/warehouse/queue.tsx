"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Boxes, ClipboardList, RefreshCw, Warehouse } from "lucide-react";
import { fulfillment, orderTime, type FulfillmentStatus } from "../catalog/fulfillment";
import { regions, regionNames, type Region } from "../catalog/regions";
import styles from "../catalog/catalog.module.css";

type QueueOrder = {
  id: string;
  region: Region;
  status: FulfillmentStatus;
  placedAt: string;
  units: number;
};

async function loadQueue(signal?: AbortSignal): Promise<QueueOrder[]> {
  const response = await fetch("/api/tradeflow/warehouse/orders", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Warehouse queue unavailable");
  return response.json();
}

export default function WarehouseQueue() {
  const [orders, setOrders] = useState<QueueOrder[] | null>(null);
  const [region, setRegion] = useState<Region | "all">("all");
  const [status, setStatus] = useState<FulfillmentStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    loadQueue(controller.signal)
      .then(setOrders)
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load the queue. Start the order service and try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function refresh() {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      setOrders(await loadQueue());
    } catch {
      setError("Could not refresh the queue. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function advance(order: QueueOrder, next: FulfillmentStatus) {
    setUpdating(order.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/tradeflow/warehouse/orders/${order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (response.status === 409) {
        await refresh();
        setError("This order changed. Review its latest status before continuing.");
        return;
      }
      if (!response.ok) throw new Error("Update could not be confirmed");
      const { status: savedStatus }: { status: FulfillmentStatus } = await response.json();
      setOrders((rows) => rows?.map((row) => row.id === order.id ? { ...row, status: savedStatus } : row) ?? null);
      setNotice(`Order ${order.id.slice(0, 8)} updated to ${fulfillment[savedStatus].label.toLowerCase()}.`);
    } catch {
      setError("Could not confirm the status update. Try again or refresh the queue.");
    } finally {
      setUpdating(null);
    }
  }

  const visible = orders?.filter((order) =>
    (region === "all" || region === order.region) && (status === "all" || status === order.status),
  ) ?? [];

  return (
    <div className={styles.shell}>
      <a href="#warehouse-main" className={styles.skip}>Skip to warehouse queue</a>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.mark}><ArrowRight size={22} aria-hidden="true" /></span>
          <span>TradeFlow<small>Warehouse workspace</small></span>
        </div>
        <nav aria-label="Warehouse workspace" className={styles.navigation}>
          <Link href="/warehouse" aria-current="page"><ClipboardList size={18} aria-hidden="true" /> Queue</Link>
          <Link href="/catalog"><Boxes size={18} aria-hidden="true" /> Buyer catalog</Link>
        </nav>
      </aside>
      <main id="warehouse-main" className={styles.main}>
        <header className={styles.header}>
          <div>
            <div className={styles.eyebrow}><Warehouse size={15} aria-hidden="true" /> FULFILLMENT</div>
            <h1>Warehouse queue</h1>
            <p>Pick, pack, and ship orders by fulfillment region.</p>
          </div>
        </header>
        <section className={styles.panel} aria-labelledby="queue-title" aria-busy={loading}>
          <div className={styles.panelHeader}>
            <div><h2 id="queue-title">Orders</h2><p>{visible.length} of {orders?.length ?? 0} orders</p></div>
            <div className={styles.queueFilters}>
              <label>
                <span>Region</span>
                <select value={region} onChange={(event) => setRegion(event.target.value as Region | "all")}>
                  <option value="all">All regions</option>
                  {regions.map((code) => <option value={code} key={code}>{regionNames[code]}</option>)}
                </select>
              </label>
              <label>
                <span>Status</span>
                <select value={status} onChange={(event) => setStatus(event.target.value as FulfillmentStatus | "all")}>
                  <option value="all">All statuses</option>
                  {Object.entries(fulfillment).map(([code, step]) => <option value={code} key={code}>{step.label}</option>)}
                </select>
              </label>
              <button type="button" className={styles.secondary} onClick={refresh} disabled={loading || !!updating}>
                <RefreshCw size={16} aria-hidden="true" /> Refresh
              </button>
            </div>
          </div>
          {error && <p className={styles.queueMessage} role="alert">{error}</p>}
          {notice && <output className={styles.queueMessage}>{notice}</output>}
          {loading && !orders && <output className={styles.queueMessage}>Loading orders…</output>}
          {!loading && !!orders && visible.length === 0 && (
            <div className={styles.empty}><ClipboardList size={27} aria-hidden="true" /><h3>No matching orders</h3>
              <p>{orders.length ? "Change the region or status filter." : "Orders will appear here after a buyer places them."}</p></div>
          )}
          <ul className={styles.list} aria-label="Fulfillment orders">
            {visible.map((order) => {
              const step = fulfillment[order.status];
              return (
                <li className={styles.queueRow} key={order.id}>
                  <div>
                    <Link className={styles.orderLink} href={`/catalog/orders/${order.id}`}>Order {order.id.slice(0, 8)}</Link>
                    <small>{orderTime(order.placedAt)}</small>
                  </div>
                  <div><strong>{regionNames[order.region]}</strong><small>{order.units} {order.units === 1 ? "unit" : "units"}</small></div>
                  <span className={styles.stock}>{step.label}</span>
                  {"next" in step && (
                    <button type="button" className={styles.primary} disabled={!!updating || loading} onClick={() => advance(order, step.next)}>
                      {updating === order.id ? "Updating…" : step.action}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
