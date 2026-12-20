/**
 * Client-side Fuel Dispenser Meter Detection, 7-Segment Column Decoder & Anti-Glare `Volume (L)` OCR Utility.
 * 1. Generalized Meter Detection: Detects ANY real-world fuel dispenser meter photo (Tokheim, Gilbarco,
 *    sunlight glare on plastic rain covers, orange/blue pump frames) via meter labels
 *    (`Volume`, `Amount`, `Density`, `Rate`, `Tokheim`, `Gilbarco`) OR a backlit rectangular LCD region
 *    with 7-segment digits, while strictly rejecting paper bills (`GSTIN`, `Receipt`, `Bill`, `IndianOil`),
 *    yellow license plates, and dark tank nozzles.
 * 2. Crops strictly the `VOLUME (L) METER STRIP` (26%–58% height, right ~72% width of LCD) and displays
 *    a sharp visual preview strip above `LITRES`.
 * 3. Runs a dedicated Column-by-Column 7-Segment Digit Decoder + 3x upscaled 1px-blur `tesseract.js`
 *    cross-verification (`PSM.SINGLE_LINE`, `tessedit_char_whitelist: '0123456789.'`), normalizing to 2 decimals.
 */

import type { FuelType } from '../types/fuelHub';

export const MAX_ENTRY_PHOTOS = 10;

export interface SavedFuelPriceMap {
  petrol?: number;
  diesel?: number;
  powerPetrol?: number;
}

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
  detectedFuelType: FuelType | null;
  meterPhotoIndex: number | null;
  volumeStripPreviewDataUrl: string | null;
}

interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BacklitLcdDetection {
  detected: boolean;
  brightRatio: number;
  cropBox: NormalizedRect;
}

const PAPER_BILL_PATTERN =
  /\b(?:GSTIN|CREDIT\s*BILL|RECEIPT(?:\s*NO)?|BILL(?:\s*NO)?|INDIANOIL|INDIAN\s*OIL|VEHICLE\s*NO|SIGNATURE|THANKS|TAX\s*INVOICE|CASH\s*MEMO|THANK\s*YOU)\b/i;

const METER_LABEL_PATTERN =
  /(?:\b(?:VOLUME|VOL|AMOUNT|AMT|DENSITY|DEN|RATE|TOKHEIM|GILBARCO|LITRES?|LTR)\b|VOLUME\s*\(?L\)?|DENSITY\s*\(?KG|RATE\s*\(?)/i;

const LICENSE_PLATE_PATTERN =
  /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/i;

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
 * Generalized detection of ANY backlit LCD screen region across varying dispensers,
 * sunlight glare, plastic rain covers, and orange/blue pump frames, while rejecting vivid
 * yellow vehicle license plates and dark circular tank nozzles.
 */
function detectBacklitLcdRegion(img: HTMLImageElement): BacklitLcdDetection {
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const fallbackBox: NormalizedRect = { x: 0.1, y: 0.12, width: 0.8, height: 0.76 };
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { detected: false, brightRatio: 0, cropBox: fallbackBox };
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
      const isVividYellow = r - b > 65 && g - b > 50;
      const isOrangePumpFrame = r - b > 80 && g < r * 0.74;

      if (luma >= 112 && chroma <= 95 && !isVividYellow && !isOrangePumpFrame) {
        isLcdPixel[idx] = 1;
        rowCounts[y]++;
        colCounts[x]++;
        totalBrightCount++;
      }
    }
  }

  const brightRatio = totalBrightCount / Math.max(1, w * h);
  if (brightRatio < 0.025) {
    return { detected: false, brightRatio, cropBox: fallbackBox };
  }

  const minRowBright = Math.max(4, Math.floor(w * 0.14));
  const minColBright = Math.max(4, Math.floor(h * 0.12));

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
    return { detected: false, brightRatio, cropBox: fallbackBox };
  }

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  if (boxW < w * 0.16 || boxH < h * 0.14) {
    return { detected: false, brightRatio, cropBox: fallbackBox };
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
  if (brightFrac < 0.22) {
    return { detected: false, brightRatio, cropBox: fallbackBox };
  }

  const avgLcdLuma = boxBrightSum / Math.max(1, boxBrightPixels);
  const darkCutoff = Math.min(130, avgLcdLuma - 30);
  let darkForeground = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (lumaMap[y * w + x] <= darkCutoff) {
        darkForeground++;
      }
    }
  }

  const darkFrac = darkForeground / Math.max(1, boxPixels);
  if (darkFrac < 0.012 || darkFrac > 0.65) {
    return { detected: false, brightRatio, cropBox: fallbackBox };
  }

  const padX = Math.round(boxW * 0.02);
  const padY = Math.round(boxH * 0.02);
  const x0 = Math.max(0, minX - padX);
  const y0 = Math.max(0, minY - padY);
  const x1 = Math.min(w, maxX + 1 + padX);
  const y1 = Math.min(h, maxY + 1 + padY);

  return {
    detected: true,
    brightRatio,
    cropBox: {
      x: x0 / w,
      y: y0 / h,
      width: (x1 - x0) / w,
      height: (y1 - y0) / h,
    },
  };
}

