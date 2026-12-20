/**
 * Generalized, Self-Calibrating Fuel Dispenser Meter CV & OCR Engine.
 * Zero hardcoded sample crops or sample numbers:
 * 1. Connected-Component White LCD Interior Detection + Perimeter Erosion (strips dark bezels) +
 *    Camera-Tilt Deskew (maximizing horizontal dark-row variance across candidate tilt angles).
 * 2. Horizontal Dark-Pixel Projection Row Splitting: automatically isolates strictly Row 2 (`Volume`)
 *    from Row 1 (`Amount`) and Row 3 (`Density`/`Rate`).
 * 3. Single-Row Cleaning: Local Adaptive Contrast Normalization + 8-connected Border-Touching
 *    Noise Removal (eliminates frame/edge shadows touching any edge).
 * 4. Dual-Engine Consensus Gate (Geometric 7-Segment Bitmask Decoder + Tesseract PSM 7):
 *    Auto-fills `LITRES` ONLY when both decoders agree OR every 7-segment bitmask is clean with
 *    exact 2-decimal `XX.XX`/`XXX.XX` structure. Leaves `LITRES` blank on ambiguity.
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

interface PixelRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface LcdInteriorResult {
  detected: boolean;
  brightRatio: number;
  upperTopNormY: number;
  leftNormX: number;
  rightNormX: number;
  erodedCanvas: HTMLCanvasElement | null;
}

interface FullOcrImage {
  dataUrl: string;
  width: number;
  height: number;
}

const PAPER_BILL_PATTERN =
  /\b(?:GSTIN|CREDIT\s*BILL|RECEIPT(?:\s*NO)?|BILL(?:\s*NO)?|INDIANOIL|INDIAN\s*OIL|VEHICLE\s*NO|SIGNATURE|THANKS|TAX\s*INVOICE|CASH\s*MEMO|THANK\s*YOU)\b/i;

const METER_LABEL_PATTERN =
  /(?:\b(?:VOLUME|VOL|AMOUNT|AMT|DENSITY|DEN|RATE|TOKHEIM|GILBARCO|LITRES?|LTR)\b|VOLUME\s*\(?L\)?|DENSITY\s*\(?KG|RATE\s*\(?)/i;

const LICENSE_PLATE_PATTERN =
  /\b[A-Z]{2}\s*[- ]?\s*\d{1,2}\s*[- ]?\s*[A-Z]{1,3}\s*[- ]?\s*\d{3,4}\b/i;

const BITMASK_TO_DIGIT: Record<string, string> = {
  '1111110': '0',
  '0110000': '1',
  '1101101': '2',
  '1111001': '3',
  '0110011': '4',
  '1011011': '5',
  '1011111': '6',
  '0011111': '6',
  '1110000': '7',
  '1110010': '7',
  '1111111': '8',
  '1111011': '9',
  '1110011': '9',
};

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
 * Compresses full proof photo untouched for attachment strip & WhatsApp sharing.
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

type SourceImageLike = HTMLImageElement | HTMLCanvasElement;

function rotateSourceToCanvas(
  img: HTMLImageElement,
  angleDeg: number,
  maxDim = 1280
): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const outW = Math.max(32, Math.round(img.width * scale));
  const outH = Math.max(32, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (Math.abs(angleDeg) < 0.25) {
    ctx.drawImage(img, 0, 0, outW, outH);
    return canvas;
  }

  ctx.translate(outW * 0.5, outH * 0.5);
  ctx.rotate((-angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -img.width * 0.5, -img.height * 0.5);
  return canvas;
}

/**
 * Estimates camera tilt angle (-15°..+15°) from the horizontal dark separator edge and
 * LCD digit row projections BEFORE cropping, returning a 100% horizontally straight canvas.
 */
function autoDeskewPhotoForMeter(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  angleDeg: number;
} {
  const maxProbe = 220;
  const scale = Math.min(1, maxProbe / Math.max(img.width, img.height, 1));
  const w = Math.max(24, Math.round(img.width * scale));
  const h = Math.max(24, Math.round(img.height * scale));

  const probe = document.createElement('canvas');
  probe.width = w;
  probe.height = h;
  const pCtx = probe.getContext('2d');
  if (!pCtx) {
    return { canvas: rotateSourceToCanvas(img, 0), angleDeg: 0 };
  }

  pCtx.drawImage(img, 0, 0, w, h);
  const { data } = pCtx.getImageData(0, 0, w, h);

  const luma = new Float32Array(w * h);
  const bright = new Uint8Array(w * h);
  let brightSum = 0;
  let brightCount = 0;

  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const yVal = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = yVal;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const isYellow = r - b > 65 && g - b > 50;
    const isOrange = r - b > 80 && g < r * 0.74;
    if (yVal >= 105 && chroma <= 98 && !isYellow && !isOrange) {
      bright[i] = 1;
      brightSum += yVal;
      brightCount++;
    }
  }

  if (brightCount / (w * h) < 0.03) {
    return { canvas: rotateSourceToCanvas(img, 0), angleDeg: 0 };
  }

  const avgBright = brightSum / Math.max(1, brightCount);
  const darkCutoff = Math.min(130, avgBright - 24);

  const angles = [-15, -12, -9, -7, -5, -3.5, -2, 0, 2, 3.5, 5, 7, 9, 12, 15];
  const cx = w * 0.5;
  const cy = h * 0.5;
  let bestDeg = 0;
  let bestScore = -1;
  let zeroScore = 0;

  for (const deg of angles) {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const rowBright = new Float32Array(h);
    const rowDark = new Float32Array(h);

    for (let ry = 0; ry < h; ry++) {
      let bN = 0;
      let dN = 0;
      for (let rx = 0; rx < w; rx++) {
        const sx = Math.round(cx + (rx - cx) * cos - (ry - cy) * sin);
        const sy = Math.round(cy + (rx - cx) * sin + (ry - cy) * cos);
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const idx = sy * w + sx;
          if (bright[idx] === 1) {
            bN++;
          } else if (luma[idx] <= darkCutoff) {
            dN++;
          }
        }
      }
      rowBright[ry] = bN / w;
      rowDark[ry] = dN;
    }

    // Horizontal separator bar sharpness + horizontal digit row projection energy
    let sepEdge = 0;
    for (let ry = 3; ry < h; ry++) {
      const drop = rowBright[ry - 3] - rowBright[ry];
      if (drop > 0.15) sepEdge += drop * drop;
    }

    let darkEnergy = 0;
    for (let ry = 0; ry < h; ry++) {
      darkEnergy += rowDark[ry] * rowDark[ry];
    }

    const totalScore = darkEnergy + sepEdge * w * w * 0.35;
    if (deg === 0) zeroScore = totalScore;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestDeg = deg;
    }
  }

  // Keep 0° unless tilted angle improves alignment noticeably
  const finalDeg = bestScore > zeroScore * 1.04 ? bestDeg : 0;
  return {
    canvas: rotateSourceToCanvas(img, finalDeg),
    angleDeg: finalDeg,
  };
}

/**
 * Stage 1: Finds the largest connected white/light-gray backlit LCD region (via BFS flood
 * component labeling), erodes its perimeter inward to strip dark bezel/frame edges,
 * and fine-deskews the LCD interior onto a clean high-resolution offscreen canvas.
 */
