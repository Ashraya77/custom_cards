"use client";
import { motion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";
export function Movement({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={false}
      whileInView={{ y: [12, 0], opacity: [0.85, 1] }}
      viewport={{ once: true }}
      transition={{ duration: 0.55 }}
    >
      {children}
    </motion.div>
  );
}
