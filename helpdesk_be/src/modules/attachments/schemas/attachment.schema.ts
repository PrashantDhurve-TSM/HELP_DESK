import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Attachment {
  @Prop({ required: true, type: String, ref: 'Ticket' })
  ticket!: string;

  @Prop({ required: true, type: String, ref: 'User' })
  uploadedBy!: string;

  @Prop({ required: true, type: String })
  fileName!: string;

  @Prop({ required: true, type: Number })
  size!: number;

  @Prop({ required: true, type: String })
  mimeType!: string;

  @Prop({ required: true, type: String })
  storageKey!: string;
}

export const AttachmentSchema = SchemaFactory.createForClass(Attachment);
