// ============================================================
// Priority ODATA Configuration
// Adjust entity names and field names to match your Priority setup
// ============================================================

export const ENTITIES = {
  SALES_ORDERS: 'ORDERS',
  SALES_ORDER_ITEMS: 'ORDERITEMS',
  PURCHASE_ORDERS: 'PORDERS',
  PURCHASE_ORDER_ITEMS: 'PORDERITEMS',
  INVENTORY: 'LOGPART',
};

export const FIELDS = {
  SALES_ORDER: {
    ORDER_NUM: 'ORDNAME',
    CUSTOMER: 'CUSTNAME',
  },
  SALES_ORDER_ITEM: {
    LINE_NUM: 'KLINE',
    PART_NUM: 'PARTNAME',
    PART_DESC: 'PDES',
    OPEN_QTY: 'BALANCE',
    DUE_DATE: 'DUEDATE',
  },
  PURCHASE_ORDER: {
    ORDER_NUM: 'PORDNAME',
    SUPPLIER: 'SUPNAME',
  },
  PURCHASE_ORDER_ITEM: {
    LINE_NUM: 'KLINE',
    PART_NUM: 'PARTNAME',
    PART_DESC: 'PDES',
    OPEN_QTY: 'BALANCE',
    EXPECTED_DATE: 'DUEDATE',
  },
  INVENTORY: {
    PART_NUM: 'PARTNAME',
    PART_DESC: 'PDES',
    QUANTITY: 'TBALANCE',
  },
};

// OData $filter strings for "open" status
// Adjust these to match your Priority status codes
export const FILTERS = {
  // Example: 'ORDSTATUS lt 2' or 'ORDSTATUSDES ne %27סגור%27'
  OPEN_SALES_ORDERS: '',
  // Example: 'PORDSTATUS lt 2'
  OPEN_PURCHASE_ORDERS: '',
};
