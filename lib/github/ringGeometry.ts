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
  bandThickness?: number;
  innerRadius?: number;
  outerRadius?: number;
  isInnermost?: boolean;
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
  viewBoxSize?: number;
  center?: number;
  bandThickness?: number;
  notchX?: number;
  notchY1?: number;
  notchY2?: number;
}

const VIEWBOX_SIZE = 360;
const CENTER = 180;
const OUTER_EDGE = 148;
const DEFAULT_BAND_THICKNESS = 26;
const DEFAULT_BAND_GAP = 5;
const MONTH_LABEL_RADIUS = OUTER_EDGE + 18;
const NOW_LABEL_RADIUS = OUTER_EDGE + 9;
const MIN_INNER_EDGE_FALLBACK = 60;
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

function computeBandLayout(yearCount: number): {
  bandThickness: number;
  bandGap: number;
  outermostCenter: number;
} {
  if (yearCount <= 3) {
    return {
      bandThickness: DEFAULT_BAND_THICKNESS,
      bandGap: DEFAULT_BAND_GAP,
      outermostCenter: OUTER_EDGE - DEFAULT_BAND_THICKNESS / 2,
    };
  }

  // Scale gracefully when more than 3 active years appear so inner text remains unobstructed.
  const bandGap = 4;
  const availableSpan = OUTER_EDGE - MIN_INNER_EDGE_FALLBACK;
  const bandThickness = Math.max(
    10,
    Math.floor((availableSpan - (yearCount - 1) * bandGap) / yearCount),
  );
  return {
    bandThickness,
    bandGap,
    outermostCenter: OUTER_EDGE - bandThickness / 2,
  };
}

export function buildRingGeometry(
  dayCategories: readonly GithubDayCategory[],
  referenceIso: string = "",
  joinedYear?: number,
): MultiYearRingGeometry {
  if (dayCategories.length === 0) {
    return {
      years: [],
      ticks: [],
      months: [],
      nowMarker: null,
      monthlyTotals: [],
      maxCount: 0,
      viewBoxSize: VIEWBOX_SIZE,
      center: CENTER,
      bandThickness: DEFAULT_BAND_THICKNESS,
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

  const minYear =
    typeof joinedYear === "number" && Number.isFinite(joinedYear) && joinedYear > 0
      ? joinedYear
      : -Infinity;

  const activeYearsSet = new Set<number>();
  for (const day of dayCategories) {
    if (day.count <= 0) continue;
    const year = Number(day.date.slice(0, 4));
    if (Number.isFinite(year) && year >= minYear && year <= anchorYear) {
      activeYearsSet.add(year);
    }
  }

  const yearList = Array.from(activeYearsSet).sort((a, b) => a - b);
  const { bandThickness, bandGap, outermostCenter } = computeBandLayout(yearList.length);
  const stride = bandThickness + bandGap;
  const halfInnerTick = Math.max(1, bandThickness / 2 - 1);

  const years: RingYearTrack[] = yearList.map((year, idx) => {
    const r = round2(outermostCenter - (yearList.length - 1 - idx) * stride);
    const halfBand = bandThickness / 2;
    return {
      year,
      radius: r,
      labelX: CENTER,
      labelY: round2(CENTER - r),
      bandThickness,
      innerRadius: round2(r - halfBand),
      outerRadius: round2(r + halfBand),
      isInnermost: idx === 0,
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

    const rInner = ringRadius - halfInnerTick;
    const rOuter = ringRadius + halfInnerTick;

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
      hitX: round2(CENTER + ringRadius * cos),
      hitY: round2(CENTER + ringRadius * sin),
      delayMs: Math.min(MAX_STAGGER_MS, Math.round(fraction * MAX_STAGGER_MS)),
    });
  }

  const monthAngles = MONTH_START_DOY.map(
    (doy) => -Math.PI / 2 + (2 * Math.PI * doy) / 365,
  );

  const months: RingMonthLabel[] = MONTH_SHORT.map((label, idx) => {
    const angle = monthAngles[idx];
    return {
      key: label,
      label: label.toUpperCase(),
      x: round2(CENTER + MONTH_LABEL_RADIUS * Math.cos(angle)),
      y: round2(CENTER + MONTH_LABEL_RADIUS * Math.sin(angle)),
    };
  });

  const outermostTrack = years[years.length - 1];
  const innermostTrack = years[0];

  let nowMarker: RingNowMarker | null = null;
  if (outermostTrack) {
    const nowIso = referenceIso || dayCategories[dayCategories.length - 1].date;
    const { doy: nowDoy, daysInYear: nowDaysInYear } = dayOfYearZeroBased(nowIso);
    const outerRadius = outermostTrack.radius;
    const nowAngle = -Math.PI / 2 + 2 * Math.PI * (nowDoy / nowDaysInYear);

    // Nudge the "now" label clockwise if it lands very close to a month start label.
    const nearMonthStart = monthAngles.some((mAngle) => {
      const diff = Math.atan2(Math.sin(nowAngle - mAngle), Math.cos(nowAngle - mAngle));
      return Math.abs(diff) < 0.16;
    });
    const labelAngle = nearMonthStart ? nowAngle + 0.14 : nowAngle;

    nowMarker = {
      x: round2(CENTER + outerRadius * Math.cos(nowAngle)),
      y: round2(CENTER + outerRadius * Math.sin(nowAngle)),
      labelX: round2(CENTER + NOW_LABEL_RADIUS * Math.cos(labelAngle)),
      labelY: round2(CENTER + NOW_LABEL_RADIUS * Math.sin(labelAngle)),
    };
  }

  const notchX = years.length > 0 ? CENTER : undefined;
  const notchY1 =
    outermostTrack && outermostTrack.outerRadius !== undefined
      ? round2(CENTER - (outermostTrack.outerRadius + 2))
      : undefined;
  const notchY2 =
    innermostTrack && innermostTrack.innerRadius !== undefined
      ? round2(CENTER - (innermostTrack.innerRadius - 2))
      : undefined;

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
    viewBoxSize: VIEWBOX_SIZE,
    center: CENTER,
    bandThickness,
    notchX,
    notchY1,
    notchY2,
  };
}
