import type {
  RingModel,
  RingMonthMark,
  RingTick,
  RingTrack,
} from "@/lib/activity/types";

export type RingDayInput = {
  date: string;
  count: number;
  category?: string;
};

export interface BuildRingOptions {
  size?: number;
  centerValue?: number;
  centerLabel?: string;
  centerSublabel?: string;
  unitLabel?: string;
  referenceIso?: string;
}

const DEFAULT_SIZE = 360;
const BASE_OUTER_EDGE = 148;
const BASE_BAND_THICKNESS = 26;
const BASE_MONTH_LABEL_RADIUS = 166;
const BASE_NOW_LABEL_RADIUS = 157;
const BASE_NOTCH_OUTER_OFFSET = 150;
const BASE_NOTCH_INNER_OFFSET = 120;
const SWEEP_DURATION_MS = 350;
const DEFAULT_TICK_COLOR = "#FF6A13";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTH_START_DOY = [
  0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334,
] as const;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function dayOfYearZeroBased(isoDate: string): {
  year: number;
  doy: number;
  daysInYear: number;
} {
  const [yStr, mStr, dStr] = isoDate.slice(0, 10).split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return { year: 0, doy: 0, daysInYear: 365 };
  }
  const utcDate = Date.UTC(year, month - 1, day);
  const utcStart = Date.UTC(year, 0, 1);
  const doy = Math.max(0, Math.floor((utcDate - utcStart) / 86_400_000));
  return { year, doy, daysInYear: isLeapYear(year) ? 366 : 365 };
}

function formatCalendarDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  const monthIdx = Number(m) - 1;
  const dayNum = Number(d);
  if (
    !y ||
    !Number.isFinite(monthIdx) ||
    monthIdx < 0 ||
    monthIdx > 11 ||
    !Number.isFinite(dayNum)
  ) {
    return isoDate;
  }
  return `${dayNum} ${MONTH_SHORT[monthIdx]} ${y}`;
}

/**
 * Builds a single-track 12-month Activity RingModel from daily activity counts.
 */
