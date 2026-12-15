"use client";
import { useState, useRef } from "react";
import { request } from "@/features/booking";
import { estimate, money, period, messages, type Row } from "@/lib/domain";
import { Submit } from "./forms";
export function Reserve({
  d,
  points,
}: {
  d: Row<"drones">;
  points: Row<"locations">[];
}) {
  const [msg, set] = useState("");
  const [start, a] = useState(""),
    [end, b] = useState(""),
    [location, l] = useState("");
  const [now] = useState(() => Date.now());
  const version = useRef(0);
  const t = period(start, end, now);
  const ok = msg === "ok";
  return (
    <form
      className="stack panel"
      onChange={() => {
        set("");
        version.current++;
      }}
      action={async (f) => {
        const before = version.current;
        const answer = await request(f);
        if (before !== version.current) return;
        set(answer);
      }}
    >
      <input name="d" type="hidden" value={d.id} />
      <input name="rate" type="hidden" value={d.hourly_price_mdl} />
      <input name="mode" type="hidden" value={ok ? "book" : "check"} />
      <label>
        Punct de ridicare
        <select
          name="l"
          required
          value={location}
          onChange={(e) => l(e.target.value)}
        >
          <option value="">Alege locația</option>
          {points.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}, {x.city}, {x.address}
            </option>
          ))}
        </select>
      </label>
      <p>Ora locală din Chișinău</p>
      <div className="duo">
        <label>
          Început
          <input
            type="datetime-local"
            required
            name="start"
            value={start}
            onChange={(e) => a(e.target.value)}
          />
        </label>
        <label>
          Sfârșit
          <input
            type="datetime-local"
            required
            name="end"
            value={end}
            onChange={(e) => b(e.target.value)}
          />
        </label>
      </div>
      {t ? (
        <div>
          {money(d.hourly_price_mdl)}/oră × {Math.floor(t.seconds / 3600)} h{" "}
          {(t.seconds / 60) % 60} min
          <h3>Total estimat · {estimate(d.hourly_price_mdl, t.seconds)}</h3>
        </div>
      ) : start && end ? (
        <p>{messages.interval}</p>
      ) : null}
      {msg && (
        <p className="notice" role="status">
          {ok
            ? "Interval disponibil la verificare. Predarea depinde de returnarea dronei și de inspecție."
            : messages[msg]}
        </p>
      )}
      <Submit
        disabled={!t || !location}
        confirm={ok ? "Trimiți cererea de închiriere?" : undefined}
      >
        {ok ? "Confirmă și trimite cererea" : "Verifică disponibilitatea"}
      </Submit>
    </form>
  );
}
