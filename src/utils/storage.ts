import type {
  AppLanguage,
  AppState,
  CompletedShiftRecord,
  Denominations,
  DutyOilReading,
  DutyPaymentRecipient,
  FuelPrices,
  PaytmCalculation,
  PumpCounts,
  PumpReading,
  ThemeMode,
} from '../types/fuelHub';
import { calculateShiftSummary, reconcilePumpsWithCounts } from './calculations';

export const LEGACY_STORAGE_KEY = 'fuel_hub_state_v1';
export const DEVICE_ID_KEY = 'fuel_hub_device_id_v1';
export const STORAGE_KEY_PREFIX = 'fuel_hub_state_device_';
export const PERMANENT_FUEL_PRICES_KEY = 'fuel_hub_permanent_fuel_prices_v1';
export const SHIFT_ACTIVE_STORAGE_KEY = 'fuelhub_shift_active';
export const THEME_MODE_STORAGE_KEY = 'fuelhub_theme_mode_v1';

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getOrCreateDeviceId(): string {
  const storage = getSafeStorage();
  if (!storage) {
    return 'local_default';
  }
  try {
    let deviceId = storage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      storage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  } catch {
    return 'local_default';
  }
}

export function getDeviceStorageKey(): string {
  return `${STORAGE_KEY_PREFIX}${getOrCreateDeviceId()}`;
}

export const DEFAULT_PUMP_COUNTS: PumpCounts = {
  petrol: 4,
  diesel: 4,
  powerPetrol: 4,
};

export const DEFAULT_FUEL_PRICES: FuelPrices = {
  petrol: '',
  diesel: '',
  powerPetrol: '',
};

export const DEFAULT_EXPENSE_CATEGORIES: string[] = [
  'Tea / Food',
  'Transport',
  'Maintenance',
  'Cleaning',
];

export const DEFAULT_OIL_NAMES: string[] = [
  '4T Oil',
  '2T Oil',
  'Servo',
  'Castrol',
];

export function createDefaultDutyRecipients(): DutyPaymentRecipient[] {
  const now = new Date().toISOString();
  return [
    { id: 'rcpt_default_owner_gpay', name: 'Owner GPay', createdAt: now },
    { id: 'rcpt_default_md_cash', name: 'MD Cash', createdAt: now },
    { id: 'rcpt_default_matram_gpay', name: 'Matram GPay', createdAt: now },
    { id: 'rcpt_default_manager_upi', name: 'Manager UPI', createdAt: now },
  ];
}

export const EMPTY_DENOMINATIONS: Denominations = {
  n500: '',
  n200: '',
  n100: '',
  n50: '',
  n20: '',
  n10: '',
  coins: '',
};

export const EMPTY_PAYTM: PaytmCalculation = {
  nightPaytm: '',
  yesterdayPaytm: '',
  extraPaytm: '',
};

export const EMPTY_DUTY_OIL: DutyOilReading = {
  openingReading: '',
  closingReading: '',
  pricePerLitre: '',
};

export function loadPermanentFuelPrices(): FuelPrices {
  const storage = getSafeStorage();
  if (!storage) return { ...DEFAULT_FUEL_PRICES };
  try {
    const raw = storage.getItem(PERMANENT_FUEL_PRICES_KEY);
    if (!raw) return { ...DEFAULT_FUEL_PRICES };
    const parsed = JSON.parse(raw) as Partial<FuelPrices>;
    return {
      petrol: typeof parsed.petrol === 'string' ? parsed.petrol : '',
      diesel: typeof parsed.diesel === 'string' ? parsed.diesel : '',
      powerPetrol: typeof parsed.powerPetrol === 'string' ? parsed.powerPetrol : '',
    };
  } catch {
    return { ...DEFAULT_FUEL_PRICES };
  }
}

export function savePermanentFuelPrices(prices: FuelPrices): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(
      PERMANENT_FUEL_PRICES_KEY,
      JSON.stringify({
        petrol: prices.petrol.trim(),
        diesel: prices.diesel.trim(),
        powerPetrol: prices.powerPetrol.trim(),
      })
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadShiftActiveFlag(): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(SHIFT_ACTIVE_STORAGE_KEY);
    if (raw === null) {
      storage.setItem(SHIFT_ACTIVE_STORAGE_KEY, 'false');
      return false;
    }
    return raw === 'true';
  } catch {
    return false;
  }
}

