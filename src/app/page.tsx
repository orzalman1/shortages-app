'use client';

import { useState, useEffect, useCallback } from 'react';
import ShortagesTable from './components/ShortagesTable';
import type { ShortagesResponse } from '@/types';

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: ShortagesResponse }
  | { status: 'error'; message: string };

export default function Home() {
  const [state, setState] = useState<State>({ status: 'idle' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const res = await fetch('/api/shortages');
      const json = await res.json();
      if (!res.ok) {
        setState({ status: 'error', message: json.error ?? `שגיאה ${res.status}` });
        return;
      }
      setState({ status: 'ok', data: json });
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'שגיאת רשת' });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">טבלת חוסרים</h1>
            <p className="text-sm text-gray-500 mt-0.5">ניתוח חוסרים לפי הזמנות לקוחות, מלאי והזמנות רכש</p>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
            Priority ERP
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-6 py-6">
        {state.status === 'loading' && (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-500 text-sm">טוען נתונים מ-Priority...</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-700 font-medium mb-1">שגיאה בטעינת הנתונים</p>
            <p className="text-red-500 text-sm mb-4 font-mono">{state.message}</p>
            <button
              onClick={load}
              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
            >
              נסה שוב
            </button>
          </div>
        )}

        {state.status === 'ok' && (
          <ShortagesTable
            data={state.data}
            onRefresh={load}
            loading={false}
          />
        )}

        {state.status === 'idle' && null}
      </main>

      <footer className="text-center py-4 text-xs text-gray-400 border-t border-gray-200 bg-white">
        טבלת חוסרים · Priority ERP ODATA
      </footer>
    </div>
  );
}
