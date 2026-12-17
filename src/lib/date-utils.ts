import { format } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

export const IST_TIMEZONE = "Asia/Kolkata";

/** Format a UTC-stored Date for display in IST, Indian date format. */
export function formatDateIST(date: Date | string): string {
  const zoned = toZonedTime(new Date(date), IST_TIMEZONE);
  return format(zoned, "dd/MM/yyyy");
}

/** Format a UTC-stored Date for display in IST, 12-hour time. */
export function formatTimeIST(date: Date | string): string {
  const zoned = toZonedTime(new Date(date), IST_TIMEZONE);
  return format(zoned, "hh:mm a");
}

/** e.g. "17/11/2026, 07:30 PM" */
export function formatDateTimeIST(date: Date | string): string {
  return `${formatDateIST(date)}, ${formatTimeIST(date)}`;
}

/**
 * Returns the [start, end) UTC Date range corresponding to "today" in IST,
 * for use in Mongo queries against UTC-stored createdAt fields.
 */
export function getTodayRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d + 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the [start, end) UTC Date range for "this month" in IST. */
export function getThisMonthRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();

  const startLocal = new Date(y, m, 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m + 1, 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the [start, end) UTC range for "yesterday" in IST. */
export function getYesterdayRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d - 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the [start, end) UTC range for the trailing 7 days (including today) in IST. */
export function getLast7DaysRangeIST(): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();
  const d = nowIST.getDate();

  const startLocal = new Date(y, m, d - 6, 0, 0, 0, 0);
  const endLocal = new Date(y, m, d + 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

const DATE_STR_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns [start, end) UTC range for an arbitrary IST calendar-date range (inclusive of both days). */
export function getCustomRangeIST(fromDateStr: string, toDateStr: string): { start: Date; end: Date } {
  if (!DATE_STR_RE.test(fromDateStr) || !DATE_STR_RE.test(toDateStr)) {
    throw new Error("Invalid date format. Expected YYYY-MM-DD.");
  }
  const [fy, fm, fd] = fromDateStr.split("-").map(Number);
  const [ty, tm, td] = toDateStr.split("-").map(Number);

  const startLocal = new Date(fy, fm - 1, fd, 0, 0, 0, 0);
  const endLocal = new Date(ty, tm - 1, td + 1, 0, 0, 0, 0);

  if (Number.isNaN(startLocal.getTime()) || Number.isNaN(endLocal.getTime())) {
    throw new Error("Invalid calendar date.");
  }

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the last N calendar days (IST) as yyyy-MM-dd labels, oldest first. */
export function getLastNDayLabelsIST(n: number): string[] {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const labels: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(nowIST.getFullYear(), nowIST.getMonth(), nowIST.getDate() - i);
    labels.push(format(d, "yyyy-MM-dd"));
  }
  return labels;
}

/** Returns [start, end) UTC range covering the last N calendar months (including current month) in IST. */
export function getLastNMonthsRangeIST(n: number): { start: Date; end: Date } {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const y = nowIST.getFullYear();
  const m = nowIST.getMonth();

  const startLocal = new Date(y, m - (n - 1), 1, 0, 0, 0, 0);
  const endLocal = new Date(y, m + 1, 1, 0, 0, 0, 0);

  return {
    start: fromZonedTime(startLocal, IST_TIMEZONE),
    end: fromZonedTime(endLocal, IST_TIMEZONE),
  };
}

/** Returns the last N calendar months (IST) as { key: "yyyy-MM", label: "MMM yyyy" }, oldest first. */
export function getLastNMonthLabelsIST(n: number): { key: string; label: string }[] {
  const nowIST = toZonedTime(new Date(), IST_TIMEZONE);
  const items: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(nowIST.getFullYear(), nowIST.getMonth() - i, 1);
    items.push({
      key: format(d, "yyyy-MM"),
      label: format(d, "MMM yyyy"),
    });
  }
  return items;
}
