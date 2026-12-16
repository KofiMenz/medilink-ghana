const pad = (n: number) => String(n).padStart(2, '0');

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return isoDate(new Date());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function isoIn(days: number): string {
  return isoDate(addDays(new Date(), days));
}

export function parseISO(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

export function formatDate(value: string, opts?: Intl.DateTimeFormatOptions): string {
  return parseISO(value).toLocaleDateString('en-GB', opts ?? { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatLongDate(value: string): string {
  return parseISO(value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function dayShort(value: string): string {
  return parseISO(value).toLocaleDateString('en-GB', { weekday: 'short' });
}

export function dayNum(value: string): string {
  return String(parseISO(value).getDate());
}

export function monthShort(value: string): string {
  return parseISO(value).toLocaleDateString('en-GB', { month: 'short' });
}

export function upcomingDays(count: number, from = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(from, index);
    const iso = isoDate(date);
    return {
      iso,
      weekday: date.toLocaleDateString('en-GB', { weekday: 'short' }),
      day: String(date.getDate()),
      month: date.toLocaleDateString('en-GB', { month: 'short' }),
      closed: date.getDay() === 0 && index > 0,
    };
  });
}

export function isPast(value: string): boolean {
  return value < today();
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.max(1, Math.round(diff / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Maakye';
  if (hour < 17) return 'Maaha';
  return 'Maadwo';
}

export function greetingEnglish(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