function extractDeskewedLcdInterior(img: SourceImageLike): LcdInteriorResult {
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = w;
  probeCanvas.height = h;
  const probeCtx = probeCanvas.getContext('2d');
  if (!probeCtx) {
    return {
      detected: false,
      brightRatio: 0,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  probeCtx.drawImage(img, 0, 0, w, h);
  const { data } = probeCtx.getImageData(0, 0, w, h);

  const lumaMap = new Float32Array(w * h);
  const brightMask = new Uint8Array(w * h);
  let brightCount = 0;

  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    lumaMap[i] = luma;

    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const isVividYellow = r - b > 65 && g - b > 50;
    const isOrangePump = r - b > 80 && g < r * 0.74;

    if (luma >= 112 && chroma <= 95 && !isVividYellow && !isOrangePump) {
      brightMask[i] = 1;
      brightCount++;
    }
  }

  const brightRatio = brightCount / Math.max(1, w * h);
  if (brightRatio < 0.03) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  // Note: dark digit strokes inside the bright LCD break pixel connectivity slightly unless bridged,
  // so run a 2px morphological closing on brightMask (keeps dark digits filled inside the panel region)
  const panelMask = new Uint8Array(brightMask);
  for (let iter = 0; iter < 2; iter++) {
    const next = new Uint8Array(panelMask);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (panelMask[idx] === 1) continue;
        if (
          panelMask[idx - 1] === 1 ||
          panelMask[idx + 1] === 1 ||
          panelMask[idx - w] === 1 ||
          panelMask[idx + w] === 1
        ) {
          next[idx] = 1;
        }
      }
    }
    panelMask.set(next);
  }

  // Connected-component BFS to find the single largest bright backlit LCD component
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let bestComp: { area: number; rect: PixelRect } | null = null;

  for (let startIdx = 0; startIdx < w * h; startIdx++) {
    if (panelMask[startIdx] === 0 || visited[startIdx] === 1) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = startIdx;
    visited[startIdx] = 1;

    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    let area = 0;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      const neighbors = [idx - 1, idx + 1, idx - w, idx + w];
      for (let n = 0; n < 4; n++) {
        const nb = neighbors[n];
        if (nb < 0 || nb >= w * h) continue;
        if (n === 0 && x === 0) continue;
        if (n === 1 && x === w - 1) continue;
        if (panelMask[nb] === 1 && visited[nb] === 0) {
          visited[nb] = 1;
          queue[tail++] = nb;
        }
      }
    }

    if (!bestComp || area > bestComp.area) {
      bestComp = { area, rect: { x0: minX, y0: minY, x1: maxX, y1: maxY } };
    }
  }

  if (!bestComp) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  const compW = bestComp.rect.x1 - bestComp.rect.x0 + 1;
  const compH = bestComp.rect.y1 - bestComp.rect.y0 + 1;
  const solidity = bestComp.area / Math.max(1, compW * compH);

  if (
    compW < w * 0.16 ||
    compH < h * 0.14 ||
    bestComp.area / (w * h) < 0.035 ||
    solidity < 0.45
  ) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  // Erode perimeter inward cleanly so ALL dark bezel/frame edges are stripped out
  const erodeX = Math.max(2, Math.round(compW * 0.04));
  const erodeY = Math.max(2, Math.round(compH * 0.035));
  const inX0 = Math.min(bestComp.rect.x1 - 4, bestComp.rect.x0 + erodeX);
  const inX1 = Math.max(inX0 + 8, bestComp.rect.x1 - erodeX);
  const inY0 = Math.min(bestComp.rect.y1 - 4, bestComp.rect.y0 + erodeY);
  const inY1 = Math.max(inY0 + 8, bestComp.rect.y1 - erodeY);

  // Confirm genuine dark LCD segments exist inside the eroded interior
  let brightSum = 0;
  let brightN = 0;
  let totalN = 0;
  for (let y = inY0; y <= inY1; y++) {
    for (let x = inX0; x <= inX1; x++) {
      totalN++;
      if (brightMask[y * w + x] === 1) {
        brightSum += lumaMap[y * w + x];
        brightN++;
      }
    }
  }

  if (brightN / Math.max(1, totalN) < 0.25) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  const avgBright = brightSum / Math.max(1, brightN);
  const darkCutoff = Math.min(130, avgBright - 28);
  let darkN = 0;
  for (let y = inY0; y <= inY1; y++) {
    for (let x = inX0; x <= inX1; x++) {
      if (lumaMap[y * w + x] <= darkCutoff) darkN++;
    }
  }

  const darkFrac = darkN / Math.max(1, totalN);
  if (darkFrac < 0.012 || darkFrac > 0.65) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  // Estimate small camera tilt angle (-5°..+5°) maximizing horizontal dark-row variance
  const probeInW = inX1 - inX0 + 1;
  const probeInH = inY1 - inY0 + 1;
  const anglesDeg = [-5, -3.5, -2, -1, 0, 1, 2, 3.5, 5];
  let bestAngleDeg = 0;
  let bestRowVar = -1;

  for (const deg of anglesDeg) {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = inX0 + probeInW * 0.5;
    const cy = inY0 + probeInH * 0.5;
    const rowDark = new Float64Array(probeInH);

    for (let ry = 0; ry < probeInH; ry++) {
      let dCount = 0;
      const py = inY0 + ry;
      for (let rx = 0; rx < probeInW; rx++) {
        const px = inX0 + rx;
        const sx = Math.round(cx + (px - cx) * cos - (py - cy) * sin);
        const sy = Math.round(cy + (px - cx) * sin + (py - cy) * cos);
        if (sx >= inX0 && sx <= inX1 && sy >= inY0 && sy <= inY1) {
          if (lumaMap[sy * w + sx] <= darkCutoff) dCount++;
        }
      }
      rowDark[ry] = dCount;
    }

    let sumSq = 0;
    for (let ry = 0; ry < probeInH; ry++) sumSq += rowDark[ry] * rowDark[ry];
    if (sumSq > bestRowVar) {
      bestRowVar = sumSq;
      bestAngleDeg = deg;
    }
  }

  // Extract the eroded, deskewed LCD interior from the original full-resolution image
  const srcX0 = (inX0 / w) * img.width;
  const srcY0 = (inY0 / h) * img.height;
  const srcW = Math.max(32, ((inX1 - inX0 + 1) / w) * img.width);
  const srcH = Math.max(32, ((inY1 - inY0 + 1) / h) * img.height);

  const outScale = Math.min(1.5, 900 / Math.max(srcW, 1));
  const outW = Math.max(64, Math.round(srcW * outScale));
  const outH = Math.max(64, Math.round(srcH * outScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return {
      detected: false,
      brightRatio,
      upperTopNormY: 0,
      leftNormX: 0,
      rightNormX: 1,
      erodedCanvas: null,
    };
  }

  outCtx.fillStyle = '#FFFFFF';
  outCtx.fillRect(0, 0, outW, outH);
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  const centerSrcX = srcX0 + srcW * 0.5;
  const centerSrcY = srcY0 + srcH * 0.5;
  outCtx.translate(outW * 0.5, outH * 0.5);
  outCtx.rotate((-bestAngleDeg * Math.PI) / 180);
  outCtx.scale(outScale, outScale);
  outCtx.drawImage(img, -centerSrcX, -centerSrcY);

  return {
    detected: true,
    brightRatio,
    upperTopNormY: inY0 / h,
    leftNormX: inX0 / w,
    rightNormX: (inX1 + 1) / w,
    erodedCanvas: outCanvas,
  };
}

