"use client";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>Dearly couldn’t load</h1>
          <button onClick={retry}>Try again</button>
        </main>
      </body>
    </html>
  );
}
