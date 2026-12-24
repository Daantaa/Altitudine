"use client";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Item = {
  id: string;
  title: string;
  text: string;
  href: string;
  when: string;
};
type Feed = { items: Item[]; pending: number; userId: string };
const eventName = "altitudine:pending";
export function PendingCount({ initial }: { initial: number }) {
  const [value, set] = useState(initial);
  useEffect(() => {
    const refresh = (e: Event) => set((e as CustomEvent<number>).detail);
    window.addEventListener(eventName, refresh);
    return () => window.removeEventListener(eventName, refresh);
  }, []);
  return value > 0 ? (
    <span className="counter" aria-live="polite">
      {value}
    </span>
  ) : null;
}
export function NotificationBell({ userId }: { userId: string }) {
  const path = usePathname(),
    params = useSearchParams();
  const [feed, set] = useState<Item[]>([]);
  const [read, mark] = useState<string[]>([]);
  const [open, toggle] = useState(false);
  const [error, fail] = useState(false);
  const [loaded, ready] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const key = "altitudine.read." + userId;
  useEffect(() => {
    const abort = new AbortController();
    let busy = false;
    async function sync() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const res = await fetch("/api/notificari", {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!res.ok) throw Error();
        const data: Feed = await res.json();
        if (data.userId !== userId) throw Error();
        if (abort.signal.aborted) return;
        set(data.items);
        window.dispatchEvent(
          new CustomEvent(eventName, { detail: data.pending }),
        );
        fail(false);
      } catch {
        if (!abort.signal.aborted) {
          fail(true);
          set([]);
        }
      } finally {
        busy = false;
        if (!abort.signal.aborted) ready(true);
      }
    }
    function restore() {
      try {
        const list = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(list)) mark(list);
      } catch {}
    }
    const timer = setInterval(sync, 30000);
    function outside(e: Event) {
      if (!host.current?.contains(e.target as Node)) toggle(false);
    }
    restore();
    void sync();
    window.addEventListener("storage", restore);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("pointerdown", outside);
    return () => {
      clearInterval(timer);
      abort.abort();
      window.removeEventListener("storage", restore);
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("pointerdown", outside);
    };
  }, [userId, key, path, params, open]);
  const count = feed.filter((item) => !read.includes(item.id)).length;
  function seen(ids: string[]) {
    const next = Array.from(new Set([...ids, ...read])).slice(0, 150);
    mark(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  return (
    <div
      className="notifications"
      ref={host}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toggle(false);
          button.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <button
        ref={button}
        className="bell"
        aria-expanded={open}
        aria-label={"Notificări necitite: " + count}
        onClick={() => toggle(!open)}
      >
        <Bell size={21} />
        {count > 0 && (
          <span aria-live="polite" className="counter">
            {count}
          </span>
        )}
      </button>
      {open && (
        <section className="inbox" aria-label="Notificări">
          <div className="row between">
            <strong>Notificări</strong>
            {count > 0 && (
              <button onClick={() => seen(feed.map((i) => i.id))}>
                <CheckCheck size={16} /> Marchează toate ca citite
              </button>
            )}
          </div>
          {error ? (
            <p>Notificările nu sunt disponibile momentan.</p>
          ) : !loaded ? (
            <p>Se încarcă…</p>
          ) : !feed.length ? (
            <p>Nu ai notificări noi.</p>
          ) : (
            feed.map((item) => (
              <Link
                key={item.id}
                className={read.includes(item.id) ? "seen" : "unread"}
                href={item.href}
                onClick={() => {
                  seen([item.id]);
                  toggle(false);
                }}
              >
                <strong>{item.title}</strong>
                <small>{item.text}</small>
                <small>{item.when}</small>
              </Link>
            ))
          )}
        </section>
      )}
    </div>
  );
}
