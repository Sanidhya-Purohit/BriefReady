"use client";

import { useEffect, useRef } from "react";
import { useMotionValue, useSpring, useTransform, motion } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  className?: string;
}

/**
 * Smoothly rolls numeric readiness scores (e.g., 10 -> 90) using spring physics.
 */
export function AnimatedNumber({ value, className }: AnimatedNumberProps) {
  const motionVal = useMotionValue(value);
  const spring = useSpring(motionVal, {
    stiffness: 180,
    damping: 28,
    mass: 0.8,
  });
  const rounded = useTransform(spring, (latest) => Math.round(latest));
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      motionVal.set(0);
      const id = requestAnimationFrame(() => motionVal.set(value));
      return () => cancelAnimationFrame(id);
    }
    motionVal.set(value);
  }, [value, motionVal]);

  return <motion.span className={className}>{rounded}</motion.span>;
}
