import type { DayHours, OpeningHours } from "@/content/site";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Display order: the week starts on Monday. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** 480 → "08:00" (schema.org opens/closes). */
export function hhmm(mins: number) {
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

/** 480 → "8:00am", 720 → "12:00pm", 1200 → "8:00pm". */
export function clockLabel(mins: number) {
  const h = Math.floor(mins / 60) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mins % 60).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
}

/** 480 → "8am", 510 → "8:30am", 1200 → "8pm" (running text). */
export function shortClock(mins: number) {
  const h = Math.floor(mins / 60) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const m = mins % 60;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

/** "HH:MM" → minutes after midnight. */
export function toMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

const sameHours = (a: DayHours, b: DayHours) =>
  a.closed === b.closed && (a.closed || (a.opensMin === b.opensMin && a.closesMin === b.closesMin));

function inWeekOrder(rows: DayHours[]) {
  return WEEK.map((weekday) => rows.find((r) => r.weekday === weekday)).filter(
    (r): r is DayHours => Boolean(r),
  );
}

/** Consecutive days (Monday first) that share the same hours. */
function hoursRuns(rows: DayHours[]) {
  const runs: DayHours[][] = [];
  for (const row of inWeekOrder(rows)) {
    const run = runs.at(-1);
    if (run && sameHours(run[0], row)) run.push(row);
    else runs.push([row]);
  }
  return runs.map((run) => {
    const first = DAY_NAMES[run[0].weekday];
    const last = DAY_NAMES[run[run.length - 1].weekday];
    return { days: run.length === 1 ? first : `${first} to ${last}`, hours: run[0] };
  });
}

/** Groups consecutive days with the same hours: [{ days: "Monday to Sunday", hours: "8:00am to 8:00pm" }]. */
export function hoursSummary(rows: DayHours[]): OpeningHours[] {
  return hoursRuns(rows).map(({ days, hours: h }) => ({
    days,
    hours: h.closed ? "Closed" : `${clockLabel(h.opensMin)} to ${clockLabel(h.closesMin)}`,
  }));
}

/**
 * Hours for running text, after "Open " / "open ". Same hours all week:
 * { daily: true, range: "8am to 8pm", text: "daily 8am to 8pm" }. Otherwise
 * text = "Monday to Saturday 8am to 8pm, Sunday closed" and range is the first open run's.
 */
export function hoursPhrase(rows: DayHours[]) {
  const runs = hoursRuns(rows);
  const range = (h: DayHours) => `${shortClock(h.opensMin)} to ${shortClock(h.closesMin)}`;
  const firstOpen = runs.find((r) => !r.hours.closed);
  if (runs.length === 1 && rows.length === 7 && firstOpen) {
    return { daily: true, range: range(firstOpen.hours), text: `daily ${range(firstOpen.hours)}` };
  }
  return {
    daily: false,
    range: firstOpen ? range(firstOpen.hours) : "",
    text: runs.map((r) => `${r.days} ${r.hours.closed ? "closed" : range(r.hours)}`).join(", "),
  };
}

/** Open days grouped by identical hours, for schema.org OpeningHoursSpecification. */
export function hoursSpec(rows: DayHours[]) {
  const groups: { dayOfWeek: string[]; opens: string; closes: string }[] = [];
  for (const row of inWeekOrder(rows)) {
    if (row.closed) continue;
    const opens = hhmm(row.opensMin);
    const closes = hhmm(row.closesMin);
    const group = groups.find((g) => g.opens === opens && g.closes === closes);
    if (group) group.dayOfWeek.push(DAY_NAMES[row.weekday]);
    else groups.push({ dayOfWeek: [DAY_NAMES[row.weekday]], opens, closes });
  }
  return groups;
}
