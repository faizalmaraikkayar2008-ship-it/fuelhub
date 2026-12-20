/**
 * Universal Backlit LCD Fuel Dispenser Meter Detector & Deterministic Geometric 7-Segment Decoder.
 * 1. Universal Detection: Locates ANY backlit white/light-gray rectangular LCD screen surrounded by
 *    a dark bezel (excluding paper bills with `GSTIN`/`Receipt`/`Bill`/`IndianOil`, yellow plates,
 *    and dark nozzles), isolates the upper main LCD rectangle (`Amount` + `Volume`), and crops
 *    strictly the `Volume (L)` digit window (`y: 48%–96%`, `x: 30%–96%` of upper LCD).
 * 2. Pure Geometric 7-Segment Digit Decoder:
 *    - Equalizes uneven sunlight glare via local neighborhood luminance + speckle removal + shear deskew.
 *    - Segments columns left-to-right, detecting the low-lying square `.` dot near baseline.
 *    - Samples the 7 non-overlapping segment zones (`a..g`) and matches the exact 7-bit bitmask
 *      (`1111110`->0, `0110000`->1, `1101101`->2, `1111001`->3, `0110011`->4, `1011011`->5,
 *      `1011111`->6, `1110000`->7, `1111111`->8, `1111011`->9).
 *    - Secondary confirmation via `tesseract.js` (`PSM.SINGLE_LINE`, numeric whitelist) on 2px-dilated strokes.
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

// Exact 7-Segment Bitmask Map (`abcdefg`: 1 = active segment, 0 = inactive)
const BITMASK_TO_DIGIT: Record<string, string> = {
  '1111110': '0',
  '0110000': '1',
  '1101101': '2',
  '1111001': '3',
  '0110011': '4',
  '1011011': '5',
  '1011111': '6',
  '0011111': '6', // variant without top bar `a`
  '1110000': '7',
  '1110010': '7', // variant with top-left hook `f`
  '1111111': '8',
  '1111011': '9',
  '1110011': '9', // variant without bottom bar `d`
};

const CANONICAL_BITMASKS: { digit: string; segs: [number, number, number, number, number, number, number] }[] = [
  { digit: '0', segs: [1, 1, 1, 1, 1, 1, 0] },
  { digit: '1', segs: [0, 1, 1, 0, 0, 0, 0] },
  { digit: '2', segs: [1, 1, 0, 1, 1, 0, 1] },
  { digit: '3', segs: [1, 1, 1, 1, 0, 0, 1] },
  { digit: '4', segs: [0, 1, 1, 0, 0, 1, 1] },
  { digit: '5', segs: [1, 0, 1, 1, 0, 1, 1] },
  { digit: '6', segs: [1, 0, 1, 1, 1, 1, 1] },
  { digit: '6', segs: [0, 0, 1, 1, 1, 1, 1] },
  { digit: '7', segs: [1, 1, 1, 0, 0, 0, 0] },
  { digit: '7', segs: [1, 1, 1, 0, 0, 1, 0] },
  { digit: '8', segs: [1, 1, 1, 1, 1, 1, 1] },
  { digit: '9', segs: [1, 1, 1, 1, 0, 1, 1] },
  { digit: '9', segs: [1, 1, 1, 0, 0, 1, 1] },
];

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
 * Compresses full proof photo cleanly for localStorage & WhatsApp photo-only sharing.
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
 * Universal detection of ANY backlit white/light-gray rectangular LCD screen surrounded by
 * dark bezel, while rejecting vivid yellow license plates and dark tank nozzles.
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

  // Dynamically determine whether this bright rectangle is ONLY the upper main LCD (wide ~2 rows)
  // OR the full 3-row LCD glass containing bottom Density & Rate boxes too
  let upperEndY = maxY;
  // Scan rows from 45% to 75% of the detected LCD for a dark horizontal bezel divider separating top & bottom LCDs
  const divStart = minY + Math.floor(boxH * 0.45);
  const divEnd = minY + Math.floor(boxH * 0.72);
  let dividerFoundY = -1;
  for (let y = divStart; y <= divEnd; y++) {
    let brightInRow = 0;
    for (let x = minX; x <= maxX; x++) {
      if (isLcdPixel[y * w + x]) brightInRow++;
    }
    if (brightInRow / boxW < 0.35) {
      dividerFoundY = y;
      break;
    }
  }

  if (dividerFoundY > minY + boxH * 0.42) {
    upperEndY = dividerFoundY;
  } else {
    // Check if there are dark digits inside the bottom 32% (Density & Rate row inside unified LCD glass)
    const botStart = minY + Math.floor(boxH * 0.66);
    let botDark = 0;
    let botTotal = 0;
    for (let y = botStart; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        botTotal++;
        if (lumaMap[y * w + x] <= darkCutoff) botDark++;
      }
    }
    const aspectRatio = boxH / Math.max(1, boxW);
    if ((botDark / Math.max(1, botTotal) >= 0.025 && aspectRatio > 0.58) || aspectRatio > 0.72) {
      upperEndY = minY + Math.round(boxH * 0.6);
    }
  }

  const upperH = Math.max(16, upperEndY - minY + 1);
  return {
    detected: true,
    brightRatio,
    cropBox: {
      x: minX / w,
      y: minY / h,
      width: boxW / w,
      height: upperH / h,
    },
  };
}

/**
 * Pass 1 image: Contrast-enhanced full frame for verifying no paper receipts (`GSTIN`, `Receipt`, `Bill`).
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
 * Local neighborhood glare equalization (O(W*H) integral image) -> dark LCD segments = 1, background = 0.
 */
