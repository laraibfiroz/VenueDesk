import { DateTime } from 'luxon';
import { config } from '../config/env.js';

export function isThirtyMinuteGrid(time) {
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) return false;
  const minutes = Number(time.slice(3));
  return minutes === 0 || minutes === 30;
}

export function localToUtc(date, time, zone = config.APP_TIMEZONE) {
  const value = DateTime.fromISO(`${date}T${time}`, { zone, setZone: true });
  if (!value.isValid) throw new Error('Invalid local date or time');
  return value.toUTC().toJSDate();
}

export function utcToLocalParts(value) {
  const dt = DateTime.fromJSDate(value instanceof Date ? value : new Date(value), { zone: config.APP_TIMEZONE });
  return {
    date: dt.toFormat('yyyy-MM-dd'),
    startTime: dt.toFormat('HH:mm')
  };
}

export function formatLocalTime(value) {
  return DateTime.fromJSDate(value instanceof Date ? value : new Date(value), { zone: config.APP_TIMEZONE }).toFormat('HH:mm');
}

export function formatLocalDate(value) {
  return DateTime.fromJSDate(value instanceof Date ? value : new Date(value), { zone: config.APP_TIMEZONE }).toFormat('yyyy-MM-dd');
}
