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
  counts: Record<string, number>;
  days: { day: string; requests: number }[];
};
export default async function Page() {
  const { db } = await guard(true);
  const m = read(await db.rpc("metrics", {})) as Metrics;
  const values = {
    Clienți: m.customers,
    Flotă: m.fleet,
    "Drone active": m.enabled,
    "În așteptare": m.counts.pending,
    Confirmate: m.counts.confirmed,
    "În curs": m.counts.active,
    Finalizate: m.counts.completed,
  };
  return (
    <>
      <div className="row between">
        <h1>Panou general</h1>
        <CTA href="/admin/inchirieri?filter=pending">Cereri în așteptare</CTA>
      </div>
      <div className="tiles">
        {Object.entries(values).map(([title, v]) => (
          <div className="tile" key={title}>
            {title}
            <strong>{v || 0}</strong>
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
