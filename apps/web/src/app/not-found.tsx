import Link from "next/link";

export default function Missing() {
  return (
    <section className="reading">
      <p className="eyebrow">Dearly · 404</p>
      <h1>We couldn’t find this page.</h1>
      <p>Check the address or start with one of our designs.</p>
      <Link className="btn" href="/templates">Explore templates</Link>
    </section>
  );
}
