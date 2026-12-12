"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownUp, ArrowRight, Barcode, Box, Boxes, CircleCheck, ClipboardList,
  Factory, Globe2, Layers3, Package, Plus, ScanLine, Search, ShieldCheck, Warehouse, X,
} from "lucide-react";
import styles from "./catalog.module.css";

import { regions, regionNames, type Region } from "./regions";

type StockRow = { region: Region; sku: string; available: number };

async function loadStock(signal?: AbortSignal): Promise<StockRow[]> {
  const response = await fetch("/api/tradeflow/stock", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Inventory unavailable");
  return response.json();
}

const products = [
  { sku: "TF-1042", name: "Industrial barcode scanner", category: "Warehouse equipment", price: 189, icon: ScanLine, tone: "blue", stock: [128, 34, 12] },
  { sku: "TF-2038", name: "Reusable storage tote", category: "Storage & containers", price: 24.5, icon: Box, tone: "teal", stock: [640, 215, 180] },
  { sku: "TF-3106", name: "Thermal label rolls", category: "Packaging supplies", price: 18.75, icon: Barcode, tone: "purple", stock: [320, 0, 94] },
  { sku: "TF-4220", name: "Heavy-duty pallet wrap", category: "Packaging supplies", price: 42, icon: Layers3, tone: "amber", stock: [16, 180, 6] },
  { sku: "TF-5074", name: "Cut-resistant work gloves", category: "Safety equipment", price: 15.25, icon: ShieldCheck, tone: "blue", stock: [0, 90, 24] },
  { sku: "TF-6018", name: "Modular shelf divider", category: "Storage & containers", price: 12.5, icon: Boxes, tone: "teal", stock: [96, 8, 0] },
];

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function Catalog() {
  const [region, setRegion] = useState<Region>("NA");
  const [query, setQuery] = useState("");
  const [sortByStock, setSortByStock] = useState(false);
  const [draft, setDraft] = useState<Partial<Record<Region, Record<string, number>>>>({});
  const [showDraft, setShowDraft] = useState(false);

  const [stock, setStock] = useState<StockRow[] | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [placedOrder, setPlacedOrder] = useState<string | null>(null);
  const pending = useRef<{ body: string; id: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    loadStock(controller.signal)
      .then(setStock)
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setConnecting(false);
      });
    return () => controller.abort();
  }, []);

  function unitsFor(sku: string, selectedRegion: Region) {
    if (stock) return stock.find((row) => row.sku === sku && row.region === selectedRegion)?.available ?? 0;
    return products.find((product) => product.sku === sku)?.stock[regions.indexOf(selectedRegion)] ?? 0;
  }

  const quantities = draft[region] ?? {};
  const itemCount = Object.values(quantities).reduce((total, quantity) => total + quantity, 0);
  const visibleProducts = products.filter(({ name, sku, category }) =>
    [name, sku, category].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  );
  if (sortByStock) visibleProducts.sort((a, b) => unitsFor(b.sku, region) - unitsFor(a.sku, region));
  const available = products.filter((product) => unitsFor(product.sku, region) > 0).length;

  function addToDraft(sku: string, stock: number) {
    setDraft((current) => {
      const regionDraft = current[region] ?? {};
      const quantity = regionDraft[sku] ?? 0;
      if (quantity >= stock) return current;
      return { ...current, [region]: { ...regionDraft, [sku]: quantity + 1 } };
    });
  }

  async function placeOrder() {
    const items = Object.entries(quantities).map(([sku, quantity]) => ({ sku, quantity }));
    if (!stock || placing || items.length === 0) return;
    const body = JSON.stringify({ region, items });
    const request = pending.current?.body === body ? pending.current : { body, id: crypto.randomUUID() };
    pending.current = request;
    setFeedback("");
    setPlacedOrder(null);
    setPlacing(true);
    try {
      const response = await fetch(`/api/tradeflow/orders/${request.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!response.ok) {
        if (response.status === 409) {
          setFeedback("Available stock changed. Review the current inventory and adjust your draft.");
        } else {
          setFeedback("The order could not be confirmed. Try placing this draft again.");
        }
      } else {
        const order = await response.json();
        setPlacedOrder(order.id);
        setDraft((current) => ({ ...current, [region]: {} }));
        pending.current = null;
      }
      void loadStock().then(setStock).catch(() => setStock(null));
    } catch {
      setFeedback("Could not reach the order service. Try again once it is running.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className={styles.shell}>
      <a href="#catalog-main" className={styles.skip}>Skip to catalog</a>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.mark}><ArrowRight size={22} aria-hidden="true" /></span>
          <span>TradeFlow<small>Buyer workspace</small></span>
        </div>
        <nav aria-label="Buyer workspace" className={styles.navigation}>
          <a href="/catalog" aria-current="page"><Boxes size={18} aria-hidden="true" /> Catalog</a>
          <button type="button" aria-expanded={showDraft} aria-controls="catalog-draft" onClick={() => setShowDraft(!showDraft)}>
            <ClipboardList size={18} aria-hidden="true" /> Draft order
            {itemCount > 0 && <span className={styles.count}>{itemCount}</span>}
          </button>
          <Link href="/warehouse"><Warehouse size={18} aria-hidden="true" /> Warehouse queue</Link>
        </nav>
      </aside>

      <main id="catalog-main" className={styles.main}>
        <header className={styles.header}>
          <div>
            <div className={styles.eyebrow}><Factory size={15} aria-hidden="true" /> PROCUREMENT</div>
            <h1>Product catalog</h1>
            <p>Search supplies and check stock across your fulfillment regions.</p>
          </div>
          <span className={styles.currency}>Prices in USD</span>
        </header>

        <section className={styles.draft} id="catalog-draft" hidden={!showDraft} aria-labelledby="draft-title">
          <div className={styles.draftHeader}>
            <div><h2 id="draft-title">Draft order</h2><p>{regionNames[region]}</p></div>
            <div className={styles.controls}>
              <button type="button" className={styles.secondary} onClick={() => setDraft((current) => ({ ...current, [region]: {} }))} disabled={placing || itemCount === 0}>Clear draft</button>
              <button type="button" className={styles.primary} onClick={placeOrder} disabled={placing || !stock || itemCount === 0}>
                {placing ? "Placing order…" : "Place order"}
              </button>
            </div>
          </div>
          {!stock && <output className={styles.catalogStatus}>{connecting ? "Checking inventory…" : "Catalog preview. Start the order service to place orders."}</output>}
          {feedback && <p role="alert">{feedback}</p>}
          {placedOrder && (
            <output className={styles.catalogStatus}>Order placed. <Link className={styles.orderLink} href={`/catalog/orders/${placedOrder}`}>View order details <ArrowRight size={14} aria-hidden="true" /></Link></output>
          )}
          {itemCount === 0 ? <p>Add products from the catalog to start a draft.</p> : (
            <ul>{products.filter(({ sku }) => quantities[sku] > 0).map(({ sku, name, price }) =>
              <li key={sku}><span>{name} × {quantities[sku]}</span><strong>{currency.format(price * quantities[sku])}</strong></li>,
            )}</ul>
          )}
        </section>

        <section aria-label="Regional availability" className={styles.regions}>
          {regions.map((name) => {
            const inStock = products.filter((product) => unitsFor(product.sku, name) > 0).length;
            return (
              <button type="button" key={name} className={styles.region} aria-pressed={region === name} disabled={placing} onClick={() => setRegion(name)}>
                <span className={styles.regionIcon}><Globe2 size={19} aria-hidden="true" /></span>
                <span><strong>{regionNames[name]}</strong><small>{inStock} of {products.length} products in stock</small></span>
                {region === name && <CircleCheck className={styles.selectedIcon} size={17} aria-hidden="true" />}
              </button>
            );
          })}
        </section>

        <section className={styles.panel} aria-labelledby="inventory-title">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="inventory-title"><Warehouse size={19} aria-hidden="true" /> Regional inventory</h2>
              <p>{regionNames[region]} <span aria-hidden="true">·</span> {available} products in stock</p>
            </div>
            <div className={styles.controls}>
              <div className={styles.search}>
                <Search size={18} aria-hidden="true" />
                <input type="search" aria-label="Search products" placeholder="Search name, SKU, or category" value={query} onChange={(event) => setQuery(event.target.value)} />
                {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={15} aria-hidden="true" /></button>}
              </div>
              <button type="button" className={styles.secondary} aria-pressed={sortByStock} onClick={() => setSortByStock(!sortByStock)}><ArrowDownUp size={16} aria-hidden="true" /> Stock</button>
            </div>
          </div>
          <div className={styles.table}>
            <div className={styles.columns} aria-hidden="true"><span>Product</span><span>Availability</span><span>Unit price</span><span>Order</span></div>
            {visibleProducts.length ? (
              <ul className={styles.list} aria-label="Products">
                {visibleProducts.map(({ sku, name, category, price, icon: Icon, tone }) => {
                  const units = unitsFor(sku, region);
                  const quantity = quantities[sku] ?? 0;
                  const lowStock = units <= 20;
                  const availableLevel = lowStock ? "low" : "in";
                  const availableLabel = lowStock ? "Low stock" : "In stock";
                  const level = units === 0 ? "out" : availableLevel;
                  const status = units === 0 ? "Out of stock" : availableLabel;
                  const draftLabel = quantity ? `Add · ${quantity} in draft` : "Add to draft";
                  const addLabel = units === 0 ? "Unavailable" : draftLabel;
                  return (
                    <li key={sku} className={styles.row}>
                      <div className={styles.product}>
                        <span className={styles.productIcon} data-tone={tone}><Icon size={23} aria-hidden="true" /></span>
                        <div><strong>{name}</strong><small>{sku} <span aria-hidden="true">·</span> {category}</small></div>
                      </div>
                      <div className={styles.availability}>
                        <span className={styles.stock} data-level={level}>{status}</span>
                        <small>{units} units</small>
                      </div>
                      <div className={styles.price}>{currency.format(price)}<small>per unit</small></div>
                      <button type="button" className={styles.add} disabled={placing || quantity >= units} aria-label={`Add ${name} to draft`} onClick={() => addToDraft(sku, units)}>
                        <Plus size={16} aria-hidden="true" /> {addLabel}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className={styles.empty}>
                <Package size={28} aria-hidden="true" />
                <h3>No matching products</h3>
                <p>Try a different name, SKU, or category.</p>
                <button type="button" className={styles.secondary} onClick={() => setQuery("")}>Clear search</button>
              </div>
            )}
          </div>
          <footer className={styles.footer} aria-live="polite">{visibleProducts.length} of {products.length} products <span>·</span> {itemCount} {itemCount === 1 ? "unit" : "units"} in draft</footer>
        </section>
      </main>
    </div>
  );
}
