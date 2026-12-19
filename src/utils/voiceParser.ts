import type {
  ActiveTab,
  AppState,
  Denominations,
  FuelType,
} from '../types/fuelHub';
import { round2, toNum } from './calculations';
import {
  scorePhoneticCandidate,
  type PhoneticCandidate,
} from './phoneticMatch';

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

export interface ParsedUnrecognizedVoice {
  kind: 'unrecognized';
  spokenName: string;
}

export type VoiceActionType =
  | 'shareWhatsApp'
  | 'copySummary'
  | 'savePhoto'
  | 'savePdf'
  | 'editShift'
  | 'completeShift';

export interface ParsedActionVoice {
  kind: 'action';
  action: VoiceActionType;
  label: string;
}

export type VoiceNavTarget =
  | { kind: 'tab'; tab: ActiveTab; label: string }
  | { kind: 'calculator'; label: string }
  | { kind: 'history'; label: string };

export interface ParsedNavigateVoice {
  kind: 'navigate';
  target: VoiceNavTarget;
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
  | ParsedDenominationVoice
  | ParsedActionVoice
  | ParsedNavigateVoice
  | ParsedUnrecognizedVoice;

/**
 * Generic Tamil semantic translations for built-in system UI labels (NOT customer names).
 * All saved customer/lorry/recipient/oil names match dynamically via phonetic transliteration.
 */
const GENERIC_CATEGORY_SYNONYMS: Record<string, string[]> = {
  'tea / food': [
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
  maintenance: ['repair', 'service', 'பராமரிப்பு', 'பழுது', 'சர்வீஸ்'],
  transport: ['auto', 'bus', 'fare', 'போக்குவரத்து', 'ஆட்டோ', 'பஸ்'],
  cleaning: ['clean', 'சுத்தம்', 'துப்புரவு'],
  'owner gpay': ['முதலாளி'],
  'manager upi': ['மேலாளர்'],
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

const DUTY_KEYWORDS = [
  'டியூட்டி',
  'ட்யூட்டி',
  'duty payment',
  'duty',
];

const WATER_KEYWORDS = [
  'distilled water',
  'water',
  'வாட்டர்',
  'தண்ணீர்',
  'டிஸ்டில்ட் வாட்டர்',
];

const PAYTM_KEYWORDS = [
  'paytm',
  'பேடிஎம்',
  'night paytm',
  'yesterday paytm',
  'extra paytm',
];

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

const MIN_PHONETIC_CONFIDENCE = 0.72;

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
  normalized = normalized.replace(
    /(\d+)\s*(?:புள்ளி|பாயிண்ட்|பாயின்ட்|point|dot)\s*(\d(?:\s+\d\b)*|\d+)/gi,
    (_, whole: string, frac: string) => `${whole}.${frac.replace(/\s+/g, '')}`
  );

  return normalized.replace(/\s+/g, ' ').trim();
}

function extractNumbers(normalized: string): number[] {
  const matches = normalized.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches
    .map((m) => parseFloat(m))
    .filter((n) => Number.isFinite(n) && n > 0);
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

  const nums = extractNumbers(normalized);
  if (nums.length > 0) {
    return { kind: 'paytm', nightPaytm: String(nums[0]) };
  }
  return null;
}

function parseDutyOilCommand(normalized: string): ParsedDutyOilVoice {
  const cleaned = normalized.replace(new RegExp(DUTY_OIL_KW, 'g'), ' ');
  const openingReading = extractMeterValue(cleaned, cleaned, PUMP_OPEN_KW);
  const closingReading = extractMeterValue(cleaned, cleaned, PUMP_CLOSE_KW);
  const priceMatch = cleaned.match(/(?:price|rate|விலை|ரேட்)\s*(\d+(?:\.\d+)?)/);

  return {
    kind: 'dutyOil',
    openingReading,
    closingReading,
    pricePerLitre: priceMatch?.[1],
  };
}

function buildOilSaleResult(oilName: string, normalized: string): ParsedOilVoice {
  // Strip any leading digits belonging to the oil name (e.g. "4T", "4டி", "2T", "2டி")
  const cleanedForNumbers = normalized
    .replace(/\b[24]\s*t\b/g, ' ')
    .replace(/[24]\s*டி/g, ' ');
  const nums = extractNumbers(cleanedForNumbers);

  const bottles = nums[0] > 0 ? round2(nums[0]) : 0;
  const secondNum = nums[1] ?? 0;
  const isPerBottleCue = /(?:each|per\s*bottle|price|rate|விலை|ரேட்|@)/.test(
    normalized
  );

  let pricePerBottle = 0;
  let totalAmount = 0;
  if (secondNum > 0) {
    if (isPerBottleCue) {
      pricePerBottle = round2(secondNum);
      totalAmount = round2((bottles || 1) * pricePerBottle);
    } else {
      totalAmount = round2(secondNum);
      pricePerBottle = bottles > 0 ? round2(totalAmount / bottles) : 0;
    }
  }

  return {
    kind: 'oil',
    oilName,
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
  const isPerBottleCue = /(?:each|per\s*bottle|price|rate|விலை|ரேட்|@)/.test(
    normalized
  );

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

function stripStandaloneTokens(text: string, tokens: string[]): string {
  let result = text;
  for (const tok of tokens) {
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isAscii = /^[a-z0-9\s]+$/i.test(tok);
    const pattern = isAscii
      ? new RegExp(`\\b${escaped}\\b`, 'gi')
      : new RegExp(`(?:^|\\s)${escaped}(?=\\s|$)`, 'g');
    result = result.replace(pattern, ' ');
  }
  return result;
}

/**
 * Strips numbers, currency/unit fillers, fuel words, and optional section prefixes
 * to isolate the spoken entity name for cross-module phonetic matching.
 */
function extractSpokenQueryPhrase(normalized: string): {
  fullPhrase: string;
  strippedPrefixPhrase: string;
} {
  let cleaned = normalized
    .replace(/(?:^|\s)\d+(?:\.\d+)?(?=\s|$)/g, ' ')
    .replace(
      /\b(?:litres?|liters?|ltrs?|rupees?|rs|inr|bottles?|pieces?|pcs|per|each|rate|price)\b/gi,
      ' '
    )
    .replace(
      /(?:^|\s)(?:லிட்டர்|லிட்டர்கள்|ரூபாய்|ரூபா|ரூ|பாட்டில்|பாட்டில்கள்|பீஸ்|விலை|ரேட்)(?=\s|$)/g,
      ' '
    )
    .replace(/@/g, ' ');

  // Strip standalone fuel words cleanly
  for (const fk of FUEL_KEYWORDS) {
    cleaned = stripStandaloneTokens(cleaned, fk.tokens);
  }

  const fullPhrase = cleaned.replace(/\s+/g, ' ').trim();

  const stripped = stripStandaloneTokens(fullPhrase, [
    ...ACCOUNT_KEYWORDS,
    ...EXPENSE_KEYWORDS,
    ...DUTY_KEYWORDS,
  ])
    .replace(/\s+/g, ' ')
    .trim();

  return {
    fullPhrase,
    strippedPrefixPhrase: stripped || fullPhrase,
  };
}

type NamedModuleKind = 'account' | 'dutyPayment' | 'oil' | 'expense';

interface CrossModuleTarget {
  module: NamedModuleKind;
  id: string;
  name: string;
}

function parseVoiceActionCommand(rawLower: string): ParsedActionVoice | null {
  if (
    /(?:ஷேர்\s*வாட்ஸ்அப்|வாட்ஸ்அப்|வாட்சப்|வாட்ஸப்|share\s*whatsapp|\bwhatsapp\b)/i.test(
      rawLower
    )
  ) {
    return { kind: 'action', action: 'shareWhatsApp', label: 'WhatsApp' };
  }

  if (
    /(?:சேவ்\s*போட்டோ|போட்டோ\s*சேவ்|ஹெச்டி\s*போட்டோ|போட்டோ|save\s*photo|\bphoto\b)/i.test(
      rawLower
    )
  ) {
    return { kind: 'action', action: 'savePhoto', label: 'Save Photo (HD)' };
  }

  if (
    /(?:சேவ்\s*பிடிஎஃப்|சேவ்\s*பிடிஎப்|பிடிஎஃப்|பிடிஎப்|பி\s*டி\s*எப்|பி\s*டி\s*எஃப்|save\s*pdf|\bpdf\b)/i.test(
      rawLower
    )
  ) {
    return { kind: 'action', action: 'savePdf', label: 'Save PDF' };
  }

  if (
    /(?:காப்பி\s*பண்ணு|காப்பி|கப்பி|copy\s*summary|\bcopy\b)/i.test(rawLower)
  ) {
    return { kind: 'action', action: 'copySummary', label: 'Copy Summary' };
  }

  if (
    /(?:கம்ப்ளீட்\s*ஷிப்ட்|ஷிப்ட்\s*முடி|complete\s*shift)/i.test(rawLower)
  ) {
    return { kind: 'action', action: 'completeShift', label: 'Complete Shift' };
  }

  // Only match Edit/Change when there are no numbers (so data entries aren't interrupted)
  if (
    !/\d/.test(rawLower) &&
    /(?:^|\s)(?:எடிட்|மாற்று)(?=\s|$)|\bedit\b/i.test(rawLower)
  ) {
    return { kind: 'action', action: 'editShift', label: 'Edit Shift' };
  }

  return null;
}

function parseVoiceNavigationCommand(normalized: string): ParsedNavigateVoice | null {
  // Navigation triggers ONLY when there are no numbers or meter keywords
  if (/\d/.test(normalized)) return null;

  if (/(?:கால்குலேட்டர்|\bcalculator\b|\bcalc\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'calculator', label: 'Calculator' },
    };
  }

  if (/(?:ஷிப்ட்\s*ஹிஸ்டரி|ஹிஸ்டரி|shift\s*history|\bhistory\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'history', label: 'Shift History' },
    };
  }

  if (/(?:செட்டில்மென்ட்|செட்டில்|கணக்கு\s*முடி|settlement|\bsettle\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'settle', label: 'Settle' },
    };
  }

  if (/(?:ஹோம்|பம்ப்\s*ரீடிங்|pump\s*reading|\bhome\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'home', label: 'Home (Pump Reading)' },
    };
  }

