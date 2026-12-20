/**
 * Client-side Fuel Dispenser Meter Detection & Two-Strip Seven-Segment LCD OCR Utility.
 * 1. Detects actual backlit LCD Fuel Dispenser Meter photos (`Volume` / `Density` / `Rate`),
 *    strictly rejecting paper bills (`GSTIN`, `Receipt`, `Bill`, `IndianOil`), nozzles, and number plates.
 * 2. Splits the upper 60% of the backlit LCD vertically into Strip 1 (Amount) and Strip 2 (Litres/Volume),
 *    scales each 2x with 1.5px Gaussian blur + high-contrast thresholding, and runs single-line
 *    Tesseract OCR (`tessedit_pageseg_mode: '7'`, `tessedit_char_whitelist: '0123456789.'`).
 * 3. Normalizes 7-segment confusions and auto-fills both LITRES and AMOUNT with math cross-checking.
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
 * Applies a separable Gaussian blur (~1.5px radius) to grayscale intensities so disconnected
 * seven-segment LCD bars fuse smoothly into solid digits before binary thresholding.
 */
function blurGrayscale1_5px(src: Uint8Array, w: number, h: number): Uint8Array {
  // 5-tap Gaussian kernel approximating sigma ~ 1.3-1.5px
  const kernel = [0.08, 0.22, 0.4, 0.22, 0.08];
  const temp = new Float32Array(w * h);
  const out = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -2; k <= 2; k++) {
        const sx = Math.min(w - 1, Math.max(0, x + k));
        acc += src[rowOff + sx] * kernel[k + 2];
      }
      temp[rowOff + x] = acc;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -2; k <= 2; k++) {
        const sy = Math.min(h - 1, Math.max(0, y + k));
        acc += temp[sy * w + x] * kernel[k + 2];
      }
      out[y * w + x] = Math.max(0, Math.min(255, Math.round(acc)));
    }
  }

  return out;
}

/**
 * Renders one isolated LCD display strip scaled up 2x, blurred 1.5px to fuse 7-segment gaps,
 * high-contrast Otsu binary thresholded, and padded with a clean white margin for PSM 7 OCR.
 */
function renderEnhancedSevenSegmentStrip(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): string {
  const safeW = Math.max(16, Math.round(sw));
  const safeH = Math.max(16, Math.round(sh));

  // Scale cropped strip up 2x (clamped safely for mobile canvas limits)
  const targetW = Math.min(1400, Math.max(320, safeW * 2));
  const scale = targetW / safeW;
  const targetH = Math.max(32, Math.round(safeH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) throw new Error('Canvas 2D context unavailable');

  workCtx.fillStyle = '#FFFFFF';
  workCtx.fillRect(0, 0, targetW, targetH);
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, sx, sy, safeW, safeH, 0, 0, targetW, targetH);

  const frame = workCtx.getImageData(0, 0, targetW, targetH);
  const data = frame.data;
  const pixelCount = targetW * targetH;
  const gray = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }

  // 1.5px blur fuses hairline LCD segment gaps into continuous strokes before thresholding
  const blurred = blurGrayscale1_5px(gray, targetW, targetH);
  const otsu = computeOtsuThreshold(blurred);
  const cutoff = Math.min(220, otsu + 6);

  for (let i = 0; i < pixelCount; i++) {
    const val = blurred[i] <= cutoff ? 0 : 255;
    const p = i * 4;
    data[p] = val;
    data[p + 1] = val;
    data[p + 2] = val;
    data[p + 3] = 255;
  }
  workCtx.putImageData(frame, 0, 0);

  // Add quiet pure-white margin around the single-line digit strip for clean Tesseract PSM 7 reads
  const pad = 24;
  const paddedCanvas = document.createElement('canvas');
  paddedCanvas.width = targetW + pad * 2;
  paddedCanvas.height = targetH + pad * 2;
  const paddedCtx = paddedCanvas.getContext('2d');
  if (!paddedCtx) return workCanvas.toDataURL('image/png');

  paddedCtx.fillStyle = '#FFFFFF';
  paddedCtx.fillRect(0, 0, paddedCanvas.width, paddedCanvas.height);
  paddedCtx.drawImage(workCanvas, pad, pad);
  return paddedCanvas.toDataURL('image/png');
}

