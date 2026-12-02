const JAKARTA = "Asia/Jakarta";

export function nowIso(): string {
  return new Date().toISOString();
}

export function addHours(iso: string, hours: number): string {
  const d = new Date(iso);
  d.setUTCHours(d.getUTCHours() + hours);
  return d.toISOString();
}

export function isPast(iso: string, relativeTo = nowIso()): boolean {
  return new Date(iso).getTime() <= new Date(relativeTo).getTime();
}

export function formatJakarta(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function minutesAgoIso(minutes: number, relativeTo = nowIso()): string {
  const d = new Date(relativeTo);
  d.setUTCMinutes(d.getUTCMinutes() - minutes);
  return d.toISOString();
}