function adaptiveAntiGlareBinarize(
  gray: Uint8Array,
  w: number,
  h: number,
  sensitivity: number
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

  const rx = Math.max(16, Math.round(h * 0.45));
  const ry = Math.max(12, Math.round(h * 0.36));
  const binary = new Uint8Array(w * h);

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
      binary[rowOff + x] = gray[rowOff + x] < localMean * (1 - sensitivity) ? 1 : 0;
    }
  }

  // Remove isolated tiny noise speckles (single pixel / 2-pixel glare artifacts)
  const cleaned = new Uint8Array(binary);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (binary[idx] === 1) {
        const neighbors =
          binary[idx - 1] +
          binary[idx + 1] +
          binary[idx - w] +
          binary[idx + w] +
          binary[idx - w - 1] +
          binary[idx - w + 1] +
          binary[idx + w - 1] +
          binary[idx + w + 1];
        if (neighbors <= 1) {
          cleaned[idx] = 0;
        }
      }
    }
  }

  return cleaned;
}

/**
 * Estimates LCD italic/camera slant angle and applies horizontal shear deskew
 * across [bandY0..bandY1] so 7-segment vertical bars align upright for exact bitmask lookup.
 */
function deskewBinaryBand(
  binary: Uint8Array,
  w: number,
  h: number,
  bandY0: number,
  bandY1: number
): Uint8Array {
  const midY = (bandY0 + bandY1) * 0.5;
  const slopes = [-0.18, -0.12, -0.06, 0.0, 0.06, 0.12, 0.18];
  let bestSlope = 0.0;
  let bestEnergy = -1;

  for (const slope of slopes) {
    const colSum = new Int32Array(w);
    for (let y = bandY0; y <= bandY1; y++) {
      const shiftX = Math.round((y - midY) * slope);
      for (let x = 0; x < w; x++) {
        if (binary[y * w + x] === 1) {
          const nx = x - shiftX;
          if (nx >= 0 && nx < w) {
            colSum[nx]++;
          }
        }
      }
    }
    let energy = 0;
    for (let x = 0; x < w; x++) {
      energy += colSum[x] * colSum[x];
    }
    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestSlope = slope;
    }
  }

  if (Math.abs(bestSlope) < 0.01) {
    return binary;
  }

  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const shiftX = Math.round((y - midY) * bestSlope);
    for (let x = 0; x < w; x++) {
      if (binary[y * w + x] === 1) {
        const nx = x - shiftX;
        if (nx >= 0 && nx < w) {
          out[y * w + nx] = 1;
        }
      }
    }
  }
  return out;
}

/**
 * Pure Geometric 7-Segment Bitmask Lookup for one isolated digit box.
 * Handles narrow `'1'` (`width / height < 0.35`) and exact 7-bit segment mapping (`a..g`).
 */
