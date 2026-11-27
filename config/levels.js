// config/levels.js — 15 levels, AI difficulty ramp
// strength: 1=win/block, 2=center/corner, 3=perfect
// mistake: probability CPU plays a random (bad) move
export const LEVELS = [
  { lv:1,  strength:1, mistake:0.55, note:"CPU easy" },
  { lv:2,  strength:1, mistake:0.45, note:"CPU easy" },
  { lv:3,  strength:1, mistake:0.35, note:"CPU easy" },
  { lv:4,  strength:2, mistake:0.20, note:"CPU medium" },
  { lv:5,  strength:2, mistake:0.15, note:"CPU medium" },
  { lv:6,  strength:2, mistake:0.10, note:"CPU medium" },
  { lv:7,  strength:2, mistake:0.05, note:"CPU medium" },
  { lv:8,  strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:9,  strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:10, strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:11, strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:12, strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:13, strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:14, strength:3, mistake:0.0,  note:"CPU hard" },
  { lv:15, strength:3, mistake:0.0,  note:"CPU hard" }
];
export const MAX_LVL = LEVELS.length;
