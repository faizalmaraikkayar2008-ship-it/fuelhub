import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DistilledWaterEntry } from '../../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../../utils/calculations';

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
      {/* Page Title */}
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#111827] tracking-tight">
          Distilled Water
        </h1>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">
          Separate product sales
        </p>
      </div>

      {/* Top Card: ADD SALE (Only QUANTITY and PRICE PER BOTTLE + AMOUNT & Add Sale) */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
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
              className="text-xs font-bold text-[#6B7280] hover:text-[#111827] px-2.5 py-1 rounded-lg bg-[#F3F4F6] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveWater} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="water-qty"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>

            <div>
              <label
                htmlFor="water-price"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-stretch pt-0.5">
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
                AMOUNT
              </span>
              <span className="text-sm sm:text-base font-black text-[#111827] tabular-nums">
                {formatCurrency2(waterPreviewTotal)}
              </span>
            </div>

            <button
              type="submit"
              className="py-3 px-4 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] active:scale-[0.99] text-white font-extrabold text-sm shadow-sm transition-all cursor-pointer"
            >
              {editingWaterId ? 'Update Sale' : 'Add Sale'}
            </button>
          </div>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            TOTAL QUANTITY
          </div>
          <div className="text-2xl font-black text-[#111827] tabular-nums mt-1">
            {totalBottles}
          </div>
          <div className="text-[11px] font-bold text-[#6B7280] mt-0.5">
            {state.waterSales.length} entr{state.waterSales.length === 1 ? 'y' : 'ies'}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100">
            TOTAL WATER SALES
          </div>
          <div className="text-2xl font-black text-white tabular-nums mt-1">
            {formatCurrency2(summary.totalWaterSales)}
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
            {state.waterSales.length} item{state.waterSales.length === 1 ? '' : 's'}
          </span>
        </div>

        {state.waterSales.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#6B7280]">
            No distilled water sales recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]/70">
            {state.waterSales.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#111827] tabular-nums">
                    {item.bottles} bottle{item.bottles === 1 ? '' : 's'} ×{' '}
                    {formatCurrency2(item.pricePerBottle)}
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-0.5">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#0F5132] tabular-nums mr-1">
                    {formatCurrency2(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditWater(item)}
                    aria-label="Edit water sale"
                    className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-[#FEF3C7] text-[#374151] hover:text-[#92400E] cursor-pointer"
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
