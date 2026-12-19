import type {
  AppState,
  DutyPaymentRecipient,
  FuelType,
  LorryAccountTemplate,
} from '../types/fuelHub';
import { round2, toNum } from './calculations';

export type VoicePreferredContext = 'auto' | 'accounts' | 'expenses';

export interface ParsedAccountVoice {
  kind: 'account';
  lorryId: string;
  lorryName: string;
  fuelType: FuelType;
  pumpLabel: string;
  litres: number;
  pricePerLitre: number;
  amount: number;
  vehicleNumber: string;
}

export interface ParsedExpenseVoice {
  kind: 'expense';
  category: string;
  amount: number;
}

export interface ParsedDutyPaymentVoice {
  kind: 'dutyPayment';
  recipientId: string;
  recipientName: string;
  amount: number;
}

export interface ParsedOutstandingVoice {
  kind: 'outstanding';
  amount: number;
}

export type ParsedVoiceCommand =
  | ParsedAccountVoice
  | ParsedExpenseVoice
  | ParsedDutyPaymentVoice
  | ParsedOutstandingVoice;

const LORRY_ALIASES: Record<string, string[]> = {
  'imayam banana': [
    'imayam banana',
    'imayam',
    'banana',
    'இமயம் பனானா',
    'இமயம்',
    'பனானா',
  ],
  'blue bird': [
    'blue bird',
    'bluebird',
    'ப்ளூ பேர்ட்',
    'புளூ பேர்ட்',
    'புளு பேர்ட்',
    'ப்ளூபேர்ட்',
    'புளூபேர்ட்',
    'புளுபேர்ட்',
    'ப்ளூ பர்ட்',
    'ப்ளூ',
  ],
  'st roadways': [
    'st roadways',
    's t roadways',
    's.t roadways',
    'roadways',
    'எஸ் டி ரோட்வேஸ்',
    'எஸ்டி ரோட்வேஸ்',
    'எஸ்டி',
    'எஸ் டி',
  ],
  'kerala roadways': [
    'kerala roadways',
    'kerala',
    'கேரளா ரோட்வேஸ்',
    'கேரளா',
  ],
};

const RECIPIENT_ALIASES: Record<string, string[]> = {
  'owner gpay': [
    'owner gpay',
    'owner g pay',
    'owner google pay',
    'owner',
    'ஓனர் ஜிபே',
    'ஓனர் கூகுள் பே',
    'ஓனர்',
    'முதலாளி',
  ],
  'md cash': [
    'md cash',
    'm d cash',
    'md',
    'எம் டி கேஷ்',
    'எம்டி கேஷ்',
    'எம்டி',
    'எம் டி',
  ],
  'matram gpay': [
    'matram gpay',
    'matram g pay',
    'matram',
    'மாற்றம் ஜிபே',
    'மாற்றம்',
    'மற்றம்',
  ],
  'manager upi': [
    'manager upi',
    'manager',
    'மேனேஜர் யுபிஐ',
    'மேனேஜர்',
    'மேலாளர்',
  ],
};

const EXPENSE_ALIASES: Record<string, string[]> = {
  'tea / food': [
    'tea / food',
    'tea/food',
    'tea',
    'food',
    'coffee',
    'snacks',
    'tiffin',
    'breakfast',
    'lunch',
    'dinner',
    'chai',
    'டீ',
    'தேநீர்',
    'காபி',
    'சாப்பாடு',
    'உணவு',
    'டிபன்',
    'ஸ்நாக்ஸ்',
    'சாயா',
  ],
  maintenance: ['maintenance', 'repair', 'service', 'பராமரிப்பு', 'பழுது', 'சர்வீஸ்'],
  transport: ['transport', 'auto', 'bus', 'fare', 'போக்குவரத்து', 'ஆட்டோ', 'பஸ்'],
  cleaning: ['cleaning', 'clean', 'சுத்தம்', 'துப்புரவு'],
};

const TAMIL_NUMBER_WORDS: [RegExp, string][] = [
  [/ஐயாயிரம்/g, '5000'],
  [/நாலாயிரம்/g, '4000'],
  [/மூவாயிரம்/g, '3000'],
  [/இரண்டாயிரம்|ரெண்டாயிரம்/g, '2000'],
  [/ஆயிரம்/g, '1000'],
  [/ஐந்நூறு|அஞ்நூறு/g, '500'],
  [/நாநூறு/g, '400'],
  [/முந்நூறு/g, '300'],
  [/இருநூறு/g, '200'],
  [/நூறு/g, '100'],
  [/எண்பது/g, '80'],
  [/எழுபது/g, '70'],
  [/அறுபது/g, '60'],
  [/ஐம்பது|அம்பது/g, '50'],
  [/நாற்பது|நாப்பது/g, '40'],
  [/முப்பது/g, '30'],
  [/இருபது/g, '20'],
  [/பத்து/g, '10'],
];