/**
 * Pass 1 image: Contrast-enhanced full frame for checking meter labels
 * and rejecting paper bills/receipts (`GSTIN`, `Receipt`, `Bill`, `IndianOil`).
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

/**
 * Fast O(W*H) Local Adaptive Contrast Equalization using a 2D Integral Image.
 * Neutralizes uneven sunlight glare so dark 7-segment bars stand out uniformly.
 */
function applyLocalAdaptiveContrastEqualization(
  gray: Uint8Array,
  w: number,
  h: number,
  gain: number
): Uint8Array {
  const stride = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));

  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const gRow = (y - 1) * w;
    const iRow = y * stride;
    const prevRow = (y - 1) * stride;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[gRow + (x - 1)];
      integral[iRow + x] = integral[prevRow + x] + rowSum;
    }
  }

  const rx = Math.max(16, Math.round(h * 0.48));
  const ry = Math.max(12, Math.round(h * 0.36));
  const equalized = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - ry);
    const y1 = Math.min(h - 1, y + ry);
    const rowOff = y * w;

    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rx);
      const x1 = Math.min(w - 1, x + rx);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0];

      const localMean = sum / area;
      const diff = localMean - gray[rowOff + x];
      if (diff <= 3) {
        equalized[rowOff + x] = 255;
      } else {
        const val = 255 - diff * gain;
        equalized[rowOff + x] = val < 0 ? 0 : Math.round(val);
      }
    }
  }

  return equalized;
}

/**
 * Separable Gaussian blur (~1px radius) to fuse hairline seven-segment bar gaps
 * without bleeding closely spaced adjacent digits into each other.
 */
function blurGrayscale1px(src: Uint8Array, w: number, h: number): Uint8Array {
  const kernel = [0.1, 0.8, 0.1];
  const temp = new Float32Array(w * h);
  const out = new Uint8Array(w * h);

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const xL = Math.max(0, x - 1);
      const xR = Math.min(w - 1, x + 1);
      temp[rowOff + x] =
        src[rowOff + xL] * kernel[0] +
        src[rowOff + x] * kernel[1] +
        src[rowOff + xR] * kernel[2];
    }
  }

  for (let y = 0; y < h; y++) {
    const yT = Math.max(0, y - 1);
    const yB = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const val =
        temp[yT * w + x] * kernel[0] +
        temp[y * w + x] * kernel[1] +
        temp[yB * w + x] * kernel[2];
      out[y * w + x] = Math.max(0, Math.min(255, Math.round(val)));
    }
  }

  return out;
}

// ============================================================================
// Column-by-Column 7-Segment Digit Decoder
// ============================================================================

// Canonical [A(top), B(top-right), C(bot-right), D(bot), E(bot-left), F(top-left), G(mid)]
const SEVEN_SEGMENT_PATTERNS: { digit: number; segs: [number, number, number, number, number, number, number] }[] = [
  { digit: 0, segs: [1, 1, 1, 1, 1, 1, 0] },
  { digit: 1, segs: [0, 1, 1, 0, 0, 0, 0] },
  { digit: 2, segs: [1, 1, 0, 1, 1, 0, 1] },
  { digit: 3, segs: [1, 1, 1, 1, 0, 0, 1] },
  { digit: 4, segs: [0, 1, 1, 0, 0, 1, 1] },
  { digit: 5, segs: [1, 0, 1, 1, 0, 1, 1] },
  { digit: 6, segs: [1, 0, 1, 1, 1, 1, 1] },
  { digit: 6, segs: [0, 0, 1, 1, 1, 1, 1] }, // classic 7-seg 6 without top bar A
  { digit: 7, segs: [1, 1, 1, 0, 0, 0, 0] },
  { digit: 7, segs: [1, 1, 1, 0, 0, 1, 0] }, // 7 with short top-left serif F
  { digit: 8, segs: [1, 1, 1, 1, 1, 1, 1] },
  { digit: 9, segs: [1, 1, 1, 1, 0, 1, 1] },
  { digit: 9, segs: [1, 1, 1, 0, 0, 1, 1] }, // classic 7-seg 9 without bottom bar D
];