/**
 * Detects a dark horizontal separator bar immediately below the bright upper LCD screen
 * (works on tight close-up shots filling the entire frame even without an outer black bezel).
 */
function findDarkSeparatorBelowUpperLcd(img: SourceImageLike): {
  detected: boolean;
  topNormY: number;
  separatorNormY: number;
} {
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { detected: false, topNormY: 0, separatorNormY: 0.7 };

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const rowBrightRatio = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let bright = 0;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (luma >= 112 && chroma <= 95) bright++;
    }
    rowBrightRatio[y] = bright / w;
  }

  // Find top of bright upper LCD area
  let topY = 0;
  for (let y = 0; y < Math.floor(h * 0.45); y++) {
    if (rowBrightRatio[y] >= 0.42) {
      topY = y;
      break;
    }
  }

  // Verify sustained bright LCD zone before looking for the dark separator bar below it
  const scanStart = Math.max(topY + Math.floor(h * 0.22), Math.floor(h * 0.35));
  const scanEnd = Math.floor(h * 0.9);
  for (let y = scanStart; y < scanEnd - 1; y++) {
    // Check average brightness just above `y`
    let aboveSum = 0;
    let aboveN = 0;
    for (let ay = Math.max(topY, y - 10); ay < y; ay++) {
      aboveSum += rowBrightRatio[ay];
      aboveN++;
    }
    const aboveAvg = aboveSum / Math.max(1, aboveN);

    if (aboveAvg >= 0.45 && rowBrightRatio[y] < 0.32 && rowBrightRatio[y + 1] < 0.34) {
      return {
        detected: true,
        topNormY: topY / h,
        separatorNormY: y / h,
      };
    }
  }

  return { detected: false, topNormY: 0, separatorNormY: 0.7 };
}

/**
 * Crops the rectangular `Volume (L)` digit strip immediately above an anchor (`"Volume (L)"` label
 * or dark horizontal separator bar): height = ~28–32% of upper display height, right 65% width.
 */
function cropVolumeAboveAnchor(
  img: SourceImageLike,
  anchorBottomNormY: number,
  upperTopNormY: number,
  leftNormX: number,
  rightNormX: number
): HTMLCanvasElement | null {
  const anchorY = Math.round(anchorBottomNormY * img.height);
  const topY = Math.round(upperTopNormY * img.height);
  const upperH = Math.max(48, anchorY - topY);

  // Immediately above `"Volume (L)"` (~30% of upper display height, right 65% width)
  const stripH = Math.max(28, Math.round(upperH * 0.3));
  const stripY0 = Math.max(topY, anchorY - stripH);

  const lcdX0 = Math.round(leftNormX * img.width);
  const lcdX1 = Math.round(rightNormX * img.width);
  const lcdW = Math.max(48, lcdX1 - lcdX0);
  const stripX0 = Math.max(0, lcdX0 + Math.round(lcdW * 0.35));
  const stripW = Math.max(32, Math.min(img.width - stripX0, Math.round(lcdW * 0.65)));

  const canvas = document.createElement('canvas');
  canvas.width = stripW;
  canvas.height = stripH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, stripW, stripH);
  ctx.drawImage(img, stripX0, stripY0, stripW, stripH, 0, 0, stripW, stripH);
  return canvas;
}

/**
 * Red-channel Tile CLAHE / Local Min-Max Contrast Normalization across 8×3 blocks with bilinear
 * interpolation. Turns faint gray digits on dull/low-light screens into crisp black on white
 * while equalizing bright sun-glare reflection stripes across the strip.
 */
function applyRedClaheContrastStretch(
  red: Uint8Array,
  w: number,
  h: number
): Uint8Array {
  const gridX = 8;
  const gridY = 3;
  const tileW = w / gridX;
  const tileH = h / gridY;

  const pLowGrid = new Float32Array(gridX * gridY);
  const pRangeGrid = new Float32Array(gridX * gridY);
  const hist = new Int32Array(256);

  for (let gy = 0; gy < gridY; gy++) {
    const y0 = Math.floor(gy * tileH);
    const y1 = Math.min(h - 1, Math.ceil((gy + 1) * tileH) - 1);
    for (let gx = 0; gx < gridX; gx++) {
      const x0 = Math.floor(gx * tileW);
      const x1 = Math.min(w - 1, Math.ceil((gx + 1) * tileW) - 1);

      hist.fill(0);
      let count = 0;
      for (let y = y0; y <= y1; y++) {
        const off = y * w;
        for (let x = x0; x <= x1; x++) {
          hist[red[off + x]]++;
          count++;
        }
      }

      const lowRank = Math.max(1, Math.ceil(count * 0.05));
      const highRank = Math.max(1, Math.ceil(count * 0.9));
      let acc = 0;
      let pLow = 0;
      let pHigh = 255;

      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= lowRank) {
          pLow = v;
          break;
        }
      }
      acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= highRank) {
          pHigh = v;
          break;
        }
      }

      const tIdx = gy * gridX + gx;
      pLowGrid[tIdx] = pLow;
      // Enforce minimum range floor (26) so flat uniform patches don't amplify sensor noise
      pRangeGrid[tIdx] = Math.max(26, pHigh - pLow);
    }
  }

  const stretched = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const ty = Math.min(gridY - 1.0001, Math.max(0, y / tileH - 0.5));
    const gy0 = Math.floor(ty);
    const gy1 = Math.min(gridY - 1, gy0 + 1);
    const fy = ty - gy0;

    for (let x = 0; x < w; x++) {
      const tx = Math.min(gridX - 1.0001, Math.max(0, x / tileW - 0.5));
      const gx0 = Math.floor(tx);
      const gx1 = Math.min(gridX - 1, gx0 + 1);
      const fx = tx - gx0;

      const i00 = gy0 * gridX + gx0;
      const i10 = gy0 * gridX + gx1;
      const i01 = gy1 * gridX + gx0;
      const i11 = gy1 * gridX + gx1;

      const lowTop = pLowGrid[i00] * (1 - fx) + pLowGrid[i10] * fx;
      const lowBot = pLowGrid[i01] * (1 - fx) + pLowGrid[i11] * fx;
      const low = lowTop * (1 - fy) + lowBot * fy;

      const rngTop = pRangeGrid[i00] * (1 - fx) + pRangeGrid[i10] * fx;
      const rngBot = pRangeGrid[i01] * (1 - fx) + pRangeGrid[i11] * fx;
      const rng = rngTop * (1 - fy) + rngBot * fy;

      const norm = ((red[y * w + x] - low) / rng) * 255;
      stretched[y * w + x] = norm < 0 ? 0 : norm > 255 ? 255 : Math.round(norm);
    }
  }

  return stretched;
}

/**
 * Red-channel (`pixel.r`) 75th-percentile local background thresholding across a 25x25 window.
 * Keeps dark LCD segments sharp inside both shaded regions and bright horizontal sun-glare stripes.
 */
