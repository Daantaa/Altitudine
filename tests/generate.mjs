import { db } from "./local.mjs";
import fs from "node:fs";
const type = (t) =>
  ({
    int4: "number",
    numeric: "number",
    boolean: "boolean",
    bool: "boolean",
    stage: "Stage",
    jsonb: "Json",
    void: "undefined",
  })[t] || "string";
const rows = async (sql) => (await db.query(sql)).rows;
const fields = await rows(
  "select * from information_schema.columns where table_schema='public' order by ordinal_position",
);
const funcs = await rows(
  "select proname,proargnames,proargtypes::regtype[]::text args, t.typname from pg_proc p join pg_type t on t.oid=p.prorettype where p.pronamespace='public'::regnamespace and proname in ('book','transition','available','passed','inspect','metrics','is_admin','rental_recipient')",
);
const stage = (await rows("select unnest(enum_range(null::stage)) s"))
  .map((r) => JSON.stringify(r.s))
  .join("|");
let source = `// Generated from the migrations by tests/generate.mjs
export type Stage=${stage}
export type Json=string|number|null|boolean|Json[]|{[key:string]:Json}
export type Database={public:{Tables:{\n`;
for (const table of new Set(fields.map((c) => c.table_name))) {
  const columns = fields.filter((c) => c.table_name === table);
  source +=
    table +
    ":{" +
    ["Row", "Insert", "Update"]
      .map(
        (kind, i) =>
          kind +
          ":{" +
          columns
            .map(
              (c) =>
                c.column_name +
                (i === 2 ||
                (i === 1 && (c.column_default || c.is_nullable === "YES"))
                  ? "?"
                  : "") +
                ":" +
                type(c.udt_name) +
                (c.is_nullable === "YES" ? "|null" : ""),
            )
            .join(";") +
          "}",
      )
      .join(";") +
    ";Relationships:[]};\n";
}
source += "};Views:Record<never,never>;Functions:{";
for (const f of funcs)
  source +=
    f.proname +
    ":{Args:{" +
    (f.proargnames || [])
      .map((n, i) => n + ":" + type(f.args.slice(1, -1).split(",")[i]))
      .join(";") +
    "};Returns:" +
    type(f.typname) +
    (["passed", "rental_recipient"].includes(f.proname) ? "|null" : "") +
    "};\n";
fs.mkdirSync("src/types", { recursive: true });
fs.writeFileSync(
  "src/types/database.ts",
  source.replaceAll("Args:{}", "Args:Record<never,never>") +
    "};Enums:{stage:Stage};CompositeTypes:Record<never,never>}}\n",
);
await db.close();