function decodeSevenSegDigitBox(
  binary: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): { digit: string; score: number } {
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const ratio = bw / Math.max(1, bh);

  const regionInkRatio = (
    rx0: number,
    ry0: number,
    rx1: number,
    ry1: number
  ): number => {
    const sx0 = Math.max(x0, Math.floor(x0 + rx0 * bw));
    const sx1 = Math.min(x1, Math.ceil(x0 + rx1 * bw));
    const sy0 = Math.max(y0, Math.floor(y0 + ry0 * bh));
    const sy1 = Math.min(y1, Math.ceil(y0 + ry1 * bh));
    let dark = 0;
    let total = 0;
    for (let y = sy0; y <= sy1; y++) {
      for (let x = sx0; x <= sx1; x++) {
        if (binary[y * imgW + x] === 1) dark++;
        total++;
      }
    }
    return total > 0 ? dark / total : 0;
  };

  // Narrow vertical column check -> Digit '1'
  const topLeftInk = regionInkRatio(0, 0, 0.45, 0.25);
  if (ratio <= 0.36 && topLeftInk < 0.25) {
    return { digit: '1', score: 0.9 };
  }

  // Sample 7 segment zones [A, B, C, D, E, F, G]
  const segFills = [
    regionInkRatio(0.2, 0.0, 0.8, 0.22), // A: top
    regionInkRatio(0.68, 0.08, 1.0, 0.48), // B: top-right
    regionInkRatio(0.68, 0.52, 1.0, 0.92), // C: bottom-right
    regionInkRatio(0.2, 0.78, 0.8, 1.0), // D: bottom
    regionInkRatio(0.0, 0.52, 0.32, 0.92), // E: bottom-left
    regionInkRatio(0.0, 0.08, 0.32, 0.48), // F: top-left
    regionInkRatio(0.2, 0.39, 0.8, 0.61), // G: middle
  ];

  // Normalize relative to strongest active segment in this box (robust to thin/thick strokes)
  const peak = Math.max(...segFills, 0.2);
  const norm = segFills.map((v) => Math.min(1, v / (peak * 0.72)));

  let bestDigit = '0';
  let bestScore = -Infinity;

  for (const pat of SEVEN_SEGMENT_PATTERNS) {
    let score = 0;
    for (let s = 0; s < 7; s++) {
      const expected = pat.segs[s];
      score += expected === 1 ? norm[s] - 0.35 : 0.38 - norm[s];
    }
    if (score > bestScore) {
      bestScore = score;
      bestDigit = String(pat.digit);
    }
  }

  return { digit: bestDigit, score: bestScore };
}

/**
 * Thresholds a clean cropped Volume (L) image to black digits on white background,
 * isolates the main horizontal digit band (dropping small labels/borders), segments each
 * digit column left-to-right (detecting narrow `.` dots), and decodes digits 0-9.
 */
