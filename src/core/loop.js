export const STEP = 1 / 60;
const MAX_CATCH_UP = 0.1;
const EPSILON = 1e-9; // rounding must not drop a step

export function createStepper() {
  let pending = 0;
  return {
    advance(seconds) {
      pending = Math.min(pending + seconds, MAX_CATCH_UP);
      const steps = Math.floor((pending + EPSILON) / STEP);
      pending -= steps * STEP;
      return steps;
    },
    reset() {
      pending = 0;
    },
  };
}