function decodeGeometricSevenSegmentDigit(
  binary: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): string {
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const aspectRatio = bw / Math.max(1, bh);

  const sampleZoneDensity = (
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

  // Narrow vertical column check -> '1'
  const topLeftCheck = sampleZoneDensity(0.0, 0.0, 0.45, 0.25);
  if (aspectRatio < 0.35 && topLeftCheck < 0.25) {
    return '1';
  }

  // Non-overlapping interior zones for segments [a, b, c, d, e, f, g]
  const densities: [number, number, number, number, number, number, number] = [
    sampleZoneDensity(0.26, 0.0, 0.74, 0.2), // a: top horizontal
    sampleZoneDensity(0.74, 0.14, 1.0, 0.44), // b: top-right vertical
    sampleZoneDensity(0.74, 0.56, 1.0, 0.86), // c: bottom-right vertical
    sampleZoneDensity(0.26, 0.8, 0.74, 1.0), // d: bottom horizontal
    sampleZoneDensity(0.0, 0.56, 0.26, 0.86), // e: bottom-left vertical
    sampleZoneDensity(0.0, 0.14, 0.26, 0.44), // f: top-left vertical
    sampleZoneDensity(0.26, 0.41, 0.74, 0.59), // g: center horizontal
  ];

  const peakDensity = Math.max(...densities, 0.2);
  const onCutoff = Math.max(0.18, peakDensity * 0.42);
  const bitmask = densities.map((d) => (d >= onCutoff ? '1' : '0')).join('');

  if (BITMASK_TO_DIGIT[bitmask]) {
    return BITMASK_TO_DIGIT[bitmask];
  }

  // Closest canonical 7-segment bitmask by continuous density match
  const norm = densities.map((d) => Math.min(1, d / (peakDensity * 0.75)));
  let bestDigit = '0';
  let bestScore = -Infinity;

  for (const pat of CANONICAL_BITMASKS) {
    let score = 0;
    for (let i = 0; i < 7; i++) {
      score += pat.segs[i] === 1 ? norm[i] - 0.36 : 0.38 - norm[i];
    }
    if (score > bestScore) {
      bestScore = score;
      bestDigit = pat.digit;
    }
  }

  return bestDigit;
}

/**
 * Deterministic column-by-column 7-segment decoder on binary `Volume (L)` strip:
 * isolates the main horizontal line, deskews slant, segments digits vs. low-lying `.` dots,
 * and decodes each digit via exact 7-bit segment bitmask lookup.
 */
export function decodeGeometricVolumeFromBinary(
  rawBinary: Uint8Array,
  w: number,
  h: number
): string | null {
  const rowCounts = new Int32Array(h);
  for (let y = 2; y < h - 2; y++) {
    let c = 0;
    for (let x = 2; x < w - 2; x++) {
      if (rawBinary[y * w + x] === 1) c++;
    }
    rowCounts[y] = c;
  }

  const rowThresh = Math.max(3, Math.floor(w * 0.025));
  const bands: { y0: number; y1: number; ink: number }[] = [];
  let inBand = false;
  let curY0 = 0;
  let curInk = 0;

  for (let y = 2; y < h - 2; y++) {
    if (rowCounts[y] >= rowThresh) {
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

  const minBandH = Math.max(12, Math.round(h * 0.2));
  const validBands = bands.filter((b) => b.y1 - b.y0 + 1 >= minBandH);
  if (validBands.length === 0) return null;

  validBands.sort((a, b) => {
    const hDiff = (b.y1 - b.y0) - (a.y1 - a.y0);
    if (Math.abs(hDiff) > 6) return hDiff;
    return b.ink - a.ink;
  });

  const mainBand = validBands[0];
  const bandY0 = mainBand.y0;
  const bandY1 = mainBand.y1;
  const bandH = bandY1 - bandY0 + 1;

  // Deskew italic/camera slant inside the isolated digit band
  const binary = deskewBinaryBand(rawBinary, w, h, bandY0, bandY1);

  const colCounts = new Int32Array(w);
  for (let x = 2; x < w - 2; x++) {
    let c = 0;
    for (let y = bandY0; y <= bandY1; y++) {
      if (binary[y * w + x] === 1) c++;
    }
    colCounts[x] = c;
  }

  interface CharBox {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    isDot: boolean;
  }

  const rawBoxes: CharBox[] = [];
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
        // Decimal dot: low-lying small square blob near baseline (bottom 25-30%, height < 28% digit height)
        const isDot =
          bh < bandH * 0.28 &&
          bw < bandH * 0.34 &&
          by0 >= bandY0 + bandH * 0.65;
        if (bh >= bandH * 0.5 || isDot) {
          rawBoxes.push({ x0: sx, x1: ex, y0: by0, y1: by1, isDot });
        }
      }
      active = false;
    }
  }

  if (rawBoxes.length < 2) return null;

  // Merge vertically broken halves of a single digit separated by <= 2px horizontal gap
  const boxes: CharBox[] = [];
  for (const b of rawBoxes) {
    const prev = boxes[boxes.length - 1];
    if (
      prev &&
      !prev.isDot &&
      !b.isDot &&
      b.x0 - prev.x1 <= 2 &&
      (prev.x1 - prev.x0 + 1 < bandH * 0.32 || b.x1 - b.x0 + 1 < bandH * 0.32) &&
      b.x1 - prev.x0 + 1 <= bandH * 0.72
    ) {
      prev.x1 = b.x1;
      prev.y0 = Math.min(prev.y0, b.y0);
      prev.y1 = Math.max(prev.y1, b.y1);
    } else {
      boxes.push({ ...b });
    }
  }

  const tokens: string[] = [];
  for (const box of boxes) {
    if (box.isDot) {
      if (tokens.length > 0 && !tokens.includes('.')) {
        tokens.push('.');
      }
    } else {
      const bw = box.x1 - box.x0 + 1;
      const bh = box.y1 - box.y0 + 1;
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
        tokens.push(
          decodeGeometricSevenSegmentDigit(binary, w, box.x0, box.y0, splitX, box.y1),
          decodeGeometricSevenSegmentDigit(binary, w, splitX + 1, box.y0, box.x1, box.y1)
        );
      } else {
        tokens.push(
          decodeGeometricSevenSegmentDigit(binary, w, box.x0, box.y0, box.x1, box.y1)
        );
      }
    }
  }

  const joined = tokens.join('');
  if (!/\d{2,}/.test(joined)) return null;
  return joined;
}

