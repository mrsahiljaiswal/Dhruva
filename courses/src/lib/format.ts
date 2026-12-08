export function displayName(person: { fullName: string | null; email: string }) {
  const name = person.fullName?.trim();
  return name ? name : person.email;
}

export function formatDay(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function latestUpdate(timestamps: string[]) {
  if (timestamps.length === 0) return null;
  return timestamps.reduce((latest, value) => (value > latest ? value : latest));
}
