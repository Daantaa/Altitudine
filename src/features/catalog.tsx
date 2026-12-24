import { client, ready, read, asset } from "@/lib/supabase";
import { money, type Row } from "@/lib/domain";
import { type Params, term, pageOf, Pages, Filter } from "@/components/ui";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BatteryFull, Scale, Drone } from "lucide-react";
export async function photos(ids: string[]) {
  if (!ids.length) return [];
  return read(
    await (
      await client()
    )
      .from("drone_images")
      .select("*")
      .in("drone_id", ids)
      .order("sort_order")
      .order("created_at"),
  );
}
export function Photo({
  item,
  hero = false,
}: {
  item?: Row<"drone_images">;
  hero?: boolean;
}) {
  return (
    <div className={"photo " + (hero ? "large" : "")}>
      {item ? (
        <Image
          fill
          sizes={
            hero
              ? "(max-width:800px) 100vw, 55vw"
              : "(max-width:800px) 95vw, 400px"
          }
          src={asset(item.storage_path)}
          alt={item.alt_text}
        />
      ) : (
        <>
          <Drone size={54} />
          <span>Imagine indisponibilă</span>
        </>
      )}
    </div>
  );
}
export function Specs({ d }: { d: Row<"drones"> }) {
  return (
    <div className="row muted">
      <BatteryFull size={19} />
      {d.autonomy_minutes} min <Scale size={18} />
      {d.weight_kg.toLocaleString("ro-MD")} kg
    </div>
  );
}
import { cache } from "react";
export const categoriesList = cache(async () => {
  if (!ready) return [];
  const db = await client();
  return [
    ...new Set(
      read(
        await db.from("drones").select("category").eq("is_active", true),
      ).map((x) => x.category),
    ),
  ];
});
export async function Results({
  p = {},
  featured = false,
}: {
  p?: Params;
  featured?: boolean;
}) {
  if (!ready)
    return (
      <p className="notice">
        Catalogul va fi disponibil după configurarea conexiunii la Supabase.
      </p>
    );
  const db = await client();
  const { from, to } = pageOf(p);
  let query = db
    .from("drones")
    .select("*", { count: "exact" })
    .eq("is_active", true);
  if (p.q) query = query.ilike("model", term(p.q));
  if (p.filter) query = query.eq("category", p.filter);
  const price = ["asc", "desc"].includes(p.sort || "");
  const [result, categories] = await Promise.all([
    query
      .order(
        price
          ? "hourly_price_mdl"
          : p.sort === "time"
            ? "autonomy_minutes"
            : "created_at",
        { ascending: p.sort === "asc" },
      )
      .order("id")
      .range(from, featured ? 2 : to),
    categoriesList(),
  ]);
  const rows = read(result);
  const images = await photos(rows.map((x) => x.id));
  return (
    <div className="stack">
      {featured ? (
        <div className="row">
          {categories.map((c) => (
            <Link
              className="badge"
              href={"/drone?filter=" + encodeURIComponent(c)}
              key={c}
            >
              {c}
            </Link>
          ))}
        </div>
      ) : (
        <Filter
          p={p}
          placeholder="Modelul dronei"
          options={Object.fromEntries(categories.map((c) => [c, c]))}
          sort
        />
      )}
      {rows.length ? (
        <div className="cards">
          {rows.map((d) => (
            <Link className="card" key={d.id} href={"/drone/" + d.id}>
              <Photo item={images.find((i) => i.drone_id === d.id)} />
              <div className="stack pad">
                <small>{d.category}</small>
                <h3>{d.model}</h3>
                <Specs d={d} />
                <div className="row between">
                  <strong>{money(d.hourly_price_mdl)}/oră</strong>
                  <ArrowUpRight />
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="notice">
          {p.q || p.filter
            ? "Nu am găsit drone. Încearcă alte filtre."
            : "Momentan nu sunt drone disponibile."}
        </p>
      )}
      {!featured && <Pages p={p} count={result.count} />}
    </div>
  );
}
