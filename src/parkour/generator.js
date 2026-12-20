import { getStageDifficulty, mulberry32, toChineseNumeral } from './difficulty.js';

// Names for handcrafted formal expansion stages 25–48 (Chapters 3 & 4)
export const EXPANSION_STAGE_NAMES = [
  '二十五 · 幻灭星石',
  '二十六 · 疾流双钟',
  '二十七 · 错影星桥',
  '二十八 · 危舟横渡',
  '二十九 · 碎玉连环',
  '三十 · 双泉险跃',
  '三十一 · 双旋擂台',
  '三十二 · 幻影渡船',
  '三十三 · 盘旋星舟',
  '三十四 · 悬索幻谷',
  '三十五 · 疾风危廊',
  '三十六 · 仙门大试',
  '三十七 · 逆潮幻舟',
  '三十八 · 三钟回廊',
  '三十九 · 双螺旋梯',
  '四十 · 碎冰骤步',
  '四十一 · 惊涛双旋',
  '四十二 · 凌空飞索',
  '四十三 · 浮沉迷阵',
  '四十四 · 疾影急弯',
  '四十五 · 万劫危桥',
  '四十六 · 星穹双炼',
  '四十七 · 归墟幻阶',
  '四十八 · 万穹绝顶',
];

const EXPANSION_SPECS = [
  // Stages 25–36: 第三卷 · 仙阶幻途
  { archetype: 'blink_bridge', seed: 2501, title: '幻灭星石' },
  { archetype: 'pendulum_sprint', seed: 2602, title: '疾流双钟' },
  { archetype: 'blink_bridge', seed: 2703, mixCrumble: true, title: '错影星桥' },
  { archetype: 'moving_crumble_run', seed: 2804, title: '危舟横渡' },
  { archetype: 'crumble_wave', seed: 2905, title: '碎玉连环' },
  { archetype: 'spring_tower', seed: 3006, withSweepers: true, title: '双泉险跃' },
  { archetype: 'twin_drum_arena', seed: 3107, title: '双旋擂台' },
  { archetype: 'orbit_transfer', seed: 3208, withBlink: true, title: '幻影渡船' },
  { archetype: 'helix_ascent', seed: 3309, title: '盘旋星舟' },
  { archetype: 'grapple_canyon', seed: 3410, landType: 'blink', title: '悬索幻谷' },
  { archetype: 'pendulum_sprint', seed: 3511, strips: 2, hammersPerStrip: 3, title: '疾风危廊' },
  { archetype: 'mixed_gauntlet', seed: 3612, title: '仙门大试' },
  // Stages 37–48: 第四卷 · 天帝绝境
  { archetype: 'moving_crumble_run', seed: 3713, withBlink: true, title: '逆潮幻舟' },
  { archetype: 'pendulum_sprint', seed: 3814, strips: 2, hammersPerStrip: 3, title: '三钟回廊' },
  { archetype: 'helix_ascent', seed: 3915, counterSpin: true, title: '双螺旋梯' },
  { archetype: 'crumble_wave', seed: 4016, sharpCurve: true, title: '碎冰骤步' },
  { archetype: 'twin_drum_arena', seed: 4117, bridgeType: 'blink', title: '惊涛双旋' },
  { archetype: 'grapple_canyon', seed: 4218, landType: 'crumble', withSprings: true, title: '凌空飞索' },
  { archetype: 'orbit_transfer', seed: 4319, withVertical: true, withBlink: true, title: '浮沉迷阵' },
  { archetype: 'pendulum_sprint', seed: 4420, strips: 2, downhill: true, hammersPerStrip: 3, title: '疾影急弯' },
  { archetype: 'moving_crumble_run', seed: 4521, alternateAxes: true, title: '万劫危桥' },
  { archetype: 'twin_drum_arena', seed: 4622, bridgeType: 'crumble', withSpringFinale: true, title: '星穹双炼' },
  { archetype: 'blink_bridge', seed: 4723, mixHelix: true, title: '归墟幻阶' },
  { archetype: 'finale_gauntlet', seed: 4824, title: '万穹绝顶' },
];

