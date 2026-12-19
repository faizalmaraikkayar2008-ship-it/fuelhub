import React, { useState } from 'react';
import { Mic, Pencil, Trash2 } from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { DistilledWaterEntry } from '../../types/fuelHub';
import { formatCurrency2, round2, toNum } from '../../utils/calculations';
import { getStrings } from '../../utils/i18n';

export const WaterTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
  const {
    state,
    summary,
    addWaterSale,
    updateWaterSale,
    deleteWaterSale,
  } = useFuelHub();
  const t = getStrings(state.language);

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
        <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
          {t.navWater}
        </h1>
        <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
          {t.waterSubtitle}
        </p>
      </div>

      {/* Top Card: ADD SALE */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {editingWaterId ? t.updateSale : t.addSale}
          </h2>
          <div className="flex items-center gap-2">
            {editingWaterId && (
              <button
                type="button"
                onClick={() => {
                  setEditingWaterId(null);
                  setWaterBottles('');
                  setWaterPrice('');
                }}
                className="text-xs font-bold text-[#7A6B6B] hover:text-[#2A0E0E] px-2.5 py-1 rounded-lg bg-[#F4F1EC] cursor-pointer"
              >
                {t.cancelEdit}
              </button>
            )}
            {onOpenVoiceEntry && (
              <button
                type="button"
                onClick={onOpenVoiceEntry}
                aria-label={t.speakBtn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-xs font-extrabold shadow-2xs cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{t.speakBtn}</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveWater} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="water-qty"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
              >
                {t.quantity}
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
              />
            </div>

            <div>
              <label
                htmlFor="water-price"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
              >
                {t.pricePerBottle}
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
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-stretch pt-0.5">
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
                {t.amount}
              </span>
              <span className="text-sm sm:text-base font-black text-[#2A0E0E] tabular-nums">
                {formatCurrency2(waterPreviewTotal)}
              </span>
            </div>

            <button
              type="submit"
              className="py-3 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.99] text-[#EAD2AC] font-extrabold text-sm shadow-sm transition-all cursor-pointer"
            >
              {editingWaterId ? t.updateSale : t.addSale}
            </button>
          </div>
        </form>
      </section>

      {/* Middle Summary Cards */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)]">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.totalQuantity}
          </div>
          <div className="text-2xl font-black text-[#2A0E0E] tabular-nums mt-1">
            {totalBottles}
          </div>
          <div className="text-[11px] font-bold text-[#7A6B6B] mt-0.5">
            {state.waterSales.length} {t.entries}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
            {t.totalWaterSales}
          </div>
          <div className="text-2xl font-black text-[#EAD2AC] tabular-nums mt-1">
            {formatCurrency2(summary.totalWaterSales)}
          </div>
        </div>
      </section>

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6E0D6] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {t.shiftEntries}
          </h2>
          <span className="text-[11px] font-bold text-[#7A6B6B]">
            {state.waterSales.length} {t.entries}
          </span>
        </div>

        {state.waterSales.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#7A6B6B]">
            {t.noWaterSalesYet}
          </div>
        ) : (
          <div className="divide-y divide-[#E6E0D6]/70">
            {state.waterSales.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#2A0E0E] tabular-nums">
                    {item.bottles} bottle{item.bottles === 1 ? '' : 's'} ×{' '}
                    {formatCurrency2(item.pricePerBottle)}
                  </div>
                  <div className="text-[11px] text-[#7A6B6B] mt-0.5">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#560B0B] tabular-nums mr-1">
                    {formatCurrency2(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditWater(item)}
                    aria-label="Edit water sale"
                    className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/50 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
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
                    className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-red-100 text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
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
