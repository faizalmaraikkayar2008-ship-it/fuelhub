import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Mic,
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
import { getStrings } from '../../utils/i18n';

const FUEL_TYPE_LABELS: Record<FuelType | 'other', string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  powerPetrol: 'Power Petrol',
  other: 'Other',
};

export const AccountsTab: React.FC<{ onOpenVoiceEntry?: () => void }> = ({
  onOpenVoiceEntry,
}) => {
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
  const t = getStrings(state.language);
  const fuelTypeLabels: Record<FuelType | 'other', string> = {
    petrol: t.petrol,
    diesel: t.diesel,
    powerPetrol: t.powerPetrol,
    other: FUEL_TYPE_LABELS.other,
  };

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

  const getDefaultPumpLabel = (targetFuel: FuelType | 'other'): string => {
    if (targetFuel === 'other') return 'General';
    const matching = state.pumps.filter((p) => p.fuelType === targetFuel);
    const firstNum = matching[0]?.pumpNumber ?? 1;
    return `${FUEL_TYPE_LABELS[targetFuel]} Pump ${firstNum}`;
  };

  const [newLorryName, setNewLorryName] = useState('');
  const [selectedLorryId, setSelectedLorryId] = useState<string>(
    () => state.savedLorries[0]?.id || ''
  );
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [fuelType, setFuelType] = useState<FuelType | 'other'>('petrol');
  const [pumpLabel, setPumpLabel] = useState(() => getDefaultPumpLabel('petrol'));
  const [litres, setLitres] = useState('');
  const [pricePerLitre, setPricePerLitre] = useState(() =>
    resolveFuelRate('petrol', getDefaultPumpLabel('petrol'))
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

  useEffect(() => {
    if (!editingId) {
      const rate = resolveFuelRate(fuelType, pumpLabel);
      if (rate) {
        setPricePerLitre(rate);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.fuelPrices, state.pumps]);

  // Ensure selectedLorryId stays valid if lorries are added/removed
  useEffect(() => {
    if (
      state.savedLorries.length > 0 &&
      !state.savedLorries.some((l) => l.id === selectedLorryId)
    ) {
      setSelectedLorryId(state.savedLorries[0].id);
    }
  }, [state.savedLorries, selectedLorryId]);

  const pumpOptions = useMemo(() => {
    if (fuelType === 'other') return ['General'];
    const matching = state.pumps.filter((p) => p.fuelType === fuelType);
    const list =
      matching.length === 0
        ? [`${FUEL_TYPE_LABELS[fuelType]} Pump 1`]
        : matching.map((p) => `${FUEL_TYPE_LABELS[fuelType]} Pump ${p.pumpNumber}`);
    if (pumpLabel && !list.includes(pumpLabel)) {
      return [pumpLabel, ...list];
    }
    return list;
  }, [fuelType, state.pumps, pumpLabel]);

  const selectedLorry = useMemo(
    () => state.savedLorries.find((l) => l.id === selectedLorryId) || null,
    [state.savedLorries, selectedLorryId]
  );

  const numericLitres = Math.max(0, toNum(litres));
  const numericPrice = Math.max(0, toNum(pricePerLitre));
  const calculatedAmount =
    numericLitres > 0 && numericPrice > 0
      ? round2(numericLitres * numericPrice)
      : editingId && litres.trim() === ''
      ? editingFallbackAmount
      : 0;

  // Build dedicated account cards: one per saved lorry + any extra custom entries
  const accountCards = useMemo(() => {
    const entriesByLorry = new Map<string, AccountEntry[]>();
    for (const entry of state.accountEntries) {
      const list = entriesByLorry.get(entry.lorryId) || [];
      list.push(entry);
      entriesByLorry.set(entry.lorryId, list);
    }

    const cards: {
      lorryId: string;
      lorryName: string;
      entries: AccountEntry[];
      totalLitres: number;
      totalAmount: number;
    }[] = [];

    const seenIds = new Set<string>();

    for (const lorry of state.savedLorries) {
      seenIds.add(lorry.id);
      const entries = entriesByLorry.get(lorry.id) || [];
      const totalLitres = round2(
        entries.reduce((sum, e) => sum + Math.max(0, toNum(e.litres)), 0)
      );
      const totalAmount = round2(entries.reduce((sum, e) => sum + e.amount, 0));
      cards.push({
        lorryId: lorry.id,
        lorryName: lorry.name,
        entries,
        totalLitres,
        totalAmount,
      });
    }

    // Include any historical/custom entries whose lorryId isn't in savedLorries
    for (const [lorryId, entries] of entriesByLorry.entries()) {
      if (seenIds.has(lorryId)) continue;
      const totalLitres = round2(
        entries.reduce((sum, e) => sum + Math.max(0, toNum(e.litres)), 0)
      );
      const totalAmount = round2(entries.reduce((sum, e) => sum + e.amount, 0));
      cards.push({
        lorryId,
        lorryName: entries[0]?.lorryName || 'Account',
        entries,
        totalLitres,
        totalAmount,
      });
    }

    return cards;
  }, [state.savedLorries, state.accountEntries]);

  const totalAccountLitres = useMemo(
    () =>
      round2(
        state.accountEntries.reduce((sum, e) => sum + Math.max(0, toNum(e.litres)), 0)
      ),
    [state.accountEntries]
  );

  const selectLorryPill = (lorry: LorryAccountTemplate) => {
    setSelectedLorryId(lorry.id);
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
    }
    setNewLorryName('');
  };

  const handleFuelTypeChange = (nextFuel: FuelType | 'other') => {
    setFuelType(nextFuel);
    const nextPump = getDefaultPumpLabel(nextFuel);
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
    setVehicleNumber('');
    setLitres('');
    setPricePerLitre(resolveFuelRate(fuelType, pumpLabel));
    setEditingId(null);
    setEditingFallbackAmount(0);
    setErrorMsg('');
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const editingEntry = editingId
      ? state.accountEntries.find((item) => item.id === editingId)
      : null;

    const targetLorry =
      selectedLorry ||
      (editingEntry
        ? { id: editingEntry.lorryId, name: editingEntry.lorryName }
        : null);

    if (!targetLorry) {
      setErrorMsg('Please select or add an account vehicle first.');
      return;
    }

    if (calculatedAmount <= 0) {
      setErrorMsg('Enter Litres and Price / Litre to calculate Amount.');
      return;
    }

    const payload = {
      lorryId: targetLorry.id,
      lorryName: targetLorry.name,
      vehicleNumber: vehicleNumber.trim(),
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
    setVehicleNumber(entry.vehicleNumber || '');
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
          <h1 className="text-xl font-black text-[#2A0E0E] tracking-tight">
            {t.navAccounts}
          </h1>
          <p className="text-xs font-medium text-[#7A6B6B] mt-0.5">
            {t.accountsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenVoiceEntry && (
            <button
              type="button"
              onClick={onOpenVoiceEntry}
              aria-label={t.voiceEntry}
              title={t.voiceEntry}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#560B0B] hover:bg-[#3B0606] text-xs font-extrabold text-[#EAD2AC] shadow-2xs cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.voiceEntry}</span>
            </button>
          )}
          {state.savedLorries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteLorry(null);
                setRenamingId(null);
                setIsManageOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6E0D6] hover:border-[#560B0B]/40 text-xs font-bold text-[#2A0E0E] hover:text-[#560B0B] shadow-2xs cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {t.manage}
            </button>
          )}
        </div>
      </div>

      {/* Card 1: QUICK ACCOUNT ENTRY */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
            {editingId ? t.editAccountEntry : t.quickAccountEntry}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#7A6B6B] hover:text-[#2A0E0E] px-2.5 py-1 rounded-lg bg-[#F4F1EC] cursor-pointer"
            >
              {t.cancelEdit}
            </button>
          )}
        </div>

        {/* 2-Column Grid of Rounded Pill Buttons for Saved Accounts */}
        {state.savedLorries.length === 0 ? (
          <div className="rounded-[12px] bg-[#F4F1EC] border border-dashed border-[#A3A8A2] p-4 text-center text-xs font-semibold text-[#7A6B6B]">
            No saved accounts yet. Add one in the &ldquo;ADD ACCOUNT VEHICLE&rdquo; card below.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {state.savedLorries.map((lorry) => {
              const isSelected = selectedLorryId === lorry.id;
              return (
                <button
                  key={lorry.id}
                  type="button"
                  onClick={() => selectLorryPill(lorry)}
                  className={`px-3.5 py-3 rounded-[14px] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#EAD2AC] border-[#560B0B]/35 text-[#560B0B] shadow-2xs'
                      : 'bg-[#F4F1EC] border-[#E6E0D6] text-[#2A0E0E] hover:border-[#560B0B]/40'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-black truncate">
                    {lorry.name}
                  </span>
                  {isSelected && (
                    <Check className="w-4 h-4 text-[#560B0B] shrink-0 stroke-[3]" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Account: [Name] text line */}
        <div className="text-xs font-bold text-[#7A6B6B] px-0.5">
          {t.selectedAccount}{' '}
          <span className="font-black text-[#560B0B]">
            {selectedLorry?.name || t.noneSelected}
          </span>
        </div>

        {/* Form Fields in Exact Order */}
        <form onSubmit={handleSubmitEntry} className="space-y-3">
          {/* 1. VEHICLE NUMBER */}
          <div>
            <label
              htmlFor="account-vehicle-number"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.vehicleNumber}
            </label>
            <input
              id="account-vehicle-number"
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder={t.optional}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#A3A8A2] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          {/* 2. LITRES */}
          <div>
            <label
              htmlFor="account-litres"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.litres}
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          {/* 3. FUEL TYPE */}
          <div>
            <label
              htmlFor="account-fuel-type"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.fuelType}
            </label>
            <select
              id="account-fuel-type"
              value={fuelType}
              onChange={(e) =>
                handleFuelTypeChange(e.target.value as FuelType | 'other')
              }
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-extrabold text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            >
              <option value="petrol">{t.petrol}</option>
              <option value="diesel">{t.diesel}</option>
              <option value="powerPetrol">{t.powerPetrol}</option>
              {fuelType === 'other' && <option value="other">{fuelTypeLabels.other}</option>}
            </select>
          </div>

          {/* 4. PUMP */}
          <div>
            <label
              htmlFor="account-pump"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.pump}
            </label>
            <select
              id="account-pump"
              value={pumpLabel}
              onChange={(e) => handlePumpChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-extrabold text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            >
              {pumpOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* 5. PRICE / LITRE */}
          <div>
            <label
              htmlFor="account-price"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1"
            >
              {t.pricePerLitre}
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
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
            <span className="block text-[11px] font-medium text-[#7A6B6B] mt-1">
              {t.autoFilledOverride}
            </span>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-[#DC2626] bg-red-50 border border-red-200 px-3 py-2 rounded-[12px]">
              {errorMsg}
            </p>
          )}

          {/* 6. Light-gray rounded pill showing AMOUNT ₹0.00 */}
          <div className="px-4 py-3 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7A6B6B]">
              {t.amount}
            </span>
            <span className="text-base font-black text-[#2A0E0E] tabular-nums">
              {formatCurrency2(calculatedAmount)}
            </span>
          </div>

          {/* 7. Full-width solid Deep Maroon button reading ADD ENTRY */}
          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.99] text-[#EAD2AC] font-extrabold text-sm tracking-wide uppercase shadow-sm transition-all cursor-pointer"
          >
            {editingId ? t.updateEntry : t.addEntry}
          </button>
        </form>
      </section>

      {/* Individual Account Cards Below (One dedicated white card per saved account) */}
      <section className="space-y-3">
        {accountCards.length === 0 ? (
          <div className="bg-white rounded-[16px] border border-dashed border-[#E6E0D6] p-6 text-center text-sm text-[#7A6B6B]">
            Add an account vehicle below to view its shift card.
          </div>
        ) : (
          accountCards.map((card) => (
            <div
              key={card.lorryId}
              className="bg-white rounded-[16px] border border-[#E6E0D6] shadow-[0_2px_10px_rgba(86,11,11,0.04)] p-4 space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-black text-[#2A0E0E] uppercase tracking-tight">
                  {card.lorryName}
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F4F1EC] text-[#7A6B6B]">
                  {card.entries.length} {t.entries}
                </span>
              </div>

              {/* Empty state OR shift entries list */}
              {card.entries.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-[#A3A8A2] bg-[#F9F7F4] p-4 text-center text-xs font-medium text-[#7A6B6B]">
                  {t.noTransactionsAccount}
                </div>
              ) : (
                <div className="divide-y divide-[#E6E0D6]/70 border border-[#E6E0D6] rounded-[12px] overflow-hidden">
                  {card.entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-3.5 py-3 bg-[#F9F7F4]/60 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-[#560B0B] text-[#EAD2AC]">
                            {fuelTypeLabels[entry.fuelType]}
                          </span>
                          <span className="text-xs font-bold text-[#7A6B6B]">
                            {entry.pumpLabel}
                          </span>
                          {entry.litres && (
                            <span className="text-xs font-extrabold text-[#2A0E0E] tabular-nums">
                              • {formatLitres2(toNum(entry.litres))}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#7A6B6B] mt-0.5 flex flex-wrap items-center gap-2">
                          {entry.vehicleNumber && (
                            <span className="font-bold text-[#560B0B]">
                              {entry.vehicleNumber}
                            </span>
                          )}
                          <span>
                            {new Date(entry.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-sm font-black text-[#2A0E0E] tabular-nums mr-1">
                          {formatCurrency2(entry.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditEntry(entry)}
                          aria-label="Edit entry"
                          className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/50 text-[#2A0E0E] hover:text-[#560B0B] transition-colors cursor-pointer"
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
                          className="p-2 rounded-xl bg-[#F4F1EC] hover:bg-red-100 text-[#2A0E0E] hover:text-[#DC2626] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Two Side-by-Side Bottom Boxes: TOTAL LITRES & TOTAL AMOUNT */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="px-3 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6]">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
                    {t.totalLitres}
                  </span>
                  <span className="text-sm font-black text-[#2A0E0E] tabular-nums">
                    {formatLitres2(card.totalLitres)}
                  </span>
                </div>
                <div className="px-3 py-2.5 rounded-[12px] bg-[#560B0B] border border-[#3B0606]">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-white/80">
                    {t.totalAmount}
                  </span>
                  <span className="text-sm font-black text-[#EAD2AC] tabular-nums">
                    {formatCurrency2(card.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Bottom Summary Row (2 side-by-side cards) */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-[#EAD2AC] rounded-[16px] p-4 border border-[#560B0B]/20 shadow-sm text-[#560B0B]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#560B0B]/80 block">
            {t.totalAccountLitres}
          </span>
          <div className="text-xl font-black tabular-nums mt-1">
            {formatLitres2(totalAccountLitres)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#560B0B] to-[#3B0606] rounded-[16px] p-4 border border-[#EAD2AC]/30 shadow-md shadow-[#560B0B]/25 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/85 block">
            {t.totalAccountCredit}
          </span>
          <div className="text-xl font-black text-[#EAD2AC] tabular-nums mt-1">
            {formatCurrency2(summary.totalAccountCredit)}
          </div>
        </div>
      </section>

      {/* Bottom Card: ADD ACCOUNT VEHICLE */}
      <section className="bg-white rounded-[16px] border border-[#E6E0D6] p-4 shadow-[0_2px_10px_rgba(86,11,11,0.04)] space-y-3">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B6B]">
          {t.addAccountVehicle}
        </h2>
        <form onSubmit={handleAddLorry} className="flex gap-2">
          <input
            type="text"
            value={newLorryName}
            onChange={(e) => setNewLorryName(e.target.value)}
            placeholder={t.newAccountPlaceholder}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-sm font-bold text-[#2A0E0E] placeholder:font-normal placeholder:text-[#A3A8A2] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addAccount}
          </button>
        </form>
      </section>

      {/* Manage Accounts Modal */}
      {isManageOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIsManageOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl flex flex-col overflow-hidden border border-[#E6E0D6]">
            <div className="px-5 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#2A0E0E]">
                  {t.manageAccounts}
                </h3>
                <p className="text-xs text-[#7A6B6B]">
                  Rename or safely remove saved account vehicles
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                aria-label="Close manage accounts"
                className="p-2 rounded-xl text-[#7A6B6B] hover:text-[#2A0E0E] hover:bg-[#F4F1EC] cursor-pointer"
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
                      className="flex-1 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-[#2A0E0E] cursor-pointer"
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
                    className="p-3 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] flex items-center justify-between gap-2"
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          renameLorry(lorry.id, renameValue);
                          setRenamingId(null);
                        }}
                        className="flex-1 flex gap-2"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          autoFocus
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-[#560B0B] text-sm font-bold text-[#2A0E0E] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-[#560B0B] text-[#EAD2AC] text-xs font-bold cursor-pointer"
                        >
                          {t.save}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#E6E0D6] text-[#2A0E0E] text-xs font-bold cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="text-sm font-extrabold text-[#2A0E0E] truncate">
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
                            className="p-2 rounded-xl bg-white border border-[#E6E0D6] hover:bg-[#EAD2AC]/40 text-[#2A0E0E] hover:text-[#560B0B] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLorry(lorry)}
                            aria-label={`Delete ${lorry.name}`}
                            className="p-2 rounded-xl bg-white border border-[#E6E0D6] hover:bg-red-50 text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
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
