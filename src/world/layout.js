// Handcrafted archipelago layout: 7 main themed sky islands + small satellite floating islets
// Coordinates: Y is altitude (cloud sea sits around Y = -76)

export const ISLAND_DEFS = [
  {
    id: 'sanctuary',
    name: '云栖圣坛',
    x: 0,
    y: 12,
    z: 0,
    radius: 38,
    depth: 50,
    plateauBump: 3.4,
    seed: 101,
    theme: 'lush',
    landmark: 'sanctuary',
    beaconOffset: [0, 0, -4],
    hasPond: true,
    waterfallAngle: 2.35,
    treeCount: 26,
  },
  {
    id: 'waterfall',
    name: '飞瀑尖峰',
    x: -102,
    y: 26,
    z: -56,
    radius: 28,
    depth: 62,
    plateauBump: 4.5,
    seed: 202,
    theme: 'emerald',
    landmark: 'arch',
    beaconOffset: [2, 0, 2],
    hasPond: true,
    waterfallAngle: 0.72,
    treeCount: 20,
  },
  {
    id: 'windmill',
    name: '风车梯台',
    x: 104,
    y: 20,
    z: -48,
    radius: 31,
    depth: 44,
    plateauBump: 2.6,
    seed: 303,
    theme: 'meadow',
    landmark: 'windmill',
    beaconOffset: [-10, 0, 7],
    hasPond: false,
    waterfallAngle: null,
    treeCount: 22,
  },
  {
    id: 'arch_ruin',
    name: '断桥遗迹',
    x: 78,
    y: 8,
    z: 96,
    radius: 27,
    depth: 46,
    plateauBump: 3.2,
    seed: 404,
    theme: 'autumn',
    landmark: 'ruins',
    beaconOffset: [0, 0, 0],
    hasPond: false,
    waterfallAngle: null,
    treeCount: 19,
  },
  {
    id: 'crystal',
    name: '苍晶岭',
    x: -94,
    y: 34,
    z: 92,
    radius: 25,
    depth: 58,
    plateauBump: 5.2,
    seed: 505,
    theme: 'highland',
    landmark: 'crystal_spire',
    beaconOffset: [0, 0, 2],
    hasPond: true,
    waterfallAngle: -0.95,
    treeCount: 15,
  },
  {
    id: 'observatory',
    name: '观星浮塔',
    x: 0,
    y: 54,
    z: -146,
    radius: 26,
    depth: 66,
    plateauBump: 3.6,
    seed: 606,
    theme: 'highland',
    landmark: 'observatory',
    beaconOffset: [0, 0, 9],
    hasPond: false,
    waterfallAngle: null,
    treeCount: 14,
  },
  {
    id: 'zenith',
    name: '天穹之冠',
    x: -6,
    y: 82,
    z: 162,
    radius: 30,
    depth: 74,
    plateauBump: 5.4,
    seed: 707,
    theme: 'zenith',
    landmark: 'temple',
    beaconOffset: [0, 0, -2],
    hasPond: true,
    waterfallAngle: -1.6,
    treeCount: 24,
  },
];

// Decorative small floating rock islets scattered around for depth & scale
export const SATELLITE_ISLETS = [
  { x: -52, y: 18, z: -28, radius: 7.5, depth: 18, id: 'islet-801', name: '听泉屿', seed: 801, theme: 'lush' },
  { x: 56, y: 15, z: -22, radius: 8.5, depth: 20, id: 'islet-802', name: '风铃屿', seed: 802, theme: 'meadow' },
  { x: 46, y: 4, z: 54, radius: 6.5, depth: 16, id: 'islet-803', name: '断云屿', seed: 803, theme: 'autumn' },
  { x: -52, y: 20, z: 48, radius: 7.2, depth: 21, id: 'islet-804', name: '青松屿', seed: 804, theme: 'emerald' },
  { x: -158, y: 16, z: 18, radius: 11.5, depth: 30, id: 'islet-805', name: '落霞屿', seed: 805, theme: 'lush' },
  { x: 166, y: 38, z: 32, radius: 10.5, depth: 28, id: 'islet-806', name: '望潮屿', seed: 806, theme: 'autumn' },
  { x: -64, y: 50, z: -116, radius: 9.0, depth: 26, id: 'islet-807', name: '弦月屿', seed: 807, theme: 'highland' },
  { x: 64, y: 46, z: -118, radius: 9.5, depth: 27, id: 'islet-808', name: '流光屿', seed: 808, theme: 'meadow' },
  { x: 120, y: 66, z: 118, radius: 8.0, depth: 22, id: 'islet-809', name: '霞光台', seed: 809, theme: 'highland' },
  { x: -135, y: 62, z: 138, radius: 9.0, depth: 25, id: 'islet-810', name: '霜枫屿', seed: 810, theme: 'zenith' },
  { x: 34, y: 74, z: 118, radius: 6.0, depth: 17, id: 'islet-811', name: '金羽台', seed: 811, theme: 'zenith' },
  { x: -38, y: 68, z: 120, radius: 6.8, depth: 18, id: 'islet-812', name: '登云台', seed: 812, theme: 'zenith' },
  { x: -18, y: -10, z: -86, radius: 8.5, depth: 22, id: 'islet-813', name: '云谷', seed: 813, theme: 'emerald' },
  { x: 145, y: -6, z: -105, radius: 9.0, depth: 24, id: 'islet-814', name: '晚风屿', seed: 814, theme: 'lush' },
  { x: 0, y: 98, z: 225, radius: 11.0, depth: 32, id: 'islet-815', name: '摘星台', seed: 815, theme: 'zenith' },
];

