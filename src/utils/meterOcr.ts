/**
 * Client-side Fuel Dispenser Meter Detection & Seven-Segment LCD OCR Utility.
 * Identifies ONLY actual backlit LCD Fuel Dispenser Meter displays (Volume / Density / Rate),
 * rejects paper Credit Bills/Receipts/Nozzles/License Plates, pre-processes top 60% of LCD
 * (binary threshold + 1px dilation + numeric whitelist), and enforces Litres × Price ≈ Amount.
 */

export const MAX_ENTRY_PHOTOS = 10;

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
  meterPreviewDataUrl: string | null;
}

interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BacklitLcdDetection {
  detected: boolean;
  cropBox: NormalizedRect;
}

interface NumericCandidate {
  raw: string;
  num: number;
  decimals: number;
  lineIndex: number;
}

const PAPER_BILL_PATTERN =
  /\b(?:GSTIN|CREDIT\s*BILL|RECEIPT(?:\s*NO)?|BILL(?:\s*NO)?|INDIANOIL|INDIAN\s*OIL|VEHICLE\s*NO|SIGNATURE|THANKS|TAX\s*INVOICE|CASH\s*MEMO|THANK\s*YOU)\b/i;

const METER_LABEL_PATTERN =
  /(?:\b(?:VOLUME|VOL|DENSITY|DEN|RATE)\b|VOLUME\s*\(?L\)?|DENSITY\s*\(?KG|RATE\s*\(?)/i;

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured image'));
    img.src = url;
  });
}

async function loadImageFromFile(file: File): Promise<{
  img: HTMLImageElement;
  cleanup: () => void;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromUrl(objectUrl);
    return {
      img,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Compresses image cleanly so multiple vehicle entries × up to 10 photos fit inside localStorage.
 */
export async function compressMeterPhoto(
  file: File,
  maxDimension = 640,
  quality = 0.54
): Promise<string> {
  const { img, cleanup } = await loadImageFromFile(file);
  try {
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
    cleanup();
  }
}

/**
 * Detects a bright backlit white/light-gray rectangular LCD screen region containing dark digits,
 * rejecting dark circular tank nozzles and vivid yellow vehicle number plates.
 */
function detectBacklitLcdRegion(img: HTMLImageElement): BacklitLcdDetection {
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const isLcdPixel = new Uint8Array(w * h);
  const lumaMap = new Float32Array(w * h);
  const rowCounts = new Int32Array(h);
  const colCounts = new Int32Array(w);
  let totalBrightCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      lumaMap[idx] = luma;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const isVividYellow = r - b > 70 && g - b > 55;

      // Backlit white / cool-gray LCD pixels: bright & low-to-moderate saturation
      if (luma >= 128 && chroma <= 80 && !isVividYellow) {
        isLcdPixel[idx] = 1;
        rowCounts[y]++;
        colCounts[x]++;
        totalBrightCount++;
      }
    }
  }

  const totalPixels = w * h;
  if (totalBrightCount / totalPixels < 0.035) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const minRowBright = Math.max(4, Math.floor(w * 0.16));
  const minColBright = Math.max(4, Math.floor(h * 0.14));

  let minY = h;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    if (rowCounts[y] >= minRowBright) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  let minX = w;
  let maxX = -1;
  for (let x = 0; x < w; x++) {
    if (colCounts[x] >= minColBright) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  if (boxW < w * 0.18 || boxH < h * 0.15) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  // Verify the bright LCD box contains dark digit strokes (not just a blank glare spot)
  let boxPixels = 0;
  let boxBrightSum = 0;
  let boxBrightPixels = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * w + x;
      boxPixels++;
      if (isLcdPixel[idx]) {
        boxBrightPixels++;
        boxBrightSum += lumaMap[idx];
      }
    }
  }

  const brightFrac = boxBrightPixels / Math.max(1, boxPixels);
  if (brightFrac < 0.25) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  const avgLcdLuma = boxBrightSum / Math.max(1, boxBrightPixels);
  const darkCutoff = Math.min(125, avgLcdLuma - 38);
  let darkForeground = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (lumaMap[y * w + x] <= darkCutoff) {
        darkForeground++;
      }
    }
  }

  const darkFrac = darkForeground / Math.max(1, boxPixels);
  if (darkFrac < 0.015 || darkFrac > 0.6) {
    return {
      detected: false,
      cropBox: { x: 0, y: 0, width: 1, height: 1 },
    };
  }

  // Slight padding around detected LCD bounds
  const padX = Math.round(boxW * 0.02);
  const padY = Math.round(boxH * 0.02);
  const x0 = Math.max(0, minX - padX);
  const y0 = Math.max(0, minY - padY);
  const x1 = Math.min(w, maxX + 1 + padX);
  const y1 = Math.min(h, maxY + 1 + padY);

  return {
    detected: true,
    cropBox: {
      x: x0 / w,
      y: y0 / h,
      width: (x1 - x0) / w,
      height: (y1 - y0) / h,
    },
  };
}

