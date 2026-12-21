import type { FilmRecord, Template } from "@dearly/shared";

type Beat = {
  scene:
    | "gift"
    | "birthday"
    | "letter"
    | "memory"
    | "wish"
    | "seal"
    | "couple"
    | "invitation"
    | "details"
    | "cover"
    | "title"
    | "note"
    | "cake"
    | "finale";
  cue?: string;
  label: string;
  chapter: number;
  photo?: number;
};
function pictures(n: number, chapter: number): Beat[] {
  return Array.from({ length: n }, (_, photo) => ({
    scene: "memory",
    chapter,
    photo,
    label: "Photo " + (photo + 1) + " of " + n,
  }));
}
// Empty galleries drop out without leaving gaps in navigation or progress.
type Page = [Beat["scene"], string, string];
function sequence(type: Template["type"], ...pages: Page[]) {
  return {
    type,
    script: (count: number) => {
      const beats: Beat[] = [];
      let chapter = 0;
      for (const [scene, label, cue] of pages) {
        if (scene === "memory") {
          if (count)
            beats.push(
              ...pictures(count, ++chapter).map((b, i) => ({
                ...b,
                cue: i + 1 === count ? cue : "Next photo",
              })),
            );
        } else beats.push({ scene, label, cue, chapter: ++chapter });
      }
      return beats;
    },
  };
}
const registry: Record<
  Template["id"],
  { type: Template["type"]; script: (count: number) => Beat[] }
> = {
  "birthday-memory-book": sequence(
    "BIRTHDAY",
    ["cover", "The Memory Book", "Open the book"],
    ["title", "Dedication", "Turn the page"],
    ["memory", "Prints", "Read the letter"],
    ["note", "Letter", "One last page"],
    ["finale", "Signature", "Replay"],
  ),
  "birthday-film": sequence(
    "BIRTHDAY",
    ["cover", "The screening", "Start the film"],
    ["title", "Opening titles", "Roll film"],
    ["memory", "Frames", "A few words"],
    ["note", "Intertitle", "End credits"],
    ["finale", "Credits", "Replay"],
  ),
  "birthday-bash": sequence(
    "BIRTHDAY",
    ["cover", "Balloon", "Pop the balloon"],
    ["title", "Birthday bash", "Your message"],
    ["note", "Birthday card", "Keep going"],
    ["memory", "Stickers", "Make a wish"],
    ["cake", "Birthday cake", "Blow out the candle"],
    ["finale", "Confetti", "Replay"],
  ),
  "wedding-sacred": sequence(
    "WEDDING",
    ["cover", "Invitation gates", "Open the doors"],
    ["title", "The couple", "Our invitation"],
    ["note", "Invitation", "Continue"],
    ["memory", "Portraits", "The ceremony"],
    ["details", "The ceremony", "With love"],
    ["finale", "Welcome", "Replay"],
  ),
  "wedding-bloom": sequence(
    "WEDDING",
    ["cover", "A garden letter", "Lift the seal"],
    ["title", "In bloom", "Come inside"],
    ["memory", "Garden portraits", "An invitation"],
    ["note", "Invitation", "Save the date"],
    ["details", "Wedding day", "With love"],
    ["finale", "Closing bouquet", "Replay"],
  ),
  "wedding-editorial": sequence(
    "WEDDING",
    ["cover", "Cover story", "Open the issue"],
    ["title", "The couple", "Turn the page"],
    ["note", "From the couple", "Next page"],
    ["memory", "Photo essay", "Event notes"],
    ["details", "Event notes", "Last page"],
    ["finale", "Back cover", "Replay"],
  ),
  "birthday-cinematic": {
    type: "BIRTHDAY",
    script: (n) => [
      { scene: "gift", label: "A surprise", chapter: 1 },
      { scene: "birthday", label: "Birthday wishes", chapter: 2 },
      { scene: "letter", label: "Your letter", chapter: 3 },
      ...pictures(n, 4),
      ...(!n
        ? [{ scene: "memory" as const, label: "A moment", chapter: 4 }]
        : []),
      { scene: "wish", label: "Make a wish", chapter: 5 },
    ],
  },
  "wedding-elegance": {
    type: "WEDDING",
    script: (n) => [
      { scene: "seal", label: "The invitation", chapter: 1 },
      { scene: "couple", label: "The couple", chapter: 2 },
      { scene: "invitation", label: "An invitation", chapter: 3 },
      ...pictures(n, 3),
      { scene: "details", label: "Event details", chapter: 4 },
    ],
  },
};
export function resolve(record: FilmRecord) {
  const template = registry[record.templateKey];
  if (template?.type !== record.type) return [];
  const beats = template.script(record.media.length);
  if (record.type !== "BIRTHDAY" || record.content?.mode !== "INVITATION")
    return beats;

  // Use the template's letter slot for the invitation, keeping its own
  // photo order, transitions and finale. Skip the empty-gallery reflection.
  const party = beats.filter((b) => b.scene !== "memory" || b.photo !== undefined);
  const note = party.findIndex((b) => b.scene === "note" || b.scene === "letter");
  const details = party[note]!;
  const after = party[note + 1]!;
  party[note - 1]!.cue = "Party details";
  details.scene = "details";
  details.label = "Party details";
  if (after.scene === "memory") details.cue = "See the memories";
  if (after.scene === "wish" || after.scene === "cake") details.cue = "Make a wish";
  if (party.length !== beats.length) after.chapter = details.chapter + 1;
  return party;
}
export type { Beat };
export function writtenDate(value: string) {
  if (!value) return "Your wedding date";
  return new Date(value + "T12:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