const OUTSTANDING_KEYWORDS = [
  'outstanding',
  'balance',
  'pending',
  'அவுட்ஸ்டாண்டிங்',
  'அவுட் ஸ்டாண்டிங்',
  'நிலுவை',
  'பாக்கி',
];

const EXPENSE_KEYWORDS = ['expense', 'expenses', 'செலவு', 'செலவுகள்'];

const TAMIL_VOICE_TRIGGERS = ['என்ட்ரி', 'எண்ட்ரி', 'சேவ்', 'சேமி'];

export function detectVoiceSubmitTrigger(rawTranscript: string): boolean {
  const lower = rawTranscript.toLowerCase();
  if (/\b(entry|save)\b/i.test(lower)) return true;
  return TAMIL_VOICE_TRIGGERS.some((tok) => lower.includes(tok));
}

export function stripVoiceSubmitTrigger(rawTranscript: string): string {
  let cleaned = rawTranscript.replace(/\b(entry|save)\b/gi, ' ');
  for (const tok of TAMIL_VOICE_TRIGGERS) {
    cleaned = cleaned.split(tok).join(' ');
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

const FUEL_KEYWORDS: { type: FuelType; tokens: string[] }[] = [
  {
    type: 'powerPetrol',
    tokens: ['power petrol', 'powerpetrol', 'பவர் பெட்ரோல்', 'பவர்', 'power'],
  },
  {
    type: 'diesel',
    tokens: ['diesel', 'டீசல்', 'டிசல்'],
  },
  {
    type: 'petrol',
    tokens: ['petrol', 'பெட்ரோல்'],
  },
];

function normalizeTranscript(raw: string): string {
  let normalized = stripVoiceSubmitTrigger(raw).toLowerCase().replace(/,/g, '').trim();
  for (const [pattern, replacement] of TAMIL_NUMBER_WORDS) {
    normalized = normalized.replace(pattern, ` ${replacement} `);
  }
  return normalized.replace(/\s+/g, ' ').trim();
}

function extractNumbers(normalized: string): number[] {
  const matches = normalized.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches
    .map((m) => parseFloat(m))
    .filter((n) => Number.isFinite(n) && n > 0);
}

function matchLorry(
  normalized: string,
  savedLorries: LorryAccountTemplate[]
): LorryAccountTemplate | null {
  for (const lorry of savedLorries) {
    const key = lorry.name.trim().toLowerCase();
    if (normalized.includes(key)) return lorry;
    const aliases = LORRY_ALIASES[key] || [];
    if (aliases.some((alias) => normalized.includes(alias))) return lorry;
    // Partial word match (>= 4 chars) for custom user-added accounts
    const words = key.split(/\s+/).filter((w) => w.length >= 4);
    if (words.some((w) => normalized.includes(w))) return lorry;
  }
  return null;
}

function matchRecipient(
  normalized: string,
  savedRecipients: DutyPaymentRecipient[]
): DutyPaymentRecipient | null {
  for (const rcpt of savedRecipients) {
    const key = rcpt.name.trim().toLowerCase();
    if (normalized.includes(key)) return rcpt;
    const aliases = RECIPIENT_ALIASES[key] || [];
    if (aliases.some((alias) => normalized.includes(alias))) return rcpt;
    const words = key.split(/\s+/).filter((w) => w.length >= 3);
    if (words.some((w) => normalized.includes(w))) return rcpt;
  }
  return null;
}

function matchExpenseCategory(
  normalized: string,
  savedCategories: string[]
): string | null {
  for (const cat of savedCategories) {
    const key = cat.trim().toLowerCase();
    if (normalized.includes(key)) return cat;
    const aliases = EXPENSE_ALIASES[key] || [];
    if (aliases.some((alias) => normalized.includes(alias))) return cat;
    const parts = key.split(/[\s/]+/).filter((w) => w.length >= 3);
    if (parts.some((w) => normalized.includes(w))) return cat;
  }
  for (const [key, aliases] of Object.entries(EXPENSE_ALIASES)) {
    if (aliases.some((alias) => normalized.includes(alias))) {
      const existing = savedCategories.find((c) => c.toLowerCase() === key);
      if (existing) return existing;
      return key === 'tea / food' ? 'Tea / Food' : key;
    }
  }
  return null;
}

function detectFuelType(normalized: string): FuelType | null {
  for (const item of FUEL_KEYWORDS) {
    if (item.tokens.some((tok) => normalized.includes(tok))) {
      return item.type;
    }
  }
  return null;
}

function resolvePumpAndPrice(
  state: AppState,
  fuelType: FuelType,
  preferredPumpNum?: number
): { pumpLabel: string; pricePerLitre: number } {
  const fuelLabel =
    fuelType === 'petrol'
      ? 'Petrol'
      : fuelType === 'diesel'
      ? 'Diesel'
      : 'Power Petrol';
  const matching = state.pumps.filter((p) => p.fuelType === fuelType);
  const chosenPump =
    (preferredPumpNum
      ? matching.find((p) => p.pumpNumber === preferredPumpNum)
      : undefined) || matching[0];
  const pumpNum = chosenPump?.pumpNumber ?? 1;
  const savedRate = toNum(state.fuelPrices[fuelType]);
  const pumpRate = toNum(chosenPump?.pricePerLitre || '');
  const fallbackRate = toNum(
    matching.find((p) => toNum(p.pricePerLitre) > 0)?.pricePerLitre || ''
  );
  const pricePerLitre = savedRate > 0 ? savedRate : pumpRate > 0 ? pumpRate : fallbackRate;

  return {
    pumpLabel: `${fuelLabel} Pump ${pumpNum}`,
    pricePerLitre: round2(pricePerLitre),
  };
}

export function parseVoiceCommand(
  rawTranscript: string,
  state: AppState,
  preferredContext: VoicePreferredContext = 'auto'
): ParsedVoiceCommand | null {
  const normalized = normalizeTranscript(rawTranscript);
  if (!normalized) return null;

  const numbers = extractNumbers(normalized);
  const primaryNumber = numbers[0] ?? 0;

  // Check if a pump number was specifically mentioned ("pump 2" / "பம்ப் 2")
  const pumpMatch = normalized.match(/(?:pump|பம்ப்)\s*(\d+)/);
  const explicitPumpNum = pumpMatch ? parseInt(pumpMatch[1], 10) : undefined;
  const nonPumpNumbers = pumpMatch
    ? numbers.filter((n) => n !== explicitPumpNum)
    : numbers;
  const valueNum = nonPumpNumbers[0] ?? primaryNumber;

  const matchedLorry = matchLorry(normalized, state.savedLorries);
  const matchedFuel = detectFuelType(normalized);
  const hasLitreWord = /(?:litres?|liters?|ltrs?|லிட்டர்|\d+\s*l\b)/i.test(normalized);

  // 1. Account Credit detection (Explicit account name, OR fuel/litre cue, OR opened from Accounts tab)
  if (
    matchedLorry ||
    matchedFuel ||
    hasLitreWord ||
    (preferredContext === 'accounts' &&
      !OUTSTANDING_KEYWORDS.some((k) => normalized.includes(k)) &&
      !matchRecipient(normalized, state.savedRecipients) &&
      !matchExpenseCategory(normalized, state.savedExpenseCategories))
  ) {
    const targetLorry = matchedLorry || state.savedLorries[0];
    if (targetLorry) {
      const fuelType: FuelType = matchedFuel || 'diesel';
      const { pumpLabel, pricePerLitre } = resolvePumpAndPrice(
        state,
        fuelType,
        explicitPumpNum
      );
      const litres = valueNum > 0 ? round2(valueNum) : 0;
      const explicitPrice =
        nonPumpNumbers.length >= 2 && nonPumpNumbers[1] > 0 ? nonPumpNumbers[1] : null;
      const finalPrice = explicitPrice !== null ? round2(explicitPrice) : pricePerLitre;
      const amount = litres > 0 && finalPrice > 0 ? round2(litres * finalPrice) : 0;

      return {
        kind: 'account',
        lorryId: targetLorry.id,
        lorryName: targetLorry.name,
        fuelType,
        pumpLabel,
        litres,
        pricePerLitre: finalPrice,
        amount,
        vehicleNumber: '',
      };
    }
  }

  // 2. Duty Payment detection ("Owner GPay 5000", "MD Cash 2000", etc.)
  const matchedRecipient = matchRecipient(normalized, state.savedRecipients);
  const hasUpiWord = /(?:gpay|g pay|upi|ஜிபே|யுபிஐ|duty|ட்யூட்டி)/.test(normalized);
  if (matchedRecipient || hasUpiWord) {
    const targetRecipient = matchedRecipient || state.savedRecipients[0];
    if (targetRecipient) {
      return {
        kind: 'dutyPayment',
        recipientId: targetRecipient.id,
        recipientName: targetRecipient.name,
        amount: round2(valueNum),
      };
    }
  }

  // 3. Outstanding detection ("Outstanding 2000", "அவுட்ஸ்டாண்டிங் 2000")
  if (OUTSTANDING_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return {
      kind: 'outstanding',
      amount: round2(valueNum),
    };
  }

  // 4. Expense detection ("Tea 100 rupees", "டீ 100 ரூபாய்", etc.)
  const matchedCategory = matchExpenseCategory(normalized, state.savedExpenseCategories);
  if (
    matchedCategory ||
    EXPENSE_KEYWORDS.some((kw) => normalized.includes(kw)) ||
    preferredContext === 'expenses' ||
    valueNum > 0
  ) {
    return {
      kind: 'expense',
      category: matchedCategory || state.savedExpenseCategories[0] || 'Tea / Food',
      amount: round2(valueNum),
    };
  }

  return null;
}