export function saveShiftActiveFlag(isActive: boolean): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(SHIFT_ACTIVE_STORAGE_KEY, isActive ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadThemeMode(): ThemeMode {
  const storage = getSafeStorage();
  if (!storage) return 'light';
  try {
    const raw = storage.getItem(THEME_MODE_STORAGE_KEY);
    if (raw === 'dark' || raw === 'light' || raw === 'system') {
      return raw;
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(THEME_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota errors silently
  }
}

export function createInitialState(): AppState {
  loadShiftActiveFlag();
  const initialPrices = loadPermanentFuelPrices();
  return {
    isShiftActive: false,
    shiftStartedAt: null,
    language: 'en',
    pumpCounts: { ...DEFAULT_PUMP_COUNTS },
    fuelPrices: initialPrices,
    pumps: reconcilePumpsWithCounts([], DEFAULT_PUMP_COUNTS, initialPrices),
    savedLorries: [],
    accountEntries: [],
    savedOilNames: [...DEFAULT_OIL_NAMES],
    oilSales: [],
    dutyOil: { ...EMPTY_DUTY_OIL },
    waterSales: [],
    savedRecipients: createDefaultDutyRecipients(),
    dutyPayments: [],
    paytm: { ...EMPTY_PAYTM },
    outstandingEntries: [],
    savedExpenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
    expenses: [],
    denominations: { ...EMPTY_DENOMINATIONS },
    denominationsSavedAt: null,
    shiftHistory: [],
  };
}

export function loadAppState(): AppState {
  const fallback = createInitialState();
  const storage = getSafeStorage();
  if (!storage) {
    return fallback;
  }

  try {
    const deviceKey = getDeviceStorageKey();
    let raw = storage.getItem(deviceKey);
    if (!raw) {
      const legacyRaw = storage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        raw = legacyRaw;
        storage.setItem(deviceKey, legacyRaw);
        storage.removeItem(LEGACY_STORAGE_KEY);
      }
    }
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const pumpCounts: PumpCounts = {
      petrol: parsed.pumpCounts?.petrol ?? DEFAULT_PUMP_COUNTS.petrol,
      diesel: parsed.pumpCounts?.diesel ?? DEFAULT_PUMP_COUNTS.diesel,
      powerPetrol: parsed.pumpCounts?.powerPetrol ?? DEFAULT_PUMP_COUNTS.powerPetrol,
    };
    const permanentPrices = loadPermanentFuelPrices();
    const fuelPrices: FuelPrices = {
      petrol:
        permanentPrices.petrol ||
        (typeof parsed.fuelPrices?.petrol === 'string' ? parsed.fuelPrices.petrol : ''),
      diesel:
        permanentPrices.diesel ||
        (typeof parsed.fuelPrices?.diesel === 'string' ? parsed.fuelPrices.diesel : ''),
      powerPetrol:
        permanentPrices.powerPetrol ||
        (typeof parsed.fuelPrices?.powerPetrol === 'string'
          ? parsed.fuelPrices.powerPetrol
          : ''),
    };
    // Backfill permanent key if legacy device storage already held rates
    if (
      (fuelPrices.petrol || fuelPrices.diesel || fuelPrices.powerPetrol) &&
      !permanentPrices.petrol &&
      !permanentPrices.diesel &&
      !permanentPrices.powerPetrol
    ) {
      savePermanentFuelPrices(fuelPrices);
    }
    const rawPumps = Array.isArray(parsed.pumps) ? parsed.pumps : [];
    const denominations: Denominations = {
      n500: parsed.denominations?.n500 ?? '',
      n200: parsed.denominations?.n200 ?? '',
      n100: parsed.denominations?.n100 ?? '',
      n50: parsed.denominations?.n50 ?? '',
      n20: parsed.denominations?.n20 ?? '',
      n10: parsed.denominations?.n10 ?? '',
      coins: parsed.denominations?.coins ?? '',
    };
    const hasAnyDenom = Object.values(denominations).some(
      (v) => String(v).trim() !== ''
    );

    const savedRecipients = Array.isArray(parsed.savedRecipients)
      ? parsed.savedRecipients
      : createDefaultDutyRecipients();

    const rawCategories =
      Array.isArray(parsed.savedExpenseCategories) &&
      parsed.savedExpenseCategories.length > 0
        ? parsed.savedExpenseCategories.filter(
            (c) =>
              typeof c === 'string' &&
              c.trim() !== '' &&
              c.trim().toLowerCase() !== 'stationery' &&
              c.trim().toLowerCase() !== 'miscellaneous'
          )
        : [...DEFAULT_EXPENSE_CATEGORIES];

    const savedExpenseCategories =
      rawCategories.length > 0 ? rawCategories : [...DEFAULT_EXPENSE_CATEGORIES];

    const savedOilNames = Array.isArray(parsed.savedOilNames)
      ? parsed.savedOilNames
      : [...DEFAULT_OIL_NAMES];

    const language: AppLanguage = parsed.language === 'ta' ? 'ta' : 'en';
    const isShiftActive = loadShiftActiveFlag();

    return {
      isShiftActive,
      shiftStartedAt: isShiftActive ? (parsed.shiftStartedAt ?? null) : null,
      language,
      pumpCounts,
      fuelPrices,
      pumps: reconcilePumpsWithCounts(rawPumps, pumpCounts, fuelPrices),
      savedLorries: Array.isArray(parsed.savedLorries) ? parsed.savedLorries : [],
      accountEntries: Array.isArray(parsed.accountEntries) ? parsed.accountEntries : [],
      savedOilNames,
      oilSales: Array.isArray(parsed.oilSales) ? parsed.oilSales : [],
      dutyOil: {
        openingReading: parsed.dutyOil?.openingReading ?? '',
        closingReading: parsed.dutyOil?.closingReading ?? '',
        pricePerLitre: parsed.dutyOil?.pricePerLitre ?? '',
      },
      waterSales: Array.isArray(parsed.waterSales) ? parsed.waterSales : [],
      savedRecipients,
      dutyPayments: Array.isArray(parsed.dutyPayments) ? parsed.dutyPayments : [],
      paytm: {
        nightPaytm: parsed.paytm?.nightPaytm ?? '',
        yesterdayPaytm: parsed.paytm?.yesterdayPaytm ?? '',
        extraPaytm: parsed.paytm?.extraPaytm ?? '',
      },
      outstandingEntries: Array.isArray(parsed.outstandingEntries)
        ? parsed.outstandingEntries
        : [],
      savedExpenseCategories,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      denominations,
      denominationsSavedAt:
        parsed.denominationsSavedAt ?? (hasAnyDenom ? new Date().toISOString() : null),
      shiftHistory: Array.isArray(parsed.shiftHistory) ? parsed.shiftHistory : [],
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: AppState): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(getDeviceStorageKey(), JSON.stringify(state));
    saveShiftActiveFlag(state.isShiftActive);
    if (
      state.fuelPrices.petrol.trim() !== '' ||
      state.fuelPrices.diesel.trim() !== '' ||
      state.fuelPrices.powerPetrol.trim() !== ''
    ) {
      savePermanentFuelPrices(state.fuelPrices);
    }
  } catch {
    // Ignore storage quota errors silently
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function completeShiftInState(state: AppState): {
  nextState: AppState;
  record: CompletedShiftRecord;
} {
  const now = new Date().toISOString();
  const summary = calculateShiftSummary(state);

  const record: CompletedShiftRecord = {
    id: generateId('shift'),
    shiftStartedAt: state.shiftStartedAt || now,
    completedAt: now,
    pumpCounts: { ...state.pumpCounts },
    pumps: state.pumps.map((p) => ({ ...p })),
    accountEntries: state.accountEntries.map(
      ({ meterPhoto: _omit, meterPhotos: _omitMany, ...rest }) => ({
        ...rest,
      })
    ),
    oilSales: state.oilSales.map((e) => ({ ...e })),
    dutyOil: { ...state.dutyOil },
    waterSales: state.waterSales.map((e) => ({ ...e })),
    dutyPayments: state.dutyPayments.map((e) => ({ ...e })),
    paytm: { ...state.paytm },
    outstandingEntries: state.outstandingEntries.map((e) => ({ ...e })),
    expenses: state.expenses.map((e) => ({ ...e })),
    denominations: { ...state.denominations },
    summary,
  };

  // Completely reset/clear all active shift data including Opening & Closing Meters
  const resetPumps: PumpReading[] = state.pumps.map((p) => ({
    ...p,
    openingMeter: '',
    closingMeter: '',
    pricePerLitre: state.fuelPrices[p.fuelType] || '',
    testingDeduction: false,
  }));

  const nextState: AppState = {
    ...state,
    isShiftActive: false,
    shiftStartedAt: null,
    pumps: resetPumps,
    accountEntries: [],
    oilSales: [],
    dutyOil: { ...EMPTY_DUTY_OIL },
    waterSales: [],
    dutyPayments: [],
    paytm: { ...EMPTY_PAYTM },
    outstandingEntries: [],
    expenses: [],
    denominations: { ...EMPTY_DENOMINATIONS },
    denominationsSavedAt: null,
    shiftHistory: [record, ...state.shiftHistory],
  };

  return { nextState, record };
}
