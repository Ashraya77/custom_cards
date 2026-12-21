// Express sends private, no-store media. Retain one actual image element
// for the upcoming frame so presenting it won't require a second download.
export class FilmMedia {
  private readonly compact: boolean;
  constructor(compact = false) {
    this.compact = compact;
  }
  private pending?: HTMLImageElement;
  private source?: string;
  prepare(src?: string) {
    if (src && typeof window !== "undefined" && (this.compact || window.innerWidth <= 600))
      src += "?size=mobile";
    if (this.source === src) return;
    this.clear();
    if (src) {
      const image = new Image();
      image.decoding = "async";
      image.src = src;
      this.source = src;
      this.pending = image;
    }
  }
  take(src: string) {
    this.prepare(src);
    const image = this.pending!;
    this.source = undefined;
    this.pending = undefined;
    return image;
  }
  clear() {
    this.pending?.removeAttribute("src");
    this.source = undefined;
    this.pending = undefined;
  }
}
