import type {
  AppState,
  Denominations,
  DutyPaymentRecipient,
  FuelType,
  LorryAccountTemplate,
} from '../types/fuelHub';
import { round2, toNum } from './calculations';

export type VoicePreferredContext =
  | 'auto'
  | 'home'
  | 'accounts'
  | 'oil'
  | 'water'
  | 'dutyPayment'
  | 'paytm'
  | 'outstanding'
  | 'expenses'
  | 'denomination';

export interface ParsedPumpVoice {
  kind: 'pump';
  pumpId: string;
  fuelType: FuelType;
  pumpNumber: number;
  openingMeter?: string;
  closingMeter?: string;
  testingDeduction?: boolean;
}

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

export interface ParsedOilVoice {
  kind: 'oil';
  oilName: string;
  bottles: number;
  pricePerBottle: number;
  totalAmount: number;
}

export interface ParsedDutyOilVoice {
  kind: 'dutyOil';
  openingReading?: string;
  closingReading?: string;
  pricePerLitre?: string;
}

export interface ParsedWaterVoice {
  kind: 'water';
  bottles: number;
  pricePerBottle: number;
  totalAmount: number;
}

export interface ParsedDutyPaymentVoice {
  kind: 'dutyPayment';
  recipientId: string;
  recipientName: string;
  amount: number;
}

export interface ParsedPaytmVoice {
  kind: 'paytm';
  nightPaytm?: string;
  yesterdayPaytm?: string;
  extraPaytm?: string;
}

export interface ParsedOutstandingVoice {
  kind: 'outstanding';
  amount: number;
}

export interface ParsedExpenseVoice {
  kind: 'expense';
  category: string;
  amount: number;
}

export interface ParsedDenominationVoice {
  kind: 'denomination';
  updates: Partial<Denominations>;
}

export type ParsedVoiceCommand =
  | ParsedPumpVoice
  | ParsedAccountVoice
  | ParsedOilVoice
  | ParsedDutyOilVoice
  | ParsedWaterVoice
  | ParsedDutyPaymentVoice
  | ParsedPaytmVoice
  | ParsedOutstandingVoice
  | ParsedExpenseVoice
  | ParsedDenominationVoice;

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