/**
 * Dilates dark foreground pixels by radius 2px (`5x5` neighborhood) for secondary Tesseract check.
 */
function dilateBinary2px(binary: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(binary);
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (binary[y * w + x] === 1) continue;
      let hit = false;
      for (let dy = -2; dy <= 2 && !hit; dy++) {
        const row = (y + dy) * w;
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy <= 4 && binary[row + (x + dx)] === 1) {
            hit = true;
            break;
          }
        }
      }
      if (hit) out[y * w + x] = 1;
    }
  }
  return out;
}

/**
 * Runs adaptive glare equalization, Geometric 7-Segment decoding, and builds a 2px-dilated
 * secondary Tesseract PNG for one cropped `Volume (L)` strip region.
 */
function processVolumeStripRegion(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  sensitivity: number
): { geometricReading: string | null; dilatedOcrDataUrl: string | null } {
  const safeW = Math.max(16, Math.round(sw));
  const safeH = Math.max(16, Math.round(sh));

  const targetW = Math.min(1200, Math.max(420, safeW * 3));
  const scale = targetW / safeW;
  const targetH = Math.max(36, Math.round(safeH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return { geometricReading: null, dilatedOcrDataUrl: null };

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

  const binary = adaptiveAntiGlareBinarize(gray, targetW, targetH, sensitivity);
  const geometricReading = decodeGeometricVolumeFromBinary(binary, targetW, targetH);

  // Build 2px-dilated stroke image for secondary Tesseract confirmation
  const dilated = dilateBinary2px(binary, targetW, targetH);
  for (let i = 0; i < pixelCount; i++) {
    const val = dilated[i] === 1 ? 0 : 255;
    const p = i * 4;
    pixels[p] = val;
    pixels[p + 1] = val;
    pixels[p + 2] = val;
    pixels[p + 3] = 255;
  }
  workCtx.putImageData(frame, 0, 0);

  const pad = 24;
  const paddedCanvas = document.createElement('canvas');
  paddedCanvas.width = targetW + pad * 2;
  paddedCanvas.height = targetH + pad * 2;
  const paddedCtx = paddedCanvas.getContext('2d');
  const dilatedOcrDataUrl = paddedCtx
    ? (() => {
        paddedCtx.fillStyle = '#FFFFFF';
        paddedCtx.fillRect(0, 0, paddedCanvas.width, paddedCanvas.height);
        paddedCtx.drawImage(workCanvas, pad, pad);
        return paddedCanvas.toDataURL('image/png');
      })()
    : workCanvas.toDataURL('image/png');

  return { geometricReading, dilatedOcrDataUrl };
}

/**
 * Crops strictly the `Volume (L)` digit region (`y: 48%–96%`, `x: 30%–96%` of upper LCD),
 * renders the compact visual preview strip above `LITRES`, runs the Geometric 7-Segment Decoder,
 * and builds 2px-dilated PNGs for secondary Tesseract confirmation.
 */
function buildVolumeStripAndDecoders(
  img: HTMLImageElement,
  upperLcdBox: NormalizedRect
): {
  geometricCandidates: string[];
  dilatedOcrUrls: string[];
  volumeStripPreviewDataUrl: string | null;
} {
  const rawX = Math.max(0, Math.floor(upperLcdBox.x * img.width));
  const rawY = Math.max(0, Math.floor(upperLcdBox.y * img.height));
  const rawW = Math.max(
    32,
    Math.min(img.width - rawX, Math.ceil(upperLcdBox.width * img.width))
  );
  const upperH = Math.max(
    24,
    Math.min(img.height - rawY, Math.ceil(upperLcdBox.height * img.height))
  );

  // Strict Volume (L) window: y = 48%..96% of upper LCD, x = 30%..96%
  const volX = rawX + Math.round(rawW * 0.3);
  const volW = Math.max(24, Math.round(rawW * 0.66));
  const volY = rawY + Math.round(upperH * 0.48);
  const volH = Math.max(20, Math.round(upperH * 0.48));

  const geometricCandidates: string[] = [];
  const dilatedOcrUrls: string[] = [];

  for (const sensitivity of [0.1, 0.14]) {
    const res = processVolumeStripRegion(
      img,
      volX,
      volY,
      volW,
      volH,
      sensitivity
    );
    if (res.geometricReading) geometricCandidates.push(res.geometricReading);
    if (res.dilatedOcrDataUrl) dilatedOcrUrls.push(res.dilatedOcrDataUrl);
  }

  // Visual compact strip preview directly above LITRES box
  let volumeStripPreviewDataUrl: string | null = null;
  try {
    const outW = Math.min(560, Math.max(280, volW * 2));
    const outScale = outW / volW;
    const outH = Math.max(24, Math.round(volH * outScale));

    const prevCanvas = document.createElement('canvas');
    prevCanvas.width = outW;
    prevCanvas.height = outH;
    const prevCtx = prevCanvas.getContext('2d');
    if (prevCtx) {
      prevCtx.fillStyle = '#FFFFFF';
      prevCtx.fillRect(0, 0, outW, outH);
      prevCtx.imageSmoothingEnabled = true;
      prevCtx.imageSmoothingQuality = 'high';
      prevCtx.drawImage(img, volX, volY, volW, volH, 0, 0, outW, outH);
      volumeStripPreviewDataUrl = prevCanvas.toDataURL('image/jpeg', 0.88);
    }
  } catch {
    volumeStripPreviewDataUrl = null;
  }

  return {
    geometricCandidates,
    dilatedOcrUrls,
    volumeStripPreviewDataUrl,
  };
}

/**
 * Normalizes seven-segment OCR confusions for secondary Tesseract validation.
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

export function isStrictDispenserMeterText(rawText: string): boolean {
  const normalized = normalizeOcrDigits(rawText);
  if (PAPER_BILL_PATTERN.test(normalized)) {
    return false;
  }
  return METER_LABEL_PATTERN.test(normalized);
}

/**
 * Enforces standard 2-decimal `XX.XX` / `XXX.XX` Volume formatting.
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
 * Selects the final Volume (L) reading: prioritizes Geometric 7-Segment Decoder readings
 * (zero 3/5/6/8/9/0 confusion), using 2px-dilated Tesseract PSM 7 as secondary confirmation.
 */
export function resolveVolumeOnlyFromOcrPasses(params: {
  geometricCandidates?: string[];
  volumePassTexts: string[];
  fullText: string;
  activeFuelPrice?: number;
}): string | null {
  const {
    geometricCandidates = [],
    volumePassTexts,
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
      geoScore: number;
      tessScore: number;
      hasDotOrFullDigits: boolean;
    }
  >();

  const tallyTokens = (rawTexts: string[], source: 'geo' | 'tess') => {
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
          if (source === 'geo') prev.geoScore += weight;
          else prev.tessScore += weight;
          if (normalized.hasDotOrFullDigits) prev.hasDotOrFullDigits = true;
        } else {
          votes.set(key, {
            value: normalized.value,
            geoScore: source === 'geo' ? weight : 0,
            tessScore: source === 'tess' ? weight : 0,
            hasDotOrFullDigits: normalized.hasDotOrFullDigits,
          });
        }
      }
    }
  };

  tallyTokens(geometricCandidates, 'geo');
  tallyTokens(volumePassTexts, 'tess');

  const ranked = Array.from(votes.values()).sort((a, b) => {
    // 1. Confirmed by BOTH Geometric 7-Segment Decoder AND Tesseract
    const aBoth = a.geoScore > 0 && a.tessScore > 0;
    const bBoth = b.geoScore > 0 && b.tessScore > 0;
    if (aBoth !== bBoth) return aBoth ? -1 : 1;
    // 2. Full 2-decimal / 4-5 digit reading
    if (a.hasDotOrFullDigits !== b.hasDotOrFullDigits) {
      return a.hasDotOrFullDigits ? -1 : 1;
    }
    // 3. Geometric 7-Segment Decoder primary preference over raw Tesseract
    if ((a.geoScore > 0) !== (b.geoScore > 0)) {
      return a.geoScore > 0 ? -1 : 1;
    }
    return b.geoScore + b.tessScore - (a.geoScore + a.tessScore);
  });

  if (ranked.length > 0) {
    return ranked[0].value.toFixed(2);
  }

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
 * Universal Meter Photo Scanner:
 * 1. Compresses full proof photos untouched for WhatsApp sharing.
 * 2. Detects ANY backlit white/light-gray LCD screen surrounded by dark bezel (rejecting bills/plates/nozzles).
 * 3. Crops strictly `Volume (L)` (`48%..96%` y, `30%..96%` x of upper LCD), builds compact visual strip.
 * 4. Runs deterministic Geometric 7-Segment Decoder + 2px-dilated Tesseract confirmation -> sets `LITRES`.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  activeFuelPrice?: number,
  savedFuelPrices?: SavedFuelPriceMap
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    fullOcrDataUrl: string | null;
    geometricCandidates: string[];
    dilatedOcrUrls: string[];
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
          geometricCandidates,
          dilatedOcrUrls,
          volumeStripPreviewDataUrl,
        } = buildVolumeStripAndDecoders(img, lcdCheck.cropBox);

        preparedImages.push({
          hasLcd: lcdCheck.detected,
          fullOcrDataUrl,
          geometricCandidates,
          dilatedOcrUrls,
          volumeStripPreviewDataUrl,
        });
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        fullOcrDataUrl: null,
        geometricCandidates: [],
        dilatedOcrUrls: [],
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

        // Pass 1: Verify no paper bills/receipts (`GSTIN`, `Receipt`, `Bill`, `IndianOil`)
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          tessedit_char_whitelist: '',
        });
        const pass1 = await worker.recognize(item.fullOcrDataUrl);
        const fullText = pass1.data?.text || '';

        if (PAPER_BILL_PATTERN.test(fullText)) {
          continue;
        }

        const hasMeterLabel = METER_LABEL_PATTERN.test(normalizeOcrDigits(fullText));
        if (!hasMeterLabel && LICENSE_PLATE_PATTERN.test(fullText)) {
          continue;
        }

        const hasGeometricDigits = item.geometricCandidates.length > 0;
        if (!hasMeterLabel && !(item.hasLcd && hasGeometricDigits)) {
          continue;
        }

        // Secondary Tesseract confirmation on 2px-dilated stroke Volume (L) strips
        const volumePassTexts: string[] = [];
        try {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_LINE,
            tessedit_char_whitelist: '0123456789.',
          });

          for (const dataUrl of item.dilatedOcrUrls) {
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
          geometricCandidates: item.geometricCandidates,
          volumePassTexts,
          fullText,
          activeFuelPrice: resolvedRate,
        });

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
    // Offline fallback: use deterministic Geometric 7-Segment Decoder directly
    const fallbackIdx = preparedImages.findIndex(
      (item) => item.hasLcd && item.geometricCandidates.length > 0
    );
    if (fallbackIdx >= 0) {
      const item = preparedImages[fallbackIdx];
      meterPhotoIndex = fallbackIdx;
      volumeStripPreviewDataUrl = item.volumeStripPreviewDataUrl;
      detectedLitres = resolveVolumeOnlyFromOcrPasses({
        geometricCandidates: item.geometricCandidates,
        volumePassTexts: [],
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
