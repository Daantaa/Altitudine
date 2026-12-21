import { z } from "zod";
const name = z.string().trim().min(1).max(80);
const details = z.string().trim().min(1).max(4000);
const decimal = (pattern: RegExp) =>
  z
    .string()
    .trim()
    .transform((value) => value.replace(",", "."))
    .pipe(z.string().regex(pattern))
    .transform(Number)
    .pipe(z.number().positive());
export const drone = z.object({
  model: name,
  category: name,
  description: details,
  autonomy_minutes: z.coerce.number().int().positive().max(2147483647),
  weight_kg: decimal(/^[0-9]{1,5}(?:[.][0-9]{1,3})?$/),
  hourly_price_mdl: decimal(/^[0-9]{1,8}(?:[.][0-9]{1,2})?$/),
});
export const point = z.object({ name, city: name, address: details });
const errors: Record<string, string> = {
  model: "Completați modelul dronei.",
  category: "Completați categoria.",
  description: "Completați descrierea.",
  autonomy_minutes:
    "Autonomia trebuie exprimată în minute întregi, mai mari decât zero.",
  weight_kg:
    "Introduceți o greutate pozitivă în kg, cu maximum 3 zecimale. Exemplu: 0,249.",
  hourly_price_mdl:
    "Introduceți un tarif pozitiv în MDL, cu maximum 2 zecimale. Exemplu: 150,50.",
  name: "Completați denumirea locației.",
  city: "Completați orașul.",
  address: "Completați adresa de ridicare.",
};
export function fieldError(error: z.ZodError) {
  const field = String(error.issues[0].path[0]);
  return { field, message: errors[field] || "Verificați datele introduse." };
}
