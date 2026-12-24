import { PendingCount } from "@/components/notifications";
import { guard, read } from "@/lib/supabase";
import { money } from "@/lib/domain";
import Charts from "@/components/charts";
import { CTA } from "@/components/ui";
type Metrics = {
  customers: number;
  fleet: number;
  enabled: number;
  out: number;
  value: string;
  counts: Partial<Record<string, number>> | null;
  days: { day: string; requests: number }[];
};
export default async function Page() {
  const { db } = await guard(true);
  const [metrics, locations] = await Promise.all([
    db.rpc("metrics", {}),
    db
      .from("locations")
      .select("id")
      .eq("is_active", true)
      .eq("is_permitted", true)
      .limit(1),
  ]);
  const m = read(metrics) as Metrics;
  const counts = m.counts ?? {};
  const values = {
    Clienți: m.customers,
    Flotă: m.fleet,
    "Drone active": m.enabled,
    "În așteptare": counts.pending,
    Confirmate: counts.confirmed,
    "În curs": counts.active,
    Finalizate: counts.completed,
  };
  return (
    <>
      <div className="row between">
        <h1>Panou general</h1>
        <div className="row">
          <CTA href="/admin/drone/nou">Adaugă dronă</CTA>
          <CTA outline href="/admin/inchirieri?filter=pending">
            Cereri în așteptare <PendingCount initial={counts.pending ?? 0} />
          </CTA>
        </div>
      </div>
      {!read(locations).length && (
        <div className="panel stack">
          <h3>Rezervările nu sunt încă disponibile</h3>
          <p>
            Adaugă un punct de ridicare sau editează o locație existentă.
            Bifează „Activă” și „Permisă pentru ridicare”.
          </p>
          <div className="row">
            <CTA href="/admin/locatii/nou">Adaugă locație</CTA>
            <CTA outline href="/admin/locatii">
              Vezi locațiile
            </CTA>
          </div>
        </div>
      )}
      <div className="tiles">
        {Object.entries(values).map(([title, v]) => (
          <div className="tile" key={title}>
            {title}
            <strong>{v ?? 0}</strong>
          </div>
        ))}
      </div>
      <div className="tile">
        Valoarea închirierilor finalizate · întreaga perioadă
        <strong>{money(m.value)}</strong>
      </div>
      <Charts days={m.days} fleet={m.fleet} out={m.out} />
    </>
  );
}