  if (/(?:டியூட்டி\s*பேமெண்ட்|ட்யூட்டி\s*பேமெண்ட்|duty\s*payment)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'dutyPayment', label: 'Duty Payment' },
    };
  }

  if (/(?:எரிபொருள்\s*விலை|fuel\s*price)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'fuelPrice', label: 'Fuel Price' },
    };
  }

  if (/(?:செட்டிங்ஸ்|\bsettings\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'settings', label: 'Settings' },
    };
  }

  if (/(?:டெமோ|\bdemo\b)/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'demo', label: 'Demo / Guide' },
    };
  }

  if (/(?:^|\s)(?:அக்கவுண்ட்|அக்கவுண்ட்ஸ்|அக்கௌன்ட்)(?=\s|$)|\baccounts?\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'accounts', label: 'Accounts' },
    };
  }

  if (/(?:^|\s)ஆயில்(?=\s|$)|\boil\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'oil', label: 'Oil & Duty Oil' },
    };
  }

  if (/(?:^|\s)பேடிஎம்(?=\s|$)|\bpaytm\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'paytm', label: 'Paytm' },
    };
  }

  if (/(?:^|\s)(?:செலவு|செலவுகள்)(?=\s|$)|\bexpenses?\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'expenses', label: 'Expenses' },
    };
  }

  if (/(?:^|\s)(?:பணம்|டினாமினேஷன்)(?=\s|$)|\bdenomination\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'denomination', label: 'Denomination' },
    };
  }

  if (/(?:^|\s)வாட்டர்(?=\s|$)|\bwater\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'water', label: 'Distilled Water' },
    };
  }

  if (/(?:^|\s)அவுட்ஸ்டாண்டிங்(?=\s|$)|\boutstanding\b/i.test(normalized)) {
    return {
      kind: 'navigate',
      target: { kind: 'tab', tab: 'outstanding', label: 'Outstanding' },
    };
  }

  return null;
}

