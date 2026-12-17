"use client";
import { Button } from "../components/controls";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Story } from "../components/art";
import {Stationery} from "./film/stationery";
import { Gift } from "./film/artwork";
import "./film/objects.css";
export function Demo({ wedding }: { wedding: boolean }) {
  const [open, set] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Button
      className={"demo " + (wedding ? "WEDDING" : "BIRTHDAY")}
      onClick={() => set(!open)}
      aria-expanded={open}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          className="scene"
          key={String(open)}
          initial={{ opacity: 0, y: open ? 26 : 0, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: reduced ? 0 : 0.32 }}
        >
          {open ? (
            <Story wedding={wedding} />
          ) : (
            <>
              <i>{wedding ? "You’re invited" : "For Mia"}</i>
              {wedding ? <Stationery initials="O & J" /> : <Gift />}
            </>
          )}
        </motion.span>
      </AnimatePresence>
      <span className="prompt">{open ? "Replay" : "Tap to open"}</span>
    </Button>
  );
}
