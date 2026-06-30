export interface SalesOrderLine {
  orderNumber: string;
  customerName: string;
  lineNumber: number;
  partNumber: string;
  partDescription: string;
  openQty: number;
  dueDate: string | null;
}

export interface PurchaseOrderLine {
  orderNumber: string;
  supplierName: string;
  lineNumber: number;
  partNumber: string;
  partDescription: string;
  openQty: number;
  expectedDate: string | null;
}

export interface InventoryItem {
  partNumber: string;
  partDescription: string;
  quantity: number;
}

export interface ShortageRow {
  partNumber: string;
  partDescription: string;
  totalDemand: number;
  inventory: number;
  incomingSupply: number;
  shortage: number;
  nextDeliveryDate: string | null;
  salesOrderLines: SalesOrderLine[];
  purchaseOrderLines: PurchaseOrderLine[];
}

export interface ShortagesResponse {
  fetchedAt: string;
  rows: ShortageRow[];
  summary: {
    totalParts: number;
    partsWithShortage: number;
    partsOk: number;
  };
}

export type SortColumn = 'partNumber' | 'totalDemand' | 'inventory' | 'incomingSupply' | 'shortage' | 'nextDeliveryDate';
export type SortDir = 'asc' | 'desc';
