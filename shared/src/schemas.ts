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

export const userUpdateSchema = userCreateSchema.partial().omit({ email: true });
export const activeStatusSchema = z.object({ isActive: z.boolean() });

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  leadId: objectIdSchema.optional(),
  defaultAssigneeId: objectIdSchema.optional(),
  memberIds: z.array(objectIdSchema).default([]),
});

export const teamUpdateSchema = teamCreateSchema.partial();
export const teamMemberSchema = z.object({ userId: objectIdSchema });

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  defaultTeamId: objectIdSchema.optional(),
  extraQuestions: z
    .array(z.object({ key: z.string().trim().min(1), label: z.string().trim().min(1), required: z.boolean() }))
    .optional(),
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
export const approvalSchema = z.object({ comment: z.string().trim().max(2000).optional() });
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
export type TeamCreateInput = z.infer<typeof teamCreateSchema>;
export type TicketCreateInput = z.infer<typeof ticketCreateSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
