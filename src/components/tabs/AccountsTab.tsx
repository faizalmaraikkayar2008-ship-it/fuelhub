import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { useFuelHub } from '../../context/FuelHubContext';
import type { AccountEntry, FuelType, LorryAccountTemplate } from '../../types/fuelHub';
import {
  formatCurrency2,
  formatLitres2,
  round2,
  toNum,
} from '../../utils/calculations';

const FUEL_TYPE_LABELS: Record<FuelType | 'other', string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  powerPetrol: 'Power Petrol',
  other: 'Other',
};

export const AccountsTab: React.FC = () => {
  const {
    state,
    summary,
    addLorry,
    renameLorry,
    deleteLorry,
    addAccountEntry,
    updateAccountEntry,
    deleteAccountEntry,
  } = useFuelHub();

  const resolveFuelRate = (targetFuel: FuelType | 'other', targetPump: string): string => {
    if (targetFuel === 'other') return '';
    const saved = state.fuelPrices[targetFuel]?.trim();
    if (saved && toNum(saved) > 0) return saved;

    const matching = state.pumps.filter((p) => p.fuelType === targetFuel);
    const chosenNum = parseInt(targetPump.replace(/\D/g, ''), 10);
    const chosenPump = matching.find((p) => p.pumpNumber === chosenNum);
    const fallback =
      chosenPump?.pricePerLitre?.trim() ||
      matching.find((p) => toNum(p.pricePerLitre) > 0)?.pricePerLitre?.trim() ||
      '';
    return fallback;
  };

  const [newLorryName, setNewLorryName] = useState('');
  const [selectedLorryId, setSelectedLorryId] = useState<string>('');
  const [vehicleName, setVehicleName] = useState('');
  const [fuelType, setFuelType] = useState<FuelType | 'other'>('diesel');
  const [pumpLabel, setPumpLabel] = useState('Pump 1');
  const [litres, setLitres] = useState('');
  const [pricePerLitre, setPricePerLitre] = useState(() =>
    resolveFuelRate('diesel', 'Pump 1')
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingFallbackAmount, setEditingFallbackAmount] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Manage Accounts modal state
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteLorry, setConfirmDeleteLorry] =
    useState<LorryAccountTemplate | null>(null);

  // Sync saved fuel rate when fuel prices change and not currently editing an entry
  useEffect(() => {
    if (!editingId) {
      const rate = resolveFuelRate(fuelType, pumpLabel);
      if (rate) {
        setPricePerLitre(rate);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.fuelPrices, state.pumps]);

  // Available pumps for selected fuel type
  const pumpOptions = useMemo(() => {
    if (fuelType === 'other') return ['General'];
    const matching = state.pumps.filter((p) => p.fuelType === fuelType);
    if (matching.length === 0) return ['General'];
    return matching.map((p) => `Pump ${p.pumpNumber}`);
  }, [fuelType, state.pumps]);

  const selectedLorry = useMemo(
    () => state.savedLorries.find((l) => l.id === selectedLorryId) || null,
    [state.savedLorries, selectedLorryId]
  );

  const selectedDisplayName =
    selectedLorry?.name || vehicleName.trim() || 'None selected';

  // Auto-calculated Amount = Litres × Price / Litre
  const numericLitres = Math.max(0, toNum(litres));
  const numericPrice = Math.max(0, toNum(pricePerLitre));
  const calculatedAmount =
    numericLitres > 0 && numericPrice > 0
      ? round2(numericLitres * numericPrice)
      : editingId && litres.trim() === ''
      ? editingFallbackAmount
      : 0;

  // Shift totals per lorryId for pill badges
  const shiftTotalsByLorry = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of state.accountEntries) {
      map.set(entry.lorryId, round2((map.get(entry.lorryId) || 0) + entry.amount));
    }
    return map;
  }, [state.accountEntries]);

  // Grouped shift entries by lorry (accumulates entries & litres)
  const groupedEntries = useMemo(() => {
    const groups = new Map<
      string,
      {
        lorryId: string;
        lorryName: string;
        totalLitres: number;
        totalAmount: number;
        entries: AccountEntry[];
      }
    >();
    for (const entry of state.accountEntries) {
      const entryLitres = Math.max(0, toNum(entry.litres));
      const existing = groups.get(entry.lorryId);
      if (existing) {
        existing.totalLitres = round2(existing.totalLitres + entryLitres);
        existing.totalAmount = round2(existing.totalAmount + entry.amount);
        existing.entries.push(entry);
      } else {
        groups.set(entry.lorryId, {
          lorryId: entry.lorryId,
          lorryName: entry.lorryName,
          totalLitres: round2(entryLitres),
          totalAmount: round2(entry.amount),
          entries: [entry],
        });
      }
    }
    return Array.from(groups.values());
  }, [state.accountEntries]);

  const totalAccountLitres = useMemo(
    () =>
      round2(
        state.accountEntries.reduce((sum, e) => sum + Math.max(0, toNum(e.litres)), 0)
      ),
    [state.accountEntries]
  );

  const selectLorryPill = (lorry: LorryAccountTemplate) => {
    setSelectedLorryId(lorry.id);
    setVehicleName(lorry.name);
    setErrorMsg('');
  };

  const handleAddLorry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLorryName.trim();
    if (!trimmed) return;
    const existing = state.savedLorries.find(
      (l) => l.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      selectLorryPill(existing);
      setNewLorryName('');
      return;
    }
    const id = addLorry(trimmed);
    if (id) {
      setSelectedLorryId(id);
      setVehicleName(trimmed);
    }
    setNewLorryName('');
  };

  const handleFuelTypeChange = (nextFuel: FuelType | 'other') => {
    setFuelType(nextFuel);
    const nextPump = nextFuel === 'other' ? 'General' : 'Pump 1';
    setPumpLabel(nextPump);
    setPricePerLitre(resolveFuelRate(nextFuel, nextPump));
  };

  const handlePumpChange = (nextPump: string) => {
    setPumpLabel(nextPump);
    const nextRate = resolveFuelRate(fuelType, nextPump);
    if (nextRate) {
      setPricePerLitre(nextRate);
    }
  };

  const resetForm = () => {
    setLitres('');
    setPricePerLitre(resolveFuelRate(fuelType, pumpLabel));
    setEditingId(null);
    setEditingFallbackAmount(0);
    setErrorMsg('');
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = vehicleName.trim();
    if (!trimmedName) {
      setErrorMsg('Tap a saved account pill or enter a Vehicle Name.');
      return;
    }

    if (calculatedAmount <= 0) {
      setErrorMsg('Enter Litres and Price / Litre to calculate Amount.');
      return;
    }

    const matchedLorry =
      state.savedLorries.find(
        (l) =>
          l.id === selectedLorryId &&
          l.name.toLowerCase() === trimmedName.toLowerCase()
      ) ||
      state.savedLorries.find(
        (l) => l.name.toLowerCase() === trimmedName.toLowerCase()
      );

    const targetLorryId = matchedLorry
      ? matchedLorry.id
      : `custom_${trimmedName.toLowerCase().replace(/\s+/g, '_')}`;
    const targetLorryName = matchedLorry ? matchedLorry.name : trimmedName;

    const payload = {
      lorryId: targetLorryId,
      lorryName: targetLorryName,
      vehicleNumber: '',
      fuelType,
      pumpLabel,
      litres: litres.trim(),
      amount: round2(calculatedAmount),
    };

    if (editingId) {
      updateAccountEntry(editingId, payload);
    } else {
      addAccountEntry(payload);
    }
    resetForm();
  };

  const startEditEntry = (entry: AccountEntry) => {
    setEditingId(entry.id);
    setSelectedLorryId(entry.lorryId);
    setVehicleName(entry.lorryName);
    setFuelType(entry.fuelType);
    setPumpLabel(entry.pumpLabel);
    setLitres(entry.litres);
    const l = toNum(entry.litres);
    if (l > 0) {
      setPricePerLitre(String(round2(entry.amount / l)));
    } else {
      setPricePerLitre(resolveFuelRate(entry.fuelType, entry.pumpLabel));
    }
    setEditingFallbackAmount(entry.amount);
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h1 className="text-xl font-black text-[#111827] tracking-tight">
            Accounts
          </h1>
          <p className="text-xs font-medium text-[#6B7280] mt-0.5">
            Credit lorry &amp; fleet fuel entries
          </p>
        </div>

        {state.savedLorries.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteLorry(null);
              setRenamingId(null);
              setIsManageOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#0F5132]/40 text-xs font-bold text-[#111827] hover:text-[#0F5132] shadow-2xs cursor-pointer shrink-0"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Manage Accounts
          </button>
        )}
      </div>

      {/* Top 2-Column Grid of Large Rounded Pill Buttons for Saved Accounts */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            SAVED ACCOUNTS
          </h2>
          <span className="text-[11px] font-bold text-[#6B7280]">
            Tap to select
          </span>
        </div>

        {state.savedLorries.length === 0 ? (
          <div className="rounded-[12px] bg-[#F3F4F6] border border-dashed border-[#D1D5DB] p-4 text-center text-xs font-semibold text-[#6B7280]">
            No saved accounts yet. Add one in the &ldquo;ADD ACCOUNT VEHICLE&rdquo; card below.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {state.savedLorries.map((lorry) => {
              const isSelected = selectedLorryId === lorry.id;
              const currentTotal = shiftTotalsByLorry.get(lorry.id) || 0;
              return (
                <button
                  key={lorry.id}
                  type="button"
                  onClick={() => selectLorryPill(lorry)}
                  className={`px-3.5 py-3 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F59E0B] border-[#F59E0B] text-[#111827] shadow-sm'
                      : 'bg-[#F3F4F6] border-[#E5E7EB] text-[#111827] hover:border-[#F59E0B]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black truncate uppercase">
                      {lorry.name}
                    </div>
                    {currentTotal > 0 && (
                      <div
                        className={`text-[10px] font-extrabold tabular-nums mt-0.5 ${
                          isSelected ? 'text-[#111827]/80' : 'text-[#0F5132]'
                        }`}
                      >
                        {formatCurrency2(currentTotal)}
                      </div>
                    )}
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#111827] text-[#F59E0B] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Account Indicator */}
        <div className="px-3.5 py-2.5 rounded-[12px] bg-[#F4F6F0] border border-[#E5E7EB] flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
            Selected Account:
          </span>
          <span className="text-xs font-black text-[#111827] truncate">
            {selectedDisplayName}
          </span>
        </div>
      </section>

      {/* Credit Entry Form Card (NO Vehicle Number field) */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            {editingId ? 'EDIT ACCOUNT ENTRY' : 'ADD ACCOUNT ENTRY'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#6B7280] hover:text-[#111827] px-2.5 py-1 rounded-lg bg-[#F3F4F6] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmitEntry} className="space-y-3">
          {/* VEHICLE NAME */}
          <div>
            <label
              htmlFor="account-vehicle-name"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
            >
              VEHICLE NAME
            </label>
            <input
              id="account-vehicle-name"
              type="text"
              value={vehicleName}
              onChange={(e) => setVehicleName(e.target.value)}
              placeholder="Tap saved account or type name"
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-extrabold text-[#111827] placeholder:font-normal placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
            />
          </div>

          {/* LITRES & PRICE / LITRE */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="account-litres"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                LITRES
              </label>
              <input
                id="account-litres"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>

            <div>
              <label
                htmlFor="account-price"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                PRICE / LITRE
              </label>
              <input
                id="account-price"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="0.00"
                value={pricePerLitre}
                onChange={(e) => setPricePerLitre(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-base font-extrabold tabular-nums text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
              />
            </div>
          </div>

          {/* FUEL TYPE & PUMP */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="account-fuel-type"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                FUEL TYPE
              </label>
              <select
                id="account-fuel-type"
                value={fuelType}
                onChange={(e) =>
                  handleFuelTypeChange(e.target.value as FuelType | 'other')
                }
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-extrabold text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132]"
              >
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
                <option value="powerPetrol">Power Petrol</option>
                {fuelType === 'other' && <option value="other">Other</option>}
              </select>
            </div>

            <div>
              <label
                htmlFor="account-pump"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1"
              >
                PUMP
              </label>
              <select
                id="account-pump"
                value={pumpLabel}
                onChange={(e) => handlePumpChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-extrabold text-[#111827] focus:outline-none focus:bg-white focus:border-[#0F5132]"
              >
                {pumpOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-[#DC2626] bg-red-50 border border-red-200 px-3 py-2 rounded-[12px]">
              {errorMsg}
            </p>
          )}

          {/* Side-by-side row: Left gray pill AMOUNT ₹0.00 + Right solid Dark Green ADD ENTRY */}
          <div className="grid grid-cols-2 gap-3 items-stretch pt-0.5">
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
                AMOUNT
              </span>
              <span className="text-sm sm:text-base font-black text-[#111827] tabular-nums">
                {formatCurrency2(calculatedAmount)}
              </span>
            </div>

            <button
              type="submit"
              className="py-3 px-4 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm tracking-wide uppercase shadow-sm transition-all cursor-pointer"
            >
              {editingId ? 'UPDATE ENTRY' : 'ADD ENTRY'}
            </button>
          </div>
        </form>
      </section>

      {/* Individual Account Cards (Auto-accumulating multiple entries) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            ACCOUNT ENTRIES THIS SHIFT
          </h2>
          <span className="text-[11px] font-bold text-[#6B7280]">
            {groupedEntries.length} account{groupedEntries.length === 1 ? '' : 's'}
          </span>
        </div>

        {groupedEntries.length === 0 ? (
          <div className="bg-white rounded-[16px] border border-dashed border-[#E5E7EB] p-6 text-center text-sm text-[#6B7280]">
            No credit entries recorded in this shift yet.
          </div>
        ) : (
          groupedEntries.map((group) => (
            <div
              key={group.lorryId}
              className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.04)] overflow-hidden"
            >
              {/* Card Header */}
              <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-black text-[#111827] uppercase tracking-tight">
                  {group.lorryName}
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280]">
                  {group.entries.length} entr{group.entries.length === 1 ? 'y' : 'ies'}
                </span>
              </div>

              {/* Entries List */}
              <div className="divide-y divide-[#E5E7EB]/70">
                {group.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#0F5132]">
                          {FUEL_TYPE_LABELS[entry.fuelType]}
                        </span>
                        <span className="text-xs font-bold text-[#6B7280]">
                          {entry.pumpLabel}
                        </span>
                        {entry.litres && (
                          <span className="text-xs font-extrabold text-[#111827] tabular-nums">
                            • {formatLitres2(toNum(entry.litres))}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6B7280] mt-0.5">
                        {new Date(entry.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-black text-[#111827] tabular-nums mr-1">
                        {formatCurrency2(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditEntry(entry)}
                        aria-label="Edit entry"
                        className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-[#FEF3C7] text-[#374151] hover:text-[#92400E] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingId === entry.id) resetForm();
                          deleteAccountEntry(entry.id);
                        }}
                        aria-label="Delete entry"
                        className="p-2 rounded-xl bg-[#F3F4F6] hover:bg-red-100 text-[#374151] hover:text-[#DC2626] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Two Bottom Boxes: TOTAL LITRES & TOTAL AMOUNT */}
              <div className="p-3 bg-[#F4F6F0]/60 border-t border-[#E5E7EB] grid grid-cols-2 gap-2.5">
                <div className="px-3 py-2 rounded-[12px] bg-white border border-[#E5E7EB]">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#6B7280]">
                    TOTAL LITRES
                  </span>
                  <span className="text-sm font-black text-[#111827] tabular-nums">
                    {formatLitres2(group.totalLitres)}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-[12px] bg-[#ECFDF5] border border-[#0F5132]/20">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#0F5132]">
                    TOTAL AMOUNT
                  </span>
                  <span className="text-sm font-black text-[#0F5132] tabular-nums">
                    {formatCurrency2(group.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Bottom Summary Cards: TOTAL ACCOUNT LITRES (Yellow) & TOTAL ACCOUNT CREDIT (Dark Green) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-[#F59E0B] rounded-[16px] p-4 shadow-sm text-[#111827]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#111827]/75 block">
            TOTAL ACCOUNT LITRES
          </span>
          <div className="text-xl font-black tabular-nums mt-1">
            {formatLitres2(totalAccountLitres)}
          </div>
        </div>

        <div className="bg-[#0F5132] rounded-[16px] p-4 shadow-md shadow-[#0F5132]/20 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 block">
            TOTAL ACCOUNT CREDIT
          </span>
          <div className="text-xl font-black tabular-nums mt-1">
            {formatCurrency2(summary.totalAccountCredit)}
          </div>
        </div>
      </section>

      {/* ADD ACCOUNT VEHICLE Card at Bottom */}
      <section className="bg-white rounded-[16px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] space-y-3">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
          ADD ACCOUNT VEHICLE
        </h2>
        <form onSubmit={handleAddLorry} className="flex gap-2">
          <input
            type="text"
            value={newLorryName}
            onChange={(e) => setNewLorryName(e.target.value)}
            placeholder="e.g. IMAYAM BANANA or BLUE BIRD"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F3F4F6] border border-transparent text-sm font-bold text-[#111827] placeholder:font-normal placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#0F5132] hover:bg-[#0A3B24] text-white font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </form>
      </section>

      {/* Manage Accounts Modal (Intentional Rename / Delete) */}
      {isManageOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsManageOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E5E7EB]">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Manage Accounts
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Rename or safely remove saved account vehicles
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage accounts"
                className="p-2 rounded-xl text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {confirmDeleteLorry && (
                <div className="p-3.5 rounded-[12px] bg-red-50 border border-red-200 space-y-2.5">
                  <div className="text-xs font-bold text-red-900">
                    Delete saved account &ldquo;{confirmDeleteLorry.name}&rdquo;?
                  </div>
                  <p className="text-[11px] text-red-700">
                    It will be removed from your saved pills for future selections.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLorry(null)}
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-[#111827] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedLorryId === confirmDeleteLorry.id) {
                          setSelectedLorryId('');
                        }
                        deleteLorry(confirmDeleteLorry.id);
                        setConfirmDeleteLorry(null);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              {state.savedLorries.map((lorry) => {
                const isRenaming = renamingId === lorry.id;
                return (
                  <div
                    key={lorry.id}
                    className="p-3 rounded-[12px] bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-between gap-2"
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          renameLorry(lorry.id, renameValue);
                          if (selectedLorryId === lorry.id) {
                            setVehicleName(renameValue.trim());
                          }
                          setRenamingId(null);
                        }}
                        className="flex-1 flex gap-2"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          autoFocus
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-[#0F5132] text-sm font-bold text-[#111827] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#E5E7EB] text-[#111827] text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="text-sm font-extrabold text-[#111827] truncate">
                          {lorry.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(lorry.id);
                              setRenameValue(lorry.name);
                            }}
                            aria-label={`Edit ${lorry.name}`}
                            className="p-2 rounded-xl bg-white border border-[#E5E7EB] hover:bg-[#FEF3C7] text-[#374151] hover:text-[#92400E] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLorry(lorry)}
                            aria-label={`Delete ${lorry.name}`}
                            className="p-2 rounded-xl bg-white border border-[#E5E7EB] hover:bg-red-50 text-[#374151] hover:text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
