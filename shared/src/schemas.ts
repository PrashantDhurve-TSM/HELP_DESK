import { z } from 'zod';
import { PeopleAffectedScope, Priority, ResolutionReason, Role, TicketStatus, WorkCapability } from './enums.js';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const ticketListQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(200).optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  category: objectIdSchema.optional(),
  sort: z.enum(['createdAt', '-createdAt', 'updatedAt', '-updatedAt']).default('-createdAt'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
});

export const emptySchema = z.object({}).optional();

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  role: z.nativeEnum(Role),
  teamId: objectIdSchema.optional(),
  department: z.string().trim().max(100).optional(),
  manager: z.string().trim().max(100).optional(),
  office: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
});

// List filters for the admin users table; search matches name/email/department
// literally (escaped server-side, see tickets list for the ReDoS rule).
export const userListQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  role: z.nativeEnum(Role).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const userUpdateSchema = userCreateSchema.partial().omit({ email: true });
export const activeStatusSchema = z.object({ isActive: z.boolean() });

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  leadId: objectIdSchema.optional(),
  defaultAssigneeId: objectIdSchema.optional(),
  memberIds: z.array(objectIdSchema).default([]),
  // Q8: optional per-team Teams channel webhook.
  webhookUrl: z.string().url().max(500).optional(),
});

export const teamUpdateSchema = teamCreateSchema.partial().extend({
  // Teams can be parked (deactivated) without deleting them; existing
  // tickets keep routing to the team until it is re-activated.
  isActive: z.boolean().optional(),
});
export const teamMemberSchema = z.object({ userId: objectIdSchema });

export const categoryQuestionSchema = z.object({
  key: z.string().trim().min(1).max(100),
  label: z.string().trim().min(1).max(200),
  required: z.boolean(),
});

// Create mirrors update except the required fields are no longer optional;
// the slug is derived server-side from the name so clients cannot set it.
export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
  defaultTeam: objectIdSchema,
  extraQuestions: z.array(categoryQuestionSchema).default([]),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  // The Mongoose field is `defaultTeam` (not `defaultTeamId`); a mismatched
  // key would be stored as dead data and the routing would keep using the old team.
  defaultTeam: objectIdSchema.optional(),
  extraQuestions: z.array(categoryQuestionSchema).optional(),
  isActive: z.boolean().optional(),
});

export const slaRuleSchema = z.object({
  priority: z.nativeEnum(Priority),
  firstReplyMinutes: z.number().int().positive(),
  solveMinutes: z.number().int().positive(),
});

export const settingsSlaSchema = z.object({
  slaRules: z.array(slaRuleSchema).min(4).max(4),
  dueSoonPercent: z.number().int().min(1).max(99),
  // Q6/W1: warn N days before the 7-day waiting auto-close (default day 5).
  autoCloseWarnDays: z.number().int().min(1).max(6).default(5),
});

export const officeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  timeZone: z.string().trim().min(1),
  workingDays: z.array(z.number().int().min(0).max(6)).min(1),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  holidays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
});

export const holidaySchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export const ticketCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(5000),
  categoryId: objectIdSchema,
  answers: z.array(z.object({ key: z.string().min(1), answer: z.string().max(2000) })),
  peopleAffected: z.nativeEnum(PeopleAffectedScope),
  canStillWork: z.nativeEnum(WorkCapability),
});

export const ticketUpdateSchema = z.object({
  priority: z.nativeEnum(Priority).optional(),
  categoryId: objectIdSchema.optional(),
  reason: z.string().trim().min(3).max(500).optional(),
}).refine((value) => value.priority !== undefined || value.categoryId !== undefined, {
  message: 'At least one ticket field is required',
});

export const rejectionSchema = z.object({ comment: z.string().trim().min(3).max(2000) });
// Q2/S1: approval can directly appoint a same-team agent, so the ticket never
// sits unassigned after the SLA clock starts.
export const approvalSchema = z.object({
  comment: z.string().trim().max(2000).optional(),
  agentId: objectIdSchema.optional(),
});
export const assignmentSchema = z.object({ agentId: objectIdSchema });
export const reasonSchema = z.object({ reason: z.string().trim().min(3).max(500) });
export const resolutionSchema = z.object({
  reason: z.nativeEnum(ResolutionReason),
  note: z.string().trim().min(3).max(5000),
});
export const ratingSchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});
export const commentSchema = z.object({
  text: z.string().trim().min(1).max(5000),
  attachmentIds: z.array(objectIdSchema).max(10).default([]),
});

export const publicReplySchema = z.object({
  text: z.string().trim().min(1).max(5000),
  attachmentIds: z.array(objectIdSchema).max(10).default([]),
});

export const holdSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});
export const overrideSchema = z.object({
  status: z.nativeEnum(TicketStatus),
  reason: z.string().trim().min(3).max(500),
});
export const notificationReadSchema = z.object({ ids: z.array(objectIdSchema).min(1) });
export const notificationQuerySchema = paginationSchema.extend({ unreadOnly: z.coerce.boolean().optional() });

export const authUserSchema = z.object({
  id: objectIdSchema,
  name: z.string(),
  email: z.string().email(),
  role: z.nativeEnum(Role),
  teamId: objectIdSchema.optional(),
  teamName: z.string().optional(),
  department: z.string().optional(),
  manager: z.string().optional(),
  office: z.string().optional(),
  phone: z.string().optional(),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;
export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type TeamCreateInput = z.infer<typeof teamCreateSchema>;
export type TeamUpdateInput = z.infer<typeof teamUpdateSchema>;
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type TicketCreateInput = z.infer<typeof ticketCreateSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
