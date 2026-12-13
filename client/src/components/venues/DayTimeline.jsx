import React from 'react';

export function timeToMinutes(time) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export default function DayTimeline({ openTime, closeTime, approved = [], myPending = [], onSelectFreeSlot }) {
  const open = timeToMinutes(openTime);
  const close = timeToMinutes(closeTime);
  const total = close - open;
  const slots = [];
  for (let minutes = open; minutes < close; minutes += 30) slots.push(minutes);
  const approvedRanges = approved.map((booking) => ({ ...booking, start: timeToMinutes(booking.startTime), end: timeToMinutes(booking.endTime) }));
  const pendingRanges = myPending.map((booking) => ({ ...booking, start: timeToMinutes(booking.startTime), end: timeToMinutes(booking.endTime) }));
  const ranges = [...approvedRanges.map((item) => ({ ...item, kind: 'approved' })), ...pendingRanges.map((item) => ({ ...item, kind: 'pending' }))];
  const free = [];
  let cursor = open;
  const approvedSorted = [...approvedRanges].sort((a, b) => a.start - b.start);
  for (const range of approvedSorted) {
    if (range.start > cursor) free.push({ startTime: `${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`, endTime: `${String(Math.floor(range.start / 60)).padStart(2, '0')}:${String(range.start % 60).padStart(2, '0')}` });
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < close) free.push({ startTime: `${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`, endTime: `${String(Math.floor(close / 60)).padStart(2, '0')}:${String(close % 60).padStart(2, '0')}` });
  const hourLabels = [];
  for (let minutes = open; minutes <= close; minutes += 60) hourLabels.push(minutes);

  return (
    <div className="timeline-section">
      <div className="timeline-scroll">
        <div className="timeline" style={{ '--timeline-minutes': total }}>
          <div className="timeline-hours" aria-hidden="true">
            {hourLabels.map((minutes) => <span key={minutes} style={{ left: `${((minutes - open) / total) * 100}%` }}>{`${String(Math.floor(minutes / 60)).padStart(2, '0')}:00`}</span>)}
          </div>
          <div className="timeline-grid">
            {slots.map((minutes) => <span key={minutes} className="timeline-slot"></span>)}
            {ranges.map((range) => (
              <button
                type="button"
                key={`${range.kind}-${range.id || range.title}`}
                className={`timeline-booking timeline-${range.kind}`}
                style={{ left: `${((range.start - open) / total) * 100}%`, width: `${((range.end - range.start) / total) * 100}%` }}
                title={range.kind === 'pending' ? `Pending: ${range.title}` : range.title}
                aria-label={`${range.kind === 'pending' ? 'Pending' : 'Approved'} ${range.title}, ${range.startTime} to ${range.endTime}`}
              >
                {range.kind === 'pending' ? 'Pending' : range.title}
              </button>
            ))}
            {onSelectFreeSlot && free.map((slot) => (
              <button
                type="button"
                key={`free-${slot.startTime}-${slot.endTime}`}
                className="timeline-free"
                style={{
                  left: `${((timeToMinutes(slot.startTime) - open) / total) * 100}%`,
                  width: `${((timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime)) / total) * 100}%`
                }}
                aria-label={`Select free slot ${slot.startTime} to ${slot.endTime}`}
                onClick={() => onSelectFreeSlot(slot)}
              ></button>
            ))}
          </div>
        </div>
      </div>
      <div className="timeline-legend"><span><i className="legend-approved"></i> Approved</span><span><i className="legend-pending"></i> Pending</span><span><i className="legend-free"></i> Free</span></div>
      <div className="sr-only">
        <h3>Availability list</h3>
        <ul>
          {approved.map((item) => <li key={item.id}>Approved: {item.title}, {item.startTime} to {item.endTime}</li>)}
          {myPending.map((item) => <li key={item.id}>Pending: {item.title}, {item.startTime} to {item.endTime}</li>)}
          {free.map((slot) => <li key={`${slot.startTime}-${slot.endTime}`}>Free: {slot.startTime} to {slot.endTime}</li>)}
        </ul>
      </div>
    </div>
  );
}
