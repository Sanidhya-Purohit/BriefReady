import type { Transition } from "framer-motion";

/**
 * BriefReady named motion curves (from DESIGN.md).
 * GPU-composited transforms & opacity only — crisp, calm, 60fps.
 */
export const STUDIO_EASE = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 36,
  mass: 0.72,
};

export const SPRING_SHEET: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 36,
  mass: 0.88,
};

export const SPRING_POP: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 26,
  mass: 0.7,
};

export const FADE_UP = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.24, ease: STUDIO_EASE },
} as const;