export function parseVoiceCommand(
  rawTranscript: string,
  state: AppState,
  preferredContext: VoicePreferredContext = 'auto'
): ParsedVoiceCommand | null {
  const rawLower = rawTranscript.toLowerCase().trim();
  if (!rawLower) return null;

  // --- PRIORITY 0: Immediate Shift Actions & Sharing ("WhatsApp", "Copy", "Save Photo", "Save PDF", "Edit", "Complete Shift") ---
  const actionCmd = parseVoiceActionCommand(rawLower);
  if (actionCmd) return actionCmd;

  const normalized = normalizeTranscript(rawTranscript);
  if (!normalized) return null;

  // --- PRIORITY 1: Dedicated Duty Oil ("டியூட்டி ஆயில்" / "duty oil") ---
  if (new RegExp(DUTY_OIL_KW).test(normalized)) {
    return parseDutyOilCommand(normalized);
  }

  const hasOpenOrCloseCue = new RegExp(
    `${PUMP_OPEN_KW}|${PUMP_CLOSE_KW}|டெஸ்டிங்|testing`
  ).test(normalized);
  const hasPumpWord = new RegExp(PUMP_WORD_KW).test(normalized);
  const matchedFuel = detectFuelType(normalized);
  const hasAccountPrefix = ACCOUNT_KEYWORDS.some((kw) => normalized.includes(kw));

  const isOilTabMeterCommand =
    preferredContext === 'oil' && !hasPumpWord && !matchedFuel;

  // --- PRIORITY 2: Pump Reading ("பம்ப்", "pump", "ஓப்பனிங்", "குளோசிங்") ---
  if (
    (!isOilTabMeterCommand &&
      (hasOpenOrCloseCue || (hasPumpWord && !hasAccountPrefix))) ||
    preferredContext === 'home'
  ) {
    const pump = parsePumpCommand(normalized, state, true);
    if (pump) return pump;
  }

  // --- PRIORITY 2.5: Voice Navigation (only when NO numbers, NO meter cues, and pure screen command) ---
  if (!hasOpenOrCloseCue && !hasPumpWord) {
    const navCmd = parseVoiceNavigationCommand(normalized);
    if (navCmd) return navCmd;
  }

  // --- PRIORITY 3: Dedicated Utility Modules (Denomination, Paytm, Water, Outstanding) ---
  if (
    preferredContext === 'denomination' ||
    /(?:notes?|நோட்டு|coins?|சில்லறை|நாணயம்|பணம்)/.test(normalized)
  ) {
    const denom = parseDenominationCommand(normalized);
    if (denom) return denom;
  }

  if (
    preferredContext === 'paytm' ||
    PAYTM_KEYWORDS.some((kw) => normalized.includes(kw))
  ) {
    const paytm = parsePaytmCommand(normalized);
    if (paytm) return paytm;
  }

  if (
    preferredContext === 'water' ||
    WATER_KEYWORDS.some((kw) => normalized.includes(kw))
  ) {
    const water = parseWaterCommand(normalized);
    if (water) return water;
  }

  if (
    preferredContext === 'outstanding' ||
    OUTSTANDING_KEYWORDS.some((kw) => normalized.includes(kw))
  ) {
    const nums = extractNumbers(normalized);
    if (nums[0] && nums[0] > 0) {
      return { kind: 'outstanding', amount: round2(nums[0]) };
    }
  }

  if (preferredContext === 'oil' && hasOpenOrCloseCue) {
    return parseDutyOilCommand(normalized);
  }

  // --- PRIORITY 4: Zero-Prefix Simultaneous Phonetic Search Across ALL Saved Lists ---
  const candidates: PhoneticCandidate<CrossModuleTarget>[] = [];

  for (const lorry of state.savedLorries) {
    candidates.push({
      item: { module: 'account', id: lorry.id, name: lorry.name },
      name: lorry.name,
    });
  }

  for (const rcpt of state.savedRecipients) {
    candidates.push({
      item: { module: 'dutyPayment', id: rcpt.id, name: rcpt.name },
      name: rcpt.name,
      extraSynonyms: GENERIC_CATEGORY_SYNONYMS[rcpt.name.trim().toLowerCase()],
    });
  }

  for (const oilName of state.savedOilNames) {
    candidates.push({
      item: { module: 'oil', id: oilName, name: oilName },
      name: oilName,
      extraSynonyms: GENERIC_CATEGORY_SYNONYMS[oilName.trim().toLowerCase()],
    });
  }

  for (const cat of state.savedExpenseCategories) {
    candidates.push({
      item: { module: 'expense', id: cat, name: cat },
      name: cat,
      extraSynonyms: GENERIC_CATEGORY_SYNONYMS[cat.trim().toLowerCase()],
    });
  }

  const { fullPhrase, strippedPrefixPhrase } = extractSpokenQueryPhrase(normalized);
  const numbers = extractNumbers(normalized);
  const valueNum = numbers[0] ?? 0;

  const hasLitreWord = /(?:litres?|liters?|ltrs?|லிட்டர்|\d+\s*l\b)/i.test(
    normalized
  );
  const hasExpensePrefix = EXPENSE_KEYWORDS.some((kw) => normalized.includes(kw));
  const hasDutyPrefix = DUTY_KEYWORDS.some((kw) => normalized.includes(kw));
  const hasOilPrefix = /(?:ஆயில்|oil|பாட்டில்|bottle)/.test(normalized);

  let bestWinner: { target: CrossModuleTarget; score: number } | null = null;

  if (fullPhrase.length >= 2) {
    for (const cand of candidates) {
      const scoreFull = scorePhoneticCandidate(fullPhrase, cand);
      const scoreStripped =
        strippedPrefixPhrase !== fullPhrase
          ? scorePhoneticCandidate(strippedPrefixPhrase, cand)
          : 0;
      const baseScore = Math.max(scoreFull, scoreStripped);

      if (baseScore < MIN_PHONETIC_CONFIDENCE) continue;

      // Apply subtle tie-breaker bias when caller spoke explicit prefix/context cues
      let boostedScore = baseScore;
      if (cand.item.module === 'account' && (hasAccountPrefix || hasLitreWord || preferredContext === 'accounts')) {
        boostedScore += 0.06;
      } else if (cand.item.module === 'dutyPayment' && (hasDutyPrefix || preferredContext === 'dutyPayment')) {
        boostedScore += 0.06;
      } else if (cand.item.module === 'oil' && (hasOilPrefix || preferredContext === 'oil')) {
        boostedScore += 0.06;
      } else if (cand.item.module === 'expense' && (hasExpensePrefix || preferredContext === 'expenses')) {
        boostedScore += 0.06;
      }

      if (!bestWinner || boostedScore > bestWinner.score) {
        bestWinner = { target: cand.item, score: boostedScore };
      }
    }
  }

  if (bestWinner) {
    const { target } = bestWinner;

    if (target.module === 'account') {
      const fuelType: FuelType = matchedFuel || 'diesel';
      const pumpMatch = normalized.match(new RegExp(`${PUMP_WORD_KW}\\s*(\\d+)`));
      const explicitPumpNum = pumpMatch ? parseInt(pumpMatch[1], 10) : undefined;
      const { pumpLabel, pricePerLitre } = resolvePumpAndPrice(
        state,
        fuelType,
        explicitPumpNum
      );
      const nonPumpNumbers = pumpMatch
        ? numbers.filter((n) => n !== explicitPumpNum)
        : numbers;
      const spokenQty = nonPumpNumbers[0] ?? valueNum;

      const isExplicitRupees =
        /(?:rupees?|rs|inr|ரூபாய்|ரூபா|ரூ)\b/i.test(normalized) && !hasLitreWord;
      let litres = spokenQty > 0 ? round2(spokenQty) : 0;
      let amount =
        litres > 0 && pricePerLitre > 0 ? round2(litres * pricePerLitre) : 0;

      if (isExplicitRupees && spokenQty > 0) {
        amount = round2(spokenQty);
        litres = pricePerLitre > 0 ? round2(amount / pricePerLitre) : 0;
      }

      return {
        kind: 'account',
        lorryId: target.id,
        lorryName: target.name,
        fuelType,
        pumpLabel,
        litres,
        pricePerLitre,
        amount,
        vehicleNumber: '',
      };
    }

    if (target.module === 'dutyPayment') {
      return {
        kind: 'dutyPayment',
        recipientId: target.id,
        recipientName: target.name,
        amount: round2(valueNum),
      };
    }

    if (target.module === 'oil') {
      return buildOilSaleResult(target.name, normalized);
    }

    if (target.module === 'expense') {
      return {
        kind: 'expense',
        category: target.name,
        amount: round2(valueNum),
      };
    }
  }

  // --- STRICT SAFETY GUARD & EXPLICIT-ONLY FALLBACKS ---
  // Allow numeric-only fallback ONLY when user explicitly said "செலவு <amount>" with no unknown name,
  // or launched Speak directly inside Expenses card without any unrecognized name.
  if (
    hasExpensePrefix &&
    strippedPrefixPhrase === '' &&
    valueNum > 0 &&
    state.savedExpenseCategories.length > 0
  ) {
    return {
      kind: 'expense',
      category: state.savedExpenseCategories[0],
      amount: round2(valueNum),
    };
  }

  if (preferredContext === 'expenses' && fullPhrase === '' && valueNum > 0) {
    return {
      kind: 'expense',
      category: state.savedExpenseCategories[0] || 'Tea / Food',
      amount: round2(valueNum),
    };
  }

  // Never dump an unrecognized spoken name into the first account/recipient/category
  return {
    kind: 'unrecognized',
    spokenName: strippedPrefixPhrase || fullPhrase || normalized,
  };
}