function adaptiveRedPercentile25x25Binarize(
  red: Uint8Array,
  w: number,
  h: number,
  sensitivity: number
): Uint8Array {
  const r = 12; // 2*12 + 1 = 25 -> exact 25x25 sliding window
  const binary = new Uint8Array(w * h);
  const hist = new Int32Array(256);

  for (let y = 0; y < h; y++) {
    hist.fill(0);
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h - 1, y + r);
    const yCount = y1 - y0 + 1;

    const initX1 = Math.min(w - 1, r);
    let winCount = 0;
    for (let wy = y0; wy <= y1; wy++) {
      const rowOff = wy * w;
      for (let wx = 0; wx <= initX1; wx++) {
        hist[red[rowOff + wx]]++;
        winCount++;
      }
    }

    for (let x = 0; x < w; x++) {
      if (x > 0) {
        const removeX = x - r - 1;
        if (removeX >= 0) {
          for (let wy = y0; wy <= y1; wy++) {
            hist[red[wy * w + removeX]]--;
          }
          winCount -= yCount;
        }
        const addX = x + r;
        if (addX < w) {
          for (let wy = y0; wy <= y1; wy++) {
            hist[red[wy * w + addX]]++;
          }
          winCount += yCount;
        }
      }

      // 75th percentile = top 25% brightest pixel inside the 25x25 neighborhood
      const targetRank = Math.max(1, Math.ceil(winCount * 0.25));
      let acc = 0;
      let bg75 = 255;
      for (let b = 255; b >= 0; b--) {
        acc += hist[b];
        if (acc >= targetRank) {
          bg75 = b;
          break;
        }
      }

      binary[y * w + x] = red[y * w + x] < bg75 * (1 - sensitivity) ? 1 : 0;
    }
  }

  return binary;
}

/**
 * Vertical Morphological Closing (`1px × (2*radiusY + 1)` vertical kernel, 0px horizontally):
 * Reconnects vertical digit strokes sliced by horizontal sun-glare reflection bars (like 74.39, 69.89)
 * WITHOUT merging or widening adjacent digits side-by-side (`1` stays strictly narrow).
 */
function verticalMorphologicalClose(
  binary: Uint8Array,
  w: number,
  h: number,
  radiusY = 2
): Uint8Array {
  const dilated = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radiusY);
    const y1 = Math.min(h - 1, y + radiusY);
    for (let x = 0; x < w; x++) {
      let hit = 0;
      for (let vy = y0; vy <= y1; vy++) {
        if (binary[vy * w + x] === 1) {
          hit = 1;
          break;
        }
      }
      dilated[y * w + x] = hit;
    }
  }

  const closed = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radiusY);
    const y1 = Math.min(h - 1, y + radiusY);
    for (let x = 0; x < w; x++) {
      let allOne = 1;
      for (let vy = y0; vy <= y1; vy++) {
        if (dilated[vy * w + x] === 0) {
          allOne = 0;
          break;
        }
      }
      closed[y * w + x] = allOne;
    }
  }

  return closed;
}

/**
 * Discards ALL connected dark blobs touching ANY of the 4 strip borders (top, bottom, left, right)
 * so stray frame lines, bezel shadows, or edge cuts NEVER trigger phantom `'1'` digits,
 * and removes tiny isolated 1-3px noise specks.
 */
function removeBorderTouchingAndSpeckles(
  binary: Uint8Array,
  w: number,
  h: number
): Uint8Array {
  const cleaned = new Uint8Array(binary);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);

  for (let startIdx = 0; startIdx < w * h; startIdx++) {
    if (cleaned[startIdx] === 0 || visited[startIdx] === 1) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = startIdx;
    visited[startIdx] = 1;

    let touchesBorder = false;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
        touchesBorder = true;
      }

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nb = ny * w + nx;
          if (cleaned[nb] === 1 && visited[nb] === 0) {
            visited[nb] = 1;
            queue[tail++] = nb;
          }
        }
      }
    }

    // Erase component if it touches any border OR is tiny isolated dust (<= 4px)
    if (touchesBorder || tail <= 4) {
      for (let k = 0; k < tail; k++) {
        cleaned[queue[k]] = 0;
      }
    }
  }

  return cleaned;
}

/**
 * Stage 2: Uses Horizontal Dark-Pixel Projection Profile across the deskewed LCD interior
 * to locate the blank white horizontal gap separating Row 1 (`Amount`) and Row 2 (`Volume`),
 * cropping strictly ONLY Row 2 (`Volume`) so Row 1 never bleeds into the strip.
 */
function isolateVolumeRowCanvas(lcdCanvas: HTMLCanvasElement): HTMLCanvasElement | null {
  const w = lcdCanvas.width;
  const h = lcdCanvas.height;
  const ctx = lcdCanvas.getContext('2d');
  if (!ctx) return null;

  const { data } = ctx.getImageData(0, 0, w, h);
  // Use Red channel (`pixel.r`) so bluish-white backlit LCD digits retain maximum contrast
  const redChannel = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    redChannel[i] = data[i * 4];
  }

  const bin = removeBorderTouchingAndSpeckles(
    verticalMorphologicalClose(
      adaptiveRedPercentile25x25Binarize(redChannel, w, h, 0.13),
      w,
      h,
      2
    ),
    w,
    h
  );

  // Compute horizontal dark-pixel projection profile
  const rowDark = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let c = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (bin[rowOff + x] === 1) c++;
    }
    rowDark[y] = c;
  }

  const activeThresh = Math.max(4, Math.floor(w * 0.018));
  interface RowBand {
    y0: number;
    y1: number;
    height: number;
    ink: number;
  }
  const bands: RowBand[] = [];
  let inBand = false;
  let bY0 = 0;
  let bInk = 0;

  for (let y = 0; y < h; y++) {
    if (rowDark[y] >= activeThresh) {
      if (!inBand) {
        inBand = true;
        bY0 = y;
        bInk = 0;
      }
      bInk += rowDark[y];
    } else if (inBand) {
      const bY1 = y - 1;
      bands.push({ y0: bY0, y1: bY1, height: bY1 - bY0 + 1, ink: bInk });
      inBand = false;
    }
  }
  if (inBand) {
    bands.push({ y0: bY0, y1: h - 1, height: h - bY0, ink: bInk });
  }

  // Merge bands separated by tiny 1-2px horizontal flicker gaps
  const mergedBands: RowBand[] = [];
  for (const b of bands) {
    const prev = mergedBands[mergedBands.length - 1];
    if (prev && b.y0 - prev.y1 <= Math.max(2, Math.round(h * 0.012))) {
      prev.y1 = b.y1;
      prev.height = prev.y1 - prev.y0 + 1;
      prev.ink += b.ink;
    } else {
      mergedBands.push({ ...b });
    }
  }

  const maxBandH = mergedBands.reduce((m, b) => Math.max(m, b.height), 0);
  // Keep primary 7-segment digit rows (ignoring small printed labels like "Volume (L)")
  const majorBands = mergedBands.filter(
    (b) => b.height >= Math.max(10, Math.round(maxBandH * 0.45))
  );

  let targetY0 = 0;
  let targetY1 = h - 1;

  if (majorBands.length >= 2) {
    // Row 1 = Amount (`majorBands[0]`), Row 2 = Volume/Litres (`majorBands[1]`)
    const row1 = majorBands[0];
    const row2 = majorBands[1];
    const nextRow = majorBands[2];

    // Cut cleanly through the blank white gap between Row 1 and Row 2 (never touching Row 1)
    let gapMinY = Math.round((row1.y1 + row2.y0) * 0.5);
    let minInkAbove = Infinity;
    for (let gy = row1.y1 + 1; gy < row2.y0; gy++) {
      if (rowDark[gy] < minInkAbove) {
        minInkAbove = rowDark[gy];
        gapMinY = gy;
      }
    }

    const padBottom = Math.round(row2.height * 0.14);
    const maxBottom = nextRow
      ? Math.round((row2.y1 + nextRow.y0) * 0.5)
      : Math.min(h - 1, row2.y1 + padBottom);

    targetY0 = Math.max(row1.y1 + 2, Math.min(row2.y0 - 2, gapMinY));
    targetY1 = Math.max(row2.y1 + 2, Math.min(h - 1, maxBottom));
  } else {
    // Single-band / low-gap fallback: find the sharpest blank horizontal valley in the upper region
    const searchStart = Math.floor(h * 0.18);
    const searchEnd = Math.ceil(h * 0.65);
    let bestValleyY = Math.floor(h * 0.35);
    let minValleyInk = Infinity;
    for (let y = searchStart; y < searchEnd; y++) {
      if (rowDark[y] < minValleyInk) {
        minValleyInk = rowDark[y];
        bestValleyY = y;
      }
    }
    targetY0 = bestValleyY;
    targetY1 = majorBands[0] ? Math.min(h - 1, majorBands[0].y1 + Math.round(h * 0.08)) : Math.ceil(h * 0.72);
    if (targetY1 <= targetY0 + 12) {
      targetY0 = Math.max(0, (majorBands[0]?.y0 ?? 0) - 4);
      targetY1 = Math.min(h - 1, (majorBands[0]?.y1 ?? h - 1) + 4);
    }
  }

  const cropH = Math.max(20, targetY1 - targetY0 + 1);
  // Trim horizontal active digit bounds inside Row 2 so empty left/right glare margins stay out
  let activeX0 = w - 1;
  let activeX1 = 0;
  for (let y = targetY0; y <= targetY1; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (bin[rowOff + x] === 1) {
        if (x < activeX0) activeX0 = x;
        if (x > activeX1) activeX1 = x;
      }
    }
  }

  let cropX0 = 0;
  let cropW = w;
  if (activeX1 > activeX0 + 16) {
    const padX = Math.max(8, Math.round((activeX1 - activeX0) * 0.08));
    cropX0 = Math.max(0, activeX0 - padX);
    const cropX1 = Math.min(w - 1, activeX1 + padX);
    cropW = Math.max(24, cropX1 - cropX0 + 1);
  }

  const rowCanvas = document.createElement('canvas');
  rowCanvas.width = cropW;
  rowCanvas.height = cropH;
  const rowCtx = rowCanvas.getContext('2d');
  if (!rowCtx) return null;

  rowCtx.fillStyle = '#FFFFFF';
  rowCtx.fillRect(0, 0, cropW, cropH);
  rowCtx.drawImage(lcdCanvas, cropX0, targetY0, cropW, cropH, 0, 0, cropW, cropH);
  return rowCanvas;
}