// Rising thermal updraft columns positioned to help reach higher islands seamlessly
export const THERMAL_DEFS = [
  { x: -48, y: -42, z: 108, radius: 16, height: 145, strength: 34 },
  { x: 46, y: -40, z: 128, radius: 16, height: 142, strength: 34 },
  { x: -58, y: -45, z: -98, radius: 15, height: 125, strength: 30 },
  { x: 64, y: -42, z: -96, radius: 15, height: 125, strength: 30 },
  { x: -130, y: -48, z: 16, radius: 15, height: 112, strength: 28 },
  { x: 136, y: -48, z: 26, radius: 15, height: 112, strength: 28 },
  { x: 4, y: -48, z: -78, radius: 16, height: 110, strength: 28 },
  { x: -2, y: -38, z: 96, radius: 16, height: 138, strength: 32 },
];

// Floating brass-and-wind speed rings framing exciting flight paths
export const WIND_RING_DEFS = [
  { x: -54, y: 26, z: -28, rotY: 1.05, rotX: 0.08, radius: 9.5 },
  { x: 56, y: 23, z: -24, rotY: -1.08, rotX: 0.05, radius: 9.5 },
  { x: 96, y: 20, z: 26, rotY: 0.25, rotX: -0.05, radius: 9.5 },
  { x: -102, y: 36, z: 18, rotY: 0.05, rotX: 0.06, radius: 9.5 },
  { x: -54, y: 48, z: -108, rotY: 0.85, rotX: 0.14, radius: 9.5 },
  { x: 56, y: 46, z: -106, rotY: -0.82, rotX: 0.14, radius: 9.5 },
  { x: -46, y: 66, z: 132, rotY: 0.92, rotX: 0.2, radius: 10 },
  { x: 42, y: 64, z: 136, rotY: -0.95, rotX: 0.2, radius: 10 },
];

// 28 Aether Wind Crystals placed along scenic arcs, waterfalls, ruins, and rings
export const CRYSTAL_DEFS = [
  // Arc toward Waterfall Spire
  [-30, 24, -14], [-54, 26, -28], [-76, 30, -42],
  // Above Waterfall Spire
  [-102, 46, -56],
  // Arc toward Windmill Terrace
  [32, 22, -12], [56, 23, -24], [80, 25, -36],
  // Beside Windmill
  [118, 36, -58],
  // Path from Windmill to Autumn Ruins
  [100, 22, -2], [96, 20, 26], [88, 19, 60],
  // Above Autumn Ruins
  [78, 25, 96],
  // Path from Sanctuary to Crystal Ridge
  [-36, 24, 34], [-64, 30, 62],
  // Above Crystal Ridge
  [-94, 52, 92],
  // Path between Waterfall and Crystal Ridge
  [-104, 36, 18], [-102, 40, 54],
  // Path up to Observatory
  [-54, 48, -108], [-28, 56, -128], [56, 46, -106], [28, 54, -126],
  // Above Observatory
  [0, 74, -146],
  // Grand ascent to Zenith Crown
  [-46, 66, 132], [42, 64, 136], [-24, 78, 148], [22, 76, 148],
  // Above Zenith Temple
  [-6, 108, 162],
  // Low cloud-skim bonus crystal near Sanctuary waterfall
  [-26, 2, 34],
];
