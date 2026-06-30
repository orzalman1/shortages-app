import { ENTITIES, FIELDS, FILTERS } from './priority-config';
import type { SalesOrderLine, PurchaseOrderLine, InventoryItem } from '@/types';

function getBaseUrl(): string {
  const base = process.env.PRIORITY_BASE_URL;
  const tabula = process.env.PRIORITY_TABULA ?? 'tabula.ini';
  const company = process.env.PRIORITY_COMPANY;
  if (!base || !company) {
    throw new Error('Missing PRIORITY_BASE_URL or PRIORITY_COMPANY in environment');
  }
  return `${base}/odata/Priority/${tabula}/${company}`;
}

function getAuthHeader(): string {
  const user = process.env.PRIORITY_USERNAME;
  const pass = process.env.PRIORITY_PASSWORD;
  if (!user || !pass) {
    throw new Error('Missing PRIORITY_USERNAME or PRIORITY_PASSWORD in environment');
  }
  return 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
}

// Follows @odata.nextLink for paginated results
async function fetchAll<T>(url: string): Promise<T[]> {
  const results: T[] = [];
  let next: string | null = url;
  const auth = getAuthHeader();

  while (next) {
    const res: Response = await fetch(next, {
      headers: { Authorization: auth, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Priority API ${res.status} ${res.statusText}: ${body.slice(0, 300)}`);
    }
    const json: { value?: T[]; '@odata.nextLink'?: string } = await res.json();
    results.push(...(json.value ?? []));
    next = json['@odata.nextLink'] ?? null;
  }
  return results;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildUrl(entity: string, params: Record<string, string> = {}): string {
  const base = `${getBaseUrl()}/${entity}`;
  const qs = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  return qs ? `${base}?${qs}` : base;
}

// ─── Sales Orders ─────────────────────────────────────────────────────────────

interface RawOrderItem {
  [key: string]: unknown;
}
interface RawOrder {
  [key: string]: unknown;
}

export async function fetchSalesOrderLines(): Promise<SalesOrderLine[]> {
  const f = FIELDS.SALES_ORDER;
  const fi = FIELDS.SALES_ORDER_ITEM;

  const expandClause = `${ENTITIES.SALES_ORDER_ITEMS}($select=${fi.LINE_NUM},${fi.PART_NUM},${fi.PART_DESC},${fi.OPEN_QTY},${fi.DUE_DATE})`;
  const params: Record<string, string> = {
    $expand: expandClause,
    $select: `${f.ORDER_NUM},${f.CUSTOMER}`,
  };
  if (FILTERS.OPEN_SALES_ORDERS) {
    params['$filter'] = FILTERS.OPEN_SALES_ORDERS;
  }

  const orders = await fetchAll<RawOrder>(buildUrl(ENTITIES.SALES_ORDERS, params));
  const lines: SalesOrderLine[] = [];

  for (const order of orders) {
    const orderNum = String(order[f.ORDER_NUM] ?? '');
    const customer = String(order[f.CUSTOMER] ?? '');
    const items: RawOrderItem[] = (order[ENTITIES.SALES_ORDER_ITEMS] as RawOrderItem[]) ?? [];

    for (const item of items) {
      const openQty = Number(item[fi.OPEN_QTY] ?? 0);
      if (openQty <= 0) continue; // skip fully shipped lines

      const rawDate = item[fi.DUE_DATE];
      let dueDate: string | null = null;
      if (rawDate) {
        // Priority returns dates as /Date(ms)/ or ISO strings
        dueDate = parsePriorityDate(String(rawDate));
      }

      lines.push({
        orderNumber: orderNum,
        customerName: customer,
        lineNumber: Number(item[fi.LINE_NUM] ?? 0),
        partNumber: String(item[fi.PART_NUM] ?? ''),
        partDescription: String(item[fi.PART_DESC] ?? ''),
        openQty,
        dueDate,
      });
    }
  }

  return lines;
}

// ─── Purchase Orders ───────────────────────────────────────────────────────────

export async function fetchPurchaseOrderLines(): Promise<PurchaseOrderLine[]> {
  const f = FIELDS.PURCHASE_ORDER;
  const fi = FIELDS.PURCHASE_ORDER_ITEM;

  const expandClause = `${ENTITIES.PURCHASE_ORDER_ITEMS}($select=${fi.LINE_NUM},${fi.PART_NUM},${fi.PART_DESC},${fi.OPEN_QTY},${fi.EXPECTED_DATE})`;
  const params: Record<string, string> = {
    $expand: expandClause,
    $select: `${f.ORDER_NUM},${f.SUPPLIER}`,
  };
  if (FILTERS.OPEN_PURCHASE_ORDERS) {
    params['$filter'] = FILTERS.OPEN_PURCHASE_ORDERS;
  }

  const orders = await fetchAll<RawOrder>(buildUrl(ENTITIES.PURCHASE_ORDERS, params));
  const lines: PurchaseOrderLine[] = [];

  for (const order of orders) {
    const orderNum = String(order[f.ORDER_NUM] ?? '');
    const supplier = String(order[f.SUPPLIER] ?? '');
    const items: RawOrderItem[] = (order[ENTITIES.PURCHASE_ORDER_ITEMS] as RawOrderItem[]) ?? [];

    for (const item of items) {
      const openQty = Number(item[fi.OPEN_QTY] ?? 0);
      if (openQty <= 0) continue;

      const rawDate = item[fi.EXPECTED_DATE];
      let expectedDate: string | null = null;
      if (rawDate) {
        expectedDate = parsePriorityDate(String(rawDate));
      }

      lines.push({
        orderNumber: orderNum,
        supplierName: supplier,
        lineNumber: Number(item[fi.LINE_NUM] ?? 0),
        partNumber: String(item[fi.PART_NUM] ?? ''),
        partDescription: String(item[fi.PART_DESC] ?? ''),
        openQty,
        expectedDate,
      });
    }
  }

  return lines;
}

// ─── Inventory ─────────────────────────────────────────────────────────────────

export async function fetchInventory(partNumbers: Set<string>): Promise<InventoryItem[]> {
  const fi = FIELDS.INVENTORY;

  // Build a $filter with all relevant part numbers
  // For very large sets (>200 parts), consider fetching without filter
  const filterParts = partNumbers.size > 0 && partNumbers.size <= 200
    ? Array.from(partNumbers).map(p => `${fi.PART_NUM} eq '${p.replace(/'/g, "''")}'`).join(' or ')
    : '';

  const params: Record<string, string> = {
    $select: `${fi.PART_NUM},${fi.PART_DESC},${fi.QUANTITY}`,
  };
  if (filterParts) {
    params['$filter'] = filterParts;
  }

  const items = await fetchAll<Record<string, unknown>>(buildUrl(ENTITIES.INVENTORY, params));

  return items.map(item => ({
    partNumber: String(item[fi.PART_NUM] ?? ''),
    partDescription: String(item[fi.PART_DESC] ?? ''),
    quantity: Number(item[fi.QUANTITY] ?? 0),
  }));
}

// ─── Date parsing ──────────────────────────────────────────────────────────────

function parsePriorityDate(raw: string): string | null {
  if (!raw) return null;

  // Format: /Date(1234567890000)/
  const msMatch = raw.match(/\/Date\((\d+)\)\//);
  if (msMatch) {
    return new Date(Number(msMatch[1])).toISOString().slice(0, 10);
  }

  // Format: ISO 8601 or YYYY-MM-DD
  const iso = new Date(raw);
  if (!isNaN(iso.getTime())) {
    return iso.toISOString().slice(0, 10);
  }

  return raw; // return as-is if unrecognized
}