/**
 * Pass 1 image: Contrast-enhanced full frame for recognizing meter labels
 * (`Volume`, `Density`, `Rate`) and rejecting paper receipt text (`GSTIN`, `Bill`, etc.).
 */
function buildFullImageForLabelOcr(img: HTMLImageElement): string {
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
}

function computeOtsuThreshold(grayValues: Uint8Array): number {
  const hist = new Int32Array(256);
  for (let i = 0; i < grayValues.length; i++) {
    hist[grayValues[i]]++;
  }
  const total = grayValues.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;

    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Pass 2 image + zoomed preview:
 * Crops the top 60% of the detected backlit LCD display area (isolating Row 1 Amount & Row 2 Volume,
 * excluding bottom Density & Rate), applies Otsu binary thresholding, and dilates dark seven-segment
 * strokes by 1px so hairline LCD segment gaps connect cleanly.
 */
function buildLcdTopCropAndPreview(
  img: HTMLImageElement,
  lcdBox: NormalizedRect
): {
  binaryLcdDataUrl: string;
  previewDataUrl: string;
} {
  const srcX = Math.max(0, Math.floor(lcdBox.x * img.width));
  const srcY = Math.max(0, Math.floor(lcdBox.y * img.height));
  const srcW = Math.max(32, Math.min(img.width - srcX, Math.ceil(lcdBox.width * img.width)));
  const fullLcdH = Math.max(
    32,
    Math.min(img.height - srcY, Math.ceil(lcdBox.height * img.height))
  );
  // Crop strictly the top 60% of the backlit LCD area (Row 1 Amount + Row 2 Volume)
  const topCropH = Math.max(24, Math.round(fullLcdH * 0.6));

  // Crisp zoomed LCD preview (showing top 75% so worker sees digits & Volume label effortlessly)
  const previewSrcH = Math.max(24, Math.min(img.height - srcY, Math.round(fullLcdH * 0.78)));
  const previewScale = Math.min(1.5, 680 / Math.max(srcW, 1));
  const prevW = Math.max(1, Math.round(srcW * previewScale));
  const prevH = Math.max(1, Math.round(previewSrcH * previewScale));
  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = prevW;
  prevCanvas.height = prevH;
  const prevCtx = prevCanvas.getContext('2d');
  if (!prevCtx) throw new Error('Canvas 2D context unavailable');
  prevCtx.imageSmoothingEnabled = true;
  prevCtx.imageSmoothingQuality = 'high';
  prevCtx.drawImage(img, srcX, srcY, srcW, previewSrcH, 0, 0, prevW, prevH);
  const previewDataUrl = prevCanvas.toDataURL('image/jpeg', 0.85);

  // Upscale top 60% LCD crop for crisp seven-segment dilation & OCR
  const targetW = Math.min(1200, Math.max(760, srcW));
  const scale = targetW / srcW;
  const targetH = Math.max(24, Math.round(topCropH * scale));

  const ocrCanvas = document.createElement('canvas');
  ocrCanvas.width = targetW;
  ocrCanvas.height = targetH;
  const ocrCtx = ocrCanvas.getContext('2d');
  if (!ocrCtx) throw new Error('Canvas 2D context unavailable');

  ocrCtx.fillStyle = '#FFFFFF';
  ocrCtx.fillRect(0, 0, targetW, targetH);
  ocrCtx.imageSmoothingEnabled = true;
  ocrCtx.imageSmoothingQuality = 'high';
  ocrCtx.drawImage(img, srcX, srcY, srcW, topCropH, 0, 0, targetW, targetH);

  const frame = ocrCtx.getImageData(0, 0, targetW, targetH);
  const data = frame.data;
  const pixelCount = targetW * targetH;
  const gray = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }

  const threshold = computeOtsuThreshold(gray);
  // Slightly conservative bias toward ink so faint seven-segment strokes survive binarization
  const binaryCutoff = Math.min(220, threshold + 8);
  const binaryMask = new Uint8Array(pixelCount); // 1 = dark segment ink, 0 = bright background
  for (let i = 0; i < pixelCount; i++) {
    binaryMask[i] = gray[i] <= binaryCutoff ? 1 : 0;
  }

  // 1px 4-connected dilation on dark seven-segment ink to bridge hairline segment gaps
  const dilated = new Uint8Array(binaryMask);
  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (
        binaryMask[idx] === 1 ||
        binaryMask[idx - 1] === 1 ||
        binaryMask[idx + 1] === 1 ||
        binaryMask[idx - targetW] === 1 ||
        binaryMask[idx + targetW] === 1
      ) {
        dilated[idx] = 1;
      }
    }
  }

  for (let i = 0; i < pixelCount; i++) {
    const val = dilated[i] === 1 ? 0 : 255;
    const p = i * 4;
    data[p] = val;
    data[p + 1] = val;
    data[p + 2] = val;
    data[p + 3] = 255;
  }

  ocrCtx.putImageData(frame, 0, 0);
  return {
    binaryLcdDataUrl: ocrCanvas.toDataURL('image/png'),
    previewDataUrl,
  };
}