const OIL_ALIASES: Record<string, string[]> = {
  '4t oil': ['4t oil', '4t', '4 t', '4டி ஆயில்', '4டி', 'ஃபோர் டி'],
  '2t oil': ['2t oil', '2t', '2 t', '2டி ஆயில்', '2டி', 'டூ டி'],
  servo: ['servo', 'செர்வோ', 'சர்வோ'],
  castrol: ['castrol', 'கேஸ்ட்ரால்', 'காஸ்ட்ரால்'],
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
  [/(?:^|\s)(?:எட்டு)(?=\s|$)/g, ' 8 '],
  [/(?:^|\s)(?:ஏழு)(?=\s|$)/g, ' 7 '],
  [/(?:^|\s)(?:ஆறு)(?=\s|$)/g, ' 6 '],
  [/(?:^|\s)(?:ஐந்து|அஞ்சு)(?=\s|$)/g, ' 5 '],
  [/(?:^|\s)(?:நான்கு|நாலு)(?=\s|$)/g, ' 4 '],
  [/(?:^|\s)(?:மூன்று|மூணு)(?=\s|$)/g, ' 3 '],
  [/(?:^|\s)(?:இரண்டு|ரெண்டு)(?=\s|$)/g, ' 2 '],
  [/(?:^|\s)(?:ஒன்று|ஒன்னு)(?=\s|$)/g, ' 1 '],
  [/(?:^|\s)(?:பூஜ்ஜியம்|சூனியம்|zero)(?=\s|$)/g, ' 0 '],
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

const ACCOUNT_KEYWORDS = [
  'அக்கவுண்ட்',
  'அக்கௌன்ட்',
  'கடன்',
  'லாரி',
  'account',
  'accounts',
  'credit',
];

const WATER_KEYWORDS = [
  'distilled water',
  'water',
  'வாட்டர்',
  'தண்ணீர்',
  'டிஸ்டில்ட் வாட்டர்',
];

const PAYTM_KEYWORDS = ['paytm', 'பேடிஎம்', 'night paytm', 'yesterday paytm', 'extra paytm'];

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

const TAMIL_VOICE_TRIGGERS = [
  'என்ட்ரி',
  'எண்ட்ரி',
  'சேவ்',
  'சேமி',
  'ஓகே',
  'ஒகே',
];

export function detectVoiceSubmitTrigger(rawTranscript: string): boolean {
  const lower = rawTranscript.toLowerCase();
  if (/\b(entry|save|ok|okay)\b/i.test(lower)) return true;
  return TAMIL_VOICE_TRIGGERS.some((tok) => lower.includes(tok));
}

export function stripVoiceSubmitTrigger(rawTranscript: string): string {
  let cleaned = rawTranscript.replace(/\b(entry|save|ok|okay)\b/gi, ' ');
  for (const tok of TAMIL_VOICE_TRIGGERS) {
    cleaned = cleaned.split(tok).join(' ');
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function normalizeTranscript(raw: string): string {
  let normalized = stripVoiceSubmitTrigger(raw).toLowerCase().replace(/,/g, '').trim();
  for (const [pattern, replacement] of TAMIL_NUMBER_WORDS) {
    normalized = normalized.replace(pattern, ` ${replacement} `);
  }
  normalized = normalized.replace(/\s+/g, ' ').trim();

  // Collapse accidental spaces around explicit decimal dots (e.g. "15 . 450" -> "15.450")
  normalized = normalized.replace(/(\d)\s*\.\s*(\d)/g, '$1.$2');

  // Convert Tamil/English decimal words ("புள்ளி", "பாயிண்ட்", "point", "dot") into "."
  // Joins either a full fractional digit block ("45", "450") or spaced single digits ("4 5" -> "45")
  normalized = normalized.replace(
    /(\d+)\s*(?:புள்ளி|பாயிண்ட்|பாயின்ட்|point|dot)\s*(\d(?:\s+\d\b)*|\d+)/gi,
    (_, whole: string, frac: string) => `${whole}.${frac.replace(/\s+/g, '')}`
  );

  // Re-run once in case multi-digit chunks preceded point as single digits e.g. "1 5.45" -> kept clean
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

function matchOilName(normalized: string, savedOilNames: string[]): string | null {
  for (const oil of savedOilNames) {
    const key = oil.trim().toLowerCase();
    if (normalized.includes(key)) return oil;
    const aliases = OIL_ALIASES[key] || [];
    if (aliases.some((alias) => normalized.includes(alias))) return oil;
  }
  for (const [key, aliases] of Object.entries(OIL_ALIASES)) {
    if (aliases.some((alias) => normalized.includes(alias))) {
      const existing = savedOilNames.find((o) => o.toLowerCase() === key);
      return existing || key.toUpperCase();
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
  // Sync strictly from Fuel Price settings
  const pricePerLitre = round2(toNum(state.fuelPrices[fuelType]));

  return {
    pumpLabel: `${fuelLabel} Pump ${pumpNum}`,
    pricePerLitre,
  };
}

const PUMP_OPEN_KW =
  '(?:opening|open|ஓப்பனிங்|ஓபனிங்|ஒப்பனிங்|ஓப்பன்|ஓபன்|ஆரம்பம்|ஆரம்ப)';
const PUMP_CLOSE_KW =
  '(?:closing|close|குளோசிங்|க்ளோசிங்|குலோசிங்|க்லோசிங்|குளோஸிங்|க்ளோஸிங்|கிளோசிங்|கிலோசிங்|கிளோஸிங்|குளோஸ்|க்ளோஸ்|கிளோஸ்|குலோஸ்|க்லோஸ்|இறுதி|முடிவு)';
const PUMP_WORD_KW = '(?:pump|pumps|பம்ப்|பம்பு|பம்ப்ஸ்|nozzle|நாசில்)';
const PUMP_METER_FILLER =
  '(?:meter|reading|no|number|மீட்டர்|ரீடிங்|எண்|நம்பர்)';
const DUTY_OIL_KW =
  '(?:duty\\s*oil|டியூட்டி\\s*ஆயில்|ட்யூட்டி\\s*ஆயில்|டியூட்டி\\s*எண்ணெய்|லூஸ்\\s*ஆயில்|loose\\s*oil)';

function extractMeterValue(
  textAfterPrefix: string,
  textFull: string,
  kwPattern: string
): string | undefined {
  // Capture full integer or decimal meter reading, joining spoken space-separated digits (e.g. "12 540.75")
  const afterRegex = new RegExp(
    `${kwPattern}(?:\\s*${PUMP_METER_FILLER})*\\s*(\\d+(?:\\s+\\d+)*(?:\\.\\d+)?)`
  );
  const beforeRegex = new RegExp(
    `(\\d+(?:\\s+\\d+)*(?:\\.\\d+)?)\\s*(?:${PUMP_METER_FILLER}\\s*)*${kwPattern}`
  );
  const m = textFull.match(afterRegex) || textAfterPrefix.match(beforeRegex);
  if (!m?.[1]) return undefined;
  return m[1].replace(/\s+/g, '');
}

function parsePumpCommand(
  normalized: string,
  state: AppState,
  allowPendingNoMeter = false
): ParsedPumpVoice | null {
  const fuelType = detectFuelType(normalized) || 'petrol';
  const pumpMatch =
    normalized.match(new RegExp(`${PUMP_WORD_KW}\\s*(\\d+)`)) ||
    normalized.match(
      new RegExp(
        `(?:petrol|diesel|power\\s*petrol|பெட்ரோல்|டீசல்|பவர்\\s*பெட்ரோல்|பவர்)\\s*(\\d+)\\s*(?:${PUMP_OPEN_KW}|${PUMP_CLOSE_KW})`
      )
    );
  const requestedNum = pumpMatch ? parseInt(pumpMatch[1], 10) : 1;

  const targetPump =
    state.pumps.find((p) => p.fuelType === fuelType && p.pumpNumber === requestedNum) ||
    state.pumps.find((p) => p.fuelType === fuelType) ||
    state.pumps[0];

  if (!targetPump) return null;

  // Strip the matched "pump <n>" prefix segment when looking for reverse "<num> opening"
  const withoutPumpIndex = pumpMatch
    ? normalized.replace(pumpMatch[0], ' ')
    : normalized;

  const openingMeter = extractMeterValue(withoutPumpIndex, normalized, PUMP_OPEN_KW);
  const closingMeter = extractMeterValue(withoutPumpIndex, normalized, PUMP_CLOSE_KW);
  const testingMentioned = /(?:testing|test|-5\s*l|டெஸ்டிங்)/.test(normalized);

  if (!openingMeter && !closingMeter && !testingMentioned && !allowPendingNoMeter) {
    return null;
  }

  return {
    kind: 'pump',
    pumpId: targetPump.id,
    fuelType: targetPump.fuelType,
    pumpNumber: targetPump.pumpNumber,
    openingMeter,
    closingMeter,
    testingDeduction: testingMentioned ? true : undefined,
  };
}

function parseDenominationCommand(normalized: string): ParsedDenominationVoice | null {
  const updates: Partial<Denominations> = {};
  const denomKeys: Record<number, keyof Denominations> = {
    500: 'n500',
    200: 'n200',
    100: 'n100',
    50: 'n50',
    20: 'n20',
    10: 'n10',
  };

  // Format A: "500 rupees 10 notes" / "500 நோட்டு 10"
  const forwardRegex =
    /(?:^|[\s,])(500|200|100|50|20|10)\s*(?:rupees?|rs|inr|ரூபாய்|ரூபா|ரூ|நோட்டு|note|notes)?\s*(?:×|x|into)?\s*(\d+)\s*(?:notes?|நோட்டு)?(?=$|[\s,])/g;
  let m: RegExpExecArray | null;
  while ((m = forwardRegex.exec(normalized)) !== null) {
    const note = parseInt(m[1], 10);
    const count = parseInt(m[2], 10);
    const key = denomKeys[note];
    if (key && Number.isFinite(count) && count >= 0) {
      updates[key] = String(count);
    }
  }

  // Format B: "10 notes of 500"
  const reverseRegex =
    /(\d+)\s*(?:notes?|நோட்டு)\s*(?:of)?\s*(500|200|100|50|20|10)\b/g;
  while ((m = reverseRegex.exec(normalized)) !== null) {
    const count = parseInt(m[1], 10);
    const note = parseInt(m[2], 10);
    const key = denomKeys[note];
    if (key && Number.isFinite(count) && count >= 0) {
      updates[key] = String(count);
    }
  }

  const coinsMatch = normalized.match(
    /(?:coins?|சில்லறை|நாணயம்)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:coins?|சில்லறை|நாணயம்)/
  );
  if (coinsMatch) {
    const val = coinsMatch[1] || coinsMatch[2];
    if (val) updates.coins = val;
  }

  if (Object.keys(updates).length === 0) return null;
  return { kind: 'denomination', updates };
}

function parsePaytmCommand(normalized: string): ParsedPaytmVoice | null {
  const nightMatch = normalized.match(
    /(?:night|நைட்|இரவு)\s*(?:paytm|பேடிஎம்)?\s*(\d+(?:\.\d+)?)/
  );
  const yesterdayMatch = normalized.match(
    /(?:yesterday|எஸ்டர்டே|நேற்று|நேற்றைய)\s*(?:paytm|பேடிஎம்)?\s*(\d+(?:\.\d+)?)/
  );
  const extraMatch = normalized.match(
    /(?:extra|add|எக்ஸ்ட்ரா|கூடுதல்)\s*(?:paytm|பேடிஎம்)?\s*(\d+(?:\.\d+)?)/
  );

  if (nightMatch || yesterdayMatch || extraMatch) {
    return {
      kind: 'paytm',
      nightPaytm: nightMatch?.[1],
      yesterdayPaytm: yesterdayMatch?.[1],
      extraPaytm: extraMatch?.[1],
    };
  }

  // Single number when explicitly on Paytm tab
  const nums = extractNumbers(normalized);
  if (nums.length > 0) {
    return { kind: 'paytm', nightPaytm: String(nums[0]) };
  }
  return null;
}

function parseOilOrDutyOilCommand(
  normalized: string,
  state: AppState
): ParsedOilVoice | ParsedDutyOilVoice | null {
  const explicitDutyOil = new RegExp(DUTY_OIL_KW).test(normalized);
  const hasMeterCue = new RegExp(`${PUMP_OPEN_KW}|${PUMP_CLOSE_KW}|loose|லூஸ்`).test(
    normalized
  );

  if (explicitDutyOil || hasMeterCue) {
    const cleaned = normalized.replace(new RegExp(DUTY_OIL_KW, 'g'), ' ');
    const openingReading = extractMeterValue(cleaned, cleaned, PUMP_OPEN_KW);
    const closingReading = extractMeterValue(cleaned, cleaned, PUMP_CLOSE_KW);
    const priceMatch = cleaned.match(
      /(?:price|rate|விலை|ரேட்)\s*(\d+(?:\.\d+)?)/
    );

    if (explicitDutyOil) {
      return {
        kind: 'dutyOil',
        openingReading,
        closingReading,
        pricePerLitre: priceMatch?.[1],
      };
    }

    if (openingReading || closingReading || priceMatch) {
      return {
        kind: 'dutyOil',
        openingReading,
        closingReading,
        pricePerLitre: priceMatch?.[1],
      };
    }
  }

  const matchedOil = matchOilName(normalized, state.savedOilNames);
  const defaultOil = matchedOil || state.savedOilNames[0] || '4T Oil';
  // Strip oil name digits like "4T" or "2T" before extracting bottles & amount
  const cleanedForNumbers = normalized
    .replace(/\b[24]\s*t\b/g, ' ')
    .replace(/[24]டி/g, ' ');
  const nums = extractNumbers(cleanedForNumbers);
  if (nums.length === 0) return null;

  const bottles = nums[0] > 0 ? round2(nums[0]) : 1;
  const secondNum = nums[1] ?? 0;
  const isPerBottleCue = /(?:each|per\s*bottle|price|rate|விலை|ரேட்|@)/.test(normalized);

  let pricePerBottle = 0;
  let totalAmount = 0;
  if (secondNum > 0) {
    if (isPerBottleCue) {
      pricePerBottle = round2(secondNum);
      totalAmount = round2(bottles * pricePerBottle);
    } else {
      totalAmount = round2(secondNum);
      pricePerBottle = bottles > 0 ? round2(totalAmount / bottles) : 0;
    }
  }

  return {
    kind: 'oil',
    oilName: defaultOil,
    bottles,
    pricePerBottle,
    totalAmount,
  };
}

function parseWaterCommand(normalized: string): ParsedWaterVoice | null {
  const nums = extractNumbers(normalized);
  if (nums.length === 0) return null;

  const bottles = nums[0] > 0 ? round2(nums[0]) : 1;
  const secondNum = nums[1] ?? 0;
  const isPerBottleCue = /(?:each|per\s*bottle|price|rate|விலை|ரேட்|@)/.test(normalized);

  let pricePerBottle = 0;
  let totalAmount = 0;
  if (secondNum > 0) {
    if (isPerBottleCue) {
      pricePerBottle = round2(secondNum);
      totalAmount = round2(bottles * pricePerBottle);
    } else {
      totalAmount = round2(secondNum);
      pricePerBottle = bottles > 0 ? round2(totalAmount / bottles) : 0;
    }
  }

  return {
    kind: 'water',
    bottles,
    pricePerBottle,
    totalAmount,
  };
}

export function parseVoiceCommand(
  rawTranscript: string,
  state: AppState,
  preferredContext: VoicePreferredContext = 'auto'
): ParsedVoiceCommand | null {
  const normalized = normalizeTranscript(rawTranscript);
  if (!normalized) return null;

  // --- Global Signal Detection across all 9 modules ---
  // 1. Dedicated Duty Oil Routing (checked before Pump Reading so "டியூட்டி ஆயில் ஓப்பனிங்" never routes to Petrol Pump)
  if (new RegExp(DUTY_OIL_KW).test(normalized)) {
    const dutyOil = parseOilOrDutyOilCommand(normalized, state);
    if (dutyOil) return dutyOil;
  }

  // 2. STRICT Pump Reading Priority Routing ("பம்ப்", "pump", "ஓப்பனிங்", "opening", "குளோசிங்", "closing")
  // Checked BEFORE Accounts & all fallbacks so meter commands never fall back into Accounts
  const matchedLorry = matchLorry(normalized, state.savedLorries);
  const hasAccountKeyword = ACCOUNT_KEYWORDS.some((kw) => normalized.includes(kw));
  const hasOpenOrCloseCue = new RegExp(
    `${PUMP_OPEN_KW}|${PUMP_CLOSE_KW}|டெஸ்டிங்|testing`
  ).test(normalized);
  const hasPumpWord = new RegExp(PUMP_WORD_KW).test(normalized);

  const matchedFuel = detectFuelType(normalized);
  const isOilTabMeterCommand =
    preferredContext === 'oil' && !hasPumpWord && !matchedFuel;

  if (
    !isOilTabMeterCommand &&
    (hasOpenOrCloseCue || (hasPumpWord && !hasAccountKeyword && !matchedLorry))
  ) {
    const pump = parsePumpCommand(normalized, state, true);
    if (pump) return pump;
  }

  if (preferredContext === 'home' && !new RegExp(DUTY_OIL_KW).test(normalized)) {
    const pump = parsePumpCommand(normalized, state, true);
    if (pump) return pump;
  }

  // --- Context-Locked Routing for single-section buttons ---
  if (preferredContext === 'denomination') {
    const denom = parseDenominationCommand(normalized);
    if (denom) return denom;
  }

  if (preferredContext === 'paytm') {
    const paytm = parsePaytmCommand(normalized);
    if (paytm) return paytm;
  }

  if (preferredContext === 'water') {
    const water = parseWaterCommand(normalized);
    if (water) return water;
  }

  if (preferredContext === 'oil') {
    const oil = parseOilOrDutyOilCommand(normalized, state);
    if (oil) return oil;
  }

  // 3. Denomination (note counts / coins / பணம்)
  if (/(?:notes?|நோட்டு|coins?|சில்லறை|நாணயம்|பணம்)/.test(normalized)) {
    const denom = parseDenominationCommand(normalized);
    if (denom) return denom;
  }

  // 4. Paytm
  if (PAYTM_KEYWORDS.some((kw) => normalized.includes(kw))) {
    const paytm = parsePaytmCommand(normalized);
    if (paytm) return paytm;
  }

  // 5. Oil Bottle Sales
  const matchedOilName = matchOilName(normalized, state.savedOilNames);
  if (matchedOilName || /(?:oil|ஆயில்)/.test(normalized)) {
    const oil = parseOilOrDutyOilCommand(normalized, state);
    if (oil) return oil;
  }

  // 5. Distilled Water
  if (WATER_KEYWORDS.some((kw) => normalized.includes(kw))) {
    const water = parseWaterCommand(normalized);
    if (water) return water;
  }

  const numbers = extractNumbers(normalized);
  const primaryNumber = numbers[0] ?? 0;

  const pumpMatch = normalized.match(/(?:pump|பம்ப்)\s*(\d+)/);
  const explicitPumpNum = pumpMatch ? parseInt(pumpMatch[1], 10) : undefined;
  const nonPumpNumbers = pumpMatch
    ? numbers.filter((n) => n !== explicitPumpNum)
    : numbers;
  const valueNum = nonPumpNumbers[0] ?? primaryNumber;

  // 6. Account Credit (STRICT GUARD: only when explicit Account keyword or saved Account name is spoken, or launched from Accounts Speak)
  if (
    hasAccountKeyword ||
    matchedLorry ||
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
      const amount = litres > 0 && pricePerLitre > 0 ? round2(litres * pricePerLitre) : 0;

      return {
        kind: 'account',
        lorryId: targetLorry.id,
        lorryName: targetLorry.name,
        fuelType,
        pumpLabel,
        litres,
        pricePerLitre,
        amount,
        vehicleNumber: '',
      };
    }
  }

  // 7. Duty Payment
  const matchedRecipient = matchRecipient(normalized, state.savedRecipients);
  const hasUpiWord = /(?:gpay|g pay|upi|ஜிபே|யுபிஐ|duty|டியூட்டி|ட்யூட்டி)/.test(
    normalized
  );
  if (matchedRecipient || hasUpiWord || preferredContext === 'dutyPayment') {
    const targetRecipient = matchedRecipient || state.savedRecipients[0];
    if (targetRecipient && valueNum > 0) {
      return {
        kind: 'dutyPayment',
        recipientId: targetRecipient.id,
        recipientName: targetRecipient.name,
        amount: round2(valueNum),
      };
    }
  }

  // 8. Outstanding
  if (
    OUTSTANDING_KEYWORDS.some((kw) => normalized.includes(kw)) ||
    preferredContext === 'outstanding'
  ) {
    if (valueNum > 0) {
      return {
        kind: 'outstanding',
        amount: round2(valueNum),
      };
    }
  }

  // 9. Expense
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
