"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <section className="reading">
      <h1>We couldn’t open this page.</h1>
      <p>Check your connection and try again.</p>
      <button className="btn" onClick={retry}>Try again</button>
    </section>
  );
}
