"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { client, ready } from "@/lib/supabase";
import { profile } from "@/lib/domain";
import { z } from "zod";
export async function auth(mode: string, form: FormData) {
  const fail = (msg: string): never => redirect("/" + mode + "?msg=" + msg);
  if (!ready) return fail("setup");
  const db = await client();
  if (mode === "iesire") {
    await db.auth.signOut({ scope: "local" });
    redirect("/");
  }
  const pass = String(form.get("password") || "");
  if (
    mode !== "recuperare-parola" &&
    !z
      .string()
      .min(mode === "autentificare" ? 1 : 8)
      .max(128)
      .safeParse(pass).success
  )
    return fail("invalid");
  if (mode === "parola-noua") {
    if (
      !(await db.auth.getUser()).data.user ||
      (await db.auth.updateUser({ password: pass })).error
    )
      return fail("callback");
    redirect("/client/profil?msg=saved");
  }
  const email = z.email().safeParse(String(form.get("email")).trim());
  if (!email.success) return fail("invalid");
  const origin = (await headers()).get("origin");
  if (!origin) return fail("invalid");
  const callback = origin + "/auth/callback";
  if (mode === "recuperare-parola") {
    const { error } = await db.auth.resetPasswordForEmail(email.data, {
      redirectTo: callback + "?reset=1",
    });
    return fail(error ? "error" : "mail");
  }
  const credentials = { email: email.data, password: pass };
  if (mode === "inregistrare") {
    const parsed = profile.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail("invalid");
    const { data, error } = await db.auth.signUp({
      ...credentials,
      options: { data: parsed.data, emailRedirectTo: callback },
    });
    if (error) return fail("signup");
    if (!data.session) return fail("mail");
  } else if ((await db.auth.signInWithPassword(credentials)).error)
    return fail("auth");
  const uid = (await db.auth.getClaims()).data?.claims.sub;
  if (!uid) return fail("auth");
  const { data: user } = await db
    .from("profiles")
    .select("role")
    .eq("id", uid)
    .maybeSingle();
  if (!user) {
    await db.auth.signOut({ scope: "local" });
    return fail("missing");
  }
  const selected = z.uuid().safeParse(form.get("drone"));
  redirect(
    user.role === "admin"
      ? "/admin"
      : selected.success
        ? "/client/rezervare/" + selected.data
        : "/client",
  );
}