/**
 * Isolates the upper 60% of the bright backlit LCD box (excluding bottom Density & Rate boxes),
 * splits it horizontally into Strip 1 (Amount) and Strip 2 (Litres/Volume), enhances both strips
 * at 2x with 1.5px blur + thresholding, and returns a crisp zoomed preview image.
 */
function buildUpperLcdStripsAndPreview(
  img: HTMLImageElement,
  lcdBox: NormalizedRect
): {
  strip1AmountUrl: string;
  strip2LitresUrl: string;
  previewDataUrl: string;
} {
  const rawX = Math.max(0, Math.floor(lcdBox.x * img.width));
  const rawY = Math.max(0, Math.floor(lcdBox.y * img.height));
  const rawW = Math.max(32, Math.min(img.width - rawX, Math.ceil(lcdBox.width * img.width)));
  const fullLcdH = Math.max(
    32,
    Math.min(img.height - rawY, Math.ceil(lcdBox.height * img.height))
  );

  // Trim 2% bezel margin on left/right so dark casing borders don't mimic digits
  const insetX = Math.round(rawW * 0.02);
  const stripX = rawX + insetX;
  const stripW = Math.max(24, rawW - insetX * 2);

  // Upper 60% of bright LCD screen excludes Density & Rate
  const upper60H = Math.max(24, Math.round(fullLcdH * 0.6));
  const halfUpperH = Math.max(12, Math.round(upper60H * 0.5));

  // Strip 1: Top 50% of upper LCD (Amount)
  const strip1AmountUrl = renderEnhancedSevenSegmentStrip(
    img,
    stripX,
    rawY,
    stripW,
    halfUpperH
  );

  // Strip 2: Bottom 50% of upper LCD right above Volume (L) (Litres)
  const strip2LitresUrl = renderEnhancedSevenSegmentStrip(
    img,
    stripX,
    rawY + halfUpperH,
    stripW,
    upper60H - halfUpperH
  );

  // Crisp zoomed LCD preview (showing upper 78% of LCD so worker can visually confirm digits)
  const previewSrcH = Math.max(24, Math.min(img.height - rawY, Math.round(fullLcdH * 0.78)));
  const previewScale = Math.min(1.5, 680 / Math.max(rawW, 1));
  const prevW = Math.max(1, Math.round(rawW * previewScale));
  const prevH = Math.max(1, Math.round(previewSrcH * previewScale));
  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = prevW;
  prevCanvas.height = prevH;
  const prevCtx = prevCanvas.getContext('2d');
  if (!prevCtx) throw new Error('Canvas 2D context unavailable');
  prevCtx.imageSmoothingEnabled = true;
  prevCtx.imageSmoothingQuality = 'high';
  prevCtx.drawImage(img, rawX, rawY, rawW, previewSrcH, 0, 0, prevW, prevH);

  return {
    strip1AmountUrl,
    strip2LitresUrl,
    previewDataUrl: prevCanvas.toDataURL('image/jpeg', 0.85),
  };
}

/**
 * Normalizes common seven-segment OCR character confusions:
 * O/D -> 0, I/l/] -> 1, Z -> 2, S -> 5, G/b -> 6, B -> 8, g/q -> 9, and spaces around `.`
 */
export function normalizeSevenSegmentDigits(raw: string): string {
  return raw
    .replace(/,/g, '.')
    .replace(/[OoD]/g, '0')
    .replace(/[Il\]|i]/g, '1')
    .replace(/[Zz]/g, '2')
    .replace(/[Ss]/g, '5')
    .replace(/[Gb]/g, '6')
    .replace(/B/g, '8')
    .replace(/[gq]/g, '9')
    .replace(/\s*\.\s*/g, '.');
}

function normalizeOcrDigits(raw: string): string {
  const withoutPlates = raw.replace(
    /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/gi,
    ' '
  );

  return withoutPlates
    .replace(/,/g, '.')
    .replace(/(?<=\d)[OoD](?=\d|\.)|(?<=\.)[OoD](?=\d)/g, '0')
    .replace(/(?<=\d)[Il\]|](?=\d|\.)|(?<=\.)[Il\]|](?=\d)/g, '1')
    .replace(/(?<=\d)[Zz](?=\d|\.)|(?<=\.)[Zz](?=\d)/g, '2')
    .replace(/(?<=\d)[Ss](?=\d|\.)|(?<=\.)[Ss](?=\d)/g, '5')
    .replace(/(?<=\d)[Gb](?=\d|\.)|(?<=\.)[Gb](?=\d)/g, '6')
    .replace(/(?<=\d)B(?=\d|\.)|(?<=\.)B(?=\d)/g, '8')
    .replace(/(?<=\d)[gq](?=\d|\.)|(?<=\.)[gq](?=\d)/g, '9')
    .replace(/\s*\.\s*/g, '.');
}

