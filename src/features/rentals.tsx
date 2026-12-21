import { guard, read, checkId } from "@/lib/supabase";
import { money, date, labels, stages, next, type Row } from "@/lib/domain";
import {
  Filter,
  Pages,
  pageOf,
  term,
  Badge,
  Notice,
  type Params,
} from "@/components/ui";
import { Submit } from "@/components/forms";
import Link from "next/link";
import { change } from "./booking";
export function RentalTable({
  rows,
  admin = false,
}: {
  rows: Row<"rentals">[];
  admin?: boolean;
}) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Dronă</th>
            <th>Perioadă</th>
            <th>Stare</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <Link
                  href={(admin ? "/admin" : "/client") + "/inchirieri/" + r.id}
                >
                  {r.model} →
                </Link>
                <small>{r.pickup}</small>
              </td>
              <td>
                {date(r.start_at)}
                <br />
                {date(r.end_at)}
              </td>
              <td>
                <Badge status={r.status} />
              </td>
              <td>{money(r.total_price_mdl)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Nu există închirieri în această secțiune.</p>
  );
}
export async function Rentals({ p, admin }: { p: Params; admin: boolean }) {
  const { db, user } = await guard(admin);
  const { from, to } = pageOf(p);
  let q = db
    .from("rentals")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id");
  if (!admin) q = q.eq("customer_id", user.id);
  if (p.q) q = q.or("model.ilike." + term(p.q) + ",pickup.ilike." + term(p.q));
  const stage = stages.safeParse(p.filter);
  if (stage.success) q = q.eq("status", stage.data);
  const result = await q.range(from, to);
  return (
    <>
      <h1>Închirieri</h1>
      <Filter p={p} options={labels} placeholder="Model sau locație" />
      <RentalTable admin={admin} rows={read(result)} />
      <Pages p={p} count={result.count} />
    </>
  );
}
const verbs = {
  confirmed: "Confirmă",
  active: "Înregistrează predarea",
  completed: "Înregistrează returul",
  cancelled: "Anulează",
  rejected: "Respinge",
  pending: "",
};
export async function Rental({
  id,
  admin,
  msg,
}: {
  id: string;
  admin: boolean;
  msg?: string;
}) {
  const { user, db } = await guard(admin);
  checkId(id);
  let query = db.from("rentals").select("*").eq("id", id);
  if (!admin) query = query.eq("customer_id", user.id);
  const [item, hist, pass, checks, log] = await Promise.all([
    query.maybeSingle(),
    db
      .from("rental_status_history")
      .select("*")
      .eq("rental_id", id)
      .order("changed_at"),
    db.rpc("passed", { r: id }),
    admin
      ? db
          .from("flight_checklists")
          .select("*")
          .eq("rental_id", id)
          .maybeSingle()
      : null,
    admin
      ? db.from("inspection_log").select("record").eq("rental_id", id)
      : null,
  ]);
  if (pass.error || checks?.error || log?.error) throw Error();
  const a = read(item),
    c = checks?.data;
  const person = admin
    ? read<Row<"profiles">>(
        await db
          .from("profiles")
          .select("*")
          .eq("id", a.customer_id)
          .maybeSingle(),
      )
    : null;
  const action = change.bind(null, admin, id);
  const actions = next[a.status].filter(
    (s) =>
      admin ||
      (s === "cancelled" && Date.parse(a.start_at) > new Date().getTime()),
  );
  return (
    <>
      <Link href={(admin ? "/admin" : "/client") + "/inchirieri"}>
        ← Închirieri
      </Link>
      <h1>{a.model}</h1>
      <Notice msg={msg} />
      <div className="panel stack">
        <div className="row between">
          <Badge status={a.status} />
          <strong>{money(a.total_price_mdl)}</strong>
        </div>
        <p>
          {date(a.start_at)} – {date(a.end_at)} · Chișinău
          <br />
          {a.pickup}
          <br />
          {money(a.hourly_price_mdl_snapshot)}/oră
        </p>
        {person && (
          <Link href={"/admin/clienti/" + person.id}>
            {person.first_name} {person.last_name} · {person.phone}
          </Link>
        )}
        <h3>Inspecție tehnică</h3>
        <p>
          {pass.data === null
            ? "Neefectuată"
            : pass.data
              ? "Admisă"
              : "Nereușită"}
        </p>
        {admin && c && (
          <details>
            <summary>Istoricul verificărilor</summary>
            {(log?.data || []).map((x) => {
              const v = x.record as unknown as Row<"flight_checklists">;
              return (
                <p key={v.inspected_at}>
                  {date(v.inspected_at)} · Inspector {v.inspected_by} · Baterie{" "}
                  {v.battery_ok ? "✓" : "✗"} · Elice{" "}
                  {v.propellers_ok ? "✓" : "✗"} · GPS {v.gps_ok ? "✓" : "✗"} ·{" "}
                  {v.notes}
                </p>
              );
            })}
          </details>
        )}
        {admin && a.status === "confirmed" && (
          <form
            key={c?.inspected_at ?? "new"}
            action={action}
            className="stack"
          >
            <input type="hidden" name="inspect" value="1" />
            <p>
              Bifați doar verificările reușite. O căsuță nebifată blochează
              predarea.
            </p>
            <label>
              <input name="b" type="checkbox" defaultChecked={c?.battery_ok} />
              Baterie
            </label>
            <label>
              <input
                name="p"
                type="checkbox"
                defaultChecked={c?.propellers_ok}
              />
              Elice
            </label>
            <label>
              <input name="g" type="checkbox" defaultChecked={c?.gps_ok} />
              GPS
            </label>
            <label>
              Observații interne
              <textarea
                name="n"
                maxLength={1200}
                defaultValue={c?.notes || ""}
              />
            </label>
            <Submit confirm="Înregistrezi rezultatul verificărilor?">
              Salvează inspecția
            </Submit>
          </form>
        )}
      </div>
      {actions.map((s) => (
        <form className="stack" key={s} action={action}>
          <input type="hidden" name="target" value={s} />
          {["rejected", "cancelled"].includes(s) && (
            <label>
              Motiv pentru {s === "rejected" ? "respingere" : "anulare"}
              <input required name="n" maxLength={600} />
            </label>
          )}
          {s === "active" && (
            <p>
              Predarea necesită o inspecție reușită, intervalul în curs și drona
              returnată.
            </p>
          )}
          <Submit
            disabled={s === "active" && !pass.data}
            confirm={"Confirmi acțiunea „" + verbs[s] + "”?"}
          >
            {verbs[s]}
          </Submit>
        </form>
      ))}
      <h3>Istoricul cererii</h3>
      {read(hist).map((h) => (
        <div key={h.id}>
          <Badge status={h.new_status} /> · {date(h.changed_at)} {h.reason}
          <small>{admin ? "Autor " + h.changed_by : ""}</small>
        </div>
      ))}
    </>
  );
}
