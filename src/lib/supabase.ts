import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { Database } from "@/types/database";
import { z } from "zod";
export const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const ready = !!(url && key);
export const client = cache(async () => {
  const jar = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        try {
          items.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        } catch {
          /* Session refresh is persisted in proxy. */
        }
      },
    },
  });
});
export const viewer = cache(async () => {
  if (!ready) return null;
  const db = await client();
  const { data } = await db.auth.getClaims();
  if (!data?.claims.sub) return null;
  const { data: user, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (error) throw Error("Profil indisponibil");
  return user ? { ...user, email: data.claims.email as string } : null;
});
export async function guard(admin = false) {
  const user = await viewer();
  if (!user) redirect("/autentificare" + (!ready ? "?msg=setup" : ""));
  if (admin && user.role !== "admin") redirect("/client");
  return { user, db: await client() };
}
export function checkId(id: string) {
  if (!z.uuid().safeParse(id).success) notFound();
  return id;
}
export function read<T>({ data, error }: { data: T | null; error: unknown }) {
  if (error) throw Error("Date indisponibile");
  if (data == null) notFound();
  return data;
}
export const asset = (path: string) =>
  url + "/storage/v1/object/public/drone-images/" + path;