function extractStripNumber(rawStripText: string): NumericCandidate | null {
  const normalized = normalizeSevenSegmentDigits(rawStripText);
  // Collapse small horizontal spaces inside single-line 7-segment numbers (e.g. "125 00.00" -> "12500.00")
  const compact = normalized.replace(/(?<=\d)\s+(?=\d)/g, '');

  const decimalMatches = compact.match(/\d+\.\d{1,3}/g) || [];
  for (const tok of decimalMatches) {
    const num = parseFloat(tok);
    if (Number.isFinite(num) && num > 0 && num <= 250000) {
      const dotIdx = tok.indexOf('.');
      return {
        raw: tok,
        num,
        decimals: dotIdx >= 0 ? tok.length - dotIdx - 1 : 0,
        lineIndex: 0,
      };
    }
  }

  const intMatches = compact.match(/\d{2,6}/g) || [];
  for (const tok of intMatches) {
    const num = parseFloat(tok);
    if (Number.isFinite(num) && num > 0 && num <= 250000) {
      return {
        raw: tok,
        num,
        decimals: 0,
        lineIndex: 0,
      };
    }
  }

  return null;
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
 * Resolves Strip 1 (Amount) and Strip 2 (Litres/Volume) with Fuel Price `P` validation.
 * - Strip 2 populates `detectedLitres` (`0 < L < 2000`) and Strip 1 populates `detectedAmount`.
 * - If Strip 1 (`Amount`) is clear and Strip 2 (`Litres`) is unclear/faint, computes `L = Number((A / P).toFixed(2))`.
 * - Prevents impossible/garbled values from entering `LITRES`.
 */
export function resolveTwoStripMeterValues(params: {
  strip1Text: string;
  strip2Text: string;
  fullText: string;
  knownRate?: number;
}): { detectedLitres: string | null; detectedAmount: string | null } {
  const { strip1Text, strip2Text, fullText, knownRate } = params;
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

  let strip1Amt = extractStripNumber(strip1Text);
  let strip2Vol = extractStripNumber(strip2Text);

  if (strip1Amt && isLikelyDensity(strip1Amt.raw, strip1Amt.num, explicitDensity)) {
    strip1Amt = null;
  }
  if (
    strip2Vol &&
    (isLikelyDensity(strip2Vol.raw, strip2Vol.num, explicitDensity) ||
      (priceP && Math.abs(strip2Vol.num - priceP) <= 0.5))
  ) {
    strip2Vol = null;
  }

  // Case A: Both Strip 1 (Amount) and Strip 2 (Litres) were read from their respective strips
  if (strip1Amt && strip2Vol) {
    const aNum = strip1Amt.num;
    const lNum = strip2Vol.num;

    if (lNum > 0 && lNum < 2000 && aNum > lNum) {
      if (priceP && priceP > 10) {
        const expectedA = lNum * priceP;
        const err = Math.abs(expectedA - aNum);
        const tolerance = Math.max(15, aNum * 0.04);
        if (err <= tolerance) {
          return {
            detectedLitres: lNum.toFixed(2),
            detectedAmount: aNum.toFixed(2),
          };
        }

        // If Strip 1 Amount is clean currency & Strip 2 had a slight segment glitch, derive L from A / P
        if (strip1Amt.decimals === 2 && aNum >= Math.max(20, priceP * 0.2)) {
          const calcL = Number((aNum / priceP).toFixed(2));
          if (calcL > 0 && calcL < 2000) {
            return {
              detectedLitres: calcL.toFixed(2),
              detectedAmount: aNum.toFixed(2),
            };
          }
        }
      } else {
        const impliedRate = aNum / lNum;
        if (impliedRate >= 40 && impliedRate <= 200) {
          return {
            detectedLitres: lNum.toFixed(2),
            detectedAmount: aNum.toFixed(2),
          };
        }
      }
    }
  }

  // Case B: Strip 1 (Amount) is clearly read and Strip 2 (Litres) is faint/unclear
  if (strip1Amt && strip1Amt.num >= 20 && priceP && priceP > 10) {
    const calcL = Number((strip1Amt.num / priceP).toFixed(2));
    if (Number.isFinite(calcL) && calcL > 0 && calcL < 2000) {
      return {
        detectedLitres: calcL.toFixed(2),
        detectedAmount: strip1Amt.num.toFixed(2),
      };
    }
  }

  // Case C: Strip 2 (Litres) is clearly read (`0 < L < 2000`) and Strip 1 (Amount) is faint/unclear
  if (strip2Vol && strip2Vol.num > 0 && strip2Vol.num < 2000 && strip2Vol.decimals > 0) {
    const derivedAmt =
      priceP && priceP > 10 ? (strip2Vol.num * priceP).toFixed(2) : null;
    return {
      detectedLitres: strip2Vol.num.toFixed(2),
      detectedAmount: derivedAmt,
    };
  }

  // Case D: Fallback cross-check using Pass 1 full-frame numbers
  return validateMeterNumbersWithPrice(fullText, fullText, knownRate);
}

/**
 * Cross-checks full-text numbers with Fuel Price `P`:
 * Verifies `L > 0 && L < 2000` and `Math.abs((L * P) - A) <= Math.max(10, A * 0.02)`.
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

  const combined = extractNumericCandidates(lcdText).filter(
    (c) => !isLikelyDensity(c.raw, c.num, explicitDensity)
  );

  if (priceP && priceP > 10) {
    let bestMatch: { litres: number; amount: number; err: number; rowBonus: number } | null =
      null;

    for (const lCand of combined) {
      if (lCand.decimals === 0) continue;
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
  }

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
 * (strictly excluding paper bills/receipts & nozzles/plates), then splits upper 60% of the
 * verified Meter LCD into Strip 1 (Amount) and Strip 2 (Litres) with 2x upscale, 1.5px blur,
 * high-contrast binary threshold, and single-line PSM 7 OCR.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  knownRate?: number
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    fullOcrDataUrl: string | null;
    strip1AmountUrl: string | null;
    strip2LitresUrl: string | null;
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
            strip1AmountUrl: null,
            strip2LitresUrl: null,
            previewDataUrl: null,
          });
        } else {
          const fullOcrDataUrl = buildFullImageForLabelOcr(img);
          const { strip1AmountUrl, strip2LitresUrl, previewDataUrl } =
            buildUpperLcdStripsAndPreview(img, lcdCheck.cropBox);
          preparedImages.push({
            hasLcd: true,
            fullOcrDataUrl,
            strip1AmountUrl,
            strip2LitresUrl,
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
        strip1AmountUrl: null,
        strip2LitresUrl: null,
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
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < preparedImages.length; i++) {
        const item = preparedImages[i];
        if (
          !item.hasLcd ||
          !item.fullOcrDataUrl ||
          !item.strip1AmountUrl ||
          !item.strip2LitresUrl
        ) {
          continue;
        }

        // Pass 1: Full-image text check (Meter labels required; paper bills/receipts rejected)
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          tessedit_char_whitelist: '',
        });
        const pass1 = await worker.recognize(item.fullOcrDataUrl);
        const fullText = pass1.data?.text || '';

        if (!isStrictDispenserMeterText(fullText)) {
          continue;
        }

        // Verified actual Fuel Dispenser Meter photo!
        meterPhotoIndex = i;
        meterPreviewDataUrl = item.previewDataUrl;

        // Pass 2: Two isolated single-line seven-segment LCD strip reads (PSM 7 + numeric whitelist)
        let strip1Text = '';
        let strip2Text = '';
        try {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_LINE,
            tessedit_char_whitelist: '0123456789.',
          });
          const strip1Res = await worker.recognize(item.strip1AmountUrl);
          strip1Text = strip1Res.data?.text || '';

          const strip2Res = await worker.recognize(item.strip2LitresUrl);
          strip2Text = strip2Res.data?.text || '';
        } finally {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.AUTO,
            tessedit_char_whitelist: '',
          });
        }

        const resolved = resolveTwoStripMeterValues({
          strip1Text,
          strip2Text,
          fullText,
          knownRate,
        });
        detectedLitres = resolved.detectedLitres;
        detectedAmount = resolved.detectedAmount;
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
