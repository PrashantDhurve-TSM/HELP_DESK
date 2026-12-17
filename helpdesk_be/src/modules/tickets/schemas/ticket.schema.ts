import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { PeopleAffectedScope, Priority, SlaState, TicketStatus, WorkCapability } from '@helpdesk/shared';
import type { Types } from 'mongoose';

@Schema({ timestamps: true })
export class Ticket {
  declare _id: Types.ObjectId;
  declare updatedAt: Date;

  @Prop({ required: true, unique: true, type: String })
  number!: string;

  @Prop({ required: true, trim: true, type: String })
  title!: string;

  @Prop({ required: true, trim: true, type: String })
  description!: string;

  @Prop({ required: true, type: String, ref: 'Category' })
  category!: string;

  @Prop({ type: [{ key: String, answer: String }], default: [] })
  answers!: { key: string; answer: string }[];

  @Prop({ required: true, enum: Object.values(PeopleAffectedScope), type: String })
  peopleAffected!: PeopleAffectedScope;

  @Prop({ required: true, enum: Object.values(WorkCapability), type: String })
  canStillWork!: WorkCapability;

  @Prop({ required: true, type: String, ref: 'User' })
  requester!: string;

  @Prop({ required: true, type: String, ref: 'Team' })
  team!: string;

  @Prop({ required: true, type: String })
  office!: string;

  @Prop({ type: String, ref: 'User' })
  approver?: string;

  @Prop({ type: String, ref: 'User' })
  assignee?: string;

  @Prop({ required: true, enum: Object.values(TicketStatus), type: String })
  status!: TicketStatus;

  @Prop({ required: true, enum: Object.values(Priority), type: String })
  priority!: Priority;

  @Prop({ type: Date })
  slaStartAt?: Date;

  @Prop({ type: Date })
  firstReplyDueAt?: Date;

  @Prop({ type: Date })
  solveDueAt?: Date;

  @Prop({ enum: Object.values(SlaState), type: String })
  slaState?: SlaState;

  @Prop({ type: Date })
  pausedAt?: Date;

  @Prop({ default: 0, type: Number })
  pausedTotalMs!: number;

  @Prop({ type: { reason: String, note: String, at: Date } })
  resolution?: { reason: string; note: string; at: Date };

  @Prop({ type: { stars: Number, comment: String } })
  rating?: { stars: number; comment?: string };

  @Prop({ type: String })
  rejectionComment?: string;

  @Prop({ default: 0, type: Number })
  reopenCount!: number;

  @Prop({ default: 0, type: Number })
  version!: number;

  @Prop({ type: String, unique: true, sparse: true })
  idempotencyKey?: string;

  @Prop({ type: String })
  previousAssignee?: string;

  // Q6/W1: when the pre-auto-close warning was sent, so it only fires once.
  @Prop({ type: Date })
  autoCloseWarnAt?: Date;
}

export const TicketSchema = SchemaFactory.createForClass(Ticket);
TicketSchema.index({ requester: 1 });
TicketSchema.index({ team: 1, status: 1 });
TicketSchema.index({ assignee: 1, status: 1 });
TicketSchema.index({ approver: 1, status: 1 });
// C-Q9: the list filters — literal search on number/title and the
// team+priority+createdAt report sort are now index-backed.
TicketSchema.index({ number: 1 });
TicketSchema.index({ title: 1 });
TicketSchema.index({ team: 1, priority: 1, createdAt: -1 });
