import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Counter } from '../schemas/counter.schema.js';

@Injectable()
export class CounterRepository {
  constructor(@InjectModel(Counter.name) private readonly model: Model<Counter>) {}

  next(name: string): Promise<Counter> {
    return this.model.findOneAndUpdate(
      { name },
      { $inc: { value: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).lean<Counter>().exec();
  }

  async set(name: string, value: number): Promise<void> {
    await this.model.updateOne({ name }, { $set: { value } }, { upsert: true }).exec();
  }
}
