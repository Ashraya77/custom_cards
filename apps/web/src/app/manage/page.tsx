import { Recover } from "../../features/editor/recovery";
import Saved from "./saved";
export const metadata = {
  title: "My celebrations",
  robots: { index: false, follow: false },
};
export default function Manage() {
  return (
    <section className="reading">
      <h1>My celebrations</h1>
      <p>
        Open a saved link or edit a celebration on this browser. Saved edits
        are visible immediately to anyone with the link.
      </p>
      <Recover />
      <Saved />
    </section>
  );
}
