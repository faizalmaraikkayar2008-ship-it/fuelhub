/**
 * Shared Tamil-to-English Phonetic Transliteration & Fuzzy Similarity Engine.
 * Works dynamically against any user-configured account, recipient, oil, or category names
 * with zero hardcoded example customer/lorry names.
 */

const TAMIL_INDEPENDENT_VOWELS: Record<string, string> = {
  அ: 'a',
  ஆ: 'a',
  இ: 'i',
  ஈ: 'i',
  உ: 'u',
  ஊ: 'u',
  எ: 'e',
  ஏ: 'e',
  ஐ: 'ai',
  ஒ: 'o',
  ஓ: 'o',
  ஔ: 'au',
};

const TAMIL_CONSONANTS: Record<string, string> = {
  க: 'k',
  ங: 'n',
  ச: 's',
  ஜ: 'j',
  ஞ: 'n',
  ட: 't',
  ண: 'n',
  த: 't',
  ந: 'n',
  ன: 'n',
  ப: 'p',
  ம: 'm',
  ய: 'y',
  ர: 'r',
  ற: 'r',
  ல: 'l',
  ள: 'l',
  ழ: 'l',
  வ: 'v',
  ஷ: 's',
  ஸ: 's',
  ஹ: 'h',
};

const TAMIL_VOWEL_SIGNS: Record<string, string> = {
  '\u0BBE': 'a', // ா
  '\u0BBF': 'i', // ி
  '\u0BC0': 'i', // ீ
  '\u0BC1': 'u', // ு
  '\u0BC2': 'u', // ூ
  '\u0BC6': 'e', // ெ
  '\u0BC7': 'e', // ே
  '\u0BC8': 'ai', // ை
  '\u0BCA': 'o', // ொ
  '\u0BCB': 'o', // ோ
  '\u0BCC': 'au', // ௌ
};

const TAMIL_PULLI = '\u0BCD'; // ்

const ASCII_LETTER_NAMES: Record<string, string> = {
  a: 'e',
  b: 'bi',
  c: 'si',
  d: 'ti',
  e: 'i',
  f: 'ep',
  g: 'ji',
  h: 'ets',
  i: 'ai',
  j: 'je',
  k: 'ke',
  l: 'el',
  m: 'em',
  n: 'en',
  o: 'o',
  p: 'pi',
  q: 'kyu',
  r: 'ar',
  s: 'es',
  t: 'ti',
  u: 'yu',
  v: 'vi',
  w: 'tplyu',
  x: 'eks',
  y: 'vai',
  z: 'set',
};

/**
 * Transliterates Tamil Unicode text into phonetic Latin while passing through Latin/digits.
 */