export function decodeSevenSegmentVolumeStripFromBinary(
  binary: Uint8Array,
  w: number,
  h: number
): string | null {
  // 1. Find primary horizontal digit band (tallest dark-ink band)
  const rowCounts = new Int32Array(h);
  for (let y = 2; y < h - 2; y++) {
    let count = 0;
    for (let x = 2; x < w - 2; x++) {
      if (binary[y * w + x] === 1) count++;
    }
    rowCounts[y] = count;
  }

  const rowThreshold = Math.max(3, Math.floor(w * 0.025));
  const bands: { y0: number; y1: number; ink: number }[] = [];
  let inBand = false;
  let curY0 = 0;
  let curInk = 0;

  for (let y = 2; y < h - 2; y++) {
    if (rowCounts[y] >= rowThreshold) {
      if (!inBand) {
        inBand = true;
        curY0 = y;
        curInk = 0;
      }
      curInk += rowCounts[y];
    } else if (inBand) {
      bands.push({ y0: curY0, y1: y - 1, ink: curInk });
      inBand = false;
    }
  }
  if (inBand) {
    bands.push({ y0: curY0, y1: h - 3, ink: curInk });
  }

  // Prefer substantial digit-height bands
  const minBandH = Math.max(10, Math.round(h * 0.18));
  const validBands = bands.filter((b) => b.y1 - b.y0 + 1 >= minBandH);
  if (validBands.length === 0) return null;

  // Pick the tallest/ink-richest band (the big Volume LCD digits, ignoring small printed labels)
  validBands.sort((a, b) => {
    const hA = a.y1 - a.y0;
    const hB = b.y1 - b.y0;
    if (Math.abs(hB - hA) > 6) return hB - hA;
    return b.ink - a.ink;
  });
  const band = validBands[0];
  const bandY0 = band.y0;
  const bandY1 = band.y1;
  const bandH = bandY1 - bandY0 + 1;

  // 2. Column-by-column connected component / interval segmentation inside [bandY0..bandY1]
  const colCounts = new Int32Array(w);
  for (let x = 2; x < w - 2; x++) {
    let c = 0;
    for (let y = bandY0; y <= bandY1; y++) {
      if (binary[y * w + x] === 1) c++;
    }
    colCounts[x] = c;
  }

  interface ColBox {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    isDot: boolean;
  }

  const rawBoxes: ColBox[] = [];
  let active = false;
  let sx = 0;

  for (let x = 2; x < w - 2; x++) {
    if (colCounts[x] >= 1) {
      if (!active) {
        active = true;
        sx = x;
      }
    } else if (active) {
      const ex = x - 1;
      let by0 = bandY1;
      let by1 = bandY0;
      let ink = 0;
      for (let py = bandY0; py <= bandY1; py++) {
        for (let px = sx; px <= ex; px++) {
          if (binary[py * w + px] === 1) {
            if (py < by0) by0 = py;
            if (py > by1) by1 = py;
            ink++;
          }
        }
      }
      const bw = ex - sx + 1;
      const bh = by1 - by0 + 1;
      if (ink >= 4) {
        const isSmallDot =
          bh <= bandH * 0.34 &&
          bw <= bandH * 0.34 &&
          by0 >= bandY0 + bandH * 0.58;
        if (bh >= bandH * 0.48 || isSmallDot) {
          rawBoxes.push({ x0: sx, x1: ex, y0: by0, y1: by1, isDot: isSmallDot });
        }
      }
      active = false;
    }
  }

  if (rawBoxes.length < 2) return null;

  // Merge vertically split upper/lower parts if separated by a <= 2px horizontal gap inside one digit width
  const mergedBoxes: ColBox[] = [];
  for (const box of rawBoxes) {
    const prev = mergedBoxes[mergedBoxes.length - 1];
    if (
      prev &&
      !prev.isDot &&
      !box.isDot &&
      box.x0 - prev.x1 <= 2 &&
      (prev.x1 - prev.x0 + 1 < bandH * 0.32 || box.x1 - box.x0 + 1 < bandH * 0.32) &&
      box.x1 - prev.x0 + 1 <= bandH * 0.72
    ) {
      prev.x1 = box.x1;
      prev.y0 = Math.min(prev.y0, box.y0);
      prev.y1 = Math.max(prev.y1, box.y1);
    } else {
      mergedBoxes.push({ ...box });
    }
  }

  // Decode left-to-right into digit + decimal string
  const tokens: string[] = [];
  for (const box of mergedBoxes) {
    if (box.isDot) {
      if (tokens.length > 0 && !tokens.includes('.')) {
        tokens.push('.');
      }
    } else {
      const bw = box.x1 - box.x0 + 1;
      const bh = box.y1 - box.y0 + 1;
      // Guard against two joined wide digits: if wider than ~0.85 * height, split at vertical valley
      if (bw > bh * 0.92 && bw > 14) {
        const midStart = box.x0 + Math.floor(bw * 0.32);
        const midEnd = box.x0 + Math.ceil(bw * 0.68);
        let splitX = box.x0 + Math.floor(bw * 0.5);
        let minCol = Infinity;
        for (let cx = midStart; cx <= midEnd; cx++) {
          if (colCounts[cx] < minCol) {
            minCol = colCounts[cx];
            splitX = cx;
          }
        }
        const leftDec = decodeSevenSegDigitBox(binary, w, box.x0, box.y0, splitX, box.y1);
        const rightDec = decodeSevenSegDigitBox(binary, w, splitX + 1, box.y0, box.x1, box.y1);
        tokens.push(leftDec.digit, rightDec.digit);
      } else {
        const dec = decodeSevenSegDigitBox(binary, w, box.x0, box.y0, box.x1, box.y1);
        tokens.push(dec.digit);
      }
    }
  }

  const rawJoined = tokens.join('');
  if (!/\d{2,}/.test(rawJoined)) return null;
  return rawJoined;
}

/**
 * Renders one anti-glare Volume (L) variation (3x upscale, Local Adaptive Contrast Equalization,
 * 1px blur + sharp binary threshold), AND returns both its Tesseract dataURL and decoded 7-segment string!
 */
function renderVolumeAntiGlareStripAndDecode(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  gain: number,
  sharpCutoff: number
): { ocrDataUrl: string | null; sevenSegReading: string | null } {
  const safeW = Math.max(16, Math.round(sw));
  const safeH = Math.max(16, Math.round(sh));

  // Upscale 3x with bicubic smoothing
  const targetW = Math.min(1440, Math.max(420, safeW * 3));
  const scale = targetW / safeW;
  const targetH = Math.max(36, Math.round(safeH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return { ocrDataUrl: null, sevenSegReading: null };

  workCtx.fillStyle = '#FFFFFF';
  workCtx.fillRect(0, 0, targetW, targetH);
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, sx, sy, safeW, safeH, 0, 0, targetW, targetH);

  const frame = workCtx.getImageData(0, 0, targetW, targetH);
  const pixels = frame.data;
  const pixelCount = targetW * targetH;
  const gray = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    gray[i] = Math.round(
      0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]
    );
  }

  // Anti-glare local equalization + 1px blur + sharp threshold
  const equalized = applyLocalAdaptiveContrastEqualization(gray, targetW, targetH, gain);
  const fused = blurGrayscale1px(equalized, targetW, targetH);
  const binary = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const isInk = fused[i] <= sharpCutoff ? 1 : 0;
    binary[i] = isInk;
    const val = isInk === 1 ? 0 : 255;
    const p = i * 4;
    pixels[p] = val;
    pixels[p + 1] = val;
    pixels[p + 2] = val;
    pixels[p + 3] = 255;
  }
  workCtx.putImageData(frame, 0, 0);

  // Decode 7-segment digits directly on binary buffer
  const sevenSegReading = decodeSevenSegmentVolumeStripFromBinary(
    binary,
    targetW,
    targetH
  );

  const pad = 24;
  const paddedCanvas = document.createElement('canvas');
  paddedCanvas.width = targetW + pad * 2;
  paddedCanvas.height = targetH + pad * 2;
  const paddedCtx = paddedCanvas.getContext('2d');
  if (!paddedCtx) {
    return { ocrDataUrl: workCanvas.toDataURL('image/png'), sevenSegReading };
  }

  paddedCtx.fillStyle = '#FFFFFF';
  paddedCtx.fillRect(0, 0, paddedCanvas.width, paddedCanvas.height);
  paddedCtx.drawImage(workCanvas, pad, pad);

  return {
    ocrDataUrl: paddedCanvas.toDataURL('image/png'),
    sevenSegReading,
  };
}