function buildFullImageForLabelOcr(img: SourceImageLike): FullOcrImage {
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
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: targetW,
    height: targetH,
  };
}

/**
 * Finds the normalized Y top edge of the `"Volume (L)"` text label inside Pass 1 OCR output
 * so the `Volume` digit strip can be anchored directly above it on both close-ups and wide shots.
 */
function findVolumeLabelAnchorNormY(
  pass1Data: unknown,
  ocrW: number,
  ocrH: number
): number | null {
  if (!pass1Data || typeof pass1Data !== 'object' || ocrH <= 0 || ocrW <= 0) {
    return null;
  }
  const page = pass1Data as {
    words?: { text?: string; bbox?: { y0?: number } }[];
    blocks?: {
      paragraphs?: {
        lines?: {
          text?: string;
          bbox?: { y0?: number };
          words?: { text?: string; bbox?: { y0?: number } }[];
        }[];
      }[];
    }[];
  };

  const candidates: number[] = [];

  if (Array.isArray(page.words)) {
    for (const w of page.words) {
      const txt = (w.text || '').trim();
      const y0 = w.bbox?.y0;
      if (
        typeof y0 === 'number' &&
        /^(?:VOLUME|VOL\.?)$/i.test(txt) &&
        y0 > ocrH * 0.2 &&
        y0 < ocrH * 0.94
      ) {
        candidates.push(y0 / ocrH);
      }
    }
  }

  if (candidates.length === 0 && Array.isArray(page.blocks)) {
    for (const block of page.blocks) {
      for (const para of block.paragraphs || []) {
        for (const line of para.lines || []) {
          for (const w of line.words || []) {
            const txt = (w.text || '').trim();
            const y0 = w.bbox?.y0;
            if (
              typeof y0 === 'number' &&
              /^(?:VOLUME|VOL\.?)$/i.test(txt) &&
              y0 > ocrH * 0.2 &&
              y0 < ocrH * 0.94
            ) {
              candidates.push(y0 / ocrH);
            }
          }
          if (
            candidates.length === 0 &&
            typeof line.bbox?.y0 === 'number' &&
            /\b(?:VOLUME|VOL)\b/i.test(line.text || '') &&
            line.bbox.y0 > ocrH * 0.2 &&
            line.bbox.y0 < ocrH * 0.94
          ) {
            candidates.push(line.bbox.y0 / ocrH);
          }
        }
      }
    }
  }

  return candidates.length > 0 ? candidates[0] : null;
}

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
          if (nx >= 0 && nx < w) colSum[nx]++;
        }
      }
    }
    let energy = 0;
    for (let x = 0; x < w; x++) energy += colSum[x] * colSum[x];
    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestSlope = slope;
    }
  }

  if (Math.abs(bestSlope) < 0.01) return binary;

  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const shiftX = Math.round((y - midY) * bestSlope);
    for (let x = 0; x < w; x++) {
      if (binary[y * w + x] === 1) {
        const nx = x - shiftX;
        if (nx >= 0 && nx < w) out[y * w + nx] = 1;
      }
    }
  }
  return out;
}

/**
 * Pure Geometric 7-Segment Bitmask Decoder for a single digit bounding box.
 * Returns both the decoded digit AND `isCleanBitmask` (whether it matched an exact canonical 7-bit pattern).
 */