export function tamilToPhoneticLatin(input: string): string {
  // Pre-handle special Tamil compound clusters before character walk
  const pre = input
    .toLowerCase()
    .replace(/க்ஷ/g, 'ks')
    .replace(/ஃப/g, 'p')
    .replace(/ஃஜ/g, 's')
    .replace(/ற்ற/g, 'tr')
    .replace(/ன்ற/g, 'ntr');

  let out = '';
  const chars = Array.from(pre);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    if (TAMIL_INDEPENDENT_VOWELS[ch]) {
      out += TAMIL_INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (TAMIL_CONSONANTS[ch]) {
      const cons = TAMIL_CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === TAMIL_PULLI) {
        out += cons;
        i += 1;
      } else if (next && TAMIL_VOWEL_SIGNS[next]) {
        out += cons + TAMIL_VOWEL_SIGNS[next];
        i += 1;
      } else {
        // Inherent 'a' vowel in Tamil script
        out += cons + 'a';
      }
      continue;
    }

    if (TAMIL_VOWEL_SIGNS[ch]) {
      out += TAMIL_VOWEL_SIGNS[ch];
      continue;
    }

    if (ch === TAMIL_PULLI) {
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Reduces English or transliterated-Tamil text into a canonical phonetic form
 * where Tamil pronunciation ambiguities (f/p/b, t/d/th, s/sh/c/z, k/g/q, w/v) collapse identically.
 */
export function toPhoneticCanonical(raw: string): string {
  let s = tamilToPhoneticLatin(raw)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!s) return '';

  // Fold English spelling clusters into canonical phonetic sounds matching Tamil STT
  s = s
    .replace(/ph/g, 'p')
    .replace(/gh/g, 'k')
    .replace(/kh/g, 'k')
    .replace(/th/g, 't')
    .replace(/dh/g, 't')
    .replace(/bh/g, 'p')
    .replace(/ch/g, 's')
    .replace(/sh/g, 's')
    .replace(/zh/g, 'l')
    .replace(/ng/g, 'n')
    .replace(/c([eiy])/g, 's$1')
    .replace(/[ckqg]/g, 'k')
    .replace(/[bf]/g, 'p')
    .replace(/d/g, 't')
    .replace(/z/g, 's')
    .replace(/w/g, 'v')
    .replace(/x/g, 'ks')
    // Collapse common English/Tamil vowel equivalents
    .replace(/(?:ee|ea|ie)/g, 'i')
    .replace(/(?:oo|ou)/g, 'u')
    .replace(/(?:ay|ey|ei)/g, 'ai')
    .replace(/aa/g, 'a')
    .replace(/h/g, '')
    // Collapse duplicate adjacent letters (e.g., "ss" -> "s", "ll" -> "l")
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

/**
 * Extracts consonant-first skeleton (retaining digits and initial vowel) so slight
 * vowel differences between Tamil STT and English names still align accurately.
 */
function toConsonantSkeleton(canonical: string): string {
  return canonical
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (/^\d+$/.test(word)) return word;
      const first = word[0];
      const rest = word.slice(1).replace(/[aeiou]/g, '');
      return (first + rest).replace(/([a-z])\1+/g, '$1');
    })
    .filter(Boolean)
    .join('');
}

/**
 * Expands short ASCII initialisms (e.g., "ST" -> "es ti", "MD" -> "em ti", "GPay" -> "ji pe")
 * so spoken Tamil letter names match English abbreviations dynamically.
 */
function expandAcronymForms(raw: string): string[] {
  const words = raw
    .trim()
    .split(/[\s/\-_.,]+/)
    .filter(Boolean);
  if (words.length === 0) return [];

  const expandedTokens: string[] = [];
  let changed = false;

  for (const w of words) {
    // Pure short ASCII uppercase/consonant initialism like "ST", "MD", "UPI", "KPN"
    if (/^[A-Za-z]{2,4}$/.test(w) && (w === w.toUpperCase() || !/[aeiouy]/i.test(w))) {
      changed = true;
      expandedTokens.push(
        Array.from(w.toLowerCase())
          .map((ch) => ASCII_LETTER_NAMES[ch] || ch)
          .join('')
      );
    } else if (/^[A-Z][A-Z][a-z]+$/.test(w)) {
      // Mixed prefix initialism like "GPay" -> "G" ("ji") + "Pay" ("pay")
      changed = true;
      expandedTokens.push(
        (ASCII_LETTER_NAMES[w[0].toLowerCase()] || w[0].toLowerCase()) +
          w.slice(1).toLowerCase()
      );
    } else {
      expandedTokens.push(w);
    }
  }

  return changed ? [expandedTokens.join(' ')] : [];
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;

  for (let i = 1; i <= m; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }

  return dp[n];
}

function stringSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  const dist = levenshtein(a, b);
  let score = 1 - dist / maxLen;

  // Small prefix alignment bonus when initial consonant/digit matches
  if (a[0] === b[0] && score > 0.4) {
    score = Math.min(1, score + 0.05);
  }
  return Math.max(0, score);
}