function normalizeOcrDigits(raw: string): string {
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

function extractNumericCandidates(rawText: string): NumericCandidate[] {
  const normalized = normalizeOcrDigits(rawText);
  const lines = normalized.split(/\r?\n/);
  const list: NumericCandidate[] = [];

  lines.forEach((line, lineIndex) => {
    const matches = line.match(/\d+(?:\.\d{1,3})?/g) || [];
    for (const tok of matches) {
      const num = parseFloat(tok);
      if (!Number.isFinite(num) || num <= 0 || num > 250000) continue;
      const dotIdx = tok.indexOf('.');
      const decimals = dotIdx >= 0 ? tok.length - dotIdx - 1 : 0;
      list.push({
        raw: tok,
        num,
        decimals,
        lineIndex,
      });
    }
  });

  return list;
}

function isLikelyDensity(rawToken: string, num: number, explicitDensity: number | null): boolean {
  if (explicitDensity !== null && Math.abs(num - explicitDensity) < 0.25) {
    return true;
  }
  if (num >= 700 && num <= 900 && /^\d{3}\.\d$/.test(rawToken)) {
    return true;
  }
  return false;
}

/**
 * Checks strict text gate: must contain meter-specific labels (`Volume`, `Density`, `Rate`)
 * and must NOT contain paper bill / receipt words (`GSTIN`, `Receipt`, `Bill`, `IndianOil`, etc.).
 */
export function isStrictDispenserMeterText(rawText: string): boolean {
  const normalized = normalizeOcrDigits(rawText);
  if (PAPER_BILL_PATTERN.test(normalized)) {
    return false;
  }
  return METER_LABEL_PATTERN.test(normalized);
}

/**
 * Validates Top-60% LCD OCR numbers against Fuel Price `P`:
 * - Verifies `L > 0 && L < 2000` and `Math.abs((L * P) - A) <= Math.max(10, A * 0.02)`.
 * - If `Amount` (`A`) is read cleanly on Row 1 and `Volume` (`L`) is unclear (absent), computes `L = Number((A / P).toFixed(2))`.
 * - Rejects impossible/garbled digits (`15757.04`) so `detectedLitres` stays `null` on math failure.
 */
export function validateMeterNumbersWithPrice(
  lcdText: string,
  fullText: string,
  knownRate?: number
): { detectedLitres: string | null; detectedAmount: string | null } {
  const normalizedFull = normalizeOcrDigits(fullText);

  const densityMatch = normalizedFull.match(/(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i);
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;

  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  const priceP =
    knownRate && knownRate > 10
      ? knownRate
      : rateMatch
      ? parseFloat(rateMatch[1])
      : undefined;

  const lcdCandidates = extractNumericCandidates(lcdText).filter(
    (c) => !isLikelyDensity(c.raw, c.num, explicitDensity)
  );
  const fullCandidates = extractNumericCandidates(fullText).filter(
    (c) => !isLikelyDensity(c.raw, c.num, explicitDensity)
  );

  // Use top-60% LCD numbers primarily, supplemented by clean non-density/non-rate full-image decimals
  const combined = [...lcdCandidates];
  for (const fc of fullCandidates) {
    if (priceP && Math.abs(fc.num - priceP) <= 0.5) continue;
    if (!combined.some((c) => Math.abs(c.num - fc.num) < 0.01)) {
      combined.push(fc);
    }
  }

  if (priceP && priceP > 10) {
    // 1. Direct pair math cross-check: L > 0 && L < 2000 && |L * P - A| <= max(10, A * 0.02)
    let bestMatch: { litres: number; amount: number; err: number; rowBonus: number } | null =
      null;

    for (const lCand of combined) {
      if (lCand.decimals === 0) continue; // Dispenser Volume (L) always carries decimal places
      if (lCand.num <= 0 || lCand.num >= 2000) continue;
      if (Math.abs(lCand.num - priceP) <= 0.5) continue;

      for (const aCand of combined) {
        if (aCand === lCand) continue;
        if (aCand.num <= lCand.num) continue;
        if (Math.abs(aCand.num - priceP) <= 0.5) continue;

        const expectedA = lCand.num * priceP;
        const err = Math.abs(expectedA - aCand.num);
        const tolerance = Math.max(10, aCand.num * 0.02);

        if (err <= tolerance) {
          // Prefer pairs where Amount appears on an earlier line than Volume
          const rowBonus = aCand.lineIndex < lCand.lineIndex ? 0 : 1;
          if (
            !bestMatch ||
            rowBonus < bestMatch.rowBonus ||
            (rowBonus === bestMatch.rowBonus && err < bestMatch.err)
          ) {
            bestMatch = {
              litres: lCand.num,
              amount: aCand.num,
              err,
              rowBonus,
            };
          }
        }
      }
    }

    if (bestMatch) {
      return {
        detectedLitres: bestMatch.litres.toFixed(2),
        detectedAmount: bestMatch.amount.toFixed(2),
      };
    }

    // 2. If Amount (A) was read clearly on Row 1 and Volume (L) is unclear/missing (no conflicting Volume candidate),
    // compute L = Number((A / P).toFixed(2)) when corroborated cleanly.
    const cleanRow1Amounts = lcdCandidates.filter(
      (c) =>
        c.decimals === 2 &&
        c.num >= Math.max(20, priceP * 0.2) &&
        Math.abs(c.num - priceP) > 0.5
    );
    const possibleConflictingVolume = lcdCandidates.some(
      (c) =>
        c.decimals > 0 &&
        c.num > 0 &&
        c.num < 2000 &&
        Math.abs(c.num - priceP) > 0.5 &&
        !cleanRow1Amounts.includes(c)
    );

    if (cleanRow1Amounts.length === 1 && !possibleConflictingVolume) {
      const amtCand = cleanRow1Amounts[0];
      const corroboratedInFull = fullCandidates.some(
        (fc) => Math.abs(fc.num - amtCand.num) < 0.5
      );
      const isCleanCurrency = /^\d+\.(?:00|50)$/.test(amtCand.raw);
      const computedL = Number((amtCand.num / priceP).toFixed(2));

      if (
        (corroboratedInFull || isCleanCurrency) &&
        Number.isFinite(computedL) &&
        computedL > 0 &&
        computedL < 2000
      ) {
        return {
          detectedLitres: computedL.toFixed(2),
          detectedAmount: amtCand.num.toFixed(2),
        };
      }
    }
  }

  // Zero-Garbage Guard: math validation did not pass -> leave LITRES blank
  return {
    detectedLitres: null,
    detectedAmount: null,
  };
}

/**
 * Pure helper kept for unit/text checks using the strict Meter label + math rules.
 */
export function analyzeDispenserMeterOcr(
  rawText: string,
  knownRate?: number
): SingleMeterOcrAnalysis {
  if (!isStrictDispenserMeterText(rawText)) {
    return {
      isMeterPhoto: false,
      detectedLitres: null,
      detectedAmount: null,
      rawText,
    };
  }

  const { detectedLitres, detectedAmount } = validateMeterNumbersWithPrice(
    rawText,
    rawText,
    knownRate
  );

  return {
    isMeterPhoto: true,
    detectedLitres,
    detectedAmount,
    rawText,
  };
}

/**
 * Compresses up to 10 images, detects backlit LCD screens visually, runs Pass 1 label gate
 * (strictly excluding paper bills/receipts & nozzles/plates), then runs Pass 2 seven-segment OCR
 * on the top 60% of the verified Meter LCD with binary thresholding + 1px dilation + whitelist.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  knownRate?: number
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    fullOcrDataUrl: string | null;
    binaryLcdDataUrl: string | null;
    previewDataUrl: string | null;
  }[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);

    try {
      const { img, cleanup } = await loadImageFromFile(file);
      try {
        const lcdCheck = detectBacklitLcdRegion(img);
        if (!lcdCheck.detected) {
          preparedImages.push({
            hasLcd: false,
            fullOcrDataUrl: null,
            binaryLcdDataUrl: null,
            previewDataUrl: null,
          });
        } else {
          const fullOcrDataUrl = buildFullImageForLabelOcr(img);
          const { binaryLcdDataUrl, previewDataUrl } = buildLcdTopCropAndPreview(
            img,
            lcdCheck.cropBox
          );
          preparedImages.push({
            hasLcd: true,
            fullOcrDataUrl,
            binaryLcdDataUrl,
            previewDataUrl,
          });
        }
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        fullOcrDataUrl: null,
        binaryLcdDataUrl: null,
        previewDataUrl: null,
      });
    }
  }

  let detectedLitres: string | null = null;
  let detectedAmount: string | null = null;
  let meterPhotoIndex: number | null = null;
  let meterPreviewDataUrl: string | null = null;

  const hasAnyLcdCandidate = preparedImages.some((item) => item.hasLcd);
  if (!hasAnyLcdCandidate) {
    return {
      photoDataUrls,
      detectedLitres: null,
      detectedAmount: null,
      meterPhotoIndex: null,
      meterPreviewDataUrl: null,
    };
  }

  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < preparedImages.length; i++) {
        const item = preparedImages[i];
        if (!item.hasLcd || !item.fullOcrDataUrl || !item.binaryLcdDataUrl) continue;

        // Pass 1: Normal full-image OCR for strict meter labels (`Volume`, `Density`, `Rate`)
        // & strict rejection of paper bills/receipts (`GSTIN`, `Receipt`, `Bill`, `IndianOil`).
        await worker.setParameters({ tessedit_char_whitelist: '' });
        const pass1 = await worker.recognize(item.fullOcrDataUrl);
        const fullText = pass1.data?.text || '';

        if (!isStrictDispenserMeterText(fullText)) {
          continue;
        }

        // Photo passed BOTH backlit LCD check AND strict Meter label gate!
        meterPhotoIndex = i;
        meterPreviewDataUrl = item.previewDataUrl;

        // Pass 2: Seven-segment numeric OCR on cropped top 60% binary+dilated LCD image
        let lcdText = '';
        try {
          await worker.setParameters({ tessedit_char_whitelist: '0123456789.' });
          const pass2 = await worker.recognize(item.binaryLcdDataUrl);
          lcdText = pass2.data?.text || '';
        } finally {
          await worker.setParameters({ tessedit_char_whitelist: '' });
        }

        const validated = validateMeterNumbersWithPrice(lcdText, fullText, knownRate);
        detectedLitres = validated.detectedLitres;
        detectedAmount = validated.detectedAmount;
        break;
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback if offline before OCR language data is cached
  }

  return {
    photoDataUrls,
    detectedLitres,
    detectedAmount,
    meterPhotoIndex,
    meterPreviewDataUrl,
  };
}
