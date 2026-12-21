import { guard, checkId, read } from "@/lib/supabase";
import { money, type Row } from "@/lib/domain";
import {
  Notice,
  Pages,
  term,
  Filter,
  pageOf,
  CTA,
  type Params,
} from "@/components/ui";
import { Submit } from "@/components/forms";
import { Photo, photos } from "./catalog";
import { ResourceForm } from "@/components/resource-form";
import { photo } from "./manage";
import Link from "next/link";
const names = { drone: "Drone", locatii: "Locații", clienti: "Clienți" };
export async function Inventory({
  kind,
  p,
}: {
  kind: keyof typeof names;
  p: Params;
}) {
  const { db } = await guard(true);
  const { from, to } = pageOf(p),
    q = term(p.q),
    base = "/admin/" + kind + "/";
  const columns =
    kind === "clienti"
      ? ["Nume", "Telefon"]
      : kind === "drone"
        ? ["Model", "Tarif pe oră", "Stare"]
        : ["Punct", "Oraș", "Stare"];
  const options: Record<string, string> = { yes: "Active", no: "Inactive" };
  if (kind === "locatii") options.block = "Nepermise";
  let count: number | null,
    rows: string[][] = [];
  if (kind === "clienti") {
    const result = await db
      .from("profiles")
      .select("id,first_name,last_name,phone", { count: "exact" })
      .eq("role", "customer")
      .or(
        "first_name.ilike." + q + ",last_name.ilike." + q + ",phone.ilike." + q,
      )
      .order("last_name")
      .order("id")
      .range(from, to);
    count = result.count;
    rows = read(result).map((r) => [
      r.id,
      r.first_name + " " + r.last_name,
      r.phone,
    ]);
  } else if (kind === "drone") {
    let query = db
      .from("drones")
      .select("id,model,hourly_price_mdl,is_active", { count: "exact" })
      .ilike("model", q);
    if (p.filter) query = query.eq("is_active", p.filter === "yes");
    const result = await query.order("model").order("id").range(from, to);
    count = result.count;
    rows = read(result).map((r) => [
      r.id,
      r.model,
      money(r.hourly_price_mdl),
      r.is_active ? "Activă" : "Inactivă",
    ]);
  } else {
    let query = db
      .from("locations")
      .select("id,name,city,is_active,is_permitted", { count: "exact" })
      .or("name.ilike." + q + ",city.ilike." + q);
    if (p.filter === "block") query = query.eq("is_permitted", false);
    else if (p.filter) query = query.eq("is_active", p.filter === "yes");
    const result = await query.order("name").order("id").range(from, to);
    count = result.count;
    rows = read(result).map((r) => [
      r.id,
      r.name,
      r.city,
      (r.is_active ? "Activă" : "Inactivă") +
        (r.is_permitted ? " · Permisă" : " · Nepermisă"),
    ]);
  }
  return (
    <>
      <div className="row between">
        <h1>{names[kind]}</h1>
        {kind !== "clienti" && (
          <CTA href={base + "nou"}>
            Adaugă {kind === "drone" ? "dronă" : "locație"}
          </CTA>
        )}
      </div>
      <Filter
        p={p}
        placeholder={
          kind === "clienti"
            ? "Nume sau telefon"
            : kind === "drone"
              ? "Model"
              : "Nume sau oraș"
        }
        options={kind === "clienti" ? {} : options}
      />
      {rows.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                <th>Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([id, ...cols]) => (
                <tr key={id}>
                  {cols.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                  <td>
                    <Link href={base + id}>Editează</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Nu există rezultate.</p>
      )}
      <Pages p={p} count={count} />
    </>
  );
}
export async function Editor({
  id,
  fleet,
  msg,
}: {
  id: string;
  fleet: boolean;
  msg?: string;
}) {
  const { db } = await guard(true);
  const fresh = id === "nou";
  if (!fresh) checkId(id);
  const [record, list] = await Promise.all([
    fresh
      ? null
      : fleet
        ? db.from("drones").select("*").eq("id", id).maybeSingle()
        : db.from("locations").select("*").eq("id", id).maybeSingle(),
    fleet && !fresh ? photos([id]) : [],
  ]);
  const d =
    record && fleet
      ? read<Row<"drones">>(
          record as { data: Row<"drones"> | null; error: unknown },
        )
      : null;
  const l =
    record && !fleet
      ? read<Row<"locations">>(
          record as { data: Row<"locations"> | null; error: unknown },
        )
      : null;
  return (
    <>
      <Link href={fleet ? "/admin/drone" : "/admin/locatii"}>
        ← Înapoi la listă
      </Link>
      <h1>
        {fresh ? "Adaugă" : "Editează"} {fleet ? "drona" : "locația"}
      </h1>
      <Notice msg={msg} />
      <ResourceForm key={id} fleet={fleet} id={id}>
        {fleet ? (
          <>
            <label>
              Model
              <input
                required
                maxLength={80}
                name="model"
                defaultValue={d?.model}
              />
            </label>
            <label>
              Categorie
              <input
                required
                maxLength={80}
                name="category"
                defaultValue={d?.category}
              />
            </label>
            <label>
              Descriere
              <textarea
                required
                maxLength={4000}
                name="description"
                defaultValue={d?.description}
              />
            </label>
            <div className="cards">
              <label>
                Autonomie (min)
                <input
                  required
                  type="number"
                  min="1"
                  name="autonomy_minutes"
                  defaultValue={d?.autonomy_minutes}
                />
              </label>
              <label>
                Greutate (kg)
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  placeholder="0,249"
                  name="weight_kg"
                  defaultValue={d?.weight_kg}
                />
              </label>
              <label>
                Tarif (MDL/oră)
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  placeholder="150,50"
                  name="hourly_price_mdl"
                  defaultValue={d?.hourly_price_mdl}
                />
              </label>
            </div>
          </>
        ) : (
          <>
            <label>
              Denumire
              <input
                required
                maxLength={80}
                name="name"
                defaultValue={l?.name}
              />
            </label>
            <label>
              Oraș
              <input
                required
                maxLength={80}
                name="city"
                defaultValue={l?.city}
              />
            </label>
            <label>
              Adresă
              <textarea
                required
                maxLength={4000}
                name="address"
                defaultValue={l?.address}
              />
            </label>
            <label>
              <input
                type="checkbox"
                name="is_permitted"
                defaultChecked={l?.is_permitted}
              />
              Permisă pentru ridicare
            </label>
          </>
        )}
        <label>
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={d?.is_active ?? l?.is_active ?? true}
          />
          Activă
        </label>
        {fleet && fresh && (
          <label>
            Fotografie publică (opțional)
            <input
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <small>
              JPEG, PNG sau WebP, maximum 5 MB. Poți adăuga și alte imagini după
              salvare.
            </small>
          </label>
        )}
        {!fleet && (
          <p>
            Locația apare în formularul de rezervare doar dacă bifezi atât
            „Activă”, cât și „Permisă pentru ridicare”.
          </p>
        )}
      </ResourceForm>
      {d && (
        <>
          <h3>Galerie foto</h3>
          <div className="cards">
            {list.map((i) => (
              <form
                className="stack"
                key={i.id}
                action={photo.bind(null, id, i.id)}
              >
                <Photo item={i} />
                <p>
                  {i.sort_order} · {i.alt_text}
                </p>
                <Submit confirm="Elimini imaginea definitiv?">Elimină</Submit>
              </form>
            ))}
          </div>
          <form action={photo.bind(null, id, "")} className="panel stack">
            <label>
              Fotografie publică (JPEG, PNG, WebP · maximum 5 MB)
              <input
                type="file"
                name="image"
                required
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <label>
              Text alternativ
              <input name="alt" required maxLength={80} />
            </label>
            <label>
              Ordine
              <input
                name="order"
                type="number"
                min="0"
                max="999"
                required
                defaultValue={list.length}
              />
            </label>
            <Submit>Încarcă fotografia</Submit>
          </form>
        </>
      )}
    </>
  );
}