export function buildRing(
  days: readonly RingDayInput[],
  colorFn?: (day: RingDayInput) => string,
  scaleByCount?: boolean,
  options?: BuildRingOptions,
): RingModel {
  const size = options?.size ?? DEFAULT_SIZE;
  const scale = size / DEFAULT_SIZE;
  const center = size / 2;
  const outerEdge = BASE_OUTER_EDGE * scale;
  const bandThickness = BASE_BAND_THICKNESS * scale;
  const radius = outerEdge - bandThickness / 2;
  const monthLabelRadius = BASE_MONTH_LABEL_RADIUS * scale;
  const nowLabelRadius = BASE_NOW_LABEL_RADIUS * scale;

  const tracks: RingTrack[] = [
    {
      key: "12m",
      radius: round2(radius),
      bandThickness: round2(bandThickness),
    },
  ];

  const monthAngles = MONTH_START_DOY.map(
    (doy) => -Math.PI / 2 + (2 * Math.PI * doy) / 365,
  );

  const months: RingMonthMark[] = MONTH_SHORT.map((label, idx) => {
    const angle = monthAngles[idx];
    return {
      key: label,
      label: label.toUpperCase(),
      x: round2(center + monthLabelRadius * Math.cos(angle)),
      y: round2(center + monthLabelRadius * Math.sin(angle)),
    };
  });

  const notch = {
    x: round2(center),
    y1: round2(center - BASE_NOTCH_OUTER_OFFSET * scale),
    y2: round2(center - BASE_NOTCH_INNER_OFFSET * scale),
  };

  let maxCount = 0;
  let activeDays = 0;
  let latestDate = "";
  const monthAccumulator = new Map<string, { label: string; total: number }>();

  for (const day of days) {
    if (day.count > maxCount) maxCount = day.count;
    if (day.count > 0) activeDays += 1;
    if (day.date && day.date > latestDate) latestDate = day.date;

    const monthKey = day.date.slice(0, 7);
    const [yStr, mStr] = monthKey.split("-");
    const mIdx = Number(mStr) - 1;
    if (yStr && Number.isFinite(mIdx) && mIdx >= 0 && mIdx < 12) {
      const shortMonth = MONTH_SHORT[mIdx];
      const existing = monthAccumulator.get(monthKey);
      if (existing) {
        existing.total += day.count;
      } else {
        monthAccumulator.set(monthKey, {
          label: `${shortMonth} ${yStr}`,
          total: day.count,
        });
      }
    }
  }

  const ticks: RingTick[] = [];
  const halfTick = 12 * scale;
  const rInnerBase = radius - halfTick;

  for (const day of days) {
    if (day.count <= 0) continue;

    const { doy, daysInYear } = dayOfYearZeroBased(day.date);
    const fraction = doy / daysInYear;
    const angle = -Math.PI / 2 + 2 * Math.PI * fraction;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    let rInner = rInnerBase;
    let rOuter = radius + halfTick;

    if (scaleByCount) {
      const ratio =
        maxCount > 0 ? Math.min(1, Math.sqrt(day.count / maxCount)) : 1;
      const len = (6 + ratio * 18) * scale;
      rInner = rInnerBase;
      rOuter = rInner + len;
    }

    const category = day.category?.trim() || undefined;
    const categorySlug = category ? slugifyCategory(category) : undefined;

    ticks.push({
      x1: round2(center + rInner * cos),
      y1: round2(center + rInner * sin),
      x2: round2(center + rOuter * cos),
      y2: round2(center + rOuter * sin),
      color: colorFn ? colorFn(day) : DEFAULT_TICK_COLOR,
      opacity: 1,
      date: day.date,
      formattedDate: formatCalendarDate(day.date),
      count: day.count,
      category,
      categorySlug,
      delayMs: Math.round(fraction * SWEEP_DURATION_MS),
      strokeWidth: day.count >= 5 ? 2.5 : 2,
    });
  }

  const nowIso =
    options?.referenceIso ||
    latestDate ||
    (days.length > 0 ? days[days.length - 1].date : "");

  let nowMarker: RingModel["nowMarker"] = null;
  if (nowIso && ticks.length > 0) {
    const { doy: nowDoy, daysInYear: nowDaysInYear } =
      dayOfYearZeroBased(nowIso);
    const nowAngle = -Math.PI / 2 + 2 * Math.PI * (nowDoy / nowDaysInYear);

    // Nudge the "now" label clockwise if it lands very close to a month start label.
    const nearMonthStart = monthAngles.some((mAngle) => {
      const diff = Math.atan2(
        Math.sin(nowAngle - mAngle),
        Math.cos(nowAngle - mAngle),
      );
      return Math.abs(diff) < 0.16;
    });
    const labelAngle = nearMonthStart ? nowAngle + 0.14 : nowAngle;

    nowMarker = {
      x: round2(center + radius * Math.cos(nowAngle)),
      y: round2(center + radius * Math.sin(nowAngle)),
      labelX: round2(center + nowLabelRadius * Math.cos(labelAngle)),
      labelY: round2(center + nowLabelRadius * Math.sin(labelAngle)),
    };
  }

  const monthlyTotals = Array.from(monthAccumulator.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, info]) => ({
      key,
      label: info.label,
      total: info.total,
    }));

  const centerValue = options?.centerValue ?? activeDays;
  const centerLabel = options?.centerLabel ?? "active days";
  const centerSublabel = options?.centerSublabel;
  const unitLabel = options?.unitLabel;

  return {
    ticks,
    centerValue,
    centerLabel,
    centerSublabel,
    size,
    tracks,
    months,
    nowMarker,
    notch,
    monthlyTotals,
    unitLabel,
    ariaLabel: `${centerValue.toLocaleString("en-US")} ${centerLabel}${centerSublabel ? ` ${centerSublabel}` : ""}`,
  };
}
