"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { login, type FormState } from "@/app/admin/actions/auth";
import { inputClass } from "./styles";
import { Field, FormMessage, SubmitButton } from "./ui";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "/admin";
  const [state, action] = useActionState<FormState, FormData>(login, {});

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <input name="email" type="email" autoComplete="username" required className={inputClass} />
      </Field>
      <Field label="Password">
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <FormMessage error={state.error} />
      <SubmitButton pendingLabel="SIGNING IN…">SIGN IN</SubmitButton>
      <p className="text-[13px] text-muted">
        Forgot your password? Ask the studio owner for a reset link.
      </p>
    </form>
  );
}