export const ENDLESS_ARCHETYPES = [
  { key: 'blink_bridge', label: '幻灭星桥' },
  { key: 'pendulum_sprint', label: '疾钟长廊' },
  { key: 'crumble_wave', label: '碎玉连环' },
  { key: 'orbit_transfer', label: '星环接力' },
  { key: 'moving_crumble_run', label: '危舟横渡' },
  { key: 'twin_drum_arena', label: '双旋擂台' },
  { key: 'spring_tower', label: '云泉连跃' },
  { key: 'grapple_canyon', label: '凌空飞索' },
  { key: 'helix_ascent', label: '盘旋天舟' },
  { key: 'mixed_gauntlet', label: '万象试炼' },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function steerX(curX, desiredOffset, limit = 16) {
  let target = curX + desiredOffset;
  if (target > limit) target = curX - Math.abs(desiredOffset);
  if (target < -limit) target = curX + Math.abs(desiredOffset);
  return clamp(target, -limit, limit);
}

// Compute next center-to-center Z spacing so edge-to-edge gap stays playable at every difficulty.
function stepZ(prevHalfD, nextD, edgeGap) {
  return -(prevHalfD + nextD * 0.5 + edgeGap);
}

export function buildStageSegment(api, cursor, spec, diff, rng, { endWithGoal = false } = {}) {
  const {
    tile, gem, shuttle, orbit, helix, blink, drum, twinDrum, spring, hammer, hook, sprint,
  } = api;

  const wTile = (base, minW = 3.2) => Number(Math.max(minW, base * diff.widthScale).toFixed(2));
  const gap = (base, maxG = 6.2) => Number(Math.min(maxG, base * diff.gapScale).toFixed(2));
  const mSpd = (base) => Number((base * diff.moveSpeedScale).toFixed(2));
  const hSpd = (base) => Number((base * diff.hazardSpeedScale).toFixed(2));

  // Track height direction gently so endless stays within [195, 480].
  const yBias = cursor.y > 410 ? -1 : cursor.y < 230 ? 1 : 0;
  let { x, y, halfD, z } = cursor;

  const advance = (nx, ny, edgeGap, d, builder) => {
    const nz = z + stepZ(halfD, d, edgeGap);
    builder(nx, ny, nz);
    x = nx;
    y = ny;
    z = nz;
    halfD = d * 0.5;
  };

  const count = Math.max(4, Math.min(9, spec.count || diff.segmentCount));
  const crumbOpts = {
    crumbleShake: diff.crumbleShake,
    crumbleRespawn: diff.crumbleRespawn,
  };
  const blinkOpts = (phase) => ({
    blinkPeriod: diff.blinkPeriod,
    blinkDuty: diff.blinkDuty,
    blinkWarn: diff.blinkWarn,
    blinkPhase: phase,
  });

  switch (spec.archetype) {
    case 'blink_bridge': {
      const steps = Math.max(5, count);
      const basePhase = rng() * diff.blinkPeriod;
      for (let i = 0; i < steps; i++) {
        const isSafeAnchor = i === Math.floor(steps / 2);
        const shift = (i % 2 === 0 ? -1 : 1) * (2.6 + rng() * 1.4);
        const nx = steerX(x, shift);
        const ny = y + (yBias < 0 ? -0.75 : 0.75);
        const isHelix = spec.mixHelix && i === steps - 2;
        const isCrumble = spec.mixCrumble && !isSafeAnchor && i % 3 === 1;
        if (isHelix) {
          const d = 4.8;
          advance(nx, ny + 0.5, gap(4.4, 5.4), d, (px, py, pz) => {
            helix(px, py, pz, 2.2, 1.0, mSpd(1.05), i * 1.2);
            gem(px, py + 2.8, pz);
          });
        } else if (isSafeAnchor) {
          const d = 5.4;
          advance(nx, ny, gap(4.2, 5.2), d, (px, py, pz) => {
            tile(px, py, pz, 'stone', wTile(5.8, 4.4), d, { hasUnderside: true });
            if (diff.stageNum >= 35 || diff.endless) {
              hammer(px, py, pz, hSpd(1.85), i);
            }
            gem(px, py + 2.5, pz);
          });
        } else if (isCrumble) {
          const d = wTile(4.5, 3.6);
          advance(nx, ny, gap(4.3, 5.4), d, (px, py, pz) => {
            tile(px, py, pz, 'crumble', wTile(4.5, 3.5), d, crumbOpts);
          });
        } else {
          const d = wTile(4.8, 3.8);
          advance(nx, ny, gap(4.1, 5.2), d, (px, py, pz) => {
            blink(px, py, pz, wTile(4.9, 3.8), d, blinkOpts(basePhase + i * 0.65));
            if (i % 2 === 1) gem(px, py + 2.5, pz);
          });
        }
      }
      break;
    }

    case 'pendulum_sprint': {
      const strips = spec.strips || 2;
      const hammersPer = spec.hammersPerStrip || (diff.stageNum >= 36 || diff.endless ? 3 : 2);
      for (let i = 0; i < strips; i++) {
        const stripLen = 19 + Math.min(4, Math.floor((diff.level - 24) / 14));
        const stripW = Math.max(4.4, 5.6 * (0.9 + 0.1 * diff.widthScale));
        const ny = spec.downhill || yBias < 0 ? y - 2.2 : y + 0.5;
        const nx = steerX(x, i % 2 === 0 ? -2.2 : 2.6, 13);
        advance(nx, ny, gap(3.9, 4.9), stripLen, (px, py, pz) => {
          sprint(px, py, pz, stripW, stripLen);
          for (let h = 0; h < hammersPer; h++) {
            const frac = hammersPer === 1 ? 0 : (h / (hammersPer - 1) - 0.5) * 0.66;
            const hz = pz - frac * stripLen;
            hammer(
              px, py, hz,
              hSpd(1.65 + (h % 2) * 0.22),
              i * 1.3 + h * (Math.PI * 0.58),
              diff.pendulumMaxAngle,
              diff.pendulumWidth
            );
          }
          gem(px, py + 2.7, pz);
        });
        // Connecting crumble or blink landing between sprints
        if (i < strips - 1 || !endWithGoal) {
          const midType = diff.level >= 32 && i % 2 === 0 ? 'blink' : 'crumble';
          const md = wTile(4.7, 3.8);
          advance(steerX(x, i % 2 === 0 ? 2.4 : -2.4, 13), y + (spec.downhill ? -1.4 : 0.6), gap(3.9, 5.0), md, (px, py, pz) => {
            if (midType === 'blink') blink(px, py, pz, wTile(4.8, 3.8), md, blinkOpts(i * 1.1));
            else tile(px, py, pz, 'crumble', wTile(4.8, 3.7), md, crumbOpts);
            gem(px, py + 2.4, pz);
          });
        }
      }
      break;
    }

    case 'crumble_wave': {
      const steps = Math.max(6, count);
      const amp = spec.sharpCurve ? 4.4 : 3.4;
      for (let i = 0; i < steps; i++) {
        const safeMid = i === Math.floor(steps / 2);
        const shift = Math.sin(i * 1.15) * amp;
        const nx = steerX(x, shift);
        const ny = y + (yBias < 0 ? -0.9 : 0.9);
        const d = safeMid ? 5.6 : wTile(4.5, 3.5);
        const w = safeMid ? 5.6 : wTile(4.5, 3.4);
        advance(nx, ny, gap(4.1, 5.3), d, (px, py, pz) => {
          tile(px, py, pz, safeMid ? 'stone' : 'crumble', w, d, safeMid ? { hasUnderside: true } : crumbOpts);
          if (safeMid && (diff.level >= 32 || diff.endless)) {
            hammer(px, py, pz, hSpd(1.75), i);
          }
          if (i % 2 === 1) gem(px, py + 2.5, pz);
        });
      }
      break;
    }

    case 'moving_crumble_run': {
      const steps = Math.max(5, Math.min(7, count));
      for (let i = 0; i < steps; i++) {
        const useBlink = spec.withBlink && i % 3 === 1;
        const nx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.0, 14);
        const ny = y + (yBias < 0 ? -0.6 : 0.7);
        if (useBlink) {
          const d = wTile(4.7, 3.8);
          advance(nx, ny, gap(4.1, 5.2), d, (px, py, pz) => {
            blink(px, py, pz, wTile(4.8, 3.8), d, blinkOpts(i * 0.9));
            gem(px, py + 2.4, pz);
          });
        } else {
          const axis = spec.alternateAxes && i % 2 === 1 ? 'z' : 'x';
          const d = 4.6;
          const amp = axis === 'z' ? 1.8 : 2.6 + (i % 2) * 0.6;
          advance(nx, ny, gap(4.0, 5.0), d, (px, py, pz) => {
            shuttle(px, py, pz, amp, mSpd(1.2 + (i % 3) * 0.16), i * 1.4, axis, {
              w: Math.max(4.0, 5.1 * (0.85 + 0.15 * diff.widthScale)),
              d,
              crumbleOnStep: true,
              ...crumbOpts,
            });
            if (i % 2 === 0) gem(px, py + 2.6, pz);
          });
        }
      }
      break;
    }

    case 'orbit_transfer': {
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const nx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.4, 14);
        const ny = y + (yBias < 0 ? -0.7 : 0.8);
        const radius = 2.4 + (i % 2) * 0.45;
        const spin = i % 2 === 0 ? 1 : -1;
        advance(nx, ny, gap(4.2, 5.3), 4.6, (px, py, pz) => {
          orbit(px, py, pz, radius, spin * mSpd(1.05 + i * 0.08), i * Math.PI * 0.7);
          if (i % 2 === 0) gem(px, py + 2.7, pz);
        });
        if (i < steps - 1) {
          const mx = steerX(x, (i % 2 === 0 ? 1 : -1) * 2.2, 14);
          if (spec.withVertical && i === 1) {
            advance(mx, y + 0.7, gap(3.9, 5.0), 4.6, (px, py, pz) => {
              shuttle(px, py, pz, 1.5, mSpd(1.2), i, 'y', { w: 4.8, d: 4.6 });
              gem(px, py + 2.7, pz);
            });
          } else {
            const d = wTile(4.7, 3.8);
            advance(mx, y + 0.5, gap(3.9, 5.0), d, (px, py, pz) => {
              if (spec.withBlink) blink(px, py, pz, wTile(4.8, 3.8), d, blinkOpts(i * 1.25));
              else tile(px, py, pz, 'crumble', wTile(4.8, 3.7), d, crumbOpts);
            });
          }
        }
      }
      break;
    }

    case 'helix_ascent': {
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const nx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.0, 14);
        const ny = y + (yBias < 0 ? -1.0 : 1.0);
        const spin = spec.counterSpin && i % 2 === 1 ? -1 : 1;
        advance(nx, ny, gap(4.1, 5.1), 4.8, (px, py, pz) => {
          helix(px, py, pz, 2.3, 1.2, spin * mSpd(1.0 + i * 0.08), i * 1.5, {
            crumbleOnStep: diff.level >= 44 && i === 2,
            ...crumbOpts,
          });
          gem(px, py + 2.9, pz);
        });
        if (i < steps - 1) {
          const d = wTile(4.8, 3.9);
          advance(steerX(x, (i % 2 === 0 ? 1 : -1) * 2.0, 14), y + 0.4, gap(3.9, 4.9), d, (px, py, pz) => {
            if (i === 1 && diff.level >= 36) blink(px, py, pz, wTile(4.9, 3.9), d, blinkOpts(i * 1.1));
            else tile(px, py, pz, i % 2 === 0 ? 'stone' : 'crumble', wTile(5.0, 4.0), d, i % 2 === 0 ? { hasUnderside: true } : crumbOpts);
          });
        }
      }
      break;
    }

    case 'twin_drum_arena': {
      const drums = 3;
      const bridgeType = spec.bridgeType || 'crumble';
      for (let i = 0; i < drums; i++) {
        const nx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.6, 13);
        const ny = y + (yBias < 0 ? -0.6 : 0.8);
        advance(nx, ny, gap(3.6, 4.6), 8.2, (px, py, pz) => {
          if (i === 1 || diff.level >= 38 || diff.endless) {
            twinDrum(px, py, pz, hSpd(1.75 + i * 0.14), -hSpd(1.55 + i * 0.18));
          } else {
            drum(px, py, pz, (i % 2 === 0 ? 1 : -1) * hSpd(1.95));
          }
          gem(px, py + 3.2, pz);
        });
        if (i < drums - 1) {
          const bd = wTile(4.6, 3.7);
          advance(steerX(x, (i % 2 === 0 ? 1 : -1) * 2.5, 13), y + 0.4, gap(3.8, 4.9), bd, (px, py, pz) => {
            if (bridgeType === 'blink') blink(px, py, pz, wTile(4.7, 3.7), bd, blinkOpts(i * 0.9));
            else tile(px, py, pz, 'crumble', wTile(4.7, 3.6), bd, crumbOpts);
          });
        }
      }
      if (spec.withSpringFinale) {
        advance(x, y + 0.5, gap(4.0, 4.8), 5.6, (px, py, pz) => spring(px, py, pz));
        advance(steerX(x, 3.0, 12), y + 9.0, gap(4.8, 5.6), 7.2, (px, py, pz) => {
          tile(px, py, pz, 'stone', 7.2, 7.2, { hasUnderside: true });
          gem(px, py + 2.5, pz);
        });
      }
      break;
    }

    case 'spring_tower': {
      const hops = 3;
      for (let i = 0; i < hops; i++) {
        const sx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.0, 12);
        const sy = y + (yBias < 0 ? -1.5 : 0.4);
        advance(sx, sy, gap(3.8, 4.8), 5.6, (px, py, pz) => {
          spring(px, py, pz);
          gem(px, py + 9.5, pz - 4.0);
        });
        const landX = steerX(x, (i % 2 === 0 ? 1 : -1) * 4.0, 12);
        const landY = y + 9.0;
        advance(landX, landY, 4.6, 7.2, (px, py, pz) => {
          if (spec.withSweepers && i >= 1) {
            drum(px, py, pz, (i % 2 === 0 ? 1 : -1) * hSpd(1.85));
          } else {
            tile(px, py, pz, i === 1 ? 'crumble' : 'stone', wTile(7.6, 5.6), 7.2, i === 1 ? { ...crumbOpts, hasUnderside: true } : { hasUnderside: true });
          }
        });
        if (i < hops - 1) {
          const midD = wTile(4.5, 3.6);
          advance(steerX(x, (i % 2 === 0 ? -2.0 : 2.0), 12), y + 0.5, gap(3.9, 4.9), midD, (px, py, pz) => {
            blink(px, py, pz, wTile(4.7, 3.7), midD, blinkOpts(i * 1.1));
          });
        }
      }
      break;
    }

    case 'grapple_canyon': {
      const hops = 3;
      const landType = spec.landType || 'stone';
      for (let i = 0; i < hops; i++) {
        if (spec.withSprings && i === 1) {
          advance(x, y + 0.5, gap(3.9, 4.8), 5.6, (px, py, pz) => {
            spring(px, py, pz);
            gem(px, py + 9.2, pz - 4.0);
          });
          advance(steerX(x, -3.0, 13), y + 8.8, 4.6, 6.8, (px, py, pz) => {
            tile(px, py, pz, 'stone', 6.8, 6.8, { hasUnderside: true });
          });
        }
        const tx = steerX(x, (i % 2 === 0 ? -1 : 1) * 3.8, 13);
        const takeoffY = y + 0.4;
        const takeoffZ = z - halfD - 2.2 - 3.6;
        // Build explicit takeoff -> grapple orb -> landing pad with proven reachability
        tile(tx, takeoffY, takeoffZ, i === 1 ? 'crumble' : 'stone', 5.4, 5.4, i === 1 ? crumbOpts : {});
        hook(tx, takeoffY + 6.0, takeoffZ - 10.0);
        const landZ = takeoffZ - 19.0;
        const landY = takeoffY + 3.0;
        const landSize = landType === 'stone' ? wTile(6.8, 5.4) : wTile(5.8, 4.8);
        if (landType === 'blink') {
          blink(tx, landY, landZ, landSize, landSize, blinkOpts(i * 1.15));
        } else if (landType === 'crumble') {
          tile(tx, landY, landZ, 'crumble', landSize, landSize, crumbOpts);
        } else {
          tile(tx, landY, landZ, 'stone', landSize, landSize, { hasUnderside: true });
        }
        x = tx;
        y = landY;
        z = landZ;
        halfD = landSize * 0.5;
      }
      break;
    }

    case 'finale_gauntlet':
    case 'mixed_gauntlet':
    default: {
      const isFinale = spec.archetype === 'finale_gauntlet';
      // 1. Boost sprint with triple/double pendulum
      advance(steerX(x, 0, 10), y, 3.8, 19, (px, py, pz) => {
        sprint(px, py, pz, 5.2, 19);
        hammer(px, py, pz + 5.2, hSpd(1.75), 0, diff.pendulumMaxAngle, diff.pendulumWidth);
        hammer(px, py, pz, hSpd(1.92), Math.PI * 0.6, diff.pendulumMaxAngle, diff.pendulumWidth);
        if (isFinale || diff.endless) {
          hammer(px, py, pz - 5.2, hSpd(2.05), Math.PI * 1.2, diff.pendulumMaxAngle, diff.pendulumWidth);
        }
        gem(px, py + 2.7, pz + 1.5);
      });
      // 2. Blink step
      advance(steerX(x, -3.2, 12), y + 0.8, gap(3.9, 4.9), wTile(4.7, 3.8), (px, py, pz) => {
        blink(px, py, pz, wTile(4.8, 3.8), wTile(4.7, 3.8), blinkOpts(0.2));
        gem(px, py + 2.4, pz);
      });
      // 3. Moving crumble ferry
      advance(steerX(x, 2.8, 12), y + 0.7, gap(3.9, 4.8), 4.6, (px, py, pz) => {
        shuttle(px, py, pz, 2.6, mSpd(1.32), 0, 'x', { w: 4.8, d: 4.6, crumbleOnStep: true, ...crumbOpts });
      });
      // 4. Twin sweeper arena
      advance(steerX(x, -2.5, 12), y + 0.8, gap(3.8, 4.6), 8.2, (px, py, pz) => {
        twinDrum(px, py, pz, hSpd(1.9), -hSpd(1.7));
        gem(px, py + 3.2, pz);
      });
      // 5. Helix orbital lift
      advance(steerX(x, 3.2, 12), y + 0.9, gap(3.9, 4.9), 4.8, (px, py, pz) => {
        helix(px, py, pz, 2.3, 1.15, mSpd(1.08), 0.7);
        gem(px, py + 2.9, pz);
      });
      // 6. Grapple canyon hop
      const tz = z - halfD - 2.4 - 3.6;
      const ty = y + 0.6;
      tile(x, ty, tz, 'stone', 5.6, 5.6);
      hook(x, ty + 6.0, tz - 10.0);
      const lz = tz - 19.0;
      const ly = ty + 3.0;
      tile(x, ly, lz, 'stone', 6.4, 6.4, { hasUnderside: true });
      y = ly; z = lz; halfD = 3.2;
      // 7. Spring ascent
      advance(x, y + 0.6, gap(3.8, 4.6), 5.6, (px, py, pz) => {
        spring(px, py, pz);
        gem(px, py + 9.2, pz - 4.0);
      });
      advance(steerX(x, -3.2, 12), y + 9.0, 4.6, 7.2, (px, py, pz) => {
        tile(px, py, pz, 'stone', 7.2, 7.2, { hasUnderside: true });
      });
      if (isFinale) {
        // Extra final blink + crumbling sprint before Grand Star Altar
        advance(0, y + 0.8, 4.0, 4.6, (px, py, pz) => {
          blink(px, py, pz, 4.6, 4.6, blinkOpts(0.9));
        });
        advance(0, y + 0.9, 4.0, 4.2, (px, py, pz) => {
          tile(px, py, pz, 'crumble', 4.4, 4.2, crumbOpts);
          gem(px, py + 2.5, pz);
        });
      }
      break;
    }
  }

  return { x, y, z, halfD };
}

