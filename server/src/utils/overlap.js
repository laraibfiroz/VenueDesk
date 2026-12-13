export function overlaps(aStart, aEnd, bStart, bEnd) {
  return new Date(aStart).getTime() < new Date(bEnd).getTime()
    && new Date(aEnd).getTime() > new Date(bStart).getTime();
}

export function peakUsage(bookings, windowStart, windowEnd) {
  const events = [];
  const startMs = new Date(windowStart).getTime();
  const endMs = new Date(windowEnd).getTime();

  for (const booking of bookings) {
    const quantity = Number(booking.quantity);
    const bookingStart = new Date(booking.startAt).getTime();
    const bookingEnd = new Date(booking.endAt).getTime();
    if (!overlaps(bookingStart, bookingEnd, startMs, endMs)) continue;
    const clippedStart = Math.max(bookingStart, startMs);
    const clippedEnd = Math.min(bookingEnd, endMs);
    events.push({ time: clippedStart, delta: quantity, kind: 'start' });
    events.push({ time: clippedEnd, delta: -quantity, kind: 'end' });
  }

  events.sort((a, b) => a.time - b.time || (a.kind === b.kind ? 0 : a.kind === 'end' ? -1 : 1));
  let running = 0;
  let peak = 0;
  for (const event of events) {
    running += event.delta;
    peak = Math.max(peak, running);
  }
  return peak;
}
