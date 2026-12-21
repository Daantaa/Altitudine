"use client";
import { useState, useTransition } from "react";
import { save } from "@/features/manage";
import { Button } from "./ui/button";

export function ResourceForm({
  id,
  fleet,
  children,
}: {
  id: string;
  fleet: boolean;
  children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <form
      className="panel stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        const file = data.get("image");
        if (file instanceof File && file.size > 5242880) {
          setError("Imaginea depășește limita de 5 MB.");
          return;
        }
        setError("");
        start(async () => {
          const failure = await save(fleet, id, data);
          if (failure) {
            setError(failure.message);
            const input = form.elements.namedItem(failure.field);
            if (input instanceof HTMLElement) input.focus();
          }
        });
      }}
    >
      <fieldset disabled={pending} className="stack">
        {children}
      </fieldset>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <Button disabled={pending} type="submit">
        {pending ? "Se salvează…" : "Salvează"}
      </Button>
    </form>
  );
}
