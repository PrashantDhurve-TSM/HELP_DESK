import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { NotificationType } from '@helpdesk/shared';

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, type: String, ref: 'User' })
  recipient!: string;

  @Prop({ required: true, enum: Object.values(NotificationType), type: String })
  type!: NotificationType;

  @Prop({ required: true, type: String, ref: 'Ticket' })
  ticket!: string;

  @Prop({ required: true, type: String })
  message!: string;

  @Prop({ default: false, type: Boolean })
  isRead!: boolean;

  @Prop({
    type: [{ channel: String, status: String, attempts: Number, error: String }],
    default: [],
  })
  channelStatus!: { channel: string; status: string; attempts: number; error?: string }[];
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
