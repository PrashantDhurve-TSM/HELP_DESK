import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Settings } from '../schemas/settings.schema.js';

@Injectable()
export class SettingsRepository {
  constructor(@InjectModel(Settings.name) private readonly model: Model<Settings>) {}

  async get(): Promise<Settings | null> {
    return this.model.findOne().sort({ createdAt: 1 }).lean<Settings>().exec();
  }

  async update(update: Partial<Settings>): Promise<Settings> {
    return this.model.findOneAndUpdate({}, { $set: update }, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }).lean<Settings>().exec();
  }
}
