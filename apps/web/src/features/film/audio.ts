import { useEffect, useRef, useState } from "react";

// Original repeating figures. Schedule only the next few notes, on the audio clock.
function score(wedding: boolean) {
  const ctx = new AudioContext();
  const output = ctx.createGain();
  output.connect(ctx.destination);
  output.gain.value = 0;
  output.gain.linearRampToValueAtTime(0.085, ctx.currentTime + 1.8);
  const melody = wedding
    ? [
        53, 60, 69, 72, 64, 60, 52, 59, 67, 71, 64, 59, 50, 57, 65, 69, 62, 57,
        48, 55, 64, 67, 60, 55,
      ]
    : [60, 67, 71, 74, 72, 67, 64, 62, 57, 64, 69, 72, 71, 67, 62, 55];
  let index = 0,
    next = ctx.currentTime + 0.05;
  function schedule() {
    if (document.hidden) return;
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + 1.3) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value =
        440 * 2 ** ((melody[index++ % melody.length]! - 69) / 12);
      gain.gain.setValueAtTime(0, next);
      gain.gain.linearRampToValueAtTime(1, next + 0.046);
      gain.gain.exponentialRampToValueAtTime(0.0001, next + 2.65);
      osc.connect(gain).connect(output);
      osc.start(next);
      osc.stop(next + 2.7);
      next += wedding ? 0.62 : 0.51;
    }
  }
  const timer = setInterval(schedule, 450);
  schedule();
  return {
    ctx,
    stop() {
      clearInterval(timer);
      const gain = output.gain;
      const level = gain.value;
      gain.cancelScheduledValues(ctx.currentTime);
      gain.setValueAtTime(level, ctx.currentTime);
      gain.linearRampToValueAtTime(0, ctx.currentTime + 0.32);
      setTimeout(() => void ctx.close(), 360);
    },
  };
}
export function useMusic(wedding: boolean) {
  const active = useRef<ReturnType<typeof score> | null>(null);
  const [playing, set] = useState(false);
  const [failed, fail] = useState(false);
  function change(on: boolean) {
    active.current?.stop();
    active.current = null;
    fail(false);
    set(on);
    if (!on) return;
    try {
      const sound = score(wedding);
      active.current = sound;
      void sound.ctx.resume().catch(() => {
        if (active.current === sound) {
          sound.stop();
          active.current = null;
          set(false);
          fail(true);
        }
      });
    } catch {
      set(false);
      fail(true);
    }
  }
  useEffect(() => {
    function visibility() {
      const ctx = active.current?.ctx;
      if (ctx)
        void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      active.current?.stop();
      active.current = null;
    };
  }, []);
  return { playing, failed, change };
}
