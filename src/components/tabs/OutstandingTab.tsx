import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { OutstandingEntry } from '../../types/fuelHub';
import { formatCurrency2, toNum } from '../../utils/calculations';

export const OutstandingTab: React.FC = () => {
  const {
    state,
    summary,
    addOutstanding,
    updateOutstanding,
    deleteOutstanding,
  } = useFuelHub();

  const [outstandingAmount, setOutstandingAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = toNum(outstandingAmount);
    if (amt <= 0) return;

    if (editingId) {
      updateOutstanding(editingId, amt);
      setEditingId(null);
    } else {
      addOutstanding(amt);
    }
    setOutstandingAmount('');
  };

  const startEdit = (entry: OutstandingEntry) => {
    setEditingId(entry.id);
    setOutstandingAmount(String(entry.amount));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#111827] tracking-tight">
          Outstanding
        </h1>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">
          Pending shift balance deducted from Net Sales
        </p>
      </div>

      {/* Top Card: ADD OUTSTANDING (Simple Amount + Save) */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {editingId ? 'EDIT OUTSTANDING' : 'ADD OUTSTANDING'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setOutstandingAmount('');
              }}
              className="text-xs font-bold text-[#6B7280] hover:text-[#111827] px-2.5 py-1 rounded-lg bg-[#F3F4F6] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label
              htmlFor="outstanding-amount"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              AMOUNT (₹)
            </label>
            <div className="flex gap-2">
              <input
                id="outstanding-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={outstandingAmount}
                onChange={(e) => setOutstandingAmount(e.target.value)}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shrink-0 cursor-pointer"
              >
                {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Middle Summary Cards: ENTRIES (White) & TOTAL OUTSTANDING (Dark Green) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280] block">
            ENTRIES
          </span>
          <div className="text-2xl font-black text-[#111827] tabular-nums mt-1">
            {state.outstandingEntries.length}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 block">
            TOTAL OUTSTANDING
          </span>
          <div className="text-2xl font-black text-white tabular-nums mt-1">
            {formatCurrency2(summary.totalOutstanding)}
          </div>
        </div>
      </section>

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            SHIFT ENTRIES
          </h2>
          <span className="text-[11px] font-bold text-[#6B7280]">
            {state.outstandingEntries.length} entr
            {state.outstandingEntries.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        {state.outstandingEntries.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#6B7280]">
            No outstanding entries recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]/70">
            {state.outstandingEntries.map((item, idx) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#111827]">
                    #{state.outstandingEntries.length - idx}
                  </span>
                  <span className="text-xs text-[#6B7280]">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#111827] tabular-nums mr-1">
                    {formatCurrency2(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit outstanding entry"
                    className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-[#FEF3C7] text-[#374151] hover:text-[#92400E] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === item.id) setEditingId(null);
                      deleteOutstanding(item.id);
                    }}
                    aria-label="Delete outstanding entry"
                    className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-red-100 text-[#374151] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
