import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Settings {
  @Prop({ type: [{ priority: String, firstReplyMinutes: Number, solveMinutes: Number }], required: true })
  slaRules!: { priority: string; firstReplyMinutes: number; solveMinutes: number }[];

  @Prop({ required: true, type: Number })
  dueSoonPercent!: number;

  // Q6/W1: how many days before the 7-day auto-close to warn the requester.
  @Prop({ type: Number, default: 5, min: 1, max: 6 })
  autoCloseWarnDays!: number;

  @Prop({
    type: [
      {
        name: String,
        timeZone: String,
        workingDays: [Number],
        startTime: String,
        endTime: String,
        holidays: [String],
      },
    ],
    default: [],
  })
  offices!: {
    name: string;
    timeZone: string;
    workingDays: number[];
    startTime: string;
    endTime: string;
    holidays: string[];
  }[];
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
