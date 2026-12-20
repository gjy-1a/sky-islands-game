// Deterministic progressive difficulty curve for Sky Parkour ("天穹试炼")
// Drives both the 48 formal stages and Endless Ascent ("无尽天阶") waves.

export const FORMAL_STAGE_COUNT = 48;

export const TIER_DEFS = [
  { id: 'novice', min: 1, max: 8, name: '初阶 · 云端启程', short: '初阶', stars: 1, color: '#9ee8ff' },
  { id: 'spirit', min: 9, max: 16, name: '灵阶 · 疾风初起', short: '灵阶', stars: 2, color: '#7ef6d0' },
  { id: 'mystic', min: 17, max: 24, name: '玄阶 · 星轨交错', short: '玄阶', stars: 3, color: '#ffe18c' },
  { id: 'immortal', min: 25, max: 32, name: '仙阶 · 幻灭星途', short: '仙阶', stars: 4, color: '#c0a2ff' },
  { id: 'celestial', min: 33, max: 40, name: '天阶 · 雷霆双旋', short: '天阶', stars: 5, color: '#ffab78' },
  { id: 'emperor', min: 41, max: 48, name: '帝阶 · 万穹绝境', short: '帝阶', stars: 6, color: '#ff7894' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

export function toChineseNumeral(n) {
  const num = Math.max(0, Math.floor(n));
  if (num < 10) return CN_DIGITS[num];
  if (num < 20) return '十' + (num === 10 ? '' : CN_DIGITS[num % 10]);
  if (num < 100) {
    const tens = Math.floor(num / 10);
    const ones = num % 10;
    return CN_DIGITS[tens] + '十' + (ones ? CN_DIGITS[ones] : '');
  }
  return String(num);
}

export function getTierForStage(stageNum, endless = false) {
  if (endless) {
    return {
      id: 'endless',
      min: 1,
      max: Infinity,
      name: `无尽天阶 · 第 ${stageNum} 重`,
      short: `无尽 Lv.${stageNum}`,
      stars: 6,
      color: '#ff96d4',
    };
  }
  const s = Math.max(1, Math.min(FORMAL_STAGE_COUNT, Math.floor(stageNum)));
  return TIER_DEFS.find((t) => s >= t.min && s <= t.max) || TIER_DEFS[TIER_DEFS.length - 1];
}

// stageNum is 1-based. In endless mode, wave=1 seamlessly continues past stage 48.
export function getStageDifficulty(stageNum, endless = false) {
  const n = Math.max(1, Math.floor(stageNum));
  const d = endless ? FORMAL_STAGE_COUNT + n * 1.45 : Math.min(FORMAL_STAGE_COUNT, n);
  const t = Math.min(1, (d - 1) / (FORMAL_STAGE_COUNT - 1));
  const extra = Math.max(0, d - FORMAL_STAGE_COUNT);
  // Smooth saturation toward tight-but-fair mobile playability bounds
  const s = 1 - Math.exp(-extra / 22);
  const tier = getTierForStage(n, endless);

  return {
    stageNum: n,
    endless,
    level: Number(d.toFixed(2)),
    tier,
    // Formal stages 1..24 keep their proven layouts, while stages 25+ & endless narrow gently.
    widthScale: Number((1 - t * 0.20 - s * 0.14).toFixed(3)),
    gapScale: Number((1 + t * 0.10 + s * 0.08).toFixed(3)),
    moveSpeedScale: Number((1 + t * 0.44 + s * 0.42).toFixed(3)),
    hazardSpeedScale: Number((1 + t * 0.58 + s * 0.55).toFixed(3)),
    crumbleShake: Number(Math.max(0.30, 0.92 - t * 0.44 - s * 0.18).toFixed(3)),
    crumbleRespawn: Number(Math.max(2.1, 3.2 - t * 0.5 - s * 0.6).toFixed(3)),
    blinkPeriod: Number(Math.max(2.05, 3.85 - Math.max(0, (d - 24) / 24) * 1.15 - s * 0.65).toFixed(3)),
    blinkDuty: Number(Math.max(0.42, 0.64 - Math.max(0, (d - 24) / 24) * 0.14 - s * 0.08).toFixed(3)),
    blinkWarn: Number(Math.max(0.38, 0.66 - Math.max(0, (d - 24) / 24) * 0.20 - s * 0.08).toFixed(3)),
    segmentCount: Math.min(10, 6 + Math.floor(Math.max(0, d - 25) / 8) + Math.floor(s * 3)),
    pendulumMaxAngle: Number(Math.min(1.02, 0.72 + t * 0.22 + s * 0.08).toFixed(3)),
    pendulumWidth: Number(Math.min(3.5, 2.6 + t * 0.45 + s * 0.45).toFixed(2)),
    badgeText: endless ? `无尽 Lv.${n}` : `${tier.short} ${'★'.repeat(Math.min(5, tier.stars))}${tier.stars > 5 ? '✦' : ''}`,
    // Percent rating shown on stage-up toasts so escalating challenge feels tangible
    threatPct: Math.round(100 + t * 140 + extra * 9),
  };
}