/**
 * Crops strictly the `Volume (L)` digit window (28%–55% height, right 70% width + cushion pass),
 * builds the compact visual preview strip for above `LITRES`, and runs local anti-glare + 7-segment decoder.
 */
function buildVolumeStripAndDecoders(
  img: HTMLImageElement,
  lcdBox: NormalizedRect
): {
  volumeOcrUrls: string[];
  sevenSegCandidates: string[];
  volumeStripPreviewDataUrl: string | null;
} {
  const rawX = Math.max(0, Math.floor(lcdBox.x * img.width));
  const rawY = Math.max(0, Math.floor(lcdBox.y * img.height));
  const rawW = Math.max(32, Math.min(img.width - rawX, Math.ceil(lcdBox.width * img.width)));
  const fullLcdH = Math.max(
    32,
    Math.min(img.height - rawY, Math.ceil(lcdBox.height * img.height))
  );

  const volX = rawX + Math.round(rawW * 0.3);
  const volW = Math.max(24, Math.round(rawW * 0.68));
  const volY = rawY + Math.round(fullLcdH * 0.28);
  const volH = Math.max(20, Math.round(fullLcdH * 0.27));

  const wideX = rawX + Math.round(rawW * 0.22);
  const wideW = Math.max(24, Math.round(rawW * 0.76));
  const wideY = rawY + Math.round(fullLcdH * 0.25);
  const wideH = Math.max(20, Math.round(fullLcdH * 0.33));

  const volumeOcrUrls: string[] = [];
  const sevenSegCandidates: string[] = [];

  const passes = [
    { x: volX, y: volY, w: volW, h: volH, gain: 4.4, cutoff: 175 },
    { x: volX, y: volY, w: volW, h: volH, gain: 3.2, cutoff: 155 },
    { x: wideX, y: wideY, w: wideW, h: wideH, gain: 4.0, cutoff: 170 },
  ];

  for (const pass of passes) {
    const res = renderVolumeAntiGlareStripAndDecode(
      img,
      pass.x,
      pass.y,
      pass.w,
      pass.h,
      pass.gain,
      pass.cutoff
    );
    if (res.ocrDataUrl) volumeOcrUrls.push(res.ocrDataUrl);
    if (res.sevenSegReading) sevenSegCandidates.push(res.sevenSegReading);
  }

  // Sharp compact visual preview strip for directly above `LITRES`
  let volumeStripPreviewDataUrl: string | null = null;
  try {
    const prevX = rawX + Math.round(rawW * 0.26);
    const prevW = Math.max(24, Math.round(rawW * 0.72));
    const prevY = rawY + Math.round(fullLcdH * 0.26);
    const prevH = Math.max(20, Math.round(fullLcdH * 0.32));

    const outW = Math.min(560, Math.max(280, prevW * 2));
    const outScale = outW / prevW;
    const outH = Math.max(24, Math.round(prevH * outScale));

    const prevCanvas = document.createElement('canvas');
    prevCanvas.width = outW;
    prevCanvas.height = outH;
    const prevCtx = prevCanvas.getContext('2d');
    if (prevCtx) {
      prevCtx.fillStyle = '#FFFFFF';
      prevCtx.fillRect(0, 0, outW, outH);
      prevCtx.imageSmoothingEnabled = true;
      prevCtx.imageSmoothingQuality = 'high';
      prevCtx.drawImage(img, prevX, prevY, prevW, prevH, 0, 0, outW, outH);
      volumeStripPreviewDataUrl = prevCanvas.toDataURL('image/jpeg', 0.88);
    }
  } catch {
    volumeStripPreviewDataUrl = null;
  }

  return {
    volumeOcrUrls,
    sevenSegCandidates,
    volumeStripPreviewDataUrl,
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
 * Checks whether OCR text contains meter-specific words (`Volume`, `Amount`, `Density`, `Rate`,
 * `Tokheim`, `Gilbarco`) and excludes paper bills/receipts (`GSTIN`, `Receipt`, `Bill`, `IndianOil`).
 */
export function isStrictDispenserMeterText(rawText: string): boolean {
  const normalized = normalizeOcrDigits(rawText);
  if (PAPER_BILL_PATTERN.test(normalized)) {
    return false;
  }
  return METER_LABEL_PATTERN.test(normalized);
}

/**
 * Enforces strict 2-decimal Volume (L) formatting (`XX.XX` or `XXX.XX`) from a raw Volume crop read:
 * - `74.39` -> `74.39`
 * - `121.01` -> `121.01`
 * - `7439` (missed dot) -> `74.39`
 * - `12101` (missed dot) -> `121.01`
 * - `1245.89` (shifted dot) -> `124.59`
 */
export function enforceVolumeTwoDecimals(
  rawToken: string
): { value: number; hasDotOrFullDigits: boolean } | null {
  const clean = rawToken.trim();
  if (!clean) return null;

  if (clean.includes('.')) {
    const num = parseFloat(clean);
    if (!Number.isFinite(num) || num <= 0) return null;

    if (num >= 10000 && num < 100000) {
      const shifted = Number((num / 100).toFixed(2));
      return shifted > 0 && shifted < 1000
        ? { value: shifted, hasDotOrFullDigits: true }
        : null;
    }
    if (num >= 1000 && num < 10000) {
      const shifted = Number((num / 10).toFixed(2));
      return shifted > 0 && shifted < 1000
        ? { value: shifted, hasDotOrFullDigits: true }
        : null;
    }
    return num < 1000
      ? { value: Number(num.toFixed(2)), hasDotOrFullDigits: true }
      : null;
  }

  const intNum = parseInt(clean, 10);
  if (!Number.isFinite(intNum) || intNum <= 0) return null;

  if (clean.length === 4 || clean.length === 5) {
    const restored = Number((intNum / 100).toFixed(2));
    return restored > 0 && restored < 1000
      ? { value: restored, hasDotOrFullDigits: true }
      : null;
  }

  if (intNum > 0 && intNum < 1000) {
    return { value: Number(intNum.toFixed(2)), hasDotOrFullDigits: false };
  }

  return null;
}

/**
 * Cross-verifies the Column-by-Column 7-Segment Decoder readings AND Tesseract PSM 7 readings
 * on the cropped `VOLUME (L) METER STRIP`, returning the exact 2-decimal `LITRES` value.
 */
export function resolveVolumeOnlyFromOcrPasses(params: {
  volumePassTexts: string[];
  sevenSegCandidates?: string[];
  fullText: string;
  activeFuelPrice?: number;
}): string | null {
  const {
    volumePassTexts,
    sevenSegCandidates = [],
    fullText,
    activeFuelPrice,
  } = params;
  const normalizedFull = normalizeOcrDigits(fullText);

  const densityMatch = normalizedFull.match(/(?:DENSITY|DEN)[^\d]{0,12}(\d{3}\.\d{1,2})/i);
  const explicitDensity = densityMatch ? parseFloat(densityMatch[1]) : null;
  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  const knownRate =
    activeFuelPrice && activeFuelPrice > 10
      ? activeFuelPrice
      : rateMatch
      ? parseFloat(rateMatch[1])
      : undefined;

  const votes = new Map<
    string,
    {
      value: number;
      score: number;
      hasDotOrFullDigits: boolean;
      fromTesseract: boolean;
      fromSevenSeg: boolean;
    }
  >();

  const tallyTokens = (rawTexts: string[], source: 'tesseract' | 'sevenSeg') => {
    for (const raw of rawTexts) {
      const cleaned = normalizeSevenSegmentDigits(raw).replace(
        /(?<=\d)\s+(?=\d)/g,
        ''
      );
      const tokens = cleaned.match(/\d+(?:\.\d{1,3})?/g) || [];
      const seenThisPass = new Set<string>();

      for (const tok of tokens) {
        const parsedRaw = parseFloat(tok);
        if (isLikelyDensity(tok, parsedRaw, explicitDensity)) continue;
        if (knownRate && Math.abs(parsedRaw - knownRate) <= 0.4) continue;

        const normalized = enforceVolumeTwoDecimals(tok);
        if (!normalized || normalized.value < 0.2 || normalized.value >= 1000) continue;

        const key = normalized.value.toFixed(2);
        if (seenThisPass.has(key)) continue;
        seenThisPass.add(key);

        const weight = normalized.hasDotOrFullDigits ? 2 : 1;
        const prev = votes.get(key);
        if (prev) {
          prev.score += weight;
          if (normalized.hasDotOrFullDigits) prev.hasDotOrFullDigits = true;
          if (source === 'tesseract') prev.fromTesseract = true;
          if (source === 'sevenSeg') prev.fromSevenSeg = true;
        } else {
          votes.set(key, {
            value: normalized.value,
            score: weight,
            hasDotOrFullDigits: normalized.hasDotOrFullDigits,
            fromTesseract: source === 'tesseract',
            fromSevenSeg: source === 'sevenSeg',
          });
        }
      }
    }
  };

  tallyTokens(sevenSegCandidates, 'sevenSeg');
  tallyTokens(volumePassTexts, 'tesseract');

  const ranked = Array.from(votes.values()).sort((a, b) => {
    // 1. Cross-verified by BOTH 7-segment decoder AND Tesseract wins immediately
    const aBoth = a.fromSevenSeg && a.fromTesseract;
    const bBoth = b.fromSevenSeg && b.fromTesseract;
    if (aBoth !== bBoth) return aBoth ? -1 : 1;
    // 2. Full 2-decimal / 4-5 digit reading beats truncated integer
    if (a.hasDotOrFullDigits !== b.hasDotOrFullDigits) {
      return a.hasDotOrFullDigits ? -1 : 1;
    }
    // 3. Higher consensus vote score
    if (a.score !== b.score) return b.score - a.score;
    return 0;
  });

  if (ranked.length > 0) {
    return ranked[0].value.toFixed(2);
  }

  // Last-resort check for explicit "VOLUME (L)" label in Pass 1 fullText
  const volLabelMatch =
    normalizedFull.match(/(\d{1,3}\.\d{2})[^\n]{0,12}\n[^\n]*(?:VOLUME|VOL\b|LITRES?|LTR)/i) ||
    normalizedFull.match(/(?:VOLUME|VOL\b|LITRES?|LTR)[^\d]{0,18}(\d{1,3}\.\d{2})/i);
  if (volLabelMatch?.[1]) {
    const fallbackVal = enforceVolumeTwoDecimals(volLabelMatch[1]);
    if (fallbackVal && fallbackVal.value >= 0.2 && fallbackVal.value < 1000) {
      return fallbackVal.value.toFixed(2);
    }
  }

  return null;
}

function matchRateFromFullTextToFuelType(
  fullText: string,
  savedPrices?: SavedFuelPriceMap
): FuelType | null {
  if (!savedPrices) return null;
  const normalizedFull = normalizeOcrDigits(fullText);
  const rateMatch = normalizedFull.match(/(?:RATE|PRICE)[^\d]{0,12}(\d{2,3}\.\d{1,2})/i);
  if (!rateMatch?.[1]) return null;

  const detectedRate = parseFloat(rateMatch[1]);
  if (!Number.isFinite(detectedRate) || detectedRate <= 10) return null;

  const entries: { type: FuelType; price: number }[] = [];
  if (savedPrices.petrol && savedPrices.petrol > 10) {
    entries.push({ type: 'petrol', price: savedPrices.petrol });
  }
  if (savedPrices.diesel && savedPrices.diesel > 10) {
    entries.push({ type: 'diesel', price: savedPrices.diesel });
  }
  if (savedPrices.powerPetrol && savedPrices.powerPetrol > 10) {
    entries.push({ type: 'powerPetrol', price: savedPrices.powerPetrol });
  }

  let best: { type: FuelType; diff: number } | null = null;
  for (const item of entries) {
    const diff = Math.abs(item.price - detectedRate);
    if (diff <= 0.55 && (!best || diff < best.diff)) {
      best = { type: item.type, diff };
    }
  }

  return best?.type ?? null;
}

/**
 * Pure helper kept for unit/text checks using the strict Meter label + Volume-only rules.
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

  const detectedLitres = resolveVolumeOnlyFromOcrPasses({
    volumePassTexts: [],
    fullText: rawText,
    activeFuelPrice: knownRate,
  });

  return {
    isMeterPhoto: true,
    detectedLitres,
    detectedAmount: null,
    rawText,
  };
}

/**
 * Compresses up to 10 images, detects ANY real-world fuel dispenser meter photo (via meter labels
 * OR backlit LCD screen with 7-segment digits while excluding paper bills/plates/nozzles),
 * renders the compact `VOLUME (L) METER STRIP` preview, and decodes `LITRES` directly using the
 * Column-by-Column 7-Segment Decoder cross-verified with 3x Tesseract PSM 7 OCR.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  activeFuelPrice?: number,
  savedFuelPrices?: SavedFuelPriceMap
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    brightRatio: number;
    fullOcrDataUrl: string | null;
    volumeOcrUrls: string[];
    sevenSegCandidates: string[];
    volumeStripPreviewDataUrl: string | null;
  }[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);

    try {
      const { img, cleanup } = await loadImageFromFile(file);
      try {
        const lcdCheck = detectBacklitLcdRegion(img);
        const fullOcrDataUrl =
          lcdCheck.detected || lcdCheck.brightRatio >= 0.025
            ? buildFullImageForLabelOcr(img)
            : null;
        const {
          volumeOcrUrls,
          sevenSegCandidates,
          volumeStripPreviewDataUrl,
        } = buildVolumeStripAndDecoders(img, lcdCheck.cropBox);

        preparedImages.push({
          hasLcd: lcdCheck.detected,
          brightRatio: lcdCheck.brightRatio,
          fullOcrDataUrl,
          volumeOcrUrls,
          sevenSegCandidates,
          volumeStripPreviewDataUrl,
        });
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        brightRatio: 0,
        fullOcrDataUrl: null,
        volumeOcrUrls: [],
        sevenSegCandidates: [],
        volumeStripPreviewDataUrl: null,
      });
    }
  }

  let detectedLitres: string | null = null;
  let detectedFuelType: FuelType | null = null;
  let meterPhotoIndex: number | null = null;
  let volumeStripPreviewDataUrl: string | null = null;

  const hasAnyCandidate = preparedImages.some(
    (item) => item.hasLcd || item.fullOcrDataUrl !== null
  );
  if (!hasAnyCandidate) {
    return {
      photoDataUrls,
      detectedLitres: null,
      detectedAmount: null,
      detectedFuelType: null,
      meterPhotoIndex: null,
      volumeStripPreviewDataUrl: null,
    };
  }

  try {
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      for (let i = 0; i < preparedImages.length; i++) {
        const item = preparedImages[i];
        if (!item.fullOcrDataUrl) {
          continue;
        }

        // Pass 1: Full-frame OCR to check paper bills vs meter labels (`Volume`, `Amount`, `Density`, `Rate`, `Tokheim`, `Gilbarco`)
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          tessedit_char_whitelist: '',
        });
        const pass1 = await worker.recognize(item.fullOcrDataUrl);
        const fullText = pass1.data?.text || '';

        // Always reject paper receipts / bills
        if (PAPER_BILL_PATTERN.test(fullText)) {
          continue;
        }

        const hasMeterLabel = METER_LABEL_PATTERN.test(normalizeOcrDigits(fullText));
        const looksLikePlateOnly =
          !hasMeterLabel && LICENSE_PLATE_PATTERN.test(fullText);
        if (looksLikePlateOnly) {
          continue;
        }

        // Must have EITHER meter labels OR a visual backlit LCD screen containing 7-segment numbers
        const hasSevenSeg = item.sevenSegCandidates.length > 0;
        if (!hasMeterLabel && !(item.hasLcd && hasSevenSeg)) {
          continue;
        }

        // Run Tesseract PSM 7 across anti-glare Volume (L) strips to cross-verify 7-segment decoder
        const volumePassTexts: string[] = [];
        try {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_LINE,
            tessedit_char_whitelist: '0123456789.',
          });

          for (const dataUrl of item.volumeOcrUrls) {
            const res = await worker.recognize(dataUrl);
            if (res.data?.text) {
              volumePassTexts.push(res.data.text);
            }
          }
        } finally {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.AUTO,
            tessedit_char_whitelist: '',
          });
        }

        const candidateFuelType = matchRateFromFullTextToFuelType(
          fullText,
          savedFuelPrices
        );
        const resolvedRate = candidateFuelType
          ? savedFuelPrices?.[candidateFuelType] ?? activeFuelPrice
          : activeFuelPrice;

        const candidateLitres = resolveVolumeOnlyFromOcrPasses({
          volumePassTexts,
          sevenSegCandidates: item.sevenSegCandidates,
          fullText,
          activeFuelPrice: resolvedRate,
        });

        // Confirm it decoded or had explicit meter labels + LCD
        if (!hasMeterLabel && !candidateLitres) {
          continue;
        }

        meterPhotoIndex = i;
        volumeStripPreviewDataUrl = item.volumeStripPreviewDataUrl;
        detectedFuelType = candidateFuelType;
        detectedLitres = candidateLitres;
        break;
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Graceful fallback if offline before tesseract language data is cached:
    // use Column-by-Column 7-Segment Decoder result directly for any visual LCD candidate!
    const fallbackIdx = preparedImages.findIndex(
      (item) => item.hasLcd && item.sevenSegCandidates.length > 0
    );
    if (fallbackIdx >= 0) {
      const item = preparedImages[fallbackIdx];
      meterPhotoIndex = fallbackIdx;
      volumeStripPreviewDataUrl = item.volumeStripPreviewDataUrl;
      detectedLitres = resolveVolumeOnlyFromOcrPasses({
        volumePassTexts: [],
        sevenSegCandidates: item.sevenSegCandidates,
        fullText: '',
        activeFuelPrice,
      });
    }
  }

  return {
    photoDataUrls,
    detectedLitres,
    detectedAmount: null,
    detectedFuelType,
    meterPhotoIndex,
    volumeStripPreviewDataUrl,
  };
}
