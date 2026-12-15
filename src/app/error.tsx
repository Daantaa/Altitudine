"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="wrap blockSpace">
      <h1>Nu am putut încărca datele.</h1>
      <button className="btn primary" onClick={reset}>
        Încearcă din nou
      </button>
    </section>
  );
}
