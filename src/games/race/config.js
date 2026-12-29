export const BLOCK = 20; // px
export const COLUMNS = 36;
export const ROWS = 16;

export const LANES = 3;
export const LANE_ROWS = 4;
export const FIRST_LANE_ROW = 2;
export const WALL_ROWS = [1, 14];

// Dino and obstacles have the same size.
export const LENGTH = 4; // columns
export const HEIGHT = 3; // rows
export const DINO_COLUMN = 3;

export const START_SPEED = 10; // columns per second
export const SPEED_GAIN = 0.05; // per wave, so the top comes at 200 waves
export const MAX_SPEED = 20;
export const GAS = 1.3; // times the speed

// Free columns between two waves: max(MIN_GAP, ceil(GAP_BASE + GAP_GAIN * speed)).
export const MIN_GAP = 8;
export const GAP_BASE = 4;
export const GAP_GAIN = 0.35;

// Share of waves that block two lanes.
export const DOUBLE_START = 0.3;
export const DOUBLE_END = 0.7;
export const DOUBLE_WAVES = 100; // waves from start to end
export const MAX_SAME_OPEN = 3; // waves in a row with the same single open lane

export const WAVE_POINTS = 10;
export const GAS_WAVE_POINTS = 15;
export const GAS_GRACE = 1; // seconds at the start in which gas may still be up
export const CLOSE_POINTS = 5;
export const CLOSE_RANGE = 3; // free columns

export const CRASH_BLINKS = 3;
export const CRASH_TIME = 0.6; // seconds, for all blinks

// Passed waves stay this long, so they leave even a very wide window in view.
export const KEEP_BEHIND = 300; // columns

export const CLOSE_NOTICE = "Kıl payı +5";