export function buildFormalExpansion(api, startCursor) {
  let cursor = { ...startCursor };
  const goals = [];
  for (let idx = 0; idx < EXPANSION_SPECS.length; idx++) {
    const stageNum = 25 + idx;
    const spec = EXPANSION_SPECS[idx];
    const diff = getStageDifficulty(stageNum, false);
    const rng = mulberry32(spec.seed);
    // Place checkpoint gate cleanly ahead of previous platform
    const gx = stageNum === 25 ? 0 : clamp(cursor.x * 0.6, -12, 12);
    const gy = cursor.y + 1.0;
    const gz = cursor.z + stepZ(cursor.halfD, 9.0, 4.4);
    api.gate(gx, gy, gz, { stageNum, title: EXPANSION_STAGE_NAMES[idx], endless: false });
    cursor = { x: gx, y: gy, z: gz, halfD: 4.5 };

    cursor = buildStageSegment(api, cursor, spec, diff, rng, { endWithGoal: stageNum === 48 });
    goals.push(cursor);
  }
  const goalZ = cursor.z + stepZ(cursor.halfD, 15.0, 4.6);
  const goalPlat = api.goal(0, cursor.y + 1.0, goalZ);
  return { goalPlat, cursor: { x: 0, y: cursor.y + 1.0, z: goalZ, halfD: 7.5 } };
}

