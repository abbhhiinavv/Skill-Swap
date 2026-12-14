export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function formatSlotRange(startTs: number, endTs: number): string {
  const startDate = new Date(startTs);
  const endDate = new Date(endTs);

  const dayStr = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(startDate);

  const timeFmt = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${dayStr} · ${timeFmt.format(startDate)} – ${timeFmt.format(endDate)}`;
}

export function formatDayHeading(ts: number): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ts));
}

export function formatRelativeHint(startTs: number, now = Date.now()): string {
  const diffMs = startTs - now;
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  if (absMins < 60) {
    return diffMs >= 0 ? `Starts in ${absMins}m` : `Started ${absMins}m ago`;
  }
  const hours = (Math.abs(diffMs) / (60 * 60 * 1000)).toFixed(1).replace(/\.0$/, '');
  if (Number(hours) < 24) {
    return diffMs >= 0 ? `Starts in ${hours}h` : `Started ${hours}h ago`;
  }
  const days = Math.round(Math.abs(diffMs) / (24 * 60 * 60 * 1000));
  return diffMs >= 0 ? `Starts in ${days}d` : `Started ${days}d ago`;
}

export function toDatetimeLocalValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
