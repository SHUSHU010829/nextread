// 翻頁時紙的彎曲。一張紙切成幾條直的紙條，每一條接在前一條的外緣，
// 各自多轉一點點，合起來就是一張彎的紙，而不是一塊硬板。

/** 一張紙切成幾條；越多越圓滑，但每條都要複製一次頁面內容。 */
export const STRIPS = 8;

/** 越大紙越軟：外緣（手拉著的那邊）領先書脊的幅度。 */
const SOFTNESS = 1.6;
/** 紙立起來時最深的陰影。 */
const MAX_SHADE = 0.34;

export interface StripPose {
  /** 相對於前一條紙條要再轉的角度（度，恆正，方向由書脊在哪一側決定）。 */
  turn: number;
  /** 靠書脊那緣、靠外那緣的陰影濃度（0–1），相鄰紙條的值相同，接起來才沒有色階。 */
  shadeIn: number;
  shadeOut: number;
}

/**
 * progress 0 是還沒翻、1 是翻完。
 * 外緣的角度永遠領先書脊，而且都落在 0–180 之間，所以紙不會穿過書頁。
 */
export function curl(progress: number, strips = STRIPS): StripPose[] {
  const p = Math.max(0, Math.min(1, progress));
  const inner = 180 * Math.pow(p, SOFTNESS);
  const outer = 180 * (1 - Math.pow(1 - p, SOFTNESS));
  const at = (k: number) => inner + (outer - inner) * Math.max(0, Math.min(1, k / (strips - 1)));
  const shade = (deg: number) => MAX_SHADE * Math.sin((deg * Math.PI) / 180);
  return Array.from({ length: strips }, (_, i) => ({
    turn: i === 0 ? at(0) : at(i) - at(i - 1),
    shadeIn: shade(at(i - 0.5)),
    shadeOut: shade(at(i + 0.5)),
  }));
}

/** 翻頁的速度：慢慢掀起來、中間快、輕輕放下。 */
export function easeTurn(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
