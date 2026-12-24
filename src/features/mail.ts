import "server-only";
import { after } from "next/server";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Stage } from "@/types/database";
import { date, labels } from "@/lib/domain";

export function notifyRental(
  db: SupabaseClient<Database>,
  id: string,
  status: Stage,
  actorAdmin: boolean,
) {
  const key = process.env.RESEND_API_KEY,
    from = process.env.RENTAL_MAIL_FROM;
  if (!key || !from) return;
  after(async () => {
    try {
      const { data, error } = await db
        .from("rentals")
        .select("model,start_at,end_at,status")
        .eq("id", id)
        .single();
      if (error || !data) throw Error();
      if (data.status !== status) return;
      const to = actorAdmin
        ? (await db.rpc("rental_recipient", { r: id })).data
        : process.env.RENTAL_ADMIN_EMAIL;
      if (!z.email().safeParse(to).success) throw Error();
      const subject =
        status === "pending"
          ? "Cerere nouă de închiriere"
          : status === "cancelled" && !actorAdmin
            ? "Cerere anulată de client"
            : "Închiriere · " + labels[status];
      const target = actorAdmin ? "client" : "admin";
      const link = process.env.APP_URL
        ? new URL("/" + target + "/inchirieri/" + id, process.env.APP_URL).href
        : "";
      const text = [
        subject,
        data.model,
        date(data.start_at) + " – " + date(data.end_at) + " (ora Chișinăului)",
        "Detalii în contul Altitudine, la Închirieri.",
        link,
      ].join("\n");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": "rental-" + id + "-" + status,
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: "Altitudine · " + subject,
          text,
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok)
        console.warn("Notificare e-mail refuzată", response.status);
    } catch {
      console.warn(
        "Notificarea prin e-mail nu a putut fi trimisă. Verificați configurarea.",
      );
    }
  });
}
