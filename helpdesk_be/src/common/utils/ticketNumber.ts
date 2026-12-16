import type { Model } from 'mongoose';

interface CounterDocument {
  name: string;
  value: number;
}

export async function nextTicketNumber(model: Model<CounterDocument>): Promise<string> {
  const counter = await model.findOneAndUpdate(
    { name: 'ticket' },
    { $inc: { value: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return `HD-${counter.value}`;
}
