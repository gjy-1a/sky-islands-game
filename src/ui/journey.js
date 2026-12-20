// Keep the run independent of lifetime medals. Only persistent milestones are restored,
// never airborne runner physics, crumbling platforms, or a partially completed ring race.
const KEY = 'sky_islands_journey_v1';
export const modes = ['flight', 'parkour', 'stroll'];
const elapsed = v => Number.isFinite(v) && v >= 0 ? v : 0;
const indices = (list, count) => Array.isArray(list)
  ? [...new Set(list.filter(v => Number.isInteger(v) && v >= 0 && v < count))] : [];

export function loadJourney() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw?.version === 1 && modes.includes(raw.mode)) return raw;
  } catch { /* A missing or corrupt save should never prevent starting. */ }
  return null;
}

export function saveJourney(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, version: 1 }));
    return true;
  } catch { return false; }
}

export function collected(items) {
  return items.flatMap((item, i) => item.collected ? [i] : []);
}

export function restoreItems(items, ids) {
  const valid = indices(ids, items.length);
  for (const [i, item] of items.entries()) {
    item.collected = valid.includes(i);
    item.group.visible = !item.collected;
  }
  return valid.length;
}

export function readProgress(data, world, objects, course) {
  const lit = indices(data?.beacons, world.beacons.length);
  lit.forEach(i => world.beacons[i].ignite());
  const run = data?.run;
  const cp = indices([run?.checkpoint], course.totalCheckpoints)[0] || 0;
  const flight = data?.flight;
  const pose = Array.isArray(flight) && flight.length === 4 && flight.every(Number.isFinite)
    && Math.abs(flight[0]) < 600 && flight[1] > -65 && flight[1] < 400 &&
       Math.abs(flight[2]) < 600 && Math.abs(flight[3]) < 1e5 ? flight : null;
  const endlessRaw = data?.endless;
  const endless = endlessRaw && Number.isInteger(endlessRaw.wave) && endlessRaw.wave >= 1
    ? {
        wave: endlessRaw.wave,
        time: elapsed(endlessRaw.time),
        falls: Math.floor(elapsed(endlessRaw.falls)),
        crystals: Math.floor(elapsed(endlessRaw.crystals)),
      }
    : null;
  return {
    pose,
    beacons: lit.length,
    crystals: restoreItems(objects.crystals, data?.crystals),
    lotuses: restoreItems(objects.lotuses, data?.lotuses),
    time: elapsed(data?.time),
    endless,
    run: {
      checkpoint: cp,
      falls: Math.floor(elapsed(run?.falls)),
      time: elapsed(run?.time),
      crystals: indices(run?.crystals, course.totalCrystals),
      complete: run?.complete === true,
    },
  };
}
