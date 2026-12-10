import type { GithubDayCategory } from "./types";

export interface RingTick {
  index: number;
  date: string;
  formattedDate: string;
  count: number;
  category: string;
  categorySlug: string;
  color: string;
  year: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hitX: number;
  hitY: number;
  delayMs: number;
}

export interface RingYearTrack {
  year: number;
  radius: number;
  labelX: number;
  labelY: number;
}

export interface RingMonthLabel {
  key: string;
  label: string;
  x: number;
  y: number;
}

export interface RingNowMarker {
  x: number;
  y: number;
  labelX: number;
  labelY: number;
}

export interface MonthlyTotal {
  key: string;
  label: string;
  total: number;
}

export interface MultiYearRingGeometry {
  years: RingYearTrack[];
  ticks: RingTick[];
  months: RingMonthLabel[];
  nowMarker: RingNowMarker | null;
  monthlyTotals: MonthlyTotal[];
  maxCount: number;
}

const CENTER = 220;
const RING_RADII = [104, 132, 160] as const; // Innermost (oldest) -> Outermost (current)
const MONTH_LABEL_RADIUS = 192;
const MIN_TICK_LEN = 8;
const MAX_TICK_LEN = 20;
const MAX_STAGGER_MS = 1450;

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

const MONTH_START_DOY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334] as const;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function slugifyCategory(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function dayOfYearZeroBased(isoDate: string): { year: number; doy: number; daysInYear: number } {
  const [yStr, mStr, dStr] = isoDate.slice(0, 10).split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return { year: 0, doy: 0, daysInYear: 365 };
  }
  const utcDate = Date.UTC(year, month - 1, day);
  const utcStart = Date.UTC(year, 0, 1);
  const doy = Math.max(0, Math.floor((utcDate - utcStart) / 86_400_000));
  return { year, doy, daysInYear: isLeapYear(year) ? 366 : 365 };
}

export function formatCalendarDate(isoDate: string): string {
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

export function buildRingGeometry(
  dayCategories: readonly GithubDayCategory[],
  referenceIso: string = "",
): MultiYearRingGeometry {
  if (dayCategories.length === 0) {
    return {
      years: [],
      ticks: [],
      months: [],
      nowMarker: null,
      monthlyTotals: [],
      maxCount: 0,
    };
  }

  const refYearParsed = referenceIso ? Number(referenceIso.slice(0, 4)) : NaN;
  const latestDataYear = Math.max(
    ...dayCategories.map((d) => Number(d.date.slice(0, 4)) || 0),
  );
  const anchorYear =
    Number.isFinite(refYearParsed) && refYearParsed >= latestDataYear
      ? refYearParsed
      : latestDataYear;

  const yearList = [anchorYear - 2, anchorYear - 1, anchorYear];
  const years: RingYearTrack[] = yearList.map((year, idx) => {
    const r = RING_RADII[idx];
    return {
      year,
      radius: r,
      labelX: round2(CENTER - 16),
      labelY: round2(CENTER - r),
    };
  });

  const radiusByYear = new Map<number, number>();
  years.forEach((y) => radiusByYear.set(y.year, y.radius));

  let maxCount = 0;
  for (const day of dayCategories) {
    if (day.count > maxCount) maxCount = day.count;
  }

  const ticks: RingTick[] = [];
  const monthAccumulator = new Map<string, { label: string; total: number }>();

  for (const day of dayCategories) {
    const monthKey = day.date.slice(0, 7);
    const [yStr, mStr] = monthKey.split("-");
    const mIdx = Number(mStr) - 1;
    const shortMonth = mIdx >= 0 && mIdx < 12 ? MONTH_SHORT[mIdx] : mStr;
    const acc = monthAccumulator.get(monthKey);
    if (acc) {
      acc.total += day.count;
    } else {
      monthAccumulator.set(monthKey, {
        label: `${shortMonth} ${yStr}`,
        total: day.count,
      });
    }

    if (day.count <= 0) continue;

    const { year, doy, daysInYear } = dayOfYearZeroBased(day.date);
    const ringRadius = radiusByYear.get(year);
    if (!ringRadius) continue;

    const fraction = doy / daysInYear;
    const angle = -Math.PI / 2 + 2 * Math.PI * fraction;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const intensity =
      maxCount > 0 ? Math.sqrt(day.count / maxCount) : 0;
    const len = MIN_TICK_LEN + intensity * (MAX_TICK_LEN - MIN_TICK_LEN);
    const rInner = ringRadius - 2;
    const rOuter = ringRadius + len;

    ticks.push({
      index: ticks.length,
      date: day.date,
      formattedDate: formatCalendarDate(day.date),
      count: day.count,
      category: day.category,
      categorySlug: slugifyCategory(day.category),
      color: day.color,
      year,
      x1: round2(CENTER + rInner * cos),
      y1: round2(CENTER + rInner * sin),
      x2: round2(CENTER + rOuter * cos),
      y2: round2(CENTER + rOuter * sin),
      hitX: round2(CENTER + (ringRadius + len * 0.5) * cos),
      hitY: round2(CENTER + (ringRadius + len * 0.5) * sin),
      delayMs: Math.min(MAX_STAGGER_MS, Math.round(fraction * MAX_STAGGER_MS)),
    });
  }

  const months: RingMonthLabel[] = MONTH_SHORT.map((label, idx) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * MONTH_START_DOY[idx]) / 365;
    return {
      key: label,
      label,
      x: round2(CENTER + MONTH_LABEL_RADIUS * Math.cos(angle)),
      y: round2(CENTER + MONTH_LABEL_RADIUS * Math.sin(angle)),
    };
  });

  const nowIso = referenceIso || dayCategories[dayCategories.length - 1].date;
  const { doy: nowDoy, daysInYear: nowDaysInYear } = dayOfYearZeroBased(nowIso);
  const outerRadius = RING_RADII[RING_RADII.length - 1];
  const nowAngle = -Math.PI / 2 + 2 * Math.PI * (nowDoy / nowDaysInYear);
  const nowMarker: RingNowMarker = {
    x: round2(CENTER + outerRadius * Math.cos(nowAngle)),
    y: round2(CENTER + outerRadius * Math.sin(nowAngle)),
    labelX: round2(CENTER + (outerRadius + 16) * Math.cos(nowAngle)),
    labelY: round2(CENTER + (outerRadius + 16) * Math.sin(nowAngle)),
  };

  const monthlyTotals: MonthlyTotal[] = Array.from(monthAccumulator.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, info]) => ({
      key,
      label: info.label,
      total: info.total,
    }));

  return {
    years,
    ticks,
    months,
    nowMarker,
    monthlyTotals,
    maxCount,
  };
}
