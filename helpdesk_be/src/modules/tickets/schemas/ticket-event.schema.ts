import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { EventType } from '@helpdesk/shared';

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class TicketEvent {
  @Prop({ required: true, type: String, ref: 'Ticket' })
  ticket!: string;

  @Prop({ required: true, type: String, ref: 'User' })
  actor!: string;

  @Prop({ required: true, enum: Object.values(EventType), type: String })
  type!: EventType;

  @Prop({ type: String })
  from?: string;

  @Prop({ type: String })
  to?: string;

  @Prop({ type: Object, default: {} })
  meta!: Record<string, unknown>;

  @Prop({ default: false, type: Boolean })
  isStaffOnly!: boolean;
}

export const TicketEventSchema = SchemaFactory.createForClass(TicketEvent);
TicketEventSchema.index({ ticket: 1, createdAt: 1 });
