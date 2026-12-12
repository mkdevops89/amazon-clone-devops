import type { Metadata } from "next";
import WarehouseQueue from "./queue";

export const metadata: Metadata = {
  title: "Warehouse queue | TradeFlow",
  description: "Track regional orders and advance fulfillment.",
};

export default function WarehousePage() {
  return <WarehouseQueue />;
}