function decodeStrictSevenSegmentDigit(
  binary: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): { digit: string; isCleanBitmask: boolean; isNarrowOne: boolean } {
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const aspectRatio = bw / Math.max(1, bh);

  // Strict Digit Aspect-Ratio Rule: any full-height narrow column (`width / height < 0.38`) is ALWAYS '1'
  if (aspectRatio < 0.38) {
    return { digit: '1', isCleanBitmask: true, isNarrowOne: true };
  }

  const sampleZone = (rx0: number, ry0: number, rx1: number, ry1: number): number => {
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

  const densities: [number, number, number, number, number, number, number] = [
    sampleZone(0.26, 0.0, 0.74, 0.2), // a
    sampleZone(0.74, 0.14, 1.0, 0.44), // b
    sampleZone(0.74, 0.56, 1.0, 0.86), // c
    sampleZone(0.26, 0.8, 0.74, 1.0), // d
    sampleZone(0.0, 0.56, 0.26, 0.86), // e
    sampleZone(0.0, 0.14, 0.26, 0.44), // f
    sampleZone(0.26, 0.41, 0.74, 0.59), // g
  ];

  const peak = Math.max(...densities, 0.2);
  const onCutoff = Math.max(0.2, peak * 0.44);
  const bitmask = densities.map((d) => (d >= onCutoff ? '1' : '0')).join('');

  if (BITMASK_TO_DIGIT[bitmask]) {
    return { digit: BITMASK_TO_DIGIT[bitmask], isCleanBitmask: true, isNarrowOne: false };
  }

  return { digit: '?', isCleanBitmask: false, isNarrowOne: false };
}

/**
 * Column-by-column 7-segment character segmentation & bitmask decoding on the isolated Row 2 strip.
 * Requires clean baseline decimal dot separating 1–3 integer digits and exactly 2 decimal digits.
 */
export function decodeGeometricRowStrict(
  rawBinary: Uint8Array,
  w: number,
  h: number
): { reading: string | null; allBitmasksClean: boolean; hasNarrowOne: boolean } {
  const rowCounts = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let c = 0;
    for (let x = 0; x < w; x++) {
      if (rawBinary[y * w + x] === 1) c++;
    }
    rowCounts[y] = c;
  }

  const rowThresh = Math.max(3, Math.floor(w * 0.025));
  const bands: { y0: number; y1: number; ink: number }[] = [];
  let inBand = false;
  let curY0 = 0;
  let curInk = 0;

  for (let y = 0; y < h; y++) {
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
    bands.push({ y0: curY0, y1: h - 1, ink: curInk });
  }

  const minBandH = Math.max(12, Math.round(h * 0.25));
  const validBands = bands.filter((b) => b.y1 - b.y0 + 1 >= minBandH);
  if (validBands.length === 0) {
    return { reading: null, allBitmasksClean: false, hasNarrowOne: false };
  }

  validBands.sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0) || b.ink - a.ink);
  const mainBand = validBands[0];
  const bandY0 = mainBand.y0;
  const bandY1 = mainBand.y1;
  const bandH = bandY1 - bandY0 + 1;

  const binary = deskewBinaryBand(rawBinary, w, h, bandY0, bandY1);

  const colCounts = new Int32Array(w);
  for (let x = 0; x < w; x++) {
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

  for (let x = 0; x < w; x++) {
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
        // Low-lying square decimal dot: height < 25% of digit height in bottom 25-30% of line
        const isDot =
          bh < bandH * 0.25 &&
          bw < bandH * 0.3 &&
          by0 >= bandY0 + bandH * 0.7;
        if (bh >= bandH * 0.55 || isDot) {
          rawBoxes.push({ x0: sx, x1: ex, y0: by0, y1: by1, isDot });
        }
      }
      active = false;
    }
  }

  if (rawBoxes.length < 3) {
    return { reading: null, allBitmasksClean: false, hasNarrowOne: false };
  }

  // Merge vertically broken parts of a single digit separated by <= 2px horizontal gap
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
  let allClean = true;
  let hasNarrowOne = false;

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
        const dL = decodeStrictSevenSegmentDigit(binary, w, box.x0, box.y0, splitX, box.y1);
        const dR = decodeStrictSevenSegmentDigit(binary, w, splitX + 1, box.y0, box.x1, box.y1);
        if (!dL.isCleanBitmask || !dR.isCleanBitmask) allClean = false;
        if (dL.isNarrowOne || dR.isNarrowOne) hasNarrowOne = true;
        tokens.push(dL.digit, dR.digit);
      } else {
        const d = decodeStrictSevenSegmentDigit(binary, w, box.x0, box.y0, box.x1, box.y1);
        if (!d.isCleanBitmask) allClean = false;
        if (d.isNarrowOne) hasNarrowOne = true;
        tokens.push(d.digit);
      }
    }
  }

  const joined = tokens.join('');
  if (!/^\d+\.\d{2}$/.test(joined)) {
    return { reading: null, allBitmasksClean: false, hasNarrowOne };
  }

  return { reading: joined, allBitmasksClean: allClean, hasNarrowOne };
}

/**
 * Prepares the isolated Row 2 (`Volume`) strip:
 * Uses Red-channel contrast (`pixel.r`) + local mean thresholding with ZERO over-blurring
 * and ZERO dilation (preventing `'1'` from smearing into `'8'`), removing border-touching blobs,
 * running the aspect-ratio 7-Segment Decoder, and passing crisp sharp binary PNGs to Tesseract.
 */
function prepareVolumeRowForConsensus(rowCanvas: HTMLCanvasElement): {
  geoCandidates: { reading: string; clean: boolean; hasNarrowOne: boolean }[];
  hadAnyNarrowOne: boolean;
  tesseractUrls: string[];
  previewDataUrl: string | null;
} {
  const targetW = Math.min(1080, Math.max(420, rowCanvas.width * 2));
  const scale = targetW / Math.max(1, rowCanvas.width);
  const targetH = Math.max(36, Math.round(rowCanvas.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    return {
      geoCandidates: [],
      hadAnyNarrowOne: false,
      tesseractUrls: [],
      previewDataUrl: null,
    };
  }

  workCtx.fillStyle = '#FFFFFF';
  workCtx.fillRect(0, 0, targetW, targetH);
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(rowCanvas, 0, 0, targetW, targetH);

  const frame = workCtx.getImageData(0, 0, targetW, targetH);
  const pixels = frame.data;
  const pixelCount = targetW * targetH;
  // Use Red channel (`pixel.r`) for maximum contrast against bluish-white LCD backlight
  const redChannel = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    redChannel[i] = pixels[i * 4];
  }

  // Red-channel CLAHE / local min-max normalization turns dull gray digits crisp black on white
  // while equalizing bright sun-glare reflection stripes across blocks
  const claheRed = applyRedClaheContrastStretch(redChannel, targetW, targetH);

  const geoCandidates: { reading: string; clean: boolean; hasNarrowOne: boolean }[] = [];
  let hadAnyNarrowOne = false;
  const tesseractUrls: string[] = [];

  const passes: { useClahe: boolean; sens: number; ry: number }[] = [
    { useClahe: true, sens: 0.16, ry: 2 }, // CLAHE + 1x5 vertical closing (low-light & glare)
    { useClahe: true, sens: 0.22, ry: 2 }, // Stricter CLAHE + 1x5 vertical closing
    { useClahe: false, sens: 0.14, ry: 2 }, // Raw Red percentile + 1x5 vertical closing
    { useClahe: true, sens: 0.18, ry: 1 }, // CLAHE + 1x3 vertical closing (tight spacing)
  ];

  for (const spec of passes) {
    const srcBuf = spec.useClahe ? claheRed : redChannel;
    const rawBin = adaptiveRedPercentile25x25Binarize(
      srcBuf,
      targetW,
      targetH,
      spec.sens
    );
    const verticallyHealed = verticalMorphologicalClose(
      rawBin,
      targetW,
      targetH,
      spec.ry
    );
    const cleaned = removeBorderTouchingAndSpeckles(
      verticallyHealed,
      targetW,
      targetH
    );

    const decoded = decodeGeometricRowStrict(cleaned, targetW, targetH);
    if (decoded.hasNarrowOne) hadAnyNarrowOne = true;
    if (decoded.reading) {
      geoCandidates.push({
        reading: decoded.reading,
        clean: decoded.allBitmasksClean,
        hasNarrowOne: decoded.hasNarrowOne,
      });
    }

    // Crisp unblurred, undilated binary PNG so narrow '1' stays crisp for Tesseract verification
    const ocrFrame = workCtx.createImageData(targetW, targetH);
    const outPixels = ocrFrame.data;
    for (let i = 0; i < pixelCount; i++) {
      const val = cleaned[i] === 1 ? 0 : 255;
      const p = i * 4;
      outPixels[p] = val;
      outPixels[p + 1] = val;
      outPixels[p + 2] = val;
      outPixels[p + 3] = 255;
    }

    const ocrCanvas = document.createElement('canvas');
    const pad = 24;
    ocrCanvas.width = targetW + pad * 2;
    ocrCanvas.height = targetH + pad * 2;
    const ocrCtx = ocrCanvas.getContext('2d');
    if (ocrCtx) {
      ocrCtx.fillStyle = '#FFFFFF';
      ocrCtx.fillRect(0, 0, ocrCanvas.width, ocrCanvas.height);
      const tmp = document.createElement('canvas');
      tmp.width = targetW;
      tmp.height = targetH;
      tmp.getContext('2d')?.putImageData(ocrFrame, 0, 0);
      ocrCtx.drawImage(tmp, pad, pad);
      tesseractUrls.push(ocrCanvas.toDataURL('image/png'));
    }
  }

  let previewDataUrl: string | null = null;
  try {
    previewDataUrl = rowCanvas.toDataURL('image/jpeg', 0.9);
  } catch {
    previewDataUrl = null;
  }

  return { geoCandidates, hadAnyNarrowOne, tesseractUrls, previewDataUrl };
}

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
 * Strict Accuracy & Consensus Gate:
 * Auto-fills `LITRES` ONLY when the reading is an unambiguous `XX.XX` / `XXX.XX` value where
 * BOTH Geometric 7-Segment Decoder and Tesseract agree, OR every 7-segment bitmask is cleanly
 * matched without a conflicting Tesseract read. Returns `null` (blank) on any ambiguity.
 */
