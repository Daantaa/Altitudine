import { viewer, client } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { date } from "@/lib/domain";
import type { Stage } from "@/types/database";
const titles: Record<Stage, string> = {
  pending: "Cerere înregistrată",
  confirmed: "Rezervare confirmată",
  active: "Dronă predată",
  completed: "Retur înregistrat",
  cancelled: "Rezervare anulată",
  rejected: "Cerere respinsă",
};
export async function GET() {
  const user = await viewer();
  const reply = (body: unknown, status = 200) =>
    NextResponse.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!user) return reply(null, 401);
  const db = await client(),
    admin = user.role === "admin";
  const now = new Date().toISOString();
  const [events, queue, late] = await Promise.all([
    db
      .from("rental_status_history")
      .select("id,rental_id,new_status,changed_at,changed_by")
      .order("changed_at", { ascending: false })
      .limit(30),
    admin
      ? db
          .from("rentals")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      : null,
    db
      .from("rentals")
      .select("id,model,end_at")
      .eq("status", "active")
      .lt("end_at", now)
      .order("end_at")
      .limit(10),
  ]);
  if (events.error || queue?.error || late.error) return reply(null, 503);
  const feed = events.data.filter((x) => !admin || x.changed_by !== user.id);
  const ids = [...new Set(feed.map((e) => e.rental_id))];
  const rentals = ids.length
    ? await db.from("rentals").select("id,model,start_at,status").in("id", ids)
    : null;
  if (rentals?.error) return reply(null, 503);
  const base = admin ? "/admin/inchirieri/" : "/client/inchirieri/";
  const items = feed.flatMap((e) => {
    const r = rentals?.data?.find((x) => x.id === e.rental_id);
    if (!r || (admin && e.new_status === "pending" && r.status !== "pending"))
      return [];
    return [
      {
        id: e.id,
        title:
          admin && e.new_status === "pending"
            ? "Cerere nouă"
            : titles[e.new_status],
        text: r.model + " · " + date(r.start_at),
        href: base + r.id,
        when: date(e.changed_at),
      },
    ];
  });
  const overdue = late.data.map((r) => ({
    id: "late-" + r.id,
    title: "Termenul de retur a trecut",
    text: r.model + " · " + date(r.end_at),
    href: base + r.id,
    when: date(r.end_at),
  }));
  return reply({
    userId: user.id,
    pending: queue?.count ?? 0,
    items: [...overdue, ...items].slice(0, 30),
  });
}
