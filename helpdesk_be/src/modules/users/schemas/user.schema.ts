import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Role } from '@helpdesk/shared';
import type { Types } from 'mongoose';

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true, type: String })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, type: String })
  email!: string;

  @Prop({ required: true, enum: Object.values(Role), type: String })
  role!: Role;

  @Prop({ type: String, ref: 'Team' })
  team?: Types.ObjectId;

  @Prop({ trim: true, type: String })
  department?: string;

  @Prop({ trim: true, type: String })
  manager?: string;

  @Prop({ trim: true, type: String })
  office?: string;

  @Prop({ trim: true, type: String })
  phone?: string;

  @Prop({ default: true, type: Boolean })
  isActive!: boolean;

  @Prop({ select: false, type: String })
  refreshTokenHash?: string;

  @Prop({ select: false, type: Date })
  refreshExpiresAt?: Date;

}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ role: 1, isActive: 1 });
