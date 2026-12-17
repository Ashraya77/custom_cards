import { gsap } from "gsap";
import type { Beat } from "./plan";

export function entrance(root: HTMLElement, beat: Beat, wished: boolean) {
  const t = gsap.timeline({ defaults: { ease: "power3.out" } });
  const find = (s: string) => root.querySelectorAll(s);
  if (beat.scene === "birthday" || wished) {
    t.from(find(".headline"), {
      scale: 0.74,
      opacity: 0,
      duration: 0.8,
      ease: "back.out(1.35)",
    })
      .from(
        find(".personal-name"),
        { yPercent: 38, opacity: 0, duration: 1 },
        0.27,
      )
      .fromTo(
        find(".fleck"),
        { x: 0, y: 0, opacity: 1 },
        {
          x: (i) => Math.cos(i * 2.4) * (110 + 13 * i),
          y: (i) => Math.sin(i * 2.4) * (140 + i * 10),
          rotation: (i) => i * 48,
          opacity: 0,
          duration: 2.2,
          ease: "power2.out",
        },
        0.14,
      );
  } else if (beat.scene === "letter" || beat.scene === "invitation") {
    t.from(find(".keepsake"), {
      rotationX: -65,
      transformPerspective: 1000,
      transformOrigin: "50% 0",
      duration: 0.92,
      opacity: 0.2,
    }).from(find(".script-text"), { opacity: 0, y: 16, duration: 0.7 }, 0.35);
  } else if (beat.scene === "couple") {
    t.from(find(".sprig"), { scale: 0.5, opacity: 0, duration: 1.3 }).from(
      find(".name-line"),
      { y: 26, opacity: 0, duration: 0.95, stagger: 0.24 },
      0.25,
    );
  } else if (beat.scene === "gift" || beat.scene === "seal") {
    t.from(find(".open-object"), {
      y: 22,
      scale: 0.95,
      opacity: 0,
      duration: 0.9,
    });
  } else
    t.from(root.querySelector(".composition")!.children, {
      y: 15,
      opacity: 0,
      duration: 0.62,
      stagger: 0.08,
    });
  return t;
}
export function unwrap(root: HTMLElement, wedding: boolean, done: () => void) {
  const find = (s: string) => root.querySelectorAll(s);
  const t = gsap.timeline({ onComplete: done });
  if (wedding) {
    t.to(find(".wax"), { scale: 1.15, rotation: 14, duration: 0.2 })
      .to(find(".wax"), { y: 32, opacity: 0, duration: 0.26 })
      .to(
        find(".flap"),
        {
          rotationX: 180,
          transformOrigin: "50% 0",
          duration: 0.65,
          ease: "power2.inOut",
        },
        0.24,
      )
      .set(find(".flap"), { zIndex: 0 }, 0.58)
      .to(
        find(".insert"),
        { yPercent: -70, rotation: -4, duration: 0.65 },
        0.71,
      )
      .to(find(".stationery"), { yPercent: 30, duration: 0.65 }, 0.71);
  } else {
    t.to(find(".loop-left"), {
      x: -62,
      rotation: -20,
      opacity: 0,
      duration: 0.52,
      transformOrigin: "right center",
    })
      .to(
        find(".loop-right"),
        {
          x: 62,
          rotation: 20,
          opacity: 0,
          duration: 0.52,
          transformOrigin: "left center",
        },
        0,
      )
      .to(find(".gift-lid"), { y: 6, duration: 0.18 }, 0.23)
      .to(
        find(".gift-lid"),
        {
          y: -160,
          rotation: -16,
          opacity: 0,
          duration: 0.64,
          ease: "power3.out",
        },
        0.41,
      )
      .to(find(".box-body"), { y: 30, scale: 1.07, duration: 0.48 }, 0.42);
  }
  return t.to(
    find(".bloom"),
    { scale: 9, opacity: 1, duration: 0.62, ease: "power2.in" },
    wedding ? 0.94 : 0.45,
  );
}
