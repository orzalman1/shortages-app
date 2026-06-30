import { NextResponse } from 'next/server';
import { fetchSalesOrderLines, fetchPurchaseOrderLines, fetchInventory } from '@/lib/priority-client';
import { calculateShortages } from '@/lib/shortage-calc';
import type { ShortagesResponse } from '@/types';

export async function GET() {
  try {
    // Fetch open sales orders and purchase orders in parallel
    const [salesLines, poLines] = await Promise.all([
      fetchSalesOrderLines(),
      fetchPurchaseOrderLines(),
    ]);

    // Collect all unique part numbers to fetch only relevant inventory
    const partNumbers = new Set([
      ...salesLines.map(l => l.partNumber),
      ...poLines.map(l => l.partNumber),
    ]);

    const inventoryItems = await fetchInventory(partNumbers);

    const rows = calculateShortages(salesLines, poLines, inventoryItems);

    const partsWithShortage = rows.filter(r => r.shortage > 0).length;
    const response: ShortagesResponse = {
      fetchedAt: new Date().toISOString(),
      rows,
      summary: {
        totalParts: rows.length,
        partsWithShortage,
        partsOk: rows.length - partsWithShortage,
      },
    };

    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
