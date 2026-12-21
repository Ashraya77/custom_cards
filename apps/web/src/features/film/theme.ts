import type { FilmRecord } from "@dearly/shared";
export const themes = {
  rose: ["Rose Memories", "#fae5e1", "#882741", "#fffaf1"],
  midnight: ["Midnight Magic", "#192039", "#f9d997", "#313956"],
  golden: ["Golden Hour", "#ffdeae", "#814505", "#fff6de"],
  ivory: ["Timeless Ivory", "#fff9ed", "#77502b", "#efdfc4"],
  garden: ["Garden Romance", "#dce7d5", "#354e36", "#fffcec"],
  royal: ["Royal Evening", "#551a2d", "#f4d899", "#702940"],
  honey: ["Sunflower", "#f5ead1", "#593b25", "#fffaf0", "#d4b172"],
  fern: ["Pressed Fern", "#d9e1c7", "#2f4839", "#fcf8e9", "#799279"],
  amber: ["Amber Reel", "#161311", "#ffdeb6", "#29211b", "#f2a567"],
  noir: ["Silver Screen", "#11171e", "#e1e9f5", "#202731", "#99c1e4"],
  pop: ["Cherry Pop", "#ffdf50", "#241b65", "#fff5da", "#fe536a"],
  soda: ["Grape Soda", "#d2b5ff", "#391d5d", "#fffae5", "#ff712d"],
  vermilion: ["Vermilion", "#86162b", "#fff0cd", "#641020", "#f2c574"],
  maroon: ["Deep Maroon", "#500e28", "#fae0ac", "#3b0819", "#db9d55"],
  sage: ["Wild Sage", "#e5eadb", "#284b38", "#fffbef", "#b75d52"],
  peony: ["Peony", "#f6e3df", "#572c3a", "#fff9ed", "#aa4762"],
  chalk: ["Porcelain", "#f8f6f0", "#191817", "#fff", "#a68c61"],
  champagne: ["Champagne", "#e1d2b9", "#231d17", "#f6f1e5", "#967753"],
} as const;

export function privatePhotos(c: FilmRecord) {
  if (!c.id) throw new Error("Missing private preview ID");
  return c.media.map((m) => ({
    ...m,
    url: "/api/editor/" + c.id + "/media/" + m.id,
  }));
}
