import type { Metadata } from "next";
import Catalog from "./catalog";

export const metadata: Metadata = {
  title: "Product catalog | TradeFlow",
  description: "Browse the TradeFlow B2B catalog and check regional stock.",
};

export default function CatalogPage() {
  return <Catalog />;
}
