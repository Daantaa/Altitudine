import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { isValid, parseISO, subYears, format } from "date-fns";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { z } from "zod";
import type { Database, Stage } from "../types/database";
export type Row<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export const zone = "Europe/Chisinau";
export const date = (s: string | Date, pattern = "dd.MM.yyyy HH:mm") =>
  formatInTimeZone(s, zone, pattern);
export const money = (n: string | number) => {
  const [a, b = ""] = String(n).split(".");
  return (
    a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") +
    (Number(b) ? "," + b.padEnd(2, "0") : "") +
    " MDL"
  );
};
export const labels = {
  pending: "În așteptare",
  confirmed: "Confirmată",
  active: "Activă",
  completed: "Finalizată",
  cancelled: "Anulată",
  rejected: "Respinsă",
};
export const next: Record<Stage, Stage[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["active", "cancelled"],
  active: ["completed"],
  completed: [],
  cancelled: [],
  rejected: [],
};
export const stages = z.enum([
  "pending",
  "confirmed",
  "active",
  "completed",
  "rejected",
  "cancelled",
]);
export function local(s: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)) return;
  const t = fromZonedTime(s, zone);
  const match = (d: Date) => date(d, "yyyy-MM-dd'T'HH:mm") === s;
  if (
    !isValid(t) ||
    !match(t) ||
    match(new Date(+t - 3600000)) ||
    match(new Date(+t + 3600000))
  )
    return;
  return t;
}
export function period(start: string, end: string, now = Date.now()) {
  const a = local(start),
    b = local(end);
  if (!a || !b || +a <= now || +b <= +a) return;
  return { s: a.toISOString(), e: b.toISOString(), seconds: (+b - +a) / 1000 };
}
export function estimate(rate: number, seconds: number) {
  const cents =
    (BigInt(rate.toFixed(2).replace(".", "")) * BigInt(seconds) + 1800n) /
    3600n;
  return money(
    String(cents / 100n) + "." + String(cents % 100n).padStart(2, "0"),
  );
}
export const text = z.string().trim().min(1).max(80);
export const profile = z.object({
  first_name: text,
  last_name: text,
  phone: z.string().transform((s, ctx) => {
    const p = parsePhoneNumberFromString(s.trim().replace(/^00373/, "+373"), {
      defaultCountry: "MD",
      extract: false,
    });
    if (!p?.isValid() || p.country !== "MD" || p.ext) {
      ctx.addIssue({
        code: "custom",
        message: "Introduceți un număr valid din Republica Moldova.",
      });
      return z.NEVER;
    }
    return p.number as string;
  }),
  birth_date: z.iso
    .date()
    .refine(
      (s) =>
        s <=
        format(
          subYears(parseISO(date(new Date(), "yyyy-MM-dd")), 18),
          "yyyy-MM-dd",
        ),
      "Trebuie să aveți cel puțin 18 ani.",
    ),
});
export const messages: Record<string, string> = {
  interval:
    "Alegeți un interval viitor valid. Evitați orele inexistente sau ambigue la schimbarea orei.",
  rate: "Tariful s-a schimbat. Redeschideți formularul.",
  unavailable: "Drona sau locația nu mai este disponibilă.",
  state: "Starea rezervării s-a schimbat.",
  reason: "Precizați motivul.",
  inspection: "Este necesară o inspecție reușită.",
  window: "Predarea este posibilă numai în intervalul rezervat.",
  handover: "Drona nu a fost încă returnată.",
  denied: "Acțiune nepermisă.",
  conflict: "Intervalul a fost deja rezervat. Alegeți altă perioadă.",
  invalid: "Verificați câmpurile completate.",
  auth: "Verificați datele de autentificare și confirmarea adresei de e-mail.",
  mail: "Verificați mesajul primit prin e-mail, inclusiv dosarul de spam. Dacă aveți deja cont, vă puteți autentifica.",
  signup:
    "Înregistrarea nu a reușit. Verificați datele sau încercați recuperarea parolei.",
  callback:
    "Linkul nu mai este valid. Solicitați un link nou în același browser.",
  missing: "Profilul lipsește. Contactați administratorul.",
  saved: "Modificările au fost salvate.",
  partial:
    "Drona a fost creată. Fotografia nu s-a încărcat. Încearcă din nou în galeria de mai jos.",
  imageUpload:
    "Fotografia nu a putut fi încărcată. Verificați fișierul și permisiunile pentru stocare.",
  booked:
    "Cererea a fost înregistrată. Intervalul este rezervat până la soluționarea cererii.",
  image: "Alegeți o imagine JPEG, PNG sau WebP de cel mult 5 MB.",
  error: "Operația nu a reușit. Încercați din nou.",
  setup: "Conexiunea la Supabase nu este configurată.",
  cleanup: "Imaginea a fost retrasă. Verificați fișierul rămas în stocare.",
};
