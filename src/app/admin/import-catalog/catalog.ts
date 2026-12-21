import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import items from "../../../../supabase/catalog-demo/catalog.json";

type Client = SupabaseClient<Database>;
const ids = items.map((item) => item.id);
const imagePath = (id: string) =>
  id + "/87599a4f-20c9-4a99-818f-5589265414" + id.slice(-2) + ".png";

export async function state(db: Client) {
  const [fleet, photos] = await Promise.all([
    db.from("drones").select("id,model,is_active").in("id", ids),
    db
      .from("drone_images")
      .select("drone_id,storage_path,sort_order")
      .in("drone_id", ids),
  ]);
  if (fleet.error || photos.error) throw Error("catalog");
  return items.map((item) => {
    const row = fleet.data.find((d) => d.id === item.id);
    const images = photos.data.filter((p) => p.drone_id === item.id);
    return {
      item,
      exists: !!row,
      active: !!row?.is_active,
      conflict: !!row && row.model !== item.model,
      linked: images.some((p) => p.storage_path === imagePath(item.id)),
      order: images.length
        ? Math.min(2147483647, Math.max(...images.map((p) => p.sort_order)) + 1)
        : 0,
    };
  });
}

export async function publish(db: Client) {
  const catalog = await state(db);
  if (catalog.some((x) => x.conflict)) return "conflict";
  const missing = catalog
    .filter((x) => !x.exists)
    .map(({ item }) => ({
      id: item.id,
      model: item.model,
      description: item.description,
      category: item.category,
      weight_kg: item.weight_kg,
      autonomy_minutes: item.autonomy_minutes,
      hourly_price_mdl: item.hourly_price_mdl,
      is_active: false,
    }));
  if (missing.length && (await db.from("drones").insert(missing)).error)
    return "fleet";
  const storage = db.storage.from("drone-images");
  // Limit the number of simultaneous uploads. Stable paths make retries safe.
  for (let index = 0; index < catalog.length; index += 3) {
    const results = await Promise.all(
      catalog.slice(index, index + 3).map(async ({ item, linked, order }) => {
        const key = imagePath(item.id);
        const filename = key.split("/")[1];
        const files = await storage.list(item.id, { search: filename });
        if (files.error) return "storage";
        if (!files.data.some((f) => f.name === filename)) {
          if (!/^[a-z-]+\.png$/.test(item.file)) return "file";
          const bytes = await readFile(
            path.join(
              process.cwd(),
              "supabase",
              "catalog-demo",
              "images",
              item.file,
            ),
          );
          if (
            bytes.length > 5242880 ||
            bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
          )
            return "file";
          const sent = await storage.upload(key, bytes, {
            contentType: "image/png",
            upsert: false,
          });
          if (sent.error) return "storage";
        }
        if (!linked) {
          const result = await db
            .from("drone_images")
            .insert({
              drone_id: item.id,
              storage_path: key,
              sort_order: order,
              alt_text: item.alt,
            });
          if (result.error) return "gallery";
        }
        return "";
      }),
    );
    const error = results.find(Boolean);
    if (error) return error;
  }
  const inactive = catalog
    .filter((row) => !row.active)
    .map((row) => row.item.id);
  if (
    inactive.length &&
    (await db.from("drones").update({ is_active: true }).in("id", inactive))
      .error
  )
    return "fleet";
  const final = await state(db);
  return final.every((x) => x.active && x.linked && !x.conflict)
    ? "done"
    : "gallery";
}
