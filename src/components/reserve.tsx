"use client";
import { useState, useTransition } from "react";
import { request } from "@/features/booking";
import {
  date,
  estimate,
  money,
  period,
  messages,
  type Row,
} from "@/lib/domain";
import { Button } from "./ui/button";

export function Reserve({
  d,
  points,
}: {
  d: Row<"drones">;
  points: Row<"locations">[];
}) {
  const [msg, setMessage] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState(
    points.length === 1 ? points[0].id : "",
  );
  const [pending, submit] = useTransition();
  const [now, setNow] = useState(() => Date.now());
  const interval = period(start, end, now);
  const point = points.find((p) => p.id === location);
  const confirmed = msg === "ok";
  function resetCheck() {
    setMessage("");
    setNow(Date.now());
  }
  return (
    <form
      className="stack panel"
      onSubmit={(event) => {
        event.preventDefault();
        if (!point || pending) return;
        if (!period(start, end)) {
          setMessage("interval");
          setNow(Date.now());
          return;
        }
        const data = new FormData(event.currentTarget);
        data.set("mode", confirmed ? "book" : "check");
        data.set("d", d.id);
        data.set("rate", String(d.hourly_price_mdl));
        submit(async () => {
          const answer = await request(data);
          setMessage(answer);
        });
      }}
    >
      <fieldset className="stack" disabled={pending} onChange={resetCheck}>
        <label>
          Punct de ridicare
          <select
            name="l"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option value="">Alege locația</option>
            {points.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}, {x.city}, {x.address}
              </option>
            ))}
          </select>
        </label>
        <p>Ora locală din Chișinău · Alege un interval în viitor.</p>
        <div className="duo">
          <label>
            Început
            <input
              type="datetime-local"
              required
              name="start"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            Sfârșit
            <input
              type="datetime-local"
              required
              name="end"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
        </div>
      </fieldset>
      {interval ? (
        <div className="stack">
          <div>
            {money(d.hourly_price_mdl)}/oră ×{" "}
            {Math.floor(interval.seconds / 3600)} h{" "}
            {(interval.seconds / 60) % 60} min
          </div>
          <h3>
            Total estimat · {estimate(d.hourly_price_mdl, interval.seconds)}
          </h3>
        </div>
      ) : start && end ? (
        <p role="alert">{messages.interval}</p>
      ) : null}
      {confirmed && interval && point ? (
        <div className="notice" role="status">
          <strong>Interval disponibil la verificare</strong>
          <p>
            {point.name}, {point.city}, {point.address}
          </p>
          <p>
            {date(interval.s)} – {date(interval.e)}
          </p>
          <p>
            Trimiterea cererii rezervă intervalul. Ridicarea necesită
            confirmare, returnarea dronei de la clientul anterior și o inspecție
            reușită.
          </p>
        </div>
      ) : (
        msg &&
        msg !== "interval" && (
          <p className="notice" role="alert">
            {messages[msg]}
          </p>
        )
      )}
      <Button type="submit" disabled={!interval || !point || pending}>
        {pending
          ? confirmed
            ? "Se trimite cererea…"
            : "Se verifică…"
          : confirmed
            ? "Confirmă și trimite cererea"
            : "Verifică disponibilitatea"}
      </Button>
    </form>
  );
}
