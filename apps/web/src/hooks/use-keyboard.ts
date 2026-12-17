import { useEffect } from "react";

// Android can resize the layout viewport. Safari may only shrink the visual one.
export function useKeyboard() {
  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;
    function adjust() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = document.activeElement;
        if (
          !el?.matches(
            ".workspace input, .workspace textarea, .workspace select",
          )
        )
          return;
        const rect = el.getBoundingClientRect();
        const top = viewport?.offsetTop ?? 0;
        const bottom = Math.min(
          top + (viewport?.height ?? innerHeight),
          document.querySelector(".bar")?.getBoundingClientRect().top ??
            innerHeight,
        );
        if (rect.bottom > bottom - 12 || rect.top < top + 8) {
          window.scrollBy({
            top: rect.top - top - Math.max(8, (bottom - top - rect.height) / 2),
            behavior: "instant",
          });
        }
      });
    }
    window.addEventListener("resize", adjust);
    viewport?.addEventListener("resize", adjust);
    window.addEventListener("focusin", adjust);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", adjust);
      viewport?.removeEventListener("resize", adjust);
      window.removeEventListener("focusin", adjust);
    };
  }, []);
}
