import type { SessionInfo, Shift } from "./types";

/** Local manual testing only. Production and automated tests always use their own clock. */
export function operationalNow(
  databaseNow: Date,
  override = process.env.ROOMWISE_DEV_NOW,
  environment = process.env.NODE_ENV,
): Date {
  if (environment !== "development" || !override) return databaseNow;
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(override)
  )
    throw new Error("ROOMWISE_DEV_NOW must be an ISO timestamp with timezone.");
  const date = new Date(override);
  if (Number.isNaN(date.getTime()))
    throw new Error("Invalid ROOMWISE_DEV_NOW.");
  return date;
}

export function sessionAt(
  now: Date,
  activeDays = process.env.ACTIVE_DAYS ?? "1,2,3,4,5",
): SessionInfo {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (key: string) => parts.find((p) => p.type === key)!.value;
  const date = value("year") + "-" + value("month") + "-" + value("day");
  const minute = Number(value("hour")) * 60 + Number(value("minute"));
  const day = new Date(date + "T12:00:00+07:00").getUTCDay();
  const activeDay = activeDays.split(",").map(Number).includes(day);
  const shift: Shift | null =
    activeDay && minute >= 420 && minute < 720
      ? "MORNING"
      : activeDay && minute >= 780 && minute < 1080
        ? "AFTERNOON"
        : null;
  const deadline = shift ? (shift === "MORNING" ? "07:10" : "13:10") : null;
  const endsAt = shift ? (shift === "MORNING" ? "12:00" : "18:00") : null;
  let boundary = 1440;
  if (activeDay)
    boundary =
      [420, 430, 720, 780, 790, 1080, 1440].find((m) => m > minute) ?? 1440;
  const start = new Date(date + "T00:00:00+07:00").getTime();
  return {
    date,
    minute,
    shift,
    label:
      shift === "MORNING"
        ? "Sesi pagi"
        : shift === "AFTERNOON"
          ? "Sesi siang"
          : "Di luar sesi",
    deadline,
    endsAt,
    deadlinePassed: !!shift && minute >= (shift === "MORNING" ? 430 : 790),
    nextChange: new Date(start + boundary * 60000).toISOString(),
    activeDay,
    serverNow: now.toISOString(),
  };
}
