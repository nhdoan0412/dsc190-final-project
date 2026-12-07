export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export const dateNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000;
export const daysUntil = (date: string, today: string) => dateNumber(date) - dateNumber(today);
export function addDays(date: string, days: number): string {
  return new Date((dateNumber(date) + days) * 86400000).toISOString().slice(0, 10);
}
export function weekStart(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}
export function deadlineLabel(date: string, today: string): string {
  if (!date) return 'No deadline';
  const days = daysUntil(date, today);
  return days < 0
    ? `${-days}d overdue`
    : days === 0
      ? 'Due today'
      : days === 1
        ? 'Due tomorrow'
        : `Due in ${days}d`;
}
