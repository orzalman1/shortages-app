import type { SalesOrderLine, PurchaseOrderLine, InventoryItem, ShortageRow } from '@/types';

export function calculateShortages(
  salesLines: SalesOrderLine[],
  poLines: PurchaseOrderLine[],
  inventory: InventoryItem[],
): ShortageRow[] {
  // Index inventory by part number
  const inventoryMap = new Map<string, number>();
  const descMap = new Map<string, string>();

  for (const item of inventory) {
    inventoryMap.set(item.partNumber, item.quantity);
    if (!descMap.has(item.partNumber)) descMap.set(item.partNumber, item.partDescription);
  }

  // Aggregate sales demand by part
  const demandMap = new Map<string, SalesOrderLine[]>();
  for (const line of salesLines) {
    if (!line.partNumber) continue;
    if (!demandMap.has(line.partNumber)) demandMap.set(line.partNumber, []);
    demandMap.get(line.partNumber)!.push(line);
    if (!descMap.has(line.partNumber)) descMap.set(line.partNumber, line.partDescription);
  }

  // Aggregate PO supply by part
  const supplyMap = new Map<string, PurchaseOrderLine[]>();
  for (const line of poLines) {
    if (!line.partNumber) continue;
    if (!supplyMap.has(line.partNumber)) supplyMap.set(line.partNumber, []);
    supplyMap.get(line.partNumber)!.push(line);
    if (!descMap.has(line.partNumber)) descMap.set(line.partNumber, line.partDescription);
  }

  // Build shortage rows for all parts that appear in sales orders
  const rows: ShortageRow[] = [];

  for (const [partNumber, salesOrderLines] of demandMap.entries()) {
    const totalDemand = salesOrderLines.reduce((sum, l) => sum + l.openQty, 0);
    const inventory = inventoryMap.get(partNumber) ?? 0;
    const purchaseOrderLines = supplyMap.get(partNumber) ?? [];
    const incomingSupply = purchaseOrderLines.reduce((sum, l) => sum + l.openQty, 0);
    const shortage = Math.max(0, totalDemand - inventory - incomingSupply);

    // Earliest expected PO delivery date
    const dates = purchaseOrderLines
      .map(l => l.expectedDate)
      .filter((d): d is string => d !== null)
      .sort();
    const nextDeliveryDate = dates[0] ?? null;

    rows.push({
      partNumber,
      partDescription: descMap.get(partNumber) ?? '',
      totalDemand,
      inventory,
      incomingSupply,
      shortage,
      nextDeliveryDate,
      salesOrderLines: salesOrderLines.sort((a, b) =>
        (a.dueDate ?? '').localeCompare(b.dueDate ?? ''),
      ),
      purchaseOrderLines: purchaseOrderLines.sort((a, b) =>
        (a.expectedDate ?? '').localeCompare(b.expectedDate ?? ''),
      ),
    });
  }

  // Sort: parts with shortage first, then by shortage amount desc
  rows.sort((a, b) => {
    if (b.shortage !== a.shortage) return b.shortage - a.shortage;
    return a.partNumber.localeCompare(b.partNumber);
  });

  return rows;
}
