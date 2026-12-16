import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Category {
  @Prop({ required: true, unique: true, trim: true, type: String })
  name!: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true, type: String })
  slug!: string;

  @Prop({ trim: true, type: String })
  description?: string;

  @Prop({ required: true, type: String, ref: 'Team' })
  defaultTeam!: string;

  @Prop({
    type: [{ key: String, label: String, required: Boolean }],
    default: [],
  })
  extraQuestions!: { key: string; label: string; required: boolean }[];

  @Prop({ default: true, type: Boolean })
  isActive!: boolean;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
