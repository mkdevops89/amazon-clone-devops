export const fulfillment = {
  PLACED: { label: "Order placed", action: "Mark picked", next: "PICKED" },
  PICKED: { label: "Picked", action: "Mark packed", next: "PACKED" },
  PACKED: { label: "Packed", action: "Mark shipped", next: "SHIPPED" },
  SHIPPED: { label: "Shipped" },
} as const;

export type FulfillmentStatus = keyof typeof fulfillment;

export function orderTime(timestamp: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  }).format(new Date(timestamp)) + " UTC";
}
