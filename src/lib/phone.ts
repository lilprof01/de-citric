/**
 * Phone numbers from the booking form, normalised to E.164 (+234…). Shared by the dialog
 * (to enable CONTINUE) and the server (to validate and store). Returns null when invalid.
 *
 * Accepts Nigerian numbers written the usual ways (0803 123 4567, 803 123 4567,
 * 234 803 123 4567, +234 803 123 4567) and any +country number of 8 to 15 digits.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  const digits = raw.replace(/[\s().-]/g, "");
  if (digits.startsWith("+")) {
    const rest = digits.slice(1);
    if (!/^\d{8,15}$/.test(rest)) return null;
    // +234 0803… is a common slip: drop the trunk 0.
    if (rest.startsWith("2340") && rest.length === 14) return `+234${rest.slice(4)}`;
    return `+${rest}`;
  }
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("234") && digits.length === 13) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+234${digits.slice(1)}`;
  if (/^[789]\d{9}$/.test(digits)) return `+234${digits}`;
  return null;
}

/** +2348031234567 → "0803 123 4567"; other countries stay as stored. */
export function formatPhone(e164: string): string {
  const m = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : e164;
}
