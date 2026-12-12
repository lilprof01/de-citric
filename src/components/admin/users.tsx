"use client";

import { useActionState } from "react";
import {
  changeRole,
  createUser,
  issueLink,
  setActive,
  type UserFormState,
} from "@/app/admin/actions/users";
import type { Role } from "@/generated/prisma/enums";
import { roleDescription, roleLabel } from "@/lib/roles";
import { inputClass } from "./styles";
import { CopyLink, Field, FormMessage, SubmitButton } from "./ui";

function roleOptions(canAssignSuper: boolean): Role[] {
  return canAssignSuper ? ["STAFF", "ADMIN", "SUPER_ADMIN"] : ["STAFF", "ADMIN"];
}

export function CreateUserForm({ canAssignSuper }: { canAssignSuper: boolean }) {
  const [state, action] = useActionState<UserFormState, FormData>(createUser, {});

  return (
    <div className="flex flex-col gap-5">
      {/* Keyed on the link so the form clears after each person is added. */}
      <form key={state.link} action={action} className="flex flex-col gap-5">
        <Field label="Name">
          <input name="name" required maxLength={60} autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Role">
          <select name="role" defaultValue="STAFF" className={inputClass}>
            {roleOptions(canAssignSuper).map((r) => (
              <option key={r} value={r}>
                {roleLabel[r]}: {roleDescription[r]}
              </option>
            ))}
          </select>
        </Field>
        <FormMessage error={state.error} />
        <SubmitButton pendingLabel="ADDING…" className="self-start">
          ADD AND GET INVITE LINK
        </SubmitButton>
      </form>
      {state.link && state.linkFor && <CopyLink link={state.link} label={state.linkFor} note={state.emailNote} />}
    </div>
  );
}

export function UserRowActions({
  user,
  canAssignSuper,
  hasPassword,
}: {
  user: { id: string; name: string; role: Role; active: boolean };
  canAssignSuper: boolean;
  hasPassword: boolean;
}) {
  const [roleState, roleAction] = useActionState<UserFormState, FormData>(changeRole, {});
  const [activeState, activeAction] = useActionState<UserFormState, FormData>(setActive, {});
  const [linkState, linkAction] = useActionState<UserFormState, FormData>(issueLink, {});
  const error = roleState.error ?? activeState.error ?? linkState.error;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {user.active && (
          <form action={roleAction} className="flex gap-2">
            <input type="hidden" name="userId" value={user.id} />
            <select
              name="role"
              defaultValue={user.role}
              aria-label={`Role for ${user.name}`}
              className="h-12 border border-line bg-bg px-3 text-[15px] outline-none focus:border-accent"
            >
              {roleOptions(canAssignSuper).map((r) => (
                <option key={r} value={r}>
                  {roleLabel[r]}
                </option>
              ))}
            </select>
            <SubmitButton variant="quiet" pendingLabel="SAVING…">
              SAVE ROLE
            </SubmitButton>
          </form>
        )}
        {user.active && (
          <form action={linkAction}>
            <input type="hidden" name="userId" value={user.id} />
            <SubmitButton variant="quiet" pendingLabel="CREATING…">
              {hasPassword ? "PASSWORD RESET LINK" : "NEW INVITE LINK"}
            </SubmitButton>
          </form>
        )}
        <form
          action={activeAction}
          onSubmit={(e) => {
            if (user.active && !confirm(`Turn off ${user.name}'s account? They are signed out at once.`)) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="active" value={user.active ? "false" : "true"} />
          <SubmitButton variant={user.active ? "danger" : "quiet"} pendingLabel="SAVING…">
            {user.active ? "TURN OFF" : "TURN BACK ON"}
          </SubmitButton>
        </form>
      </div>
      <FormMessage error={error} />
      {linkState.link && linkState.linkFor && (
        <CopyLink link={linkState.link} label={linkState.linkFor} note={linkState.emailNote} />
      )}
    </div>
  );
}
