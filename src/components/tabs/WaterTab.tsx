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
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#0B0B0C] tracking-tight">
          Distilled Water
        </h1>
        <p className="text-xs font-medium text-[#64748B] mt-0.5">
          Separate product sales
        </p>
      </div>

      {/* Top Card: ADD SALE */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)] space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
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
              className="text-xs font-bold text-[#64748B] hover:text-[#0B0B0C] px-2.5 py-1 rounded-lg bg-[#F1F5F9] cursor-pointer"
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
                className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-base font-extrabold tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
              />
            </div>

            <div>
              <label
                htmlFor="water-price"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1"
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-transparent text-base font-extrabold tabular-nums text-[#0B0B0C] focus:outline-none focus:bg-white focus:border-[#093E78] focus:ring-2 focus:ring-[#B8F200]/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-stretch pt-0.5">
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                AMOUNT
              </span>
              <span className="text-sm sm:text-base font-black text-[#0B0B0C] tabular-nums">
                {formatCurrency2(waterPreviewTotal)}
              </span>
            </div>

            <button
              type="submit"
              className="py-3 px-4 rounded-[12px] bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/45 active:scale-[0.99] text-white font-extrabold text-sm shadow-sm transition-all cursor-pointer"
            >
              {editingWaterId ? 'Update Sale' : 'Add Sale'}
            </button>
          </div>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-4 shadow-[0_2px_10px_rgba(11,11,12,0.04)]">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            TOTAL QUANTITY
          </div>
          <div className="text-2xl font-black text-[#0B0B0C] tabular-nums mt-1">
            {totalBottles}
          </div>
          <div className="text-[11px] font-bold text-[#64748B] mt-0.5">
            {state.waterSales.length} entr{state.waterSales.length === 1 ? 'y' : 'ies'}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#093E78] to-[#062952] rounded-[16px] p-4 border border-[#B8F200]/35 shadow-md shadow-[#093E78]/25 text-white">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
            TOTAL WATER SALES
          </div>
          <div className="text-2xl font-black text-[#B8F200] tabular-nums mt-1">
            {formatCurrency2(summary.totalWaterSales)}
          </div>
        </div>
      </section>

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-[0_2px_10px_rgba(11,11,12,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
            SHIFT ENTRIES
          </h2>
          <span className="text-[11px] font-bold text-[#64748B]">
            {state.waterSales.length} item{state.waterSales.length === 1 ? '' : 's'}
          </span>
        </div>

        {state.waterSales.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#64748B]">
            No distilled water sales recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/70">
            {state.waterSales.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#0B0B0C] tabular-nums">
                    {item.bottles} bottle{item.bottles === 1 ? '' : 's'} ×{' '}
                    {formatCurrency2(item.pricePerBottle)}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#093E78] tabular-nums mr-1">
                    {formatCurrency2(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditWater(item)}
                    aria-label="Edit water sale"
                    className="p-2 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 text-[#334155] hover:text-[#093E78] cursor-pointer"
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
                    className="p-2 rounded-xl bg-[#F1F5F9] hover:bg-red-100 text-[#334155] hover:text-[#DC2626] cursor-pointer"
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
