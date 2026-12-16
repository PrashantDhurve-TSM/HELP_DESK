import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Team {
  @Prop({ required: true, unique: true, trim: true, type: String })
  name!: string;

  @Prop({ type: String, ref: 'User' })
  lead?: string;

  @Prop({ type: String, ref: 'User' })
  defaultAssignee?: string;

  @Prop({ type: [{ type: String, ref: 'User' }], default: [] })
  members!: string[];

  @Prop({ default: true, type: Boolean })
  isActive!: boolean;
}

export const TeamSchema = SchemaFactory.createForClass(Team);
