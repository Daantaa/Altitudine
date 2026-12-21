"use server";
import { guard, checkId } from "@/lib/supabase";
import { text } from "@/lib/domain";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { drone, point, fieldError } from "@/lib/inventory";
function validImage(file: File) {
  return (
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
    file.size <= 5242880 &&
    file.size >= 12
  );
}
export async function save(fleet: boolean, id: string, f: FormData) {
  const { db } = await guard(true);
  const base = fleet ? "/admin/drone" : "/admin/locatii";
  if (id !== "nou") checkId(id);
  const image = f.get("image");
  if (fleet && image instanceof File && image.size && !validImage(image))
    return {
      field: "image",
      message: "Alegeți o imagine JPEG, PNG sau WebP de maximum 5 MB.",
    };
  const raw = Object.fromEntries(f);
  const is_active = f.has("is_active");
  let result;
  if (fleet) {
    const parsed = drone.safeParse(raw);
    if (!parsed.success) return fieldError(parsed.error);
    const values = { ...parsed.data, is_active };
    const table = db.from("drones");
    result = await (
      id === "nou" ? table.insert(values) : table.update(values).eq("id", id)
    )
      .select("id")
      .single();
  } else {
    const parsed = point.safeParse(raw);
    if (!parsed.success) return fieldError(parsed.error);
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
  if (result.error) {
    const code = result.error.code;
    return {
      field: "",
      message:
        code === "42501"
          ? "Nu aveți permisiunea de salvare. Verificați rolul de administrator și politicile Supabase."
          : code === "23505"
            ? "Înregistrarea există deja."
            : code === "PGRST204" || code === "42P01"
              ? "Structura bazei de date este incompletă. Verificați migrările Supabase."
              : "Salvarea a eșuat. Verificați conexiunea și reîncercați.",
    };
  }
  if (fleet && id === "nou" && image instanceof File && image.size) {
    f.set("alt", String(f.get("model")).trim());
    f.set("order", "0");
    return photo(result.data.id, "", f, true);
  }
  revalidatePath("/", "layout");
  redirect(base + "/" + result.data.id + "?msg=saved");
}
export async function photo(
  id: string,
  remove: string,
  f: FormData,
  created = false,
) {
  const { db } = await guard(true);
  const path = "/admin/drone/" + checkId(id) + "?msg=";
  const failUpload = (reason: string): never =>
    redirect(path + (created ? "partial" : reason));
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
    if (!alt.success || !order.success) return failUpload("invalid");
    if (!(file instanceof File) || !validImage(file))
      return failUpload("image");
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
    if (!ext) return failUpload("image");
    const key = id + "/" + crypto.randomUUID() + "." + ext;
    if ((await storage.upload(key, file, { upsert: false })).error)
      return failUpload("imageUpload");
    const { error } = await db.from("drone_images").insert({
      drone_id: id,
      storage_path: key,
      alt_text: alt.data,
      sort_order: order.data,
    });
    if (error)
      msg = (await storage.remove([key])).error
        ? "cleanup"
        : created
          ? "partial"
          : "imageUpload";
  }
  revalidatePath("/", "layout");
  redirect(path + msg);
}