function pairPhoneticScore(spokenCanonical: string, candCanonical: string): number {
  if (!spokenCanonical || !candCanonical) return 0;

  const spokenCompact = spokenCanonical.replace(/\s+/g, '');
  const candCompact = candCanonical.replace(/\s+/g, '');

  if (spokenCompact === candCompact) return 1;

  // Substring containment when at least 3 chars match meaningfully
  if (
    candCompact.length >= 3 &&
    spokenCompact.length >= 3 &&
    (spokenCompact === candCompact ||
      candCompact.startsWith(spokenCompact) ||
      spokenCompact.startsWith(candCompact))
  ) {
    const ratio =
      Math.min(spokenCompact.length, candCompact.length) /
      Math.max(spokenCompact.length, candCompact.length);
    if (ratio >= 0.7) {
      return 0.86 + 0.12 * ratio;
    }
  }

  const fullSim = stringSimilarity(spokenCompact, candCompact);
  const spokenSkel = toConsonantSkeleton(spokenCanonical);
  const candSkel = toConsonantSkeleton(candCanonical);
  const skelSim =
    spokenSkel.length >= 2 && candSkel.length >= 2
      ? stringSimilarity(spokenSkel, candSkel)
      : fullSim;

  // Guard against ultra-short noise false matches
  if (Math.min(spokenCompact.length, candCompact.length) <= 2) {
    return spokenCompact === candCompact ? 0.96 : 0;
  }

  return 0.65 * fullSim + 0.35 * skelSim;
}

export interface PhoneticCandidate<T> {
  item: T;
  name: string;
  extraSynonyms?: string[];
}

export interface PhoneticMatchResult<T> {
  item: T;
  name: string;
  score: number;
}

/**
 * Scores a spoken Tamil/English phrase against all candidates using phonetic transliteration,
 * acronym expansion, whole-phrase similarity, and multi-word best-window matching.
 */
export function scorePhoneticCandidate<T>(
  spokenPhrase: string,
  candidate: PhoneticCandidate<T>
): number {
  const rawSpoken = spokenPhrase.trim().toLowerCase();
  const rawCand = candidate.name.trim().toLowerCase();
  if (!rawSpoken || !rawCand) return 0;

  // Exact direct match
  if (rawSpoken === rawCand || rawSpoken.includes(rawCand)) {
    return 1;
  }

  const variants = [
    candidate.name,
    ...expandAcronymForms(candidate.name),
    ...(candidate.extraSynonyms || []),
  ];

  const spokenCanonical = toPhoneticCanonical(spokenPhrase);
  const spokenWords = spokenCanonical.split(' ').filter(Boolean);

  let bestScore = 0;

  for (const variant of variants) {
    const varLower = variant.trim().toLowerCase();
    if (!varLower) continue;
    if (rawSpoken === varLower || rawSpoken.includes(varLower)) {
      return 1;
    }

    const candCanonical = toPhoneticCanonical(variant);
    if (!candCanonical) continue;

    // 1. Whole spoken phrase vs candidate variant
    bestScore = Math.max(bestScore, pairPhoneticScore(spokenCanonical, candCanonical));

    // 2. Adjacent spoken n-grams vs full candidate variant (handles extra trailing words in speech)
    const candWords = candCanonical.split(' ').filter(Boolean);
    const maxWindow = Math.min(spokenWords.length, Math.max(candWords.length + 1, 3));
    for (let win = 1; win <= maxWindow; win++) {
      for (let i = 0; i <= spokenWords.length - win; i++) {
        const slice = spokenWords.slice(i, i + win).join(' ');
        const score = pairPhoneticScore(slice, candCanonical);
        if (score > bestScore) {
          bestScore = score;
        }
      }
    }

  // Allow single-word alphanumeric like "4t" (4T Oil) or words >= 3 chars
    if (candWords.length > 1) {
      for (const cWord of candWords) {
        if (cWord.length < 3 && !/\d/.test(cWord)) continue;
        for (const sWord of spokenWords) {
          if (sWord.length < 3 && !/\d/.test(sWord)) continue;
          const wordSim = pairPhoneticScore(sWord, cWord);
          if (wordSim >= 0.85) {
            const weighted = wordSim * 0.92;
            if (weighted > bestScore) {
              bestScore = weighted;
            }
          }
        }
      }
    }
  }

  return bestScore;
}

export function findBestPhoneticMatch<T>(
  spokenPhrase: string,
  candidates: PhoneticCandidate<T>[],
  minConfidence = 0.72
): PhoneticMatchResult<T> | null {
  let best: PhoneticMatchResult<T> | null = null;

  for (const cand of candidates) {
    const score = scorePhoneticCandidate(spokenPhrase, cand);
    if (score >= minConfidence && (!best || score > best.score)) {
      best = {
        item: cand.item,
        name: cand.name,
        score,
      };
    }
  }

  return best;
}
