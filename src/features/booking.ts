"use server";
import { notifyRental } from "./mail";
import { guard } from "@/lib/supabase";
import { period, profile, messages, stages } from "@/lib/domain";
import { redirect } from "next/navigation";
import { z } from "zod";
import { revalidatePath } from "next/cache";
function problem(e: { code: string; message: string }) {
  return e.code === "23P01"
    ? "conflict"
    : e.code === "23505"
      ? "handover"
      : Object.hasOwn(messages, e.message)
        ? e.message
        : "error";
}
const slot = z.object({
  d: z.uuid(),
  l: z.uuid(),
  start: z.string(),
  end: z.string(),
  rate: z.coerce.number().positive(),
});
export async function request(f: FormData) {
  const { user, db } = await guard();
  const result = slot.safeParse(Object.fromEntries(f));
  if (!result.success || user.role !== "customer") return "invalid";
  const { d, l, start, end, rate } = result.data;
  const time = period(start, end);
  if (!time) return "interval";
  const { s, e } = time;
  if (f.get("mode") !== "book") {
    if (f.get("mode") !== "check") return "invalid";
    const [check, point, drone] = await Promise.all([
      db.rpc("available", { d, s, e }),
      db
        .from("locations")
        .select("id")
        .eq("id", l)
        .eq("is_active", true)
        .eq("is_permitted", true)
        .maybeSingle(),
      db
        .from("drones")
        .select("hourly_price_mdl")
        .eq("id", d)
        .eq("is_active", true)
        .maybeSingle(),
    ]);
    if (check.error || point.error || drone.error) return "error";
    if (!drone.data || !point.data) return "unavailable";
    if (drone.data.hourly_price_mdl !== rate) return "rate";
    return check.data ? "ok" : "conflict";
  }
  const { data, error } = await db.rpc("book", { d, l, s, e, rate });
  if (error) return problem(error);
  notifyRental(db, data, "pending", false);
  revalidatePath("/client", "layout");
  revalidatePath("/admin", "layout");
  redirect("/client/inchirieri/" + data + "?msg=booked");
}
export async function edit(id: string, f: FormData) {
  const { user, db } = await guard();
  const admin = user.role === "admin" && id !== user.id;
  const path = admin ? "/admin/clienti/" + id : "/client/profil";
  if (!z.uuid().safeParse(id).success || (!admin && user.id !== id))
    redirect("/client");
  const data = profile.safeParse(Object.fromEntries(f));
  if (!data.success) redirect(path + "?msg=invalid");
  const { error } = await db
    .from("profiles")
    .update(data.data)
    .eq("id", id)
    .eq("role", admin ? "customer" : user.role)
    .select("id")
    .single();
  revalidatePath("/", "layout");
  redirect(path + "?msg=" + (error ? "error" : "saved"));
}
export async function change(admin: boolean, r: string, f: FormData) {
  const { db, user } = await guard(admin);
  const path = (admin ? "/admin" : "/client") + "/inchirieri/" + r;
  const n = String(f.get("n") || "").trim();
  if (!z.uuid().safeParse(r).success || n.length > 1200) redirect("/");
  let failure = "invalid";
  if (f.get("inspect") && admin) {
    const { error } = await db.rpc("inspect", {
      r,
      n,
      b: f.has("b"),
      p: f.has("p"),
      g: f.has("g"),
    });
    failure = error ? problem(error) : "saved";
  } else {
    const to = stages.safeParse(f.get("target"));
    if (to.success && (admin || to.data === "cancelled")) {
      const { error } = await db.rpc("transition", { r, target: to.data, n });
      if (!error) notifyRental(db, r, to.data, user.role === "admin");
      failure = error ? problem(error) : "saved";
    }
  }
  revalidatePath("/", "layout");
  redirect(path + "?msg=" + failure);
}
