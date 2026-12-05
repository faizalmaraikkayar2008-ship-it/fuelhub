import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Droplet,
  Package,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { OilSaleEntry } from '../../types/fuelHub';
import {
  calculateDutyOil,
  formatCurrency,
  formatLitres,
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
    <div className="space-y-5">
      {/* Combined Oil Summary Banner */}
      <div className="bg-[#0F5132] rounded-2xl p-4 text-white shadow-md shadow-[#0F5132]/20 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-emerald-100 uppercase tracking-wider">
            Oil &amp; Duty Oil Sales
          </span>
          <div className="text-2xl font-extrabold tabular-nums mt-0.5">
            {formatCurrency(combinedOilTotal)}
          </div>
        </div>
        <div className="text-right text-xs font-semibold text-emerald-100/90 space-y-0.5 tabular-nums">
          <div>Bottles: {formatCurrency(summary.totalOilSales)}</div>
          <div>Duty Oil: {formatCurrency(dutyOilCalc.totalAmount)}</div>
        </div>
      </div>

      {/* Section 1: Oil Sales (Packaged Bottles with Saved Oil Presets, Delete Option & Auto-Merge) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Oil Sales</h2>
              <p className="text-xs text-slate-500">
                Same oil name entries auto-merge
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {state.savedOilNames.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsManageMode((prev) => !prev);
                  setConfirmDeleteOilName(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  isManageMode
                    ? 'bg-amber-50 border-[#F59E0B] text-amber-900'
                    : 'bg-[#F8F9FA] border-slate-200 text-slate-700 hover:border-[#0F5132]/40'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {isManageMode ? 'Done' : 'Delete / Manage'}
              </button>
            )}
            <span className="text-sm font-extrabold text-[#0F5132] bg-emerald-50 px-3 py-1 rounded-xl tabular-nums">
              {formatCurrency(summary.totalOilSales)}
            </span>
          </div>
        </div>

        {/* + Add Oil Name */}
        <form onSubmit={handleAddOilPreset} className="flex gap-2">
          <input
            type="text"
            value={newOilNameInput}
            onChange={(e) => setNewOilNameInput(e.target.value)}
            placeholder="New oil name (e.g. HP Racer)"
            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[#F8F9FA] border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F5132]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Oil Name
          </button>
        </form>

        {/* Confirmation prompt when deleting a saved oil name */}
        {confirmDeleteOilName && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-red-900">
              Delete saved oil name &ldquo;{confirmDeleteOilName}&rdquo;?
            </span>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDeleteOilName(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-bold text-slate-700 cursor-pointer"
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
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}

        {/* Saved Oil Name Presets */}
        {state.savedOilNames.length === 0 ? (
          <p className="text-xs text-slate-500 bg-[#F8F9FA] rounded-xl p-3 text-center">
            No saved oil names. Add one above or type an Oil Name below.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {state.savedOilNames.map((preset) => {
              const active = oilName.trim().toLowerCase() === preset.toLowerCase();
              return (
                <div
                  key={preset}
                  className={`inline-flex items-center rounded-xl border transition-all ${
                    active && !isManageMode
                      ? 'bg-[#0F5132] border-[#0F5132] text-white shadow-xs'
                      : 'bg-[#F8F9FA] border-slate-200 text-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOilName(preset)}
                    className="px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {active && !isManageMode && (
                      <Check className="w-3.5 h-3.5 text-[#F59E0B]" />
                    )}
                    <span>{preset}</span>
                  </button>
                  {isManageMode && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOilName(preset)}
                      aria-label={`Delete ${preset}`}
                      className="pr-2.5 pl-1 py-2 text-red-600 hover:text-red-800 cursor-pointer"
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Oil Name
              </label>
              <input
                type="text"
                placeholder="Select or type oil name"
                value={oilName}
                onChange={(e) => setOilName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Bottles Sold
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0"
                value={oilBottles}
                onChange={(e) => setOilBottles(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Price / Bottle (₹)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="0.00"
                value={oilPrice}
                onChange={(e) => setOilPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between bg-[#F8F9FA] px-3.5 py-2.5 rounded-xl">
            <span className="text-xs font-bold text-slate-500">Total Amount</span>
            <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
              {formatCurrency(oilPreviewTotal)}
            </span>
          </div>

          <div className="flex gap-2">
            {editingOilId && (
              <button
                type="button"
                onClick={() => {
                  setEditingOilId(null);
                  setOilName(state.savedOilNames[0] || '');
                  setOilBottles('');
                  setOilPrice('');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] text-white font-bold text-sm cursor-pointer"
            >
              {editingOilId ? 'Update Oil Sale' : 'Save Oil Sale'}
            </button>
          </div>
        </form>

        {state.oilSales.length > 0 && (
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {state.oilSales.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {item.oilName}
                  </div>
                  <div className="text-xs text-slate-500 font-semibold tabular-nums">
                    {item.bottles} Bottle{item.bottles === 1 ? '' : 's'} @{' '}
                    {formatCurrency(item.pricePerBottle)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold text-[#0F5132] tabular-nums mr-1">
                    {formatCurrency(item.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditOil(item)}
                    aria-label="Edit oil sale"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 cursor-pointer"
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

      {/* Section 2: Duty Oil (Loose / Meter Oil) */}
      <section className="bg-white rounded-2xl border border-slate-200/85 border-l-4 border-l-[#F59E0B] p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Droplet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Duty Oil (Loose / Meter)
              </h2>
              <p className="text-xs text-slate-500">
                Opening stays saved until shift ends
              </p>
            </div>
          </div>

          {dutyOilCalc.hasInvalidMeter ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              Closing &lt; Opening
            </span>
          ) : dutyOilCalc.isComplete ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
              <Check className="w-3.5 h-3.5" />
              Calculated
            </span>
          ) : state.dutyOil.openingReading.trim() !== '' ? (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
              Opening Saved
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Opening Reading
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.openingReading}
              onChange={(e) => updateDutyOil('openingReading', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Closing Reading
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.closingReading}
              onChange={(e) => updateDutyOil('closingReading', e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white ${
                dutyOilCalc.hasInvalidMeter
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-200 focus:border-[#0F5132]'
              }`}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Price / L (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              placeholder="0.00"
              value={state.dutyOil.pricePerLitre}
              onChange={(e) => updateDutyOil('pricePerLitre', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] border border-slate-200 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:bg-white focus:border-[#0F5132]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">
              Litres Sold
            </span>
            <span className="text-sm font-extrabold text-slate-900 tabular-nums">
              {formatLitres(dutyOilCalc.litresSold)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-semibold text-slate-500 block">
              Total Amount
            </span>
            <span className="text-base font-extrabold text-[#0F5132] tabular-nums">
              {formatCurrency(dutyOilCalc.totalAmount)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
