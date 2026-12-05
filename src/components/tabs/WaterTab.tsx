import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DistilledWaterEntry } from '../../types/fuelHub';
import { formatCurrency, round2, toNum } from '../../utils/calculations';

function formatAmountFixed(val: number): string {
  return `₹${round2(val).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const WaterTab: React.FC = () => {
  const {
    state,
    summary,
    addWaterSale,
    updateWaterSale,
    deleteWaterSale,
  } = useFuelHub();

  const [waterBottles, setWaterBottles] = useState('');
  const [waterPrice, setWaterPrice] = useState('');
  const [editingWaterId, setEditingWaterId] = useState<string | null>(null);

  const waterPreviewTotal = round2(
    Math.max(0, toNum(waterBottles)) * Math.max(0, toNum(waterPrice))
  );

  const totalBottles = round2(
    state.waterSales.reduce((acc, w) => acc + w.bottles, 0)
  );

  const handleSaveWater = (e: React.FormEvent) => {
    e.preventDefault();
    const bottles = toNum(waterBottles);
    const price = toNum(waterPrice);
    if (bottles <= 0 || price <= 0) return;

    const payload = { bottles, pricePerBottle: price };
    if (editingWaterId) {
      updateWaterSale(editingWaterId, payload);
      setEditingWaterId(null);
    } else {
      addWaterSale(payload);
    }
    setWaterBottles('');
    setWaterPrice('');
  };

  const startEditWater = (entry: DistilledWaterEntry) => {
    setEditingWaterId(entry.id);
    setWaterBottles(String(entry.bottles));
    setWaterPrice(String(entry.pricePerBottle));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="px-0.5">
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Distilled Water
        </h1>
        <p className="text-xs font-medium text-slate-500 mt-0.5">
          Separate product sales
        </p>
      </div>

      {/* ADD SALE Card */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {editingWaterId ? 'EDIT SALE' : 'ADD SALE'}
          </h2>
          {editingWaterId && (
            <button
              type="button"
              onClick={() => {
                setEditingWaterId(null);
                setWaterBottles('');
                setWaterPrice('');
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveWater} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="water-qty"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                QUANTITY
              </label>
              <input
                id="water-qty"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0"
                value={waterBottles}
                onChange={(e) => setWaterBottles(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>

            <div>
              <label
                htmlFor="water-price"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                PRICE PER BOTTLE
              </label>
              <input
                id="water-price"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={waterPrice}
                onChange={(e) => setWaterPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>
          </div>

          {/* Side-by-side row: Left grey pill AMOUNT ₹0.00 | Right dark-green button Add Sale */}
          <div className="grid grid-cols-2 gap-3 items-stretch pt-0.5">
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                AMOUNT
              </span>
              <span className="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                {formatAmountFixed(waterPreviewTotal)}
              </span>
            </div>

            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] active:scale-[0.99] text-white font-bold text-sm shadow-sm transition-all cursor-pointer"
            >
              {editingWaterId ? 'Update Sale' : 'Add Sale'}
            </button>
          </div>
        </form>
      </section>

      {/* Two side-by-side summary cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            TOTAL QUANTITY
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            {totalBottles}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-2xl p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100">
            TOTAL DISTILLED WATER SALES
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
            {formatCurrency(summary.totalWaterSales)}
          </div>
        </div>
      </section>

      {/* Saved Distilled Water Entries */}
      <section className="space-y-2.5 pt-1">
        <h2 className="text-sm font-extrabold text-slate-900 px-1">
          Saved Entries
        </h2>
        {state.waterSales.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No distilled water sales recorded in this shift yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.waterSales.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/85 p-3.5 shadow-xs flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {item.bottles} bottle{item.bottles === 1 ? '' : 's'} ×{' '}
                    {formatCurrency(item.pricePerBottle)}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold text-[#0F5132] tabular-nums mr-1">
                    {formatCurrency(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditWater(item)}
                    aria-label="Edit water sale"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingWaterId === item.id) setEditingWaterId(null);
                      deleteWaterSale(item.id);
                    }}
                    aria-label="Delete water sale"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-600 hover:text-red-700 cursor-pointer"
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
