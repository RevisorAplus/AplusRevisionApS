const WEEKDAYS = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];

const pad = (n: number) => String(n).padStart(2, '0');

export function formatDate(d: Date) {
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export function weekdayName(d: Date) {
  return WEEKDAYS[d.getDay()];
}

export function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface Day {
  iso: string;
  name: string;
  date: string;
  times: string[];
}

const TIME_SETS = [
  ['09:00', '10:30', '13:00', '15:00'],
  ['09:30', '10:00', '13:30', '14:30'],
  ['09:00', '11:00', '12:30', '15:30'],
];

export function upcomingDays(count = 3, from = new Date()): Day[] {
  const days: Day[] = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (days.length < count) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    days.push({
      iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      name: capitalize(weekdayName(d)),
      date: formatDate(d),
      times: TIME_SETS[days.length % TIME_SETS.length],
    });
  }
  return days;
}

export function slotText(day: Day, time: string) {
  return `${day.name.toLowerCase()} ${day.date} kl. ${time}`;
}

export function wishText(day: Day, time: string) {
  return `${day.date} kl. ${time}`;
}

export function icsFor(day: Day, time: string, title: string) {
  const [h, m] = time.split(':').map(Number);
  const base = day.iso.replace(/-/g, '');
  const start = `${base}T${pad(h)}${pad(m)}00`;
  const endMin = h * 60 + m + 30;
  const end = `${base}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const uid = `${start}-${Math.random().toString(36).slice(2, 10)}@aplusrevision.dk`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//A+ Revision ApS//DA',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Copenhagen',
    'BEGIN:STANDARD',
    'DTSTART:19701025T030000',
    'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100',
    'TZNAME:CET',
    'END:STANDARD',
    'BEGIN:DAYLIGHT',
    'DTSTART:19700329T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    'TZOFFSETFROM:+0100',
    'TZOFFSETTO:+0200',
    'TZNAME:CEST',
    'END:DAYLIGHT',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Copenhagen:${start}`,
    `DTEND;TZID=Europe/Copenhagen:${end}`,
    `SUMMARY:${title}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
