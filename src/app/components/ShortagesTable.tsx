'use client';

import { useState, useMemo } from 'react';
import type { ShortageRow, ShortagesResponse, SortColumn, SortDir } from '@/types';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function formatQty(n: number): string {
  return n.toLocaleString('he-IL');
}

function StatusBadge({ shortage }: { shortage: number }) {
  if (shortage > 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
        חוסר
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
      בסדר
    </span>
  );
}

function SortIcon({ column, sortBy, sortDir }: { column: SortColumn; sortBy: SortColumn; sortDir: SortDir }) {
  if (sortBy !== column) return <span className="text-gray-300 mr-1">↕</span>;
  return <span className="text-blue-600 mr-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
}

interface ExpandedRowProps {
  row: ShortageRow;
}

function ExpandedRow({ row }: ExpandedRowProps) {
  return (
    <tr>
      <td colSpan={9} className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Sales Orders */}
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              הזמנות לקוחות פתוחות ({row.salesOrderLines.length})
            </h4>
            {row.salesOrderLines.length === 0 ? (
              <p className="text-sm text-gray-400">אין הזמנות</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs">
                    <th className="text-right py-1 px-2">הזמנה</th>
                    <th className="text-right py-1 px-2">לקוח</th>
                    <th className="text-right py-1 px-2">כמות פתוחה</th>
                    <th className="text-right py-1 px-2">תאריך דרוש</th>
                  </tr>
                </thead>
                <tbody>
                  {row.salesOrderLines.map((line, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1 px-2 font-mono">{line.orderNumber}</td>
                      <td className="py-1 px-2">{line.customerName}</td>
                      <td className="py-1 px-2 text-red-600 font-medium">{formatQty(line.openQty)}</td>
                      <td className="py-1 px-2">{formatDate(line.dueDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Purchase Orders */}
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              הזמנות רכש פתוחות ({row.purchaseOrderLines.length})
            </h4>
            {row.purchaseOrderLines.length === 0 ? (
              <p className="text-sm text-gray-400">אין הזמנות רכש</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs">
                    <th className="text-right py-1 px-2">הזמנת רכש</th>
                    <th className="text-right py-1 px-2">ספק</th>
                    <th className="text-right py-1 px-2">כמות צפויה</th>
                    <th className="text-right py-1 px-2">תאריך קבלה</th>
                  </tr>
                </thead>
                <tbody>
                  {row.purchaseOrderLines.map((line, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-1 px-2 font-mono">{line.orderNumber}</td>
                      <td className="py-1 px-2">{line.supplierName}</td>
                      <td className="py-1 px-2 text-green-700 font-medium">{formatQty(line.openQty)}</td>
                      <td className="py-1 px-2">{formatDate(line.expectedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}

interface ShortagesTableProps {
  data: ShortagesResponse;
  onRefresh: () => void;
  loading: boolean;
}

export default function ShortagesTable({ data, onRefresh, loading }: ShortagesTableProps) {
  const [filter, setFilter] = useState<'all' | 'shortage'>('shortage');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortColumn>('shortage');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function toggleSort(col: SortColumn) {
    if (sortBy === col) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  }

  function toggleExpand(partNumber: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(partNumber)) next.delete(partNumber);
      else next.add(partNumber);
      return next;
    });
  }

  const filteredRows = useMemo(() => {
    let rows = data.rows;

    if (filter === 'shortage') {
      rows = rows.filter(r => r.shortage > 0);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        r =>
          r.partNumber.toLowerCase().includes(q) ||
          r.partDescription.toLowerCase().includes(q),
      );
    }

    return [...rows].sort((a, b) => {
      let va: string | number;
      let vb: string | number;

      if (sortBy === 'partNumber') {
        va = a.partNumber;
        vb = b.partNumber;
      } else if (sortBy === 'nextDeliveryDate') {
        va = a.nextDeliveryDate ?? '';
        vb = b.nextDeliveryDate ?? '';
      } else {
        va = a[sortBy];
        vb = b[sortBy];
      }

      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      const cmp = String(va).localeCompare(String(vb), 'he');
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data.rows, filter, search, sortBy, sortDir]);

  const th = (label: string, col: SortColumn) => (
    <th
      className="py-3 px-3 text-right text-xs font-semibold text-gray-600 cursor-pointer select-none hover:bg-gray-100 whitespace-nowrap"
      onClick={() => toggleSort(col)}
    >
      <SortIcon column={col} sortBy={sortBy} sortDir={sortDir} />
      {label}
    </th>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center shadow-sm">
          <div className="text-3xl font-bold text-gray-800">{data.summary.totalParts}</div>
          <div className="text-sm text-gray-500 mt-1">סה״כ פריטים</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center shadow-sm">
          <div className="text-3xl font-bold text-red-600">{data.summary.partsWithShortage}</div>
          <div className="text-sm text-red-500 mt-1">פריטים עם חוסר</div>
        </div>
        <div className="bg-green-50 rounded-xl border border-green-200 p-4 text-center shadow-sm">
          <div className="text-3xl font-bold text-green-600">{data.summary.partsOk}</div>
          <div className="text-sm text-green-500 mt-1">פריטים תקינים</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="text"
          placeholder="חיפוש לפי פריט או תיאור..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
          dir="rtl"
        />

        <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm">
          <button
            onClick={() => setFilter('shortage')}
            className={`px-4 py-2 ${filter === 'shortage' ? 'bg-red-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            חוסרים בלבד
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 border-r border-gray-300 ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            כל הפריטים
          </button>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          <span className={loading ? 'animate-spin' : ''}>↻</span>
          רענן
        </button>

        <span className="text-xs text-gray-400 mr-auto">
          עודכן: {new Date(data.fetchedAt).toLocaleString('he-IL')}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="py-3 px-3 w-8"></th>
              {th('פריט', 'partNumber')}
              <th className="py-3 px-3 text-right text-xs font-semibold text-gray-600 max-w-xs">תיאור</th>
              {th('ביקוש', 'totalDemand')}
              {th('מלאי', 'inventory')}
              {th('צפוי להגיע', 'incomingSupply')}
              {th('חוסר', 'shortage')}
              {th('תאריך קבלה', 'nextDeliveryDate')}
              <th className="py-3 px-3 text-right text-xs font-semibold text-gray-600">סטטוס</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-16 text-center text-gray-400 text-sm">
                  {filter === 'shortage' ? 'אין חוסרים כרגע 🎉' : 'לא נמצאו פריטים'}
                </td>
              </tr>
            )}
            {filteredRows.map(row => {
              const isExpanded = expanded.has(row.partNumber);
              const hasShortage = row.shortage > 0;
              return (
                <>
                  <tr
                    key={row.partNumber}
                    className={`border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${hasShortage ? 'bg-red-50/30' : ''}`}
                    onClick={() => toggleExpand(row.partNumber)}
                  >
                    <td className="py-3 px-3 text-gray-400 text-xs">
                      {isExpanded ? '▼' : '▶'}
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-gray-900">
                      {row.partNumber}
                    </td>
                    <td className="py-3 px-3 text-gray-700 max-w-xs truncate">
                      {row.partDescription}
                    </td>
                    <td className="py-3 px-3 text-gray-800 font-medium">
                      {formatQty(row.totalDemand)}
                    </td>
                    <td className="py-3 px-3 text-gray-800">
                      {formatQty(row.inventory)}
                    </td>
                    <td className="py-3 px-3 text-green-700">
                      {formatQty(row.incomingSupply)}
                    </td>
                    <td className={`py-3 px-3 font-bold ${hasShortage ? 'text-red-600' : 'text-gray-400'}`}>
                      {hasShortage ? formatQty(row.shortage) : '—'}
                    </td>
                    <td className="py-3 px-3 text-gray-600">
                      {formatDate(row.nextDeliveryDate)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge shortage={row.shortage} />
                    </td>
                  </tr>
                  {isExpanded && <ExpandedRow key={`${row.partNumber}-expanded`} row={row} />}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-gray-400 text-center">
        מציג {filteredRows.length} מתוך {data.rows.length} פריטים
      </div>
    </div>
  );
}