function shuffledBag(bagIndex, size) {
  const rng = mulberry32((0x7c3e91a5 ^ Math.imul(bagIndex + 1, 2654435761)) >>> 0);
  const arr = Array.from({ length: size }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickEndlessArchetype(wave) {
  const w = Math.max(1, Math.floor(wave));
  const fullSize = ENDLESS_ARCHETYPES.length;
  // First 9 waves introduce every core archetype once; afterwards each 10-wave bag includes mixed_gauntlet.
  if (w <= 9) {
    const bag = shuffledBag(0, fullSize - 1);
    return ENDLESS_ARCHETYPES[bag[w - 1]];
  }
  const offset = w - 10;
  const bagIndex = Math.floor(offset / fullSize) + 1;
  const pos = offset % fullSize;
  const bag = shuffledBag(bagIndex, fullSize);
  const prevLast = bagIndex === 1
    ? shuffledBag(0, fullSize - 1)[fullSize - 2]
    : (() => {
        const prevBag = shuffledBag(bagIndex - 1, fullSize);
        const prevPrevLast = bagIndex - 1 === 1
          ? shuffledBag(0, fullSize - 1)[fullSize - 2]
          : null;
        if (prevPrevLast !== null && prevBag[0] === prevPrevLast) {
          [prevBag[0], prevBag[1]] = [prevBag[1], prevBag[0]];
        }
        return prevBag[fullSize - 1];
      })();
  if (bag[0] === prevLast) {
    [bag[0], bag[1]] = [bag[1], bag[0]];
  }
  return ENDLESS_ARCHETYPES[bag[pos]];
}

export function buildEndlessWave(api, cursor, wave) {
  const diff = getStageDifficulty(wave, true);
  const rng = mulberry32((0x51a7e000 + Math.imul(wave, 1597334677)) >>> 0);
  const arch = pickEndlessArchetype(wave);
  const stageName = `无尽 ${toChineseNumeral(wave)} · ${arch.label}`;
  const gx = clamp(cursor.x * 0.5, -10, 10);
  const gy = cursor.y + 0.8;
  const gz = cursor.z + stepZ(cursor.halfD, 9.0, 4.4);
  const cp = api.gate(gx, gy, gz, { wave, stageNum: wave, title: stageName, endless: true });
  let nextCursor = { x: gx, y: gy, z: gz, halfD: 4.5 };

  const spec = {
    archetype: arch.key,
    mixCrumble: wave >= 2 && rng() > 0.35,
    mixHelix: wave >= 4 && rng() > 0.5,
    withBlink: wave >= 2 || rng() > 0.4,
    withSweepers: true,
    withVertical: wave >= 3 && rng() > 0.4,
    withSprings: wave >= 3 && rng() > 0.45,
    withSpringFinale: wave >= 5 && rng() > 0.5,
    alternateAxes: wave >= 2,
    sharpCurve: wave >= 4,
    downhill: nextCursor.y > 395,
    bridgeType: wave >= 3 && rng() > 0.45 ? 'blink' : 'crumble',
    landType: wave >= 4 ? (rng() > 0.5 ? 'blink' : 'crumble') : 'stone',
    strips: wave >= 6 ? 3 : 2,
    hammersPerStrip: wave >= 4 ? 3 : 2,
    count: diff.segmentCount,
  };
  nextCursor = buildStageSegment(api, nextCursor, spec, diff, rng);
  return { checkpoint: cp, cursor: nextCursor, diff, stageName, archetype: arch.key };
}