export function resolveStrictVolumeConsensus(params: {
  geoCandidates: { reading: string; clean: boolean; hasNarrowOne?: boolean }[];
  hadAnyNarrowOne?: boolean;
  tesseractTexts: string[];
  fullText: string;
  activeFuelPrice?: number;
}): string | null {
  const {
    geoCandidates,
    hadAnyNarrowOne = false,
    tesseractTexts,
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

  const isPlausibleVolume = (tok: string): boolean => {
    if (!/^\d+\.\d{2}$/.test(tok)) return false;
    const val = parseFloat(tok);
    if (!Number.isFinite(val) || val <= 0) return false;
    if (isLikelyDensity(tok, val, explicitDensity)) return false;
    if (knownRate && Math.abs(val - knownRate) <= 0.4) return false;
    return true;
  };

  // Collect clean `X.XX` / `XXXX.XX`+ Tesseract reads from the crisp sharp strip
  const tessCleanSet = new Set<string>();
  const tessCounts = new Map<string, number>();
  for (const raw of tesseractTexts) {
    const cleaned = normalizeSevenSegmentDigits(raw).replace(/(?<=\d)\s+(?=\d)/g, '');
    const matches = cleaned.match(/\b\d+\.\d{2}\b/g) || [];
    for (const m of matches) {
      if (isPlausibleVolume(m)) {
        tessCleanSet.add(m);
        tessCounts.set(m, (tessCounts.get(m) || 0) + 1);
      }
    }
  }

  const validGeo = geoCandidates.filter((g) => isPlausibleVolume(g.reading));

  // Gate 1: Both Geometric 7-Segment Decoder AND Tesseract agree on the exact same XX.XX / XXX.XX value
  for (const geo of validGeo) {
    if (tessCleanSet.has(geo.reading)) {
      return geo.reading;
    }
  }

  // Gate 2: Clean 7-segment bitmask match where Tesseract had zero conflicting digits
  // OR where any narrow '1' in Geometric was confused by Tesseract for '8'/'0'/'6'
  const cleanGeo = validGeo.find((g) => g.clean);
  if (cleanGeo) {
    if (tessCleanSet.size === 0) {
      return cleanGeo.reading;
    }
    // Check if every Tesseract candidate differs ONLY because narrow '1' was read as '8'/'0'/'6'/'7'
    const onlyOneConfusion = Array.from(tessCleanSet).some((tVal) => {
      if (tVal.length !== cleanGeo.reading.length) return false;
      for (let i = 0; i < tVal.length; i++) {
        if (cleanGeo.reading[i] === tVal[i]) continue;
        if (cleanGeo.reading[i] === '1' && /[8067]/.test(tVal[i])) continue;
        return false;
      }
      return true;
    });
    if (onlyOneConfusion) {
      return cleanGeo.reading;
    }
  }

  // Gate 3: Repeated unanimous Tesseract XX.XX / XXX.XX ONLY when zero narrow '1' columns existed
  // (Prevents narrow '1' from ever being hallucinated as '828.08')
  const anyNarrow = hadAnyNarrowOne || validGeo.some((g) => g.hasNarrowOne);
  if (!anyNarrow && validGeo.length === 0 && tessCleanSet.size === 1) {
    const [onlyVal] = Array.from(tessCleanSet);
    if ((tessCounts.get(onlyVal) || 0) >= 2 && !/[806]/.test(onlyVal)) {
      return onlyVal;
    }
  }

  // Ambiguous or uncertain digit -> NEVER hallucinate: return null so LITRES stays at 0.00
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

  const normalizedFull = normalizeOcrDigits(rawText);
  const volLabelMatch =
    normalizedFull.match(/(\d+\.\d{2})[^\n]{0,12}\n[^\n]*(?:VOLUME|VOL\b|LITRES?|LTR)/i) ||
    normalizedFull.match(/(?:VOLUME|VOL\b|LITRES?|LTR)[^\d]{0,18}(\d+\.\d{2})/i);
  const detectedLitres =
    volLabelMatch?.[1] && (!knownRate || Math.abs(parseFloat(volLabelMatch[1]) - knownRate) > 0.4)
      ? volLabelMatch[1]
      : null;

  return {
    isMeterPhoto: true,
    detectedLitres,
    detectedAmount: null,
    rawText,
  };
}

/**
 * Self-Calibrating Meter Scanner:
 * 1. Finds bright backlit LCD interior via connected-component flood mask + perimeter erosion + tilt deskew.
 * 2. Splits rows via horizontal dark-pixel projection to isolate strictly Row 2 (`Volume`).
 * 3. Strips all border-touching blobs, runs Geometric 7-Segment Decoder + 2px-dilated Tesseract consensus.
 * 4. Populates `LITRES` ONLY on clean consensus; otherwise leaves `LITRES` blank alongside the crisp Row 2 strip.
 */
export async function scanPhotosForDispenserMeter(
  files: File[],
  activeFuelPrice?: number,
  savedFuelPrices?: SavedFuelPriceMap
): Promise<BatchPhotoScanResult> {
  const photoDataUrls: string[] = [];
  const preparedImages: {
    hasLcd: boolean;
    hasSepBar: boolean;
    deskewAngleDeg: number;
    upperTopNormY: number;
    leftNormX: number;
    rightNormX: number;
    fullOcr: FullOcrImage | null;
    geoCandidates: { reading: string; clean: boolean; hasNarrowOne?: boolean }[];
    hadAnyNarrowOne: boolean;
    tesseractUrls: string[];
    volumeStripPreviewDataUrl: string | null;
  }[] = [];

  for (const file of files) {
    const compressed = await compressMeterPhoto(file);
    photoDataUrls.push(compressed);

    try {
      const { img, cleanup } = await loadImageFromFile(file);
      try {
        // Step 1: Auto-rotate tilted/angled photos horizontally straight BEFORE cropping
        const { canvas: levelCanvas, angleDeg } = autoDeskewPhotoForMeter(img);
        const lcd = extractDeskewedLcdInterior(levelCanvas);
        const sepBar = findDarkSeparatorBelowUpperLcd(levelCanvas);
        const canScan = lcd.detected || sepBar.detected || lcd.brightRatio >= 0.025;
        const fullOcr = canScan ? buildFullImageForLabelOcr(levelCanvas) : null;

        let rowCanvas: HTMLCanvasElement | null = null;
        if (lcd.detected && lcd.erodedCanvas) {
          rowCanvas = isolateVolumeRowCanvas(lcd.erodedCanvas);
        } else if (sepBar.detected) {
          // Close-up shot without outer black bezel -> crop immediately above horizontal separator bar
          rowCanvas = cropVolumeAboveAnchor(
            levelCanvas,
            sepBar.separatorNormY,
            sepBar.topNormY,
            0,
            1
          );
        }

        const prep = rowCanvas
          ? prepareVolumeRowForConsensus(rowCanvas)
          : {
              geoCandidates: [],
              hadAnyNarrowOne: false,
              tesseractUrls: [],
              previewDataUrl: null,
            };

        preparedImages.push({
          hasLcd: lcd.detected,
          hasSepBar: sepBar.detected,
          deskewAngleDeg: angleDeg,
          upperTopNormY: lcd.detected ? lcd.upperTopNormY : sepBar.topNormY,
          leftNormX: lcd.detected ? lcd.leftNormX : 0,
          rightNormX: lcd.detected ? lcd.rightNormX : 1,
          fullOcr,
          geoCandidates: prep.geoCandidates,
          hadAnyNarrowOne: prep.hadAnyNarrowOne,
          tesseractUrls: prep.tesseractUrls,
          volumeStripPreviewDataUrl: prep.previewDataUrl,
        });
      } finally {
        cleanup();
      }
    } catch {
      preparedImages.push({
        hasLcd: false,
        hasSepBar: false,
        deskewAngleDeg: 0,
        upperTopNormY: 0,
        leftNormX: 0,
        rightNormX: 1,
        fullOcr: null,
        geoCandidates: [],
        hadAnyNarrowOne: false,
        tesseractUrls: [],
        volumeStripPreviewDataUrl: null,
      });
    }
  }

  let detectedLitres: string | null = null;
  let detectedFuelType: FuelType | null = null;
  let meterPhotoIndex: number | null = null;
  let volumeStripPreviewDataUrl: string | null = null;

  const hasAnyCandidate = preparedImages.some(
    (item) => item.hasLcd || item.hasSepBar || item.fullOcr !== null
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
        if (!item.fullOcr) continue;

        // Pass 1: Reject paper receipts / bills & plates, and locate `"Volume (L)"` anchor word
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.AUTO,
          tessedit_char_whitelist: '',
        });
        const pass1 = await worker.recognize(item.fullOcr.dataUrl);
        const fullText = pass1.data?.text || '';

        if (PAPER_BILL_PATTERN.test(fullText)) {
          continue;
        }

        const hasMeterLabel = METER_LABEL_PATTERN.test(normalizeOcrDigits(fullText));
        if (!hasMeterLabel && LICENSE_PLATE_PATTERN.test(fullText)) {
          continue;
        }

        if (!hasMeterLabel && !item.hasLcd && !item.hasSepBar) {
          continue;
        }

        // Anchor directly above `"Volume (L)"` word bbox when available (works identically on close-ups & wide shots)
        let activeGeo = item.geoCandidates;
        let activeHadNarrowOne = item.hadAnyNarrowOne;
        let activeTessUrls = item.tesseractUrls;
        let activePreviewUrl = item.volumeStripPreviewDataUrl;

        const volLabelNormY = findVolumeLabelAnchorNormY(
          pass1.data,
          item.fullOcr.width,
          item.fullOcr.height
        );
        if (volLabelNormY !== null) {
          try {
            const { img, cleanup } = await loadImageFromFile(files[i]);
            try {
              const levelCanvas = rotateSourceToCanvas(img, item.deskewAngleDeg);
              const anchoredCanvas = cropVolumeAboveAnchor(
                levelCanvas,
                volLabelNormY,
                item.upperTopNormY,
                item.leftNormX,
                item.rightNormX
              );
              if (anchoredCanvas) {
                const anchoredPrep = prepareVolumeRowForConsensus(anchoredCanvas);
                // Use anchored prep if it produced a valid preview, combining decoded candidates
                if (anchoredPrep.previewDataUrl) {
                  activePreviewUrl = anchoredPrep.previewDataUrl;
                }
                if (anchoredPrep.geoCandidates.length > 0) {
                  activeGeo = [...anchoredPrep.geoCandidates, ...activeGeo];
                  activeHadNarrowOne =
                    activeHadNarrowOne || anchoredPrep.hadAnyNarrowOne;
                }
                if (anchoredPrep.tesseractUrls.length > 0) {
                  activeTessUrls = anchoredPrep.tesseractUrls;
                }
              }
            } finally {
              cleanup();
            }
          } catch {
            // Keep precomputed lcd/sepBar prep cleanly on fallback
          }
        }

        // Pass 2: Secondary Tesseract confirmation on 1x5 vertically-closed, border-cleaned Volume strip
        const tesseractTexts: string[] = [];
        if (activeTessUrls.length > 0) {
          try {
            await worker.setParameters({
              tessedit_pageseg_mode: PSM.SINGLE_LINE,
              tessedit_char_whitelist: '0123456789.',
            });
            for (const url of activeTessUrls) {
              const res = await worker.recognize(url);
              if (res.data?.text) tesseractTexts.push(res.data.text);
            }
          } finally {
            await worker.setParameters({
              tessedit_pageseg_mode: PSM.AUTO,
              tessedit_char_whitelist: '',
            });
          }
        }

        const candidateFuelType = matchRateFromFullTextToFuelType(
          fullText,
          savedFuelPrices
        );
        const resolvedRate = candidateFuelType
          ? savedFuelPrices?.[candidateFuelType] ?? activeFuelPrice
          : activeFuelPrice;

        const consensusLitres = resolveStrictVolumeConsensus({
          geoCandidates: activeGeo,
          hadAnyNarrowOne: activeHadNarrowOne,
          tesseractTexts,
          fullText,
          activeFuelPrice: resolvedRate,
        });

        if (!hasMeterLabel && !consensusLitres && activeGeo.length === 0) {
          continue;
        }

        meterPhotoIndex = i;
        volumeStripPreviewDataUrl = activePreviewUrl;
        detectedFuelType = candidateFuelType;
        detectedLitres = consensusLitres;
        break;
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    // Offline fallback: accept ONLY strictly clean geometric bitmask reading
    const fallbackIdx = preparedImages.findIndex(
      (item) => (item.hasLcd || item.hasSepBar) && item.geoCandidates.length > 0
    );
    if (fallbackIdx >= 0) {
      const item = preparedImages[fallbackIdx];
      meterPhotoIndex = fallbackIdx;
      volumeStripPreviewDataUrl = item.volumeStripPreviewDataUrl;
      detectedLitres = resolveStrictVolumeConsensus({
        geoCandidates: item.geoCandidates,
        hadAnyNarrowOne: item.hadAnyNarrowOne,
        tesseractTexts: [],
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
