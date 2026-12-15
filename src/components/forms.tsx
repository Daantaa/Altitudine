"use client";
import { useFormStatus } from "react-dom";
import { useForm } from "react-hook-form";
import { profile, type Row } from "@/lib/domain";
import { Button } from "./ui/button";
export function Submit({
  children,
  confirm,
  disabled = false,
}: {
  children: React.ReactNode;
  confirm?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? "Se procesează…" : children}
    </Button>
  );
}
export function Personal({ user }: { user?: Row<"profiles"> }) {
  const {
    register,
    formState: { errors },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      phone: user?.phone || "+373",
      birth_date: user?.birth_date || "",
    },
  });
  return (
    <>
      <label>
        Prenume
        <input
          required
          name="first_name"
          autoComplete="given-name"
          maxLength={80}
          defaultValue={user?.first_name}
        />
      </label>
      <label>
        Nume
        <input
          required
          name="last_name"
          autoComplete="family-name"
          maxLength={80}
          defaultValue={user?.last_name}
        />
      </label>
      <label>
        Telefon
        <input
          type="tel"
          autoComplete="tel"
          required
          {...register("phone", {
            validate: (v) => profile.shape.phone.safeParse(v).success,
          })}
        />
        {errors.phone && (
          <small>Introduceți un număr valid din Republica Moldova.</small>
        )}
      </label>
      <label>
        Data nașterii
        <input
          required
          type="date"
          {...register("birth_date", {
            validate: (v) => profile.shape.birth_date.safeParse(v).success,
          })}
        />
        <small>
          {errors.birth_date ? "Verificați data. " : ""}Vârsta minimă este de 18
          ani.
        </small>
      </label>
    </>
  );
}
