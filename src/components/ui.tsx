import Link from "next/link";
import { messages, labels } from "@/lib/domain";
import type { Stage } from "@/types/database";
import { Button } from "./ui/button";
export type Params = Record<string, string | undefined>;
export type Search = { searchParams: Promise<Params> };
export type Detail = Search & { params: Promise<{ id: string }> };
export function Notice({ msg }: { msg?: string }) {
  return msg && Object.hasOwn(messages, msg) ? (
    <p role="status" className="notice">
      {messages[msg]}
    </p>
  ) : null;
}
export function CTA({
  href,
  children,
  outline = false,
}: {
  href: string;
  children: React.ReactNode;
  outline?: boolean;
}) {
  return (
    <Button asChild variant={outline ? "outline" : "default"}>
      <Link href={href}>{children}</Link>
    </Button>
  );
}
export function Badge({ status }: { status: Stage }) {
  return <span className={"badge " + status}>{labels[status]}</span>;
}
export function pageOf(p: Params) {
  const n = Math.min(100000, Math.max(1, parseInt(p.page || "1") || 1));
  return { n, from: (n - 1) * 12, to: n * 12 - 1 };
}
export function Pages({ p, count }: { p: Params; count: number | null }) {
  const { n } = pageOf(p);
  function to(page: number) {
    const params = new URLSearchParams();
    for (const k of ["q", "filter", "sort"]) if (p[k]) params.set(k, p[k]);
    params.set("page", String(page));
    return "?" + params;
  }
  return (
    <div className="row">
      {n > 1 && <Link href={to(n - 1)}>← Înapoi</Link>}
      {(count || 0) > 12 && (
        <span>
          Pagina {n} din {Math.ceil((count || 0) / 12)}
        </span>
      )}
      {(count || 0) > 12 * n && <Link href={to(n + 1)}>Înainte →</Link>}
    </div>
  );
}
export function Filter({
  p,
  placeholder,
  options = {},
  sort = false,
}: {
  p: Params;
  placeholder: string;
  options?: Record<string, string>;
  sort?: boolean;
}) {
  return (
    <form className="filters">
      <label>
        Caută
        <input
          type="search"
          placeholder={placeholder}
          name="q"
          defaultValue={p.q}
        />
      </label>
      {Object.keys(options).length > 0 && (
        <label>
          Filtru
          <select name="filter" defaultValue={p.filter}>
            <option value="">Toate</option>
            {Object.entries(options).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      )}
      {sort && (
        <label>
          Ordonare
          <select name="sort" defaultValue={p.sort}>
            <option value="">Cele mai noi</option>
            <option value="asc">Preț crescător</option>
            <option value="desc">Preț descrescător</option>
            <option value="time">Autonomie</option>
          </select>
        </label>
      )}
      <Button>Aplică</Button>
    </form>
  );
}
export function term(q?: string) {
  return (
    "%" +
    String(q || "")
      .replace(/[^\p{L}\d +\-]/gu, "")
      .trim()
      .slice(0, 80) +
    "%"
  );
}
