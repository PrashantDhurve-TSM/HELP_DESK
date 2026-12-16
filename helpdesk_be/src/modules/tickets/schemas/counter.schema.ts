import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: false })
export class Counter {
  @Prop({ required: true, unique: true, type: String })
  name!: string;

  @Prop({ required: true, default: 0, type: Number })
  value!: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);
