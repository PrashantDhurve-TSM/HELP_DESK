import { Injectable } from '@nestjs/common';
import { ErrorCode, Priority } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { SettingsRepository } from '../repositories/settings.repository.js';

interface SlaRule {
  priority: Priority;
  firstReplyMinutes: number;
  solveMinutes: number;
}

interface Office {
  name: string;
  timeZone: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  holidays: string[];
}

interface SettingsView {
  slaRules: SlaRule[];
  dueSoonPercent: number;
  autoCloseWarnDays: number;
  offices: Office[];
}

const defaults: SettingsView = {
  // Guide §6.4: first reply / solve deadlines per priority, in working minutes.
  slaRules: [
    { priority: Priority.LOW, firstReplyMinutes: 1440, solveMinutes: 7200 },
    { priority: Priority.MEDIUM, firstReplyMinutes: 480, solveMinutes: 4320 },
    { priority: Priority.HIGH, firstReplyMinutes: 120, solveMinutes: 480 },
    { priority: Priority.URGENT, firstReplyMinutes: 30, solveMinutes: 240 },
  ],
  dueSoonPercent: 25,
  // Q6: warn two days before the 7-day waiting auto-close.
  autoCloseWarnDays: 5,
  offices: [],
};

@Injectable()
export class SettingsService {
  constructor(private readonly settings: SettingsRepository) {}

  async get() {
    return (await this.settings.get()) ?? defaults;
  }

  updateSla(input: { slaRules: typeof defaults.slaRules; dueSoonPercent: number; autoCloseWarnDays?: number }) {
    return this.settings.update(input);
  }

  async updateOffices(offices: Office[]) {
    return this.settings.update({ offices });
  }

  async addHoliday(name: string, date: string) {
    const settings = await this.get();
    const office = settings.offices.find((item) => item.name === name);
    if (!office) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Office not found', 404);
    }
    office.holidays = [...new Set([...office.holidays, date])];
    return this.settings.update({ offices: settings.offices });
  }

  async removeHoliday(name: string, date: string) {
    const settings = await this.get();
    const office = settings.offices.find((item) => item.name === name);
    if (!office) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Office not found', 404);
    }
    office.holidays = office.holidays.filter((item) => item !== date);
    return this.settings.update({ offices: settings.offices });
  }

  // T6: removing an office never rewrites tickets that already recorded it —
  // they keep the office string for the SLA math they already started with.
  async removeOffice(name: string) {
    const settings = await this.get();
    if (!settings.offices.some((item) => item.name === name)) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Office not found', 404);
    }
    const offices = settings.offices.filter((item) => item.name !== name);
    return this.settings.update({ offices });
  }
}
