export interface DailyClickPoint {
  date: string;
  clicks: number;
}

export interface WeeklyCumulativeClickPoint {
  startDate: string;
  endDate: string;
  label: string;
  clicks: number;
  cumulative: number;
  isCurrentWeek: boolean;
}

export interface WeeklyDailyClickPoint {
  date: string;
  label: string;
  clicks: number;
  cumulative: number;
  isToday: boolean;
}

export const WEEKLY_CHART_WEEKS = 8;
export const WEEKLY_CHART_DAYS = WEEKLY_CHART_WEEKS * 7;

const WEEK_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildWeekDailyClicks(
  dailyPoints: DailyClickPoint[],
  weekStartDate: string,
  today = new Date(),
): WeeklyDailyClickPoint[] {
  const weekStart = new Date(`${weekStartDate}T00:00:00`);
  if (Number.isNaN(weekStart.getTime())) {
    return [];
  }

  const clicksByDate = new Map(
    dailyPoints.map((point) => [point.date, Number(point.clicks) || 0]),
  );
  const todayKey = formatDateKey(today);

  let cumulative = 0;

  return WEEK_LABELS.map((label, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dateKey = formatDateKey(date);
    const clicks = clicksByDate.get(dateKey) ?? 0;
    cumulative += clicks;

    return {
      date: dateKey,
      label,
      clicks,
      cumulative,
      isToday: dateKey === todayKey,
    };
  });
}

export function buildWeeklyCumulativeClicks(
  dailyPoints: DailyClickPoint[],
  today = new Date(),
  weeks = WEEKLY_CHART_WEEKS,
): WeeklyCumulativeClickPoint[] {
  const totalWeeks = Math.max(1, Math.floor(weeks));
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const currentSunday = new Date(todayStart);
  currentSunday.setDate(currentSunday.getDate() - currentSunday.getDay());
  const firstSunday = new Date(currentSunday);
  firstSunday.setDate(currentSunday.getDate() - (totalWeeks - 1) * 7);

  const clicksByDate = new Map(
    dailyPoints.map((point) => [point.date, Number(point.clicks) || 0]),
  );

  let cumulative = 0;

  return Array.from({ length: totalWeeks }, (_, weekIndex) => {
    const weekStart = new Date(firstSunday);
    weekStart.setDate(firstSunday.getDate() + weekIndex * 7);

    let clicks = 0;
    for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
      const day = new Date(weekStart);
      day.setDate(weekStart.getDate() + dayOffset);
      clicks += clicksByDate.get(formatDateKey(day)) ?? 0;
    }
    cumulative += clicks;

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const startDate = formatDateKey(weekStart);
    const endDate = formatDateKey(weekEnd);

    return {
      startDate,
      endDate,
      label: `${startDate.slice(8, 10)}/${startDate.slice(5, 7)}`,
      clicks,
      cumulative,
      isCurrentWeek: weekIndex === totalWeeks - 1,
    };
  });
}
