import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MessageCircle,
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
import {
  MAX_ENTRY_PHOTOS,
  scanPhotosForDispenserMeter,
} from '../../utils/meterOcr';
import {
  getEntryPhotos,
  shareTransactionPhotosOnly,
  shareVehicleCreditOnWhatsApp,
} from '../../utils/shareVehicleCredit';
import { MultiShotCameraModal } from '../MultiShotCameraModal';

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

  const resolveFuelPrice = (targetFuel: FuelType | 'other'): string => {
    if (targetFuel === 'other') return '';
    return state.fuelPrices[targetFuel]?.trim() || '';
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
  const [fuelType, setFuelType] = useState<FuelType | 'other'>('petrol');
  const [pumpLabel, setPumpLabel] = useState(() => getDefaultPumpLabel('petrol'));
  const [litres, setLitres] = useState('');
  const [meterPhotos, setMeterPhotos] = useState<string[]>([]);
  const [ocrMeterIndex, setOcrMeterIndex] = useState<number | null>(null);
  const [volumeStripPreviewUrl, setVolumeStripPreviewUrl] = useState<string | null>(null);
  const [ocrAmountOverride, setOcrAmountOverride] = useState<number | null>(null);
  const [ocrReadBadge, setOcrReadBadge] = useState<string>('');
  const [isScanningOcr, setIsScanningOcr] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [ocrStatusMsg, setOcrStatusMsg] = useState('');
  const [shareToastMsg, setShareToastMsg] = useState('');
  const [viewingGallery, setViewingGallery] = useState<{
    photos: string[];
    index: number;
    title: string;
  } | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingFallbackAmount, setEditingFallbackAmount] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState('');

  const pricePerLitre = resolveFuelPrice(fuelType);

  // Manage Accounts modal state
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteLorry, setConfirmDeleteLorry] =
    useState<LorryAccountTemplate | null>(null);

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
      : ocrAmountOverride !== null && ocrAmountOverride > 0
      ? round2(ocrAmountOverride)
      : editingId && litres.trim() === ''
      ? editingFallbackAmount
      : 0;

  // Build dedicated account cards: active accounts first (by earliest shift entry timestamp ascending),
  // followed by accounts with zero shift entries in their default saved order.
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
      firstEntryMs: number;
      defaultOrder: number;
    }[] = [];

    const seenIds = new Set<string>();
    let orderIdx = 0;

    const toEarliestMs = (entries: AccountEntry[]): number => {
      if (entries.length === 0) return Number.POSITIVE_INFINITY;
      let minMs = Number.POSITIVE_INFINITY;
      for (const e of entries) {
        const ms = Date.parse(e.createdAt);
        if (Number.isFinite(ms) && ms < minMs) {
          minMs = ms;
        }
      }
      return minMs;
    };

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
        firstEntryMs: toEarliestMs(entries),
        defaultOrder: orderIdx++,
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
        firstEntryMs: toEarliestMs(entries),
        defaultOrder: orderIdx++,
      });
    }

    cards.sort((a, b) => {
      const aActive = a.entries.length > 0;
      const bActive = b.entries.length > 0;
      if (aActive !== bActive) return aActive ? -1 : 1;
      if (aActive && bActive && a.firstEntryMs !== b.firstEntryMs) {
        return a.firstEntryMs - b.firstEntryMs;
      }
      return a.defaultOrder - b.defaultOrder;
    });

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
    setOcrAmountOverride(null);
    setOcrReadBadge('');
  };

  const handlePumpChange = (nextPump: string) => {
    setPumpLabel(nextPump);
  };

  const resetForm = () => {
    setLitres('');
    setMeterPhotos([]);
    setOcrMeterIndex(null);
    setVolumeStripPreviewUrl(null);
    setOcrAmountOverride(null);
    setOcrReadBadge('');
    setOcrStatusMsg('');
    setEditingId(null);
    setEditingFallbackAmount(0);
    setErrorMsg('');
  };

  const handleAddProofFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = Math.max(0, MAX_ENTRY_PHOTOS - meterPhotos.length);
    if (remainingSlots === 0) {
      setOcrStatusMsg(
        state.language === 'ta'
          ? `அதிகபட்சம் ${MAX_ENTRY_PHOTOS} புகைப்படங்கள் மட்டுமே இணைக்க முடியும்`
          : `Maximum ${MAX_ENTRY_PHOTOS} photos allowed per entry`
      );
      return;
    }

    const pickedFiles = Array.from(fileList).slice(0, remainingSlots);
    const startIdx = meterPhotos.length;

    setErrorMsg('');
    setIsScanningOcr(true);
    setOcrStatusMsg(
      state.language === 'ta'
        ? `${pickedFiles.length} புகைப்படத்தில் மீட்டர் அளவைத் தேடுகிறது...`
        : `Scanning ${pickedFiles.length} photo${pickedFiles.length > 1 ? 's' : ''} for Dispenser Meter...`
    );

    try {
      const savedPrices = {
        petrol: toNum(state.fuelPrices.petrol),
        diesel: toNum(state.fuelPrices.diesel),
        powerPetrol: toNum(state.fuelPrices.powerPetrol),
      };
      const result = await scanPhotosForDispenserMeter(
        pickedFiles,
        numericPrice > 0 ? numericPrice : undefined,
        savedPrices
      );

      setMeterPhotos((prev) =>
        [...prev, ...result.photoDataUrls].slice(0, MAX_ENTRY_PHOTOS)
      );

      if (result.meterPhotoIndex !== null) {
        setOcrMeterIndex(startIdx + result.meterPhotoIndex);
        setVolumeStripPreviewUrl(result.volumeStripPreviewDataUrl ?? null);

        if (result.detectedFuelType) {
          setFuelType(result.detectedFuelType);
          setPumpLabel(getDefaultPumpLabel(result.detectedFuelType));
        }

        const effectiveRateAfterSwitch = result.detectedFuelType
          ? toNum(state.fuelPrices[result.detectedFuelType])
          : numericPrice;

        if (result.detectedLitres) {
          const parsedLitres = parseFloat(result.detectedLitres);
          const parsedAmt = result.detectedAmount
            ? parseFloat(result.detectedAmount)
            : Number.NaN;
          const hasValidAmt = Number.isFinite(parsedAmt) && parsedAmt > 0;
          const resolvedAmt = hasValidAmt
            ? round2(parsedAmt)
            : effectiveRateAfterSwitch > 0 && Number.isFinite(parsedLitres)
            ? round2(parsedLitres * effectiveRateAfterSwitch)
            : 0;

          setLitres(result.detectedLitres);
          setOcrAmountOverride(hasValidAmt ? round2(parsedAmt) : null);

          const statusLine =
            resolvedAmt > 0
              ? `Meter Detected: ${result.detectedLitres} L (Meter Amount: ${formatCurrency2(resolvedAmt)})`
              : `Meter Detected: ${result.detectedLitres} L`;
          setOcrReadBadge(statusLine);
          setOcrStatusMsg(statusLine);
        } else {
          setLitres('');
          setOcrAmountOverride(null);
          setOcrReadBadge('');
          setOcrStatusMsg(
            state.language === 'ta'
              ? result.volumeStripPreviewDataUrl
                ? 'மீட்டர் படம் கண்டறியப்பட்டது — மேலே உள்ள VOLUME (L) அளவைப் பார்த்து லிட்டரை உள்ளிடவும்'
                : 'மீட்டர் படம் கண்டறியப்பட்டது — லிட்டர் எண்ணை உள்ளிடவும்'
              : result.volumeStripPreviewDataUrl
              ? 'Meter detected — read VOLUME (L) strip above & enter Litres'
              : 'Meter photo tagged — enter Litres manually'
          );
        }
      } else {
        setOcrStatusMsg(
          state.language === 'ta'
            ? `${result.photoDataUrls.length} புகைப்படம் இணைக்கப்பட்டது — லிட்டர் எண்ணை உள்ளிடவும்`
            : `${result.photoDataUrls.length} photo${result.photoDataUrls.length > 1 ? 's' : ''} attached — enter Litres manually`
        );
      }
    } catch {
      setOcrStatusMsg(
        state.language === 'ta'
          ? 'புகைப்படங்களைப் படிக்க முடியவில்லை — மீண்டும் முயற்சிக்கவும்'
          : 'Could not process photos — please try again'
      );
    } finally {
      setIsScanningOcr(false);
    }
  };

  const handleCameraInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    void handleAddProofFiles(files).finally(() => {
      e.target.value = '';
    });
  };

  const handleGalleryInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    void handleAddProofFiles(files).finally(() => {
      e.target.value = '';
    });
  };

  const removeAttachedPhoto = (indexToRemove: number) => {
    setMeterPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setOcrMeterIndex((prevIdx) => {
      if (prevIdx === null) return null;
      if (prevIdx === indexToRemove) {
        setVolumeStripPreviewUrl(null);
        setOcrAmountOverride(null);
        setOcrReadBadge('');
        return null;
      }
      return prevIdx > indexToRemove ? prevIdx - 1 : prevIdx;
    });
  };

  const handleShareRowPhotos = async (lorryName: string, photos: string[]) => {
    const status = await shareTransactionPhotosOnly({ lorryName, photos });
    if (status === 'unsupported') {
      setShareToastMsg(
        state.language === 'ta'
          ? 'நேரடி புகைப்பட பகிர்வு மொபைல் பிரவுசரில் மட்டுமே செயல்படும்.'
          : 'Direct photo sharing requires a supported mobile browser (Android/iOS).'
      );
      window.setTimeout(() => setShareToastMsg(''), 3500);
    }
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
      setErrorMsg(
        numericPrice <= 0
          ? 'Please set Fuel Price in Fuel Price settings first.'
          : 'Enter Litres to calculate Amount.'
      );
      return;
    }

    const payload = {
      lorryId: targetLorry.id,
      lorryName: targetLorry.name,
      vehicleNumber: '',
      fuelType,
      pumpLabel,
      litres: litres.trim(),
      amount: round2(calculatedAmount),
      meterPhotos: meterPhotos.length > 0 ? meterPhotos : undefined,
      meterPhoto: undefined,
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
    setFuelType(entry.fuelType);
    setPumpLabel(entry.pumpLabel);
    setLitres(entry.litres);
    setMeterPhotos(getEntryPhotos(entry));
    setOcrMeterIndex(null);
    setVolumeStripPreviewUrl(null);
    setOcrAmountOverride(null);
    setOcrReadBadge('');
    setOcrStatusMsg('');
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
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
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
          {/* Compact Cropped Volume (L) Strip directly above LITRES for instant verification */}
          {volumeStripPreviewUrl && (
            <div className="p-2 rounded-[12px] bg-[#F4F1EC] border border-[#560B0B]/25 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#560B0B]">
                  {state.language === 'ta'
                    ? 'மீட்டர் அளவு (Volume L)'
                    : 'VOLUME (L) METER STRIP'}
                </span>
                <button
                  type="button"
                  onClick={() => setVolumeStripPreviewUrl(null)}
                  aria-label="Hide Volume strip preview"
                  className="text-[10px] font-bold text-[#7A6B6B] hover:text-[#560B0B] px-1.5 py-0.5 rounded cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <img
                src={volumeStripPreviewUrl}
                alt="Cropped Meter Volume (L) Display Strip"
                className="w-full max-h-16 object-contain rounded-lg border border-[#E6E0D6] bg-white"
              />
            </div>
          )}

          {/* 1. LITRES */}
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
              onChange={(e) => {
                setLitres(e.target.value);
                setOcrAmountOverride(null);
                setOcrReadBadge('');
              }}
              className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC] border border-transparent text-base font-extrabold tabular-nums text-[#2A0E0E] focus:outline-none focus:bg-white focus:border-[#560B0B] focus:ring-2 focus:ring-[#EAD2AC]/70"
            />
          </div>

          {/* 2. Dual Proof Photo Buttons: 📷 Camera & 🖼️ Gallery (Up to 10 Photos) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B]">
                {state.language === 'ta'
                  ? `புகைப்பட ஆதாரங்கள் (${meterPhotos.length}/${MAX_ENTRY_PHOTOS})`
                  : `PROOF PHOTOS (${meterPhotos.length}/${MAX_ENTRY_PHOTOS})`}
              </span>
              {ocrStatusMsg && (
                <span className="text-[11px] font-bold text-[#560B0B]">
                  {ocrStatusMsg}
                </span>
              )}
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraInput}
              className="hidden"
              aria-label="Capture photo with camera"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryInput}
              className="hidden"
              aria-label="Select multiple photos from gallery"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsCameraModalOpen(true)}
                disabled={isScanningOcr || meterPhotos.length >= MAX_ENTRY_PHOTOS}
                className="py-2.5 px-3 rounded-[12px] bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.98] text-[#EAD2AC] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-45"
              >
                {isScanningOcr ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Camera className="w-4 h-4 shrink-0" />
                )}
                <span>
                  📷 {state.language === 'ta' ? 'கேமரா' : 'Camera'} ({meterPhotos.length}/
                  {MAX_ENTRY_PHOTOS})
                </span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isScanningOcr || meterPhotos.length >= MAX_ENTRY_PHOTOS}
                className="py-2.5 px-3 rounded-[12px] bg-[#EAD2AC] hover:brightness-95 active:scale-[0.98] border border-[#560B0B]/25 text-[#560B0B] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer disabled:opacity-45"
              >
                {isScanningOcr ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <ImagePlus className="w-4 h-4 shrink-0" />
                )}
                <span>
                  🖼️ {state.language === 'ta' ? 'கேலரி' : 'Gallery'} ({meterPhotos.length}/
                  {MAX_ENTRY_PHOTOS})
                </span>
              </button>
            </div>

            {meterPhotos.length > 0 && (
              <div className="p-2.5 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6]">
                <div className="grid grid-cols-5 gap-2">
                  {meterPhotos.map((src, idx) => (
                    <div
                      key={`${idx}-${src.slice(-16)}`}
                      className="relative aspect-square rounded-xl overflow-hidden border border-[#E6E0D6] bg-black/5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setViewingGallery({
                            photos: meterPhotos,
                            index: idx,
                            title: selectedLorry?.name || 'Proof Photos',
                          })
                        }
                        className="w-full h-full block cursor-pointer"
                        aria-label={`View attached photo ${idx + 1}`}
                      >
                        <img
                          src={src}
                          alt={`Proof ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[9px] font-black leading-none pointer-events-none">
                        {idx + 1}
                      </span>

                      {ocrMeterIndex === idx && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[8px] font-black uppercase leading-none pointer-events-none">
                          Meter
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => removeAttachedPhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-[#DC2626] text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {ocrReadBadge && (
                  <div className="mt-2.5 px-3 py-2 rounded-[10px] bg-emerald-600 text-white text-xs font-black tracking-wide flex items-center gap-1.5 shadow-2xs">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{ocrReadBadge}</span>
                  </div>
                )}
              </div>
            )}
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

          {/* 5. PRICE / LITRE (Strictly Read-Only Non-Touchable Display from Fuel Price Settings) */}
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7A6B6B] mb-1">
              {t.pricePerLitre}
            </span>
            <div className="fh-locked-box w-full min-h-[46px] px-3.5 py-2.5 rounded-[12px] bg-[#F4F1EC]/85 border border-[#E6E0D6] text-base font-extrabold tabular-nums text-[#560B0B] pointer-events-none select-none flex items-center">
              {numericPrice > 0 ? formatCurrency2(numericPrice) : '₹0.00'}
            </div>
            <span className="block text-[11px] font-medium text-[#7A6B6B] mt-1">
              {t.syncedFromFuelPrice}
            </span>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-[#DC2626] bg-red-50 border border-red-200 px-3 py-2 rounded-[12px]">
              {errorMsg}
            </p>
          )}

          {/* 6. Light-gray rounded pill showing AMOUNT ₹0.00 */}
          <div className="fh-locked-box px-4 py-3 rounded-[12px] bg-[#F4F1EC] border border-[#E6E0D6] flex items-center justify-between gap-2">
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
                <h3 className="text-sm sm:text-base font-black text-[#2A0E0E] uppercase tracking-tight truncate">
                  {card.lorryName}
                </h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F4F1EC] text-[#7A6B6B]">
                    {card.entries.length} {t.entries}
                  </span>
                  {card.entries.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        void shareVehicleCreditOnWhatsApp({
                          lorryName: card.lorryName,
                          entries: card.entries,
                          totalLitres: card.totalLitres,
                          totalAmount: card.totalAmount,
                          fuelPrices: state.fuelPrices,
                        })
                      }
                      aria-label={`Share ${card.lorryName} on WhatsApp`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-[11px] font-extrabold shadow-2xs transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Empty state OR shift entries list */}
              {card.entries.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-[#A3A8A2] bg-[#F9F7F4] p-4 text-center text-xs font-medium text-[#7A6B6B]">
                  {t.noTransactionsAccount}
                </div>
              ) : (
                <div className="divide-y divide-[#E6E0D6]/70 border border-[#E6E0D6] rounded-[12px] overflow-hidden">
                  {card.entries.map((entry) => {
                    const entryPhotos = getEntryPhotos(entry);
                    return (
                    <div
                      key={entry.id}
                      className="px-3.5 py-3 bg-[#F9F7F4]/60 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-3">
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

                      {entryPhotos.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E6E0D6]/60">
                          <button
                            type="button"
                            onClick={() =>
                              setViewingGallery({
                                photos: entryPhotos,
                                index: 0,
                                title: `${card.lorryName} • ${
                                  entry.litres
                                    ? formatLitres2(toNum(entry.litres))
                                    : formatCurrency2(entry.amount)
                                }`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg bg-[#F4F1EC] border border-[#E6E0D6] hover:border-[#560B0B]/40 text-[11px] font-extrabold text-[#560B0B] cursor-pointer"
                          >
                            <img
                              src={entryPhotos[0]}
                              alt="Proof thumbnail"
                              className="w-5 h-5 rounded object-cover"
                            />
                            <span>
                              📷 {entryPhotos.length}{' '}
                              {entryPhotos.length === 1 ? 'Photo' : 'Photos'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleShareRowPhotos(card.lorryName, entryPhotos)
                            }
                            aria-label={`Share ${entryPhotos.length} photos for ${card.lorryName}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#560B0B] hover:bg-[#3B0606] text-[#EAD2AC] text-[11px] font-extrabold shadow-2xs transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Share Photos</span>
                          </button>
                        </div>
                      )}
                    </div>
                    );
                  })}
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

      {/* Unsupported Desktop File Share Notice */}
      {shareToastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-[80px] inset-x-0 z-[65] px-4 pointer-events-none"
        >
          <div className="max-w-md mx-auto rounded-[14px] bg-[#560B0B] border border-[#EAD2AC]/50 text-[#EAD2AC] px-4 py-3 shadow-xl text-xs font-bold text-center">
            {shareToastMsg}
          </div>
        </div>
      )}

      {/* Multi-Photo Proof Preview Lightbox (Supports 1 to 10 photos) */}
      {viewingGallery && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xs"
            onClick={() => setViewingGallery(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={viewingGallery.title}
            className="relative z-10 w-full max-w-md bg-white rounded-[20px] border border-[#E6E0D6] shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E6E0D6] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Camera className="w-4 h-4 text-[#560B0B] shrink-0" />
                <span className="text-sm font-extrabold text-[#2A0E0E] truncate">
                  {viewingGallery.title}
                </span>
                <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B] tabular-nums shrink-0">
                  {viewingGallery.index + 1} / {viewingGallery.photos.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingGallery(null)}
                aria-label="Close photo preview"
                className="p-1.5 rounded-xl bg-[#F4F1EC] text-[#2A0E0E] hover:text-[#DC2626] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative p-3 bg-[#121214] flex items-center justify-center min-h-[240px]">
              <img
                src={viewingGallery.photos[viewingGallery.index]}
                alt={`${viewingGallery.title} photo ${viewingGallery.index + 1}`}
                className="max-h-[62dvh] w-auto rounded-xl object-contain"
              />

              {viewingGallery.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setViewingGallery((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                (prev.index - 1 + prev.photos.length) %
                                prev.photos.length,
                            }
                          : null
                      )
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-[#560B0B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setViewingGallery((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index + 1) % prev.photos.length,
                            }
                          : null
                      )
                    }
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-[#560B0B] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {viewingGallery.photos.length > 1 && (
              <div className="p-2.5 bg-[#F4F1EC] border-t border-[#E6E0D6] flex items-center gap-2 overflow-x-auto">
                {viewingGallery.photos.map((thumb, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setViewingGallery((prev) =>
                        prev ? { ...prev, index: idx } : null
                      )
                    }
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      viewingGallery.index === idx
                        ? 'border-[#560B0B]'
                        : 'border-transparent opacity-70'
                    }`}
                  >
                    <img
                      src={thumb}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* In-App Continuous Multi-Shot Rear Camera Modal */}
      <MultiShotCameraModal
        isOpen={isCameraModalOpen}
        existingCount={meterPhotos.length}
        maxTotal={MAX_ENTRY_PHOTOS}
        language={state.language}
        onClose={() => setIsCameraModalOpen(false)}
        onDone={(capturedFiles) => {
          setIsCameraModalOpen(false);
          if (capturedFiles.length > 0) {
            void handleAddProofFiles(capturedFiles);
          }
        }}
        onFallbackDeviceCamera={() => cameraInputRef.current?.click()}
      />
    </div>
  );
};
