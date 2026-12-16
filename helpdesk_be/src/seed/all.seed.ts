import { NestFactory } from '@nestjs/core';
import {
  EventType,
  PeopleAffectedScope,
  Priority,
  ResolutionReason,
  Role,
  TicketStatus,
  WorkCapability,
} from '@helpdesk/shared';
import { AppModule } from '../app.module.js';
import { CategoriesRepository } from '../modules/categories/repositories/categories.repository.js';
import { SettingsService } from '../modules/settings/services/settings.service.js';
import { TeamsRepository } from '../modules/teams/repositories/teams.repository.js';
import { UsersRepository } from '../modules/users/repositories/users.repository.js';
import { TicketEventsRepository } from '../modules/tickets/repositories/ticket-events.repository.js';
import { CounterRepository } from '../modules/tickets/repositories/counter.repository.js';
import { TicketsRepository } from '../modules/tickets/repositories/tickets.repository.js';

const users = [
  { name: 'Emma Employee', email: 'employee@helpdesk.test', role: Role.EMPLOYEE },
  { name: 'Alex Agent', email: 'agent@helpdesk.test', role: Role.AGENT },
  { name: 'Taylor Lead', email: 'lead@helpdesk.test', role: Role.TEAM_LEAD },
  { name: 'Sam Admin', email: 'admin@helpdesk.test', role: Role.ADMIN },
  { name: 'Helpdesk System', email: 'system@helpdesk.test', role: Role.SYSTEM },
] as const;

const categories = [
  {
    name: 'Hardware',
    slug: 'hardware',
    description: 'Laptops, monitors and peripherals',
    extraQuestions: [
      { key: 'device', label: 'Which device?', required: true },
      { key: 'assetTag', label: 'Asset tag', required: false },
    ],
  },
  { name: 'Software', slug: 'software', description: 'Applications and licenses', extraQuestions: [] },
  { name: 'Network', slug: 'network', description: 'Connectivity and VPN', extraQuestions: [] },
  { name: 'Account Access', slug: 'account-access', description: 'Login and permissions', extraQuestions: [] },
  { name: 'Email', slug: 'email', description: 'Mailbox and calendar', extraQuestions: [] },
  { name: 'Printing', slug: 'printing', description: 'Printers and scanning', extraQuestions: [] },
  { name: 'Security', slug: 'security', description: 'Security incidents and risks', extraQuestions: [] },
  { name: 'Facilities', slug: 'facilities', description: 'Office and workspace support', extraQuestions: [] },
] as const;

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const usersRepository = app.get(UsersRepository);
  const teamsRepository = app.get(TeamsRepository);
  const categoriesRepository = app.get(CategoriesRepository);
  const settings = app.get(SettingsService);
  const ticketsRepository = app.get(TicketsRepository);
  const eventsRepository = app.get(TicketEventsRepository);
  const counters = app.get(CounterRepository);

  const seededUsers = await Promise.all(
    users.map((user) =>
      usersRepository.upsertSeedUser(user.email, {
        ...user,
        department: 'IT',
        manager: 'Taylor Lead',
        office: 'Head Office',
        isActive: true,
      }),
    ),
  );
  const [employee, agent, lead, , system] = seededUsers;

  let team = await teamsRepository.findOne({ name: 'IT Support' });
  if (!team) {
    team = await teamsRepository.create({
      name: 'IT Support',
      lead: lead._id.toString(),
      defaultAssignee: agent._id.toString(),
      members: [agent._id.toString(), lead._id.toString()],
      isActive: true,
    });
  }
  await Promise.all([
    usersRepository.updateById(employee._id.toString(), { $set: { team: team._id.toString() } }),
    usersRepository.updateById(agent._id.toString(), { $set: { team: team._id.toString() } }),
    usersRepository.updateById(lead._id.toString(), { $set: { team: team._id.toString() } }),
  ]);

  const categoryItems = await Promise.all(
    categories.map(async ({ name, slug, description, extraQuestions }) => {
      const existing = await categoriesRepository.findOne({ slug });
      const category = existing ?? await categoriesRepository.create({
        name,
        slug,
        description,
        defaultTeam: team._id.toString(),
        extraQuestions: [...extraQuestions],
        isActive: true,
      });
      if (existing) {
        await categoriesRepository.updateById(existing._id.toString(), {
          $set: { description, extraQuestions: [...extraQuestions] },
        });
      }
      return category;
    }),
  );

  await settings.updateSla({
    slaRules: [
      { priority: Priority.LOW, firstReplyMinutes: 1440, solveMinutes: 7200 },
      { priority: Priority.MEDIUM, firstReplyMinutes: 480, solveMinutes: 1440 },
      { priority: Priority.HIGH, firstReplyMinutes: 120, solveMinutes: 480 },
      { priority: Priority.URGENT, firstReplyMinutes: 30, solveMinutes: 240 },
    ],
    dueSoonPercent: 25,
  });
  await settings.updateOffices([
    {
      name: 'Head Office',
      timeZone: 'Asia/Kolkata',
      workingDays: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '18:00',
      holidays: [],
    },
  ]);

  const statuses = Object.values(TicketStatus);
  const now = new Date();
  await Promise.all(statuses.map(async (status, index) => {
    const number = `HD-${index + 1}`;
    if (await ticketsRepository.findByNumber(number)) {
      return;
    }
    const resolved = status === TicketStatus.RESOLVED || status === TicketStatus.CLOSED;
    const ticket = await ticketsRepository.create({
      number,
      title: `${status.toLowerCase().replaceAll('_', ' ')} sample ticket`,
      description: `Seed ticket demonstrating the ${status} workflow state.`,
      category: categoryItems[index % categoryItems.length]._id.toString(),
      answers: [],
      peopleAffected: PeopleAffectedScope.ONLY_ME,
      canStillWork: WorkCapability.YES,
      requester: employee._id.toString(),
      team: team._id.toString(),
      approver: lead._id.toString(),
      assignee: status === TicketStatus.OPEN ? undefined : agent._id.toString(),
      status,
      priority: Priority.MEDIUM,
      slaStartAt: now,
      firstReplyDueAt: new Date(now.getTime() + 8 * 60 * 60 * 1000),
      solveDueAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      resolution: resolved
        ? { reason: ResolutionReason.FIXED, note: 'Seed resolution', at: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        : undefined,
      rating: status === TicketStatus.CLOSED ? { stars: 5, comment: 'Seed rating' } : undefined,
      rejectionComment: status === TicketStatus.REJECTED ? 'Seed rejection reason' : undefined,
      previousAssignee: resolved ? agent._id.toString() : undefined,
      version: 0,
    });
    await eventsRepository.create({
      ticket: ticket._id.toString(),
      actor: status === TicketStatus.CLOSED ? system._id.toString() : employee._id.toString(),
      type: EventType.CREATED,
      from: TicketStatus.NEW,
      to: status,
      meta: { seeded: true },
      isStaffOnly: false,
    });
  }));
  await counters.set('ticket', statuses.length);

  await app.close();
}

void seed();
