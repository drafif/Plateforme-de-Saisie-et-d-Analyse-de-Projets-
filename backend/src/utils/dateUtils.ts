export function computeDurationString(startDate: Date, endDate: Date): string {
  const durationMs = endDate.getTime() - startDate.getTime();
  const durationDays = Math.floor(durationMs / (1000 * 60 * 60 * 24));
  return `${durationDays} jours`;
}
