import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { CommentType } from '@helpdesk/shared';

@Schema({ timestamps: true })
export class Comment {
  @Prop({ required: true, type: String, ref: 'Ticket' })
  ticket!: string;

  @Prop({ required: true, type: String, ref: 'User' })
  author!: string;

  @Prop({ required: true, enum: Object.values(CommentType), type: String })
  type!: CommentType;

  @Prop({ required: true, trim: true, type: String })
  text!: string;

  @Prop({ type: [{ type: String, ref: 'Attachment' }], default: [] })
  attachments!: string[];
}

export const CommentSchema = SchemaFactory.createForClass(Comment);
CommentSchema.index({ ticket: 1, createdAt: 1 });
