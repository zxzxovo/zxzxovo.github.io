import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const INPUT_IMAGE = path.resolve(process.cwd(), "content/assets/identity/avatar.jpg");
const OUTPUT_JSON = path.resolve(process.cwd(), "src/generated/banner-contour.json");

// Compact tuple: [nx, ny, tone, strength]
// tone: 0 = warm ink (hair/glasses/eyes/sweater), 1 = tangerine orange, 2 = coral blush/heart
export type ContourPointTuple = [number, number, 0 | 1 | 2, number];

export interface BannerContourData {
  sourceWidth: number;
  sourceHeight: number;
  points: ContourPointTuple[];
}

interface Candidate {
  x: number;
  y: number;
  score: number;
  tone: 0 | 1 | 2;
}

function classifyTone(r: number, g: number, b: number): 0 | 1 | 2 {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;

  // Bright tangerine fruit (rich orange: high R, warm G, very low B)
  if (r > 175 && g > 68 && g < 188 && b < 95 && r - b > 90 && sat > 0.46) {
    return 1;
  }
  // Coral blush marks, side sparks, tiny heart (distinctly rosy/coral, excluding pale peach skin)
  if (r > 180 && r - g > 48 && r - b > 62 && sat > 0.32) {
    return 2;
  }
  return 0;
}

async function main() {
  const size = 360;
  const { data, info } = await sharp(INPUT_IMAGE)
    .resize(size, size, { fit: "contain", background: { r: 255, g: 255, b: 255 } })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const lum = new Float32Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  // Compute Sobel gradient magnitude + direction for crisp non-maximum edge thinning
  const mag = new Float32Array(w * h);
  const dir = new Float32Array(w * h);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        -lum[(y - 1) * w + (x - 1)] +
        lum[(y - 1) * w + (x + 1)] -
        2 * lum[y * w + (x - 1)] +
        2 * lum[y * w + (x + 1)] -
        lum[(y + 1) * w + (x - 1)] +
        lum[(y + 1) * w + (x + 1)];
      const gy =
        -lum[(y - 1) * w + (x - 1)] -
        2 * lum[(y - 1) * w + x] -
        lum[(y - 1) * w + (x + 1)] +
        lum[(y + 1) * w + (x - 1)] +
        2 * lum[(y + 1) * w + x] +
        lum[(y + 1) * w + (x + 1)];

      const idx = y * w + x;
      mag[idx] = Math.hypot(gx, gy) / 1020;
      dir[idx] = Math.atan2(gy, gx);
    }
  }

  const candidates: Candidate[] = [];

  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const idx = y * w + x;
      const m = mag[idx];
      const r = data[idx * 3];
      const g = data[idx * 3 + 1];
      const b = data[idx * 3 + 2];

      let tone = classifyTone(r, g, b);
      if (tone === 0 && m > 0.12) {
        for (let dy = -1; dy <= 1 && tone === 0; dy++) {
          for (let dx = -1; dx <= 1 && tone === 0; dx++) {
            const nIdx = (y + dy) * w + (x + dx);
            const nt = classifyTone(data[nIdx * 3], data[nIdx * 3 + 1], data[nIdx * 3 + 2]);
            if (nt !== 0) tone = nt;
          }
        }
      }

      // Light non-maximum suppression along gradient direction for crisp thin linework
      const angle = ((dir[idx] * 180) / Math.PI + 180) % 180;
      let n1 = 0;
      let n2 = 0;
      if (angle < 22.5 || angle >= 157.5) {
        n1 = mag[y * w + (x - 1)];
        n2 = mag[y * w + (x + 1)];
      } else if (angle < 67.5) {
        n1 = mag[(y - 1) * w + (x + 1)];
        n2 = mag[(y + 1) * w + (x - 1)];
      } else if (angle < 112.5) {
        n1 = mag[(y - 1) * w + x];
        n2 = mag[(y + 1) * w + x];
      } else {
        n1 = mag[(y - 1) * w + (x - 1)];
        n2 = mag[(y + 1) * w + (x + 1)];
      }

      const isRidge = m >= n1 * 0.92 && m >= n2 * 0.92;
      const isWarmAccent = tone === 1 || tone === 2;

      // Capture razor-sharp line-art ridges + warm tangerine/blush accents + very dark key strokes (eyes/glasses)
      const isKeyDarkStroke = lum[idx] < 48 && m > 0.09;

      if ((isRidge && m > 0.12) || (isWarmAccent && m > 0.065) || (tone === 1 && lum[idx] < 210 && (x + y) % 2 === 0) || isKeyDarkStroke) {
        const ridgeBoost = isRidge ? 1.25 : 0.85;
        const accentBoost = tone === 2 ? 1.55 : tone === 1 ? 1.45 : 1.0;
        const score = m * ridgeBoost * accentBoost + (isKeyDarkStroke ? 0.25 : 0) + (tone === 2 ? 0.3 : tone === 1 ? 0.22 : 0);
        candidates.push({ x, y, score, tone });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  // Tight Poisson-disk sampling for dense, unmistakable calligraphic contour lines
  const minDist = 3.25;
  const minDistSq = minDist * minDist;
  const cellSize = minDist;
  const gridW = Math.ceil(w / cellSize);
  const grid = new Map<number, Candidate[]>();
  const selected: Candidate[] = [];
  const maxPoints = 2350;

  for (const c of candidates) {
    if (selected.length >= maxPoints) break;
    const cx = Math.floor(c.x / cellSize);
    const cy = Math.floor(c.y / cellSize);
    let tooClose = false;

    for (let ny = cy - 1; ny <= cy + 1 && !tooClose; ny++) {
      for (let nx = cx - 1; nx <= cx + 1 && !tooClose; nx++) {
        const bucket = grid.get(ny * gridW + nx);
        if (!bucket) continue;
        for (const p of bucket) {
          const dx = p.x - c.x;
          const dy = p.y - c.y;
          const threshold = c.tone !== 0 && p.tone !== 0 ? minDistSq * 0.68 : minDistSq;
          if (dx * dx + dy * dy < threshold) {
            tooClose = true;
            break;
          }
        }
      }
    }

    if (!tooClose) {
      selected.push(c);
      const key = cy * gridW + cx;
      const bucket = grid.get(key);
      if (bucket) bucket.push(c);
      else grid.set(key, [c]);
    }
  }

  const maxScore = Math.max(...selected.map((p) => p.score), 1);
  const points: ContourPointTuple[] = selected.map((p) => [
    Number((p.x / w).toFixed(4)),
    Number((p.y / h).toFixed(4)),
    p.tone,
    Number((0.55 + Math.min(p.score / maxScore, 1) * 0.45).toFixed(3)),
  ]);

  const payload: BannerContourData = {
    sourceWidth: w,
    sourceHeight: h,
    points,
  };

  await fs.mkdir(path.dirname(OUTPUT_JSON), { recursive: true });
  await fs.writeFile(OUTPUT_JSON, JSON.stringify(payload), "utf-8");

  const toneCounts = { ink: 0, orange: 0, blush: 0 };
  for (const [, , t] of points) {
    if (t === 0) toneCounts.ink++;
    else if (t === 1) toneCounts.orange++;
    else toneCounts.blush++;
  }

  console.log(
    `Generated ${points.length} contour points -> ${path.relative(process.cwd(), OUTPUT_JSON)} (ink=${toneCounts.ink}, orange=${toneCounts.orange}, blush=${toneCounts.blush})`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
