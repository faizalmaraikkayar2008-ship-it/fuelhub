/**
 * Pure TypeScript QR Code Version 3-M (29x29, Byte mode, up to 42 UTF-8 bytes)
 * ISO/IEC 18004 compliant Reed-Solomon GF(256) + BCH(15,5) format encoding.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGenerator(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function encodeFormatInfo(mask: number): number {
  // Error Correction Level M = 0b00
  const data = (0b00 << 3) | (mask & 0x7);
  let bits = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((bits >> i) & 1) {
      bits ^= poly << (i - 10);
    }
  }
  return ((data << 10) | bits) ^ 0x5412;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function evaluatePenalty(grid: number[][]): number {
  const size = grid.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in row or column
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: 1:1:3:1:1 pattern (1011101) with 4 light modules on either side
  const checkPattern = (line: number[]) => {
    for (let i = 0; i <= line.length - 11; i++) {
      const a =
        line[i] === 0 &&
        line[i + 1] === 0 &&
        line[i + 2] === 0 &&
        line[i + 3] === 0 &&
        line[i + 4] === 1 &&
        line[i + 5] === 0 &&
        line[i + 6] === 1 &&
        line[i + 7] === 1 &&
        line[i + 8] === 1 &&
        line[i + 9] === 0 &&
        line[i + 10] === 1;
      const b =
        line[i] === 1 &&
        line[i + 1] === 0 &&
        line[i + 2] === 1 &&
        line[i + 3] === 1 &&
        line[i + 4] === 1 &&
        line[i + 5] === 0 &&
        line[i + 6] === 1 &&
        line[i + 7] === 0 &&
        line[i + 8] === 0 &&
        line[i + 9] === 0 &&
        line[i + 10] === 0;
      if (a || b) penalty += 40;
    }
  };

  for (let r = 0; r < size; r++) checkPattern(grid[r]);
  for (let c = 0; c < size; c++) {
    const col: number[] = [];
    for (let r = 0; r < size; r++) col.push(grid[r][c]);
    checkPattern(col);
  }

  // Rule 4: Dark ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 1) dark++;
    }
  }
  const pct = (dark * 100) / (size * size);
  const prev5 = Math.abs(Math.floor(pct / 5) * 5 - 50) / 5;
  const next5 = Math.abs(Math.ceil(pct / 5) * 5 - 50) / 5;
  penalty += Math.min(prev5, next5) * 10;

  return penalty;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  // Version 3-M constants: 29x29, 44 data codewords, 26 EC codewords
  const size = 29;
  const dataCapacity = 44;
  const ecCount = 26;

  if (bytes.length > 42) {
    throw new Error('QR payload exceeds Version 3-M Byte capacity (42 bytes).');
  }

  const bitBuffer: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bitBuffer.push((val >> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit character count
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const maxBits = dataCapacity * 8;
  const terminatorLen = Math.min(4, maxBits - bitBuffer.length);
  pushBits(0, terminatorLen);

  // Pad to byte boundary
  while (bitBuffer.length % 8 !== 0) {
    bitBuffer.push(0);
  }

  // Convert to data bytes and pad with alternating 0xEC / 0x11
  const dataBytes = new Uint8Array(dataCapacity);
  const byteLen = bitBuffer.length / 8;
  for (let i = 0; i < byteLen; i++) {
    let b = 0;
    for (let k = 0; k < 8; k++) {
      b = (b << 1) | bitBuffer[i * 8 + k];
    }
    dataBytes[i] = b;
  }
  for (let i = byteLen; i < dataCapacity; i++) {
    dataBytes[i] = (i - byteLen) % 2 === 0 ? 0xec : 0x11;
  }

  const ecBytes = computeRsEc(dataBytes, ecCount);
  const fullStream: number[] = [];
  for (let i = 0; i < dataBytes.length; i++) {
    for (let k = 7; k >= 0; k--) fullStream.push((dataBytes[i] >> k) & 1);
  }
  for (let i = 0; i < ecBytes.length; i++) {
    for (let k = 7; k >= 0; k--) fullStream.push((ecBytes[i] >> k) & 1);
  }
  // Version 3 remainder bits: 7
  for (let i = 0; i < 7; i++) fullStream.push(0);

  const isReserved = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );
  const baseGrid = Array.from({ length: size }, () =>
    Array<number>(size).fill(0)
  );

  const setFunction = (r: number, c: number, val: number) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    baseGrid[r][c] = val;
    isReserved[r][c] = true;
  };

  // Finder patterns + 1px white separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const onOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunction(r, c, !inBorder && (onOuter || inCenter) ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment pattern at (22, 22) for Version 3
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const val =
        Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)
          ? 1
          : 0;
      setFunction(22 + dr, 22 + dc, val);
    }
  }

  // Timing patterns
  for (let i = 8; i <= size - 9; i++) {
    setFunction(6, i, i % 2 === 0 ? 1 : 0);
    setFunction(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module at (4*3 + 9, 8) = (21, 8)
  setFunction(21, 8, 1);

  // Reserve format info areas
  for (let i = 0; i <= 8; i++) {
    if (!isReserved[8][i]) isReserved[8][i] = true;
    if (!isReserved[i][8]) isReserved[i][8] = true;
  }
  for (let i = size - 8; i < size; i++) {
    isReserved[8][i] = true;
  }
  for (let i = size - 7; i < size; i++) {
    isReserved[i][8] = true;
  }

  // Place data bits in zig-zag order
  const dataGrid = baseGrid.map((row) => [...row]);
  let bitIdx = 0;
  let goingUp = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = goingUp ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isReserved[r][c]) {
          dataGrid[r][c] = bitIdx < fullStream.length ? fullStream[bitIdx++] : 0;
        }
      }
    }
    goingUp = !goingUp;
  }

  // Evaluate all 8 masks and pick lowest penalty
  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = dataGrid;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = dataGrid.map((row, r) =>
      row.map((val, c) =>
        isReserved[r][c] ? val : val ^ (maskCondition(mask, r, c) ? 1 : 0)
      )
    );

    const fmt = encodeFormatInfo(mask);
    const fmtBit = (idx: number) => (fmt >> idx) & 1;

    // Copy 1 around top-left finder
    for (let i = 0; i <= 5; i++) candidate[8][i] = fmtBit(14 - i);
    candidate[8][7] = fmtBit(8);
    candidate[8][8] = fmtBit(7);
    candidate[7][8] = fmtBit(6);
    for (let i = 0; i <= 5; i++) candidate[5 - i][8] = fmtBit(5 - i);

    // Copy 2 around bottom-left and top-right finders
    for (let i = 0; i < 7; i++) candidate[size - 1 - i][8] = fmtBit(14 - i);
    for (let i = 0; i < 8; i++) candidate[8][size - 8 + i] = fmtBit(7 - i);

    const score = evaluatePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid.map((row) => row.map((cell) => cell === 1));
}
