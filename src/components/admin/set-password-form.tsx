"use client";

import { useActionState } from "react";
import { setPassword, type FormState } from "@/app/admin/actions/auth";
import { inputClass } from "./styles";
import { Field, FormMessage, SubmitButton } from "./ui";

export function SetPasswordForm({ token, email }: { token: string; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(setPassword, {});

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      {/* Lets password managers save the new password under the right account. */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field label="New password" hint="At least 10 characters.">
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
      <Field label="Type it again">
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className={inputClass}
        />
      </Field>
      <FormMessage error={state.error} />
      <SubmitButton pendingLabel="SAVING…">SAVE AND SIGN IN</SubmitButton>
    </form>
  );
}
