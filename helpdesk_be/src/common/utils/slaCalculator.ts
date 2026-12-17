import { SlaState } from '@helpdesk/shared';

export interface OfficeHours {
  timeZone: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  holidays: string[];
}

export interface SlaRule {
  firstReplyMinutes: number;
  solveMinutes: number;
}

export function addWorkingMinutes(start: Date, minutes: number, office: OfficeHours): Date {
  const cursor = new Date(start);
  let remaining = minutes;

  while (remaining > 0) {
    const parts = getLocalParts(cursor, office.timeZone);
    const dayKey = parts.date;
    const currentMinutes = parts.hour * 60 + parts.minute;
    const startMinutes = parseTime(office.startTime);
    const endMinutes = parseTime(office.endTime);
    const isWorkingDay =
      office.workingDays.includes(parts.weekday) && !office.holidays.includes(dayKey);

    if (!isWorkingDay || currentMinutes >= endMinutes) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }

    const effectiveStart = Math.max(currentMinutes, startMinutes);
    const available = endMinutes - effectiveStart;
    if (available <= 0) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }

    const consumed = Math.min(available, remaining);
    cursor.setUTCMinutes(cursor.getUTCMinutes() + consumed);
    remaining -= consumed;
  }
  return cursor;
}

export function calculateSlaState(dueAt: Date, now = new Date(), dueSoonPercent = 25): SlaState {
  if (now >= dueAt) {
    return SlaState.LATE;
  }
  const dueSoonMs = 24 * 60 * 60 * 1000 * (dueSoonPercent / 100);
  return dueAt.getTime() - now.getTime() <= dueSoonMs ? SlaState.DUE_SOON : SlaState.ON_TRACK;
}

// C-Q1: pause/resume SLA math, shared by the agent-resume and employee-answer
// paths so the due-date shift logic lives in exactly one place.
export function pauseResumeUpdate(
  ticket: {
    pausedAt?: Date;
    pausedTotalMs: number;
    firstReplyDueAt?: Date;
    solveDueAt?: Date;
  },
  now = new Date(),
): {
  pauseMs: number;
  updates: {
    pausedAt: undefined;
    pausedTotalMs: number;
    firstReplyDueAt?: Date;
    solveDueAt?: Date;
  };
} {
  const pauseMs = ticket.pausedAt ? now.getTime() - ticket.pausedAt.getTime() : 0;
  const shift = (value?: Date): Date | undefined => (value ? new Date(value.getTime() + pauseMs) : undefined);
  return {
    pauseMs,
    updates: {
      pausedAt: undefined,
      pausedTotalMs: ticket.pausedTotalMs + pauseMs,
      firstReplyDueAt: shift(ticket.firstReplyDueAt),
      solveDueAt: shift(ticket.solveDueAt),
    },
  };
}

function parseTime(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function getLocalParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const values = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    weekday: weekdays.indexOf(values.weekday),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}
