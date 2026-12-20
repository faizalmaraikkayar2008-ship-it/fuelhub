/**
 * Client-side Fuel Dispenser Meter OCR & Photo Compression Utility.
 * Scans multiple Camera/Gallery photos via a single shared tesseract.js worker,
 * identifies ONLY actual Fuel Dispenser Meter displays (Amount / Volume (L) / Density / Rate),
 * and strictly ignores non-meter photos (number plates, bill slips, tank nozzles).
 */

export const MAX_ENTRY_PHOTOS = 7;

export interface SingleMeterOcrAnalysis {
  isMeterPhoto: boolean;
  detectedLitres: string | null;
  detectedAmount: string | null;
  rawText: string;
}

export interface BatchPhotoScanResult {
  photoDataUrls: string[];
  detectedLitres: string | null;
  detectedAmount: string | null;
  meterPhotoIndex: number | null;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured image'));
    img.src = url;
  });
}

/**
 * Compresses image cleanly so 10+ vehicle entries × up to 7 photos fit safely inside localStorage.
 */
export async function compressMeterPhoto(
  file: File,
  maxDimension = 640,
  quality = 0.56
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Builds a sharper grayscale contrast-enhanced image straight from the original File for OCR accuracy.
 */
async function buildOcrEnhancedDataUrlFromFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    const maxOcrDim = 1280;
    const scale = Math.min(1, maxOcrDim / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const frame = ctx.getImageData(0, 0, targetW, targetH);
    const data = frame.data;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = Math.max(0, Math.min(255, (gray - 115) * 1.65 + 128));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(frame, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function normalizeOcrDigits(raw: string): string {
  // Strip Indian vehicle number plates (e.g., "TN 99 C 6918", "KL07AB1234") before scanning numbers
  const withoutPlates = raw.replace(
    /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/gi,
    ' '
  );

  return withoutPlates
    .replace(/,/g, '.')
    .replace(/(?<=\d)[Oo](?=\d|\.)|(?<=\.)[Oo](?=\d)/g, '0')
    .replace(/(?<=\d)[Il|](?=\d|\.)|(?<=\.)[Il|](?=\d)/g, '1')
    .replace(/(?<=\d)[Ss](?=\d|\.)|(?<=\.)[Ss](?=\d)/g, '5')
    .replace(/(?<=\d)B(?=\d|\.)|(?<=\.)B(?=\d)/g, '8')
    .replace(/\s*\.\s*/g, '.');
}

function isLikelyDensity(rawToken: string, num: number, explicitDensity: number | null): boolean {
  if (explicitDensity !== null && Math.abs(num - explicitDensity) < 0.25) {
    return true;
  }
  // Fuel density (Kg/m³) on Indian dispensers is ~700.0 to 900.0 with 1 decimal place (e.g., 817.7, 742.5)
  if (num >= 700 && num <= 900 && /^\d{3}\.\d$/.test(rawToken)) {
    return true;
  }
  return false;
}

/**
 * Strictly inspects OCR text for Fuel Dispenser Meter indicators (`Amount`, `Volume (L)`, `Density`, `Rate`)
 * and enforces mathematical cross-verification (`Litres × Price ≈ Amount`) BEFORE any fallback
 * so Rupee Amount (`12500.00`) or Density (`817.7`) can NEVER enter the LITRES field.
 */
export function analyzeDispenserMeterOcr(
  rawText: string,
  knownRate?: number
): SingleMeterOcrAnalysis {
  const normalized = normalizeOcrDigits(rawText);

  const hasMeterKeywords =
    /\b(?:AMOUNT|AMT|VOLUME|VOL|DENSITY|DEN|RATE|SALE|LITRES?|LTR|LTRS|PRICE|RS|INR)\b/i.test(
      normalized
    );

  // Extract formatted decimal values (Amount & Volume displays on fuel dispensers show decimals)
  const decimalTokens = normalized.match(/\d+\.\d{1,3}/g) || [];
  const decimalCandidates = decimalTokens
    .map((tok) => ({
      raw: tok,
      num: parseFloat(tok),
    }))
    .filter((c) => Number.isFinite(c.num) && c.num >= 0.2 && c.num <= 250000);

  // Also capture standalone integer amounts (e.g. if ".00" on "12500.00" was faint) for Sale ≈ L × Rate check
  const allNumberTokens = normalized.match(/\d+(?:\.\d{1,3})?/g) || [];
  const allNumbers = allNumberTokens
    .map((tok) => ({
      raw: tok,
      num: parseFloat(tok),
      hasDecimal: tok.includes('.'),
    }))
    .filter((c) => Number.isFinite(c.num) && c.num >= 0.2 && c.num <= 250000);

  // Reject non-meter photos (e.g., vehicle license plate, tank nozzle, scene without meter cues)
  if (decimalCandidates.length === 0 && !hasMeterKeywords) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  // Detect explicit Density label if present (e.g., "Density 817.7")
  const densityMatch = normalized.match(
    /(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i
  );
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;

  // Detect explicit Rate label if present (or use saved Fuel Price setting)
  const rateLabelMatch = normalized.match(
    /(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i
  );
  const effectiveRate =
    knownRate && knownRate > 10
      ? knownRate
      : rateLabelMatch
      ? parseFloat(rateLabelMatch[1])
      : undefined;

  // --- PRIORITY 1: Exact Mathematical Cross-Verification (`|(L × pricePerLitre) − A| <= 5`) ---
  // Guarantees e.g. 124.59 × 100.33 = 12500.11 ≈ 12500.00 locks L = 124.59 & A = 12500.00
  if (effectiveRate && effectiveRate > 10 && allNumbers.length >= 2) {
    let bestPair: { litres: number; amount: number; err: number } | null = null;

    for (const lCand of allNumbers) {
      if (!lCand.hasDecimal) continue; // Dispenser Volume (L) is always formatted with decimals (e.g., 124.59)
      if (Math.abs(lCand.num - effectiveRate) <= 0.5) continue; // Ignore Rate itself
      if (isLikelyDensity(lCand.raw, lCand.num, explicitDensity)) continue; // Ignore Density (e.g., 817.7)
      if (lCand.num > 2000) continue;

      const expectedAmt = lCand.num * effectiveRate;
      for (const aCand of allNumbers) {
        if (aCand === lCand) continue;
        if (aCand.num <= lCand.num) continue; // Amount is ALWAYS larger than Litres (since Price/L > ₹1)
        const err = Math.abs(expectedAmt - aCand.num);
        if (err <= 5) {
          if (!bestPair || err < bestPair.err) {
            bestPair = { litres: lCand.num, amount: aCand.num, err };
          }
        }
      }
    }

    if (bestPair) {
      return {
        isMeterPhoto: true,
        detectedLitres: bestPair.litres.toFixed(2),
        detectedAmount: bestPair.amount.toFixed(2),
        rawText,
      };
    }
  }

  // Filter out Density (700.0–900.0 1-decimal) and Rate (~effectiveRate) before fallbacks
  const cleanDecimals = decimalCandidates.filter((c) => {
    if (isLikelyDensity(c.raw, c.num, explicitDensity)) return false;
    if (effectiveRate && Math.abs(c.num - effectiveRate) <= 0.5) return false;
    return true;
  });

  if (!hasMeterKeywords && cleanDecimals.length < 2) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  // --- PRIORITY 2: Top-to-Bottom Main Dispenser Pair (Top = Amount, Second = smaller Volume L) ---
  // Look at any 2 clean decimals where top/large is Amount and smaller is Volume (with realistic ₹50–₹200/L ratio)
  if (cleanDecimals.length >= 2) {
    for (let i = 0; i < cleanDecimals.length; i++) {
      for (let j = i + 1; j < cleanDecimals.length; j++) {
        const larger = Math.max(cleanDecimals[i].num, cleanDecimals[j].num);
        const smaller = Math.min(cleanDecimals[i].num, cleanDecimals[j].num);
        if (smaller <= 0 || smaller > 1500) continue;
        const impliedRate = larger / smaller;
        if (impliedRate >= 50 && impliedRate <= 200) {
          return {
            isMeterPhoto: true,
            detectedLitres: smaller.toFixed(2),
            detectedAmount: larger.toFixed(2),
            rawText,
          };
        }
      }
    }
  }

  // --- PRIORITY 3: Label-Anchored Volume (L) Fallback (When Amount was cropped/unreadable) ---
  const volLabelMatch =
    normalized.match(/(\d+\.\d{1,3})[^\n]{0,12}\n[^\n]*(?:VOLUME|VOL\b|LITRES?|LTR)/i) ||
    normalized.match(/(?:VOLUME|VOL\b|LITRES?|LTR)[^\d]{0,18}(\d+\.\d{1,3})/i) ||
    normalized.match(/(\d+\.\d{1,3})\s*(?:L|LTR|LITRES?)\b/i);

  const amtLabelMatch =
    normalized.match(/(\d+\.\d{2})[^\n]{0,12}\n[^\n]*(?:AMOUNT|AMT|SALE)/i) ||
    normalized.match(/(?:AMOUNT|AMT|SALE|RS)[^\d]{0,18}(\d+\.\d{2})/i);
  const labeledAmt = amtLabelMatch?.[1] ? parseFloat(amtLabelMatch[1]) : null;

  if (volLabelMatch?.[1]) {
    const vol = parseFloat(volLabelMatch[1]);
    const token = volLabelMatch[1];
    const notDensity = !isLikelyDensity(token, vol, explicitDensity);
    const notRate = !effectiveRate || Math.abs(vol - effectiveRate) > 0.5;
    const notAmount = labeledAmt === null || Math.abs(vol - labeledAmt) > 0.5;
    // Never put an unverified Amount-sized number (> 1500) into LITRES
    if (Number.isFinite(vol) && vol >= 0.2 && vol <= 1500 && notDensity && notRate && notAmount) {
      return {
        isMeterPhoto: true,
        detectedLitres: vol.toFixed(2),
        detectedAmount: labeledAmt !== null ? labeledAmt.toFixed(2) : null,
        rawText,
      };
    }
  }

  // Last-resort single clean decimal when meter labels exist (strictly <= 1500 and not Density/Rate/Amount)
  if (hasMeterKeywords && cleanDecimals.length > 0) {
    const candidatesUnderCap = cleanDecimals
      .filter((c) => c.num <= 1500 && (labeledAmt === null || c.num < labeledAmt))
      .sort((a, b) => a.num - b.num);
    if (candidatesUnderCap.length > 0) {
      return {
        isMeterPhoto: true,
        detectedLitres: candidatesUnderCap[0].num.toFixed(2),
        detectedAmount: labeledAmt !== null ? labeledAmt.toFixed(2) : null,
        rawText,
      };
    }
  }

  return {
    isMeterPhoto: false,
    detectedLitres: null,
    detectedAmount: null,
    rawText,
  };
}

/**
 * Compresses up to N images and runs a single shared Tesseract worker to detect ONLY
 * the Dispenser Meter photo among Camera/Gallery selections.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  knownRate?: number
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const ocrInputs: string[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);
    try {
      const enhanced = await buildOcrEnhancedDataUrlFromFile(file);
      ocrInputs.push(enhanced);
    } catch {
      ocrInputs.push(compressed);
    }
  }

  let detectedLitres: string | null = null;
  let detectedAmount: string | null = null;
  let meterPhotoIndex: number | null = null;

  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < ocrInputs.length; i++) {
        const result = await worker.recognize(ocrInputs[i]);
        const rawText = result.data?.text || '';
        const analysis = analyzeDispenserMeterOcr(rawText, knownRate);
        if (analysis.isMeterPhoto && analysis.detectedLitres) {
          detectedLitres = analysis.detectedLitres;
          detectedAmount = analysis.detectedAmount;
          meterPhotoIndex = i;
          break;
        }
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback if offline before OCR traineddata is cached: photos still attach cleanly
  }

  return {
    photoDataUrls,
    detectedLitres,
    detectedAmount,
    meterPhotoIndex,
  };
}
