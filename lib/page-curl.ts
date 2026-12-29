// 翻頁的紙。分成兩件事：
//
// 1. 摺線（foldSheet）：一張紙切成幾片，每條摺線都有一點斜，像扇子一樣從書脊打開。
//    沿著斜線彎，被拉的那個角才會先翹起來，紙面是捲的，而不是一塊板子繞著書脊轉。
// 2. 力（createPaper / stepPaper）：每一片是一節，節與節之間有彈性。手只拉著外緣，
//    其他部分是被帶著走的，會晚一點離開桌面、過了頂點又往下垂，最後從書脊開始躺平。

/** 一張紙切成幾片；越多越圓滑，但每片都要複製一次頁面內容。 */
export const STRIPS = 9;

type Point = readonly [number, number];

export interface Fold {
  /** 這片紙在頁面上的外接框（px）。 */
  box: { x: number; y: number; w: number; h: number };
  /** clip-path 的多邊形，座標相對於外接框（px）。 */
  polygon: Point[];
  /** 接到前一片的那條摺線：線上一點，與沿著線的單位向量。 */
  origin: Point;
  axis: Point;
  /** 陰影漸層：方向（deg），以及內緣、外緣落在漸層線上的位置（%）。 */
  shade: { angle: number; from: number; to: number };
}

/** 相鄰兩片互相多疊一點，接縫才不會透光（px）。 */
const OVERLAP = 0.8;

/** 只留下多邊形在直線某一側的部分。inside > 0 的留下。 */
function clip(poly: Point[], inside: (p: Point) => number): Point[] {
  const out: Point[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const da = inside(a);
    const db = inside(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

/**
 * 把 w×h 的頁面切成摺片。
 * hinge 是書脊在哪一側；grab 是手抓的高度，-1 是上緣、1 是下緣，決定哪個角先翹起來。
 */
export function foldSheet(w: number, h: number, hinge: "l" | "r", grab: number, strips = STRIPS): Fold[] {
  // 第 i 條摺線在上緣、下緣離書脊多遠。被抓的那一側的線往書脊收，那個角就在比較外面
  const lean = 0.34 * Math.max(-1, Math.min(1, grab));
  const line = (i: number): { top: number; bottom: number } => {
    const c = (i / strips) * (1 + Math.abs(lean) * 0.35);
    return { top: w * c * (1 + lean), bottom: w * c * (1 - lean) };
  };
  const side = (x: number) => (hinge === "l" ? x : w - x);
  /** 這一點在第 i 條線外側多遠（水平距離）。 */
  const beyond = (i: number) => (p: Point) => {
    const { top, bottom } = line(i);
    return side(p[0]) - (top + ((bottom - top) * p[1]) / h);
  };

  return Array.from({ length: strips }, (_, i) => {
    let poly: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
    if (i > 0) poly = clip(poly, (p) => beyond(i)(p) + OVERLAP);
    if (i < strips - 1) poly = clip(poly, (p) => OVERLAP - beyond(i + 1)(p));

    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const box = { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };

    const { top, bottom } = line(i);
    const len = Math.hypot(side(bottom) - side(top), h);
    const axis: Point = [(side(bottom) - side(top)) / len, h / len];

    // 漸層垂直於摺線，從內緣指向外緣
    const out: Point = hinge === "l" ? [axis[1], -axis[0]] : [-axis[1], axis[0]];
    const span = Math.abs(out[0]) * box.w + Math.abs(out[1]) * box.h || 1;
    const along = (k: number) => {
      const l = line(k);
      const mid: Point = [side((l.top + l.bottom) / 2), h / 2];
      const d = (mid[0] - (x + box.w / 2)) * out[0] + (mid[1] - (y + box.h / 2)) * out[1];
      return (d / span + 0.5) * 100;
    };
    return {
      box,
      polygon: poly.map(([px, py]) => [px - x, py - y] as const),
      origin: [side(top), 0],
      axis,
      shade: { angle: (Math.atan2(out[0], -out[1]) * 180) / Math.PI, from: along(i), to: along(i + 1) },
    };
  });
}

/** 每一片相對於桌面的角度（度）：0 是還沒翻、180 是翻完躺平。 */
export interface Paper {
  angle: number[];
  speed: number[];
}

export function createPaper(at: 0 | 180, strips = STRIPS): Paper {
  return { angle: Array(strips).fill(at), speed: Array(strips).fill(0) };
}

/** 紙的挺度：相鄰兩片互相拉直的力。小一點就軟。 */
const STIFF = 900;
/** 手拉著外緣的力。 */
const PULL = 420;
/** 重量：還沒過頂點會往回躺，過了就往前倒。 */
const WEIGHT = 1500;
/** 空氣阻力。 */
const DRAG = 17;
const TICK = 1 / 240;

/** 手停在 hand 度，讓紙自己動 seconds 秒。 */
export function stepPaper(paper: Paper, hand: number, seconds: number): void {
  const { angle, speed } = paper;
  const n = angle.length;
  for (let left = Math.min(seconds, 0.05); left > 1e-6; left -= TICK) {
    const dt = Math.min(TICK, left);
    const force = angle.map((a, i) => {
      const prev = i > 0 ? angle[i - 1] - a : 0;
      const next = i < n - 1 ? angle[i + 1] - a : 0;
      // 只有外緣被手拉著，越靠書脊越拉不到
      const reach = Math.pow((i + 1) / n, 3);
      return STIFF * (prev + next) + PULL * reach * (hand - a) - WEIGHT * Math.cos((a * Math.PI) / 180) - DRAG * speed[i];
    });
    for (let i = 0; i < n; i++) {
      speed[i] += force[i] * dt;
      angle[i] += speed[i] * dt;
      // 碰到書頁就停住，紙不會穿過去
      if (angle[i] <= 0 || angle[i] >= 180) {
        angle[i] = Math.max(0, Math.min(180, angle[i]));
        speed[i] = 0;
      }
    }
  }
}

/** 紙是不是已經躺平在 at 那一側。 */
export function settled(paper: Paper, at: 0 | 180): boolean {
  return paper.angle.every((a) => Math.abs(a - at) < 0.6);
}

/** 紙立起來時最深的陰影。 */
const MAX_SHADE = 0.32;

/** 每一片內緣、外緣的陰影濃度；相鄰兩片共用同一個值，接起來才沒有色階。 */
export function shades(paper: Paper): number[] {
  const { angle } = paper;
  const n = angle.length;
  return Array.from({ length: n + 1 }, (_, k) => {
    const a = (angle[Math.max(0, k - 1)] + angle[Math.min(n - 1, k)]) / 2;
    return MAX_SHADE * Math.sin((a * Math.PI) / 180);
  });
}

/** 手的速度：慢慢掀起來、中間快、輕輕放下。 */
export function easeTurn(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
