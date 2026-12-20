import { STAGE_NAMES } from '../parkour/course.js';
// Persistent Best Records, Medal Grading & Sky Achievements (localStorage)

const STORAGE_KEY = 'sky_islands_records_v2';

export const ACHIEVEMENT_DEFS = [
  { id: 'first_beacon', title: '初曜破晓', desc: '点亮第一座古老风之信标' },
  { id: 'all_beacons', title: '七曜重辉', desc: '点亮全部 7 座浮岛风之信标' },
  { id: 'ring_trial', title: '疾风掠影', desc: '完成一次 8 环空中穿环竞速赛' },
  { id: 'parkour_clear', title: '踏云登顶', desc: '通关云阶跑酷，抵达星穹祭坛' },
  { id: 'lotus_seeker', title: '月华寻芳', desc: '在浮岛漫步中采集 5 朵月华灵莲' },
  { id: 'aurora_gazer', title: '极光仰望', desc: '切换至极光星夜或云雨虹桥欣赏奇观' },
];

export function createRecordsManager() {
  let data = {
    bestFlightTime: null,
    bestParkourTime: null,
    courseLength:STAGE_NAMES.length,
    bestRingTrialTime: null,
    maxFlightCrystals: 0,
    maxParkourCrystals: 0,
    bestEndlessStage: 0,
    maxLotuses: 0,
    achievements: {},
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.courseLength !== STAGE_NAMES.length) {
        if (parsed.courseLength === 24) parsed.legacyTwentyFourStageBest = parsed.bestParkourTime;
        else if (parsed.courseLength === 12) parsed.legacyTwelveStageBest = parsed.bestParkourTime;
        else parsed.legacyFiveStageBest = parsed.bestParkourTime;
        parsed.bestParkourTime = null;
        parsed.maxParkourCrystals = 0;
        parsed.courseLength = STAGE_NAMES.length;
      }
      data = { ...data, ...parsed, achievements: { ...(parsed.achievements || {}) } };
    }
  } catch {
    // Ignore storage restriction errors in private sandboxes
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore
    }
  }

  function unlockAchievement(id) {
    if (data.achievements[id]) return null;
    const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
    if (!def) return null;
    data.achievements[id] = Date.now();
    save();
    return def;
  }

  function recordFlightWin(timeSec, crystals) {
    let isNewBest = false;
    if (data.bestFlightTime === null || timeSec < data.bestFlightTime) {
      data.bestFlightTime = timeSec;
      isNewBest = true;
    }
    if (crystals > data.maxFlightCrystals) data.maxFlightCrystals = crystals;
    save();
    return isNewBest;
  }

  function recordParkourWin(timeSec, crystals) {
    let isNewBest = false;
    if (data.bestParkourTime === null || timeSec < data.bestParkourTime) {
      data.bestParkourTime = timeSec;
      isNewBest = true;
    }
    if (crystals > data.maxParkourCrystals) data.maxParkourCrystals = crystals;
    save();
    return isNewBest;
  }

  function recordRingTrial(timeSec) {
    let isNewBest = false;
    if (data.bestRingTrialTime === null || timeSec < data.bestRingTrialTime) {
      data.bestRingTrialTime = timeSec;
      isNewBest = true;
    }
    save();
    return isNewBest;
  }

  function recordLotuses(count) {
    if (count > data.maxLotuses) {
      data.maxLotuses = count;
      save();
    }
  }

  function recordEndlessStage(wave) {
    const safeWave = Math.max(0, Math.floor(wave));
    if (safeWave > (data.bestEndlessStage || 0)) {
      data.bestEndlessStage = safeWave;
      save();
      return true;
    }
    return false;
  }

  function gradeFlight(timeSec, crystals) {
    if (timeSec <= 150 && crystals >= 18) return 'S';
    if (timeSec <= 230 || crystals >= 12) return 'A';
    return 'B';
  }

  function gradeParkour(timeSec, falls) {
    if (timeSec <= 1050 && falls <= 12) return 'S';
    if (timeSec <= 1700 && falls <= 30) return 'A';
    return 'B';
  }

  function gradeRingTrial(timeSec) {
    if (timeSec <= 52) return 'S';
    if (timeSec <= 72) return 'A';
    return 'B';
  }

  return {
    getData: () => data,
    getUnlockedCount: () => Object.keys(data.achievements).length,
    totalAchievements: ACHIEVEMENT_DEFS.length,
    unlockAchievement,
    recordFlightWin,
    recordParkourWin,
    recordRingTrial,
    recordLotuses,
    recordEndlessStage,
    gradeFlight,
    gradeParkour,
    gradeRingTrial,
  };
}
