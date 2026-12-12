import "server-only";
import { Resend } from "resend";
import { getEnv } from "@/server/env";

export type Mail = { to: string; subject: string; text: string; html: string };

/** "off" = RESEND_API_KEY / EMAIL_FROM not set: the mail is only logged. */
export type SendResult = "sent" | "off" | "failed";

const TIMEOUT_MS = 8000;

/**
 * Sends one email. Never throws: callers treat email as a bonus on top of a save that
 * already happened, so a Resend outage or a bad key only shows up in the logs.
 */
export async function sendMail(mail: Mail): Promise<SendResult> {
  let env;
  try {
    env = getEnv();
  } catch (error) {
    console.error("[mail] env invalid", error);
    return "failed";
  }

  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    console.info(`[mail] not set up, would send to=${mail.to} subject="${mail.subject}"`);
    return "off";
  }

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const timeout = new Promise<{ error: { message: string } }>((resolve) =>
      setTimeout(() => resolve({ error: { message: `timed out after ${TIMEOUT_MS}ms` } }), TIMEOUT_MS),
    );
    const { error } = await Promise.race([
      resend.emails.send({
        from: env.EMAIL_FROM,
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
      timeout,
    ]);
    if (error) {
      console.error(`[mail] send failed subject="${mail.subject}": ${error.message}`);
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error(`[mail] send failed subject="${mail.subject}"`, error);
    return "failed";
  }
}

/** One email per address (team members don't see each other's addresses). */
export async function sendToEach(to: string[], mail: Omit<Mail, "to">): Promise<void> {
  await Promise.allSettled(to.map((address) => sendMail({ ...mail, to: address })));
}
