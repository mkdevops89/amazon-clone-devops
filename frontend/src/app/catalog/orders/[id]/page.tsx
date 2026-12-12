import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { regionNames, type Region } from "../../regions";
import { fulfillment, orderTime, type FulfillmentStatus } from "../../fulfillment";
import styles from "../../catalog.module.css";

export const metadata: Metadata = { title: "Order detail | TradeFlow" };

type Order = {
  id: string;
  region: Region;
  timeline: { status: FulfillmentStatus; occurredAt: string }[];
  items: { sku: string; name: string; quantity: number; unitPrice: number }[];
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default async function OrderPage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) notFound();

  const api = process.env.TRADEFLOW_API_URL;
  const response = api ? await fetch(`${api}/api/tradeflow/orders/${id}`, { cache: "no-store" }).catch(() => null) : null;
  if (response?.status === 404) notFound();
  const order: Order | null = response?.ok ? await response.json() : null;

  return (
    <div className={`${styles.shell} ${styles.orderShell}`}>
      <main className={styles.main}>
        <Link className={styles.orderLink} href="/catalog">← Back to catalog</Link>
        <header className={`${styles.header} ${styles.orderHeader}`}>
          <div><h1>Order details</h1><p>{order ? `Order ${order.id}` : "Order service unavailable. Try again shortly."}</p></div>
        </header>
        {order && (
          <>
            <section className={styles.draft} aria-labelledby="order-status">
              <div className={styles.draftHeader}><h2 id="order-status">Fulfillment timeline</h2><span>{regionNames[order.region]}</span></div>
              <ol className={styles.timeline}>
                {order.timeline.map(({ status, occurredAt }) => (
                  <li key={status}><strong>{fulfillment[status].label}</strong>
                    <time dateTime={occurredAt}>{orderTime(occurredAt)}</time></li>
                ))}
              </ol>
            </section>
            <section className={styles.draft} aria-labelledby="order-items">
              <div className={styles.draftHeader}><h2 id="order-items">Order items</h2></div>
              <ul>{order.items.map((item) => (
                <li key={item.sku}><span>{item.name} × {item.quantity}</span><strong>{currency.format(item.unitPrice * item.quantity)}</strong></li>
              ))}</ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
