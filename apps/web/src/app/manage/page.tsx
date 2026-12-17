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
        This browser remembers published links for editing while your editing
        cookie is available.
      </p>
      <Saved />
    </section>
  );
}
