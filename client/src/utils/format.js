export function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`));
}

export function formatHours(hours) {
  return `${Number(hours).toFixed(hours % 1 ? 1 : 0)} h`;
}
