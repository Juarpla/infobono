export const newsWindowDays = 15;
export const newsWindowMs = (newsWindowDays - 1) * 86400000;

export function firstNewsDay(today) {
  return new Date(Date.parse(today) - newsWindowMs).toISOString().slice(0, 10);
}

export function isRecentNews(date, today) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= firstNewsDay(today) && date <= today;
}
