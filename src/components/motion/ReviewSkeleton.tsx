"use client";

import { motion } from "framer-motion";
import { STUDIO_EASE } from "./presets";

/**
 * Kinetic layout-matched loading skeleton displayed while BriefReady reviews a client message.
 * Prevents abrupt layout shifts and feels instantaneously responsive.
 */
export function ReviewSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: STUDIO_EASE }}
      className="space-y-4"
      aria-live="polite"
      aria-busy="true"
      aria-label="Reviewing client message"
    >
      {/* Readiness Header Skeleton */}
      <div className="paper-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="mx-auto sm:mx-0 h-[132px] w-[132px] rounded-full border-[11px] border-[#ece6d9] relative overflow-hidden">
            <div className="skeleton-shimmer absolute inset-0 rounded-full" />
          </div>
          <div className="flex-1 space-y-3">
            <div className="flex gap-2">
              <div className="skeleton-bar h-5 w-28 rounded-full" />
              <div className="skeleton-bar h-5 w-36 rounded-full" />
            </div>
            <div className="skeleton-bar h-7 w-3/4 rounded-lg" />
            <div className="skeleton-bar h-6 w-44 rounded-full" />
            <div className="skeleton-bar h-3.5 w-2/3 rounded" />
          </div>
        </div>

        {/* Mosaic Tiles Skeleton */}
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-bar h-9 rounded-lg"
              style={{ animationDelay: `${idx * 45}ms` }}
            />
          ))}
        </div>
      </div>

      {/* Tab Bar Skeleton */}
      <div className="paper-card flex gap-2 rounded-full p-1.5">
        <div className="skeleton-bar h-9 flex-1 rounded-full" />
        <div className="skeleton-bar h-9 flex-1 rounded-full" />
        <div className="skeleton-bar h-9 flex-1 rounded-full" />
      </div>

      {/* Review Cards Skeleton */}
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="paper-card rounded-2xl p-5 space-y-3"
          style={{ animationDelay: `${idx * 90}ms` }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="skeleton-bar h-4 w-40 rounded" />
            <div className="skeleton-bar h-5 w-20 rounded-full" />
          </div>
          <div className="skeleton-bar h-3.5 w-5/6 rounded" />
          <div className="skeleton-bar h-8 w-52 rounded-xl" />
        </div>
      ))}
    </motion.div>
  );
}
