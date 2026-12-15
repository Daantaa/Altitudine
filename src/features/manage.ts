"use server";
import { guard, checkId } from "@/lib/supabase";
import { text } from "@/lib/domain";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const desc = z.string().trim().min(1).max(4000);
const drone = z.object({
  model: text,
  category: text,
  description: desc,
  autonomy_minutes: z.coerce.number().int().positive(),
  weight_kg: z
    .string()
    .regex(/^\d{1,5}(\.\d{1,3})?$/)
    .transform(Number)
    .pipe(z.number().positive()),
  hourly_price_mdl: z
    .string()
    .regex(/^\d{1,8}(\.\d{1,2})?$/)
    .transform(Number)
    .pipe(z.number().positive()),
});
const point = z.object({ name: text, city: text, address: desc });
export async function save(fleet: boolean, id: string, f: FormData) {
  const { db } = await guard(true);
  const base = fleet ? "/admin/drone" : "/admin/locatii";
  const path = base + "/" + (id === "nou" ? "nou" : checkId(id));
  const raw = Object.fromEntries(f);
  const is_active = f.has("is_active");
  let result;
  if (fleet) {
    const parsed = drone.safeParse(raw);
    if (!parsed.success) redirect(path + "?msg=invalid");
    const values = { ...parsed.data, is_active };
    const table = db.from("drones");
    result = await (
      id === "nou" ? table.insert(values) : table.update(values).eq("id", id)
    )
      .select("id")
      .single();
  } else {
    const parsed = point.safeParse(raw);
    if (!parsed.success) redirect(path + "?msg=invalid");
    const values = {
      ...parsed.data,
      is_active,
      is_permitted: f.has("is_permitted"),
    };
    const table = db.from("locations");
    result = await (
      id === "nou" ? table.insert(values) : table.update(values).eq("id", id)
    )
      .select("id")
      .single();
  }
  if (result.error) redirect(path + "?msg=error");
  revalidatePath("/", "layout");
  redirect(base + "/" + result.data.id + "?msg=saved");
}
export async function photo(id: string, remove: string, f: FormData) {
  const { db } = await guard(true);
  const path = "/admin/drone/" + checkId(id) + "?msg=";
  const storage = db.storage.from("drone-images");
  let msg = "saved";
  if (remove) {
    const { data, error } = await db
      .from("drone_images")
      .delete()
      .eq("drone_id", id)
      .eq("id", checkId(remove))
      .select("storage_path")
      .single();
    if (error) redirect(path + "error");
    if ((await storage.remove([data.storage_path])).error) msg = "cleanup";
  } else {
    const file = f.get("image");
    const alt = text.safeParse(f.get("alt"));
    const order = z.coerce
      .number()
      .int()
      .min(0)
      .max(999)
      .safeParse(f.get("order"));
    if (!alt.success || !order.success) redirect(path + "invalid");
    if (!(file instanceof File) || file.size > 5242880 || file.size < 12)
      redirect(path + "image");
    const buf = Buffer.from(await file.slice(0, 12).arrayBuffer());
    const ext =
      file.type === "image/jpeg" && buf.toString("hex").startsWith("ffd8ff")
        ? "jpg"
        : file.type === "image/png" &&
            buf.toString("hex").startsWith("89504e470d0a1a0a")
          ? "png"
          : file.type === "image/webp" &&
              buf.toString("ascii", 0, 4) === "RIFF" &&
              buf.toString("ascii", 8) === "WEBP"
            ? "webp"
            : "";
    if (!ext) redirect(path + "image");
    const key = id + "/" + crypto.randomUUID() + "." + ext;
    if ((await storage.upload(key, file, { upsert: false })).error)
      redirect(path + "error");
    const { error } = await db
      .from("drone_images")
      .insert({
        drone_id: id,
        storage_path: key,
        alt_text: alt.data,
        sort_order: order.data,
      });
    if (error) msg = (await storage.remove([key])).error ? "cleanup" : "error";
  }
  revalidatePath("/", "layout");
  redirect(path + msg);
}
