import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { OilSaleEntry } from '../../types/fuelHub';
import {
  calculateDutyOil,
  formatCurrency2,
  formatLitres2,
  round2,
  toNum,
} from '../../utils/calculations';

export const OilTab: React.FC = () => {
  const {
    state,
    summary,
    addOilName,
    deleteOilName,
    addOilSale,
    updateOilSale,
    deleteOilSale,
    updateDutyOil,
  } = useFuelHub();

  const [newOilNameInput, setNewOilNameInput] = useState('');
  const [oilName, setOilName] = useState(state.savedOilNames[0] || '');
  const [oilBottles, setOilBottles] = useState('');
  const [oilPrice, setOilPrice] = useState('');
  const [editingOilId, setEditingOilId] = useState<string | null>(null);
  const [isManageMode, setIsManageMode] = useState(false);
  const [confirmDeleteOilName, setConfirmDeleteOilName] = useState<string | null>(
    null
  );

  const oilPreviewTotal = round2(
    Math.max(0, toNum(oilBottles)) * Math.max(0, toNum(oilPrice))
  );
  const dutyOilCalc = calculateDutyOil(state.dutyOil);
  const combinedOilTotal = round2(summary.totalOilSales + dutyOilCalc.totalAmount);
  const totalBottles = useMemo(
    () => round2(state.oilSales.reduce((sum, item) => sum + item.bottles, 0)),
    [state.oilSales]
  );

  const handleAddOilPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newOilNameInput.trim();
    if (!trimmed) return;
    addOilName(trimmed);
    setOilName(trimmed);
    setNewOilNameInput('');
  };

  const handleSaveOil = (e: React.FormEvent) => {
    e.preventDefault();
    const bottles = toNum(oilBottles);
    const price = toNum(oilPrice);
    if (!oilName.trim() || bottles <= 0 || price <= 0) return;

    const payload = {
      oilName: oilName.trim(),
      bottles,
      pricePerBottle: price,
    };

    if (editingOilId) {
      updateOilSale(editingOilId, payload);
      setEditingOilId(null);
    } else {
      addOilSale(payload);
    }
    setOilBottles('');
    setOilPrice('');
  };

  const startEditOil = (entry: OilSaleEntry) => {
    setEditingOilId(entry.id);
    setOilName(entry.oilName);
    setOilBottles(String(entry.bottles));
    setOilPrice(String(entry.pricePerBottle));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="px-0.5">
        <h1 className="text-xl font-black text-[#111827] tracking-tight">
          Oil &amp; Duty Oil
        </h1>
        <p className="text-xs font-medium text-[#6B7280] mt-0.5">
          Packaged oil bottles (auto-merges duplicates) &amp; Duty Oil meter
        </p>
      </div>

      {/* Top Card: ADD OIL SALE */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {editingOilId ? 'EDIT OIL SALE' : 'ADD OIL SALE'}
          </h2>
          <div className="flex items-center gap-2">
            {editingOilId && (
              <button
                type="button"
                onClick={() => {
                  setEditingOilId(null);
                  setOilName(state.savedOilNames[0] || '');
                  setOilBottles('');
                  setOilPrice('');
                }}
                className="text-xs font-bold text-[#6B7280] hover:text-[#111827] px-2.5 py-1 rounded-lg bg-[#F3F4F6] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            {state.savedOilNames.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsManageMode((prev) => !prev);
                  setConfirmDeleteOilName(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold cursor-pointer ${
                  isManageMode
                    ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#111827]'
                    : 'bg-[#F3F4F6] border-[#E5E7EB] text-[#374151] hover:border-[#0F5132]/40'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {isManageMode ? 'Done' : 'Manage'}
              </button>
            )}
          </div>
        </div>

        {/* Confirmation prompt when deleting a saved oil name */}
        {confirmDeleteOilName && (
          <div className="p-3 rounded-[12px] bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-red-900">
              Delete saved oil name &ldquo;{confirmDeleteOilName}&rdquo;?
            </span>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDeleteOilName(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteOilName(confirmDeleteOilName);
                  if (
                    oilName.trim().toLowerCase() ===
                    confirmDeleteOilName.toLowerCase()
                  ) {
                    const remaining = state.savedOilNames.filter(
                      (n) => n.toLowerCase() !== confirmDeleteOilName.toLowerCase()
                    );
                    setOilName(remaining[0] || '');
                  }
                  setConfirmDeleteOilName(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}

        {/* Saved Oil Name Buttons */}
        {state.savedOilNames.length === 0 ? (
          <p className="text-xs text-[#6B7280] bg-[#F3F4F6] rounded-[12px] p-3 text-center">
            No saved oil names. Add one in the &ldquo;ADD CUSTOM OIL NAME&rdquo; card below.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {state.savedOilNames.map((preset) => {
              const active = oilName.trim().toLowerCase() === preset.toLowerCase();
              return (
                <div
                  key={preset}
                  className={`flex items-center justify-between rounded-[12px] border transition-all ${
                    active && !isManageMode
                      ? 'bg-[#F59E0B] border-[#F59E0B] text-[#111827] shadow-2xs'
                      : 'bg-[#F3F4F6] border-[#E5E7EB] text-[#111827]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOilName(preset)}
                    className="flex-1 px-3 py-2.5 text-xs font-extrabold flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                  >
                    {active && !isManageMode && (
                      <Check className="w-3.5 h-3.5 text-[#111827] shrink-0 stroke-[3]" />
                    )}
                    <span className="truncate">{preset}</span>
                  </button>
                  {isManageMode && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOilName(preset)}
                      aria-label={`Delete ${preset}`}
                      className="pr-2.5 pl-1 py-2 text-[#DC2626] hover:brightness-90 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSaveOil} className="space-y-3">
          <div>
            <label
              htmlFor="oil-name-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              OIL NAME
            </label>
            <input
              id="oil-name-input"
              type="text"
              placeholder="Select or type oil name"
              value={oilName}
              onChange={(e) => setOilName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-extrabold text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="oil-bottles-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                BOTTLES SOLD
              </label>
              <input
                id="oil-bottles-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0"
                value={oilBottles}
                onChange={(e) => setOilBottles(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>

            <div>
              <label
                htmlFor="oil-price-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                PRICE / BOTTLE
              </label>
              <input
                id="oil-price-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={oilPrice}
                onChange={(e) => setOilPrice(e.target.value)}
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
                {formatCurrency2(oilPreviewTotal)}
              </span>
            </div>

            <button
              type="submit"
              className="py-3 px-4 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
            >
              {editingOilId ? 'Update Sale' : 'Add Sale'}
            </button>
          </div>
        </form>
      </section>

      {/* Duty Oil (Loose / Meter) Card */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
              DUTY OIL (LOOSE / METER)
            </h2>
            <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">
              Opening stays saved until shift ends
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {dutyOilCalc.hasInvalidMeter && (
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-50 text-[#DC2626] border border-red-200">
                <AlertTriangle className="w-3 h-3" />
                Closing &lt; Open
              </span>
            )}
            <span className="text-base font-black text-[#0F5132] tabular-nums">
              {formatCurrency2(dutyOilCalc.totalAmount)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="duty-oil-open"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              OPENING READING
            </label>
            <input
              id="duty-oil-open"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.openingReading}
              onChange={(e) => updateDutyOil('openingReading', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div>
            <label
              htmlFor="duty-oil-close"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              CLOSING READING
            </label>
            <input
              id="duty-oil-close"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.closingReading}
              onChange={(e) => updateDutyOil('closingReading', e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white ${
                dutyOilCalc.hasInvalidMeter
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-transparent focus:border-[#0F5132]'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="duty-oil-price"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              PRICE / L
            </label>
            <input
              id="duty-oil-price"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.pricePerLitre}
              onChange={(e) => updateDutyOil('pricePerLitre', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
              LITRES SOLD
            </span>
            <div className="w-full min-h-[46px] px-3 py-1.5 rounded-[12px] bg-[#ECFDF5] border border-[#0F5132]/15 flex flex-col justify-center">
              <span className="text-sm font-black text-[#0F5132] tabular-nums leading-tight">
                {formatLitres2(dutyOilCalc.litresSold)}
              </span>
              <span className="text-[11px] font-bold text-[#0F5132]/80 tabular-nums leading-tight mt-0.5">
                @ {formatCurrency2(Math.max(0, toNum(state.dutyOil.pricePerLitre)))} / L
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Middle Summary Cards: BOTTLES & LOOSE (White) & TOTAL OIL SALES (Dark Green) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280] block">
            BOTTLES / ENTRIES
          </span>
          <div className="text-2xl font-black text-[#111827] tabular-nums mt-1">
            {totalBottles}
          </div>
          <div className="text-[11px] font-bold text-[#6B7280] tabular-nums mt-0.5">
            Duty Oil: {formatLitres2(dutyOilCalc.litresSold)}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 block">
            TOTAL OIL SALES
          </span>
          <div className="text-2xl font-black text-white tabular-nums mt-1">
            {formatCurrency2(combinedOilTotal)}
          </div>
          <div className="text-[11px] font-bold text-[#F59E0B] tabular-nums mt-0.5">
            Bottles: {formatCurrency2(summary.totalOilSales)}
          </div>
        </div>
      </section>

      {/* ITEM TOTALS Card (Line-by-Line) */}
      {(state.oilSales.length > 0 || dutyOilCalc.totalAmount > 0) && (
        <section className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E7EB]">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
              ITEM TOTALS
            </h2>
          </div>
          <div className="divide-y divide-[#E5E7EB]/70">
            {state.oilSales.map((item) => (
              <div
                key={`tot-${item.id}`}
                className="px-4 py-3 flex items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-bold text-[#111827]">{item.oilName}</span>
                  <span className="text-xs font-semibold text-[#6B7280] ml-2">
                    ({item.bottles} bottle{item.bottles === 1 ? '' : 's'})
                  </span>
                </div>
                <span className="font-black text-[#0F5132] tabular-nums">
                  {formatCurrency2(item.totalAmount)}
                </span>
              </div>
            ))}
            {dutyOilCalc.litresSold > 0 && (
              <div className="px-4 py-3 flex items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-bold text-[#111827]">Duty Oil (Loose)</span>
                  <span className="text-xs font-semibold text-[#6B7280] ml-2 tabular-nums">
                    ({formatLitres2(dutyOilCalc.litresSold)})
                  </span>
                </div>
                <span className="font-black text-[#0F5132] tabular-nums">
                  {formatCurrency2(dutyOilCalc.totalAmount)}
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SHIFT ENTRIES Card */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            SHIFT ENTRIES
          </h2>
          <span className="text-[11px] font-bold text-[#6B7280]">
            {state.oilSales.length} item{state.oilSales.length === 1 ? '' : 's'}
          </span>
        </div>

        {state.oilSales.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#6B7280]">
            No packaged oil sales recorded in this shift yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]/70">
            {state.oilSales.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#111827]">
                    {item.oilName}
                  </div>
                  <div className="text-xs text-[#6B7280] font-semibold tabular-nums">
                    {item.bottles} Bottle{item.bottles === 1 ? '' : 's'} @{' '}
                    {formatCurrency2(item.pricePerBottle)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-[#0F5132] tabular-nums mr-1">
                    {formatCurrency2(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditOil(item)}
                    aria-label="Edit oil sale"
                    className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-[#FEF3C7] text-[#374151] hover:text-[#92400E] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingOilId === item.id) setEditingOilId(null);
                      deleteOilSale(item.id);
                    }}
                    aria-label="Delete oil sale"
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

      {/* Bottom Card: ADD CUSTOM OIL NAME */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
          ADD CUSTOM OIL NAME
        </h2>
        <form onSubmit={handleAddOilPreset} className="flex gap-2">
          <input
            type="text"
            value={newOilNameInput}
            onChange={(e) => setNewOilNameInput(e.target.value)}
            placeholder="e.g. HP Racer"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-bold text-[#111827] placeholder:font-normal placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Oil Name
          </button>
        </form>
      </section>
    </div>
  );
};
