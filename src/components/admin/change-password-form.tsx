"use client";

import { useActionState } from "react";
import { changePassword, type FormState } from "@/app/admin/actions/auth";
import { inputClass } from "./styles";
import { Field, FormMessage, SubmitButton } from "./ui";

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, {});

  return (
    // Keyed on success so the fields clear after a change.
    <form key={state.success} action={action} className="flex flex-col gap-5">
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field label="Current password">
        <input
          name="current"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <Field label="New password" hint="At least 10 characters. Other devices will be signed out.">
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          className={inputClass}
        />
      </Field>
      <Field label="Type the new password again">
        <input name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
      </Field>
      <FormMessage error={state.error} success={state.success} />
      <SubmitButton pendingLabel="SAVING…" className="self-start">
        CHANGE PASSWORD
      </SubmitButton>
    </form>
  );
}
