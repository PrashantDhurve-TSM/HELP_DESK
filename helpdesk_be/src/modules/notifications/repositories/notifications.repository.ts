import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { FilterQuery, Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Notification } from '../schemas/notification.schema.js';

@Injectable()
export class NotificationsRepository extends BaseRepository<Notification> {
  constructor(@InjectModel(Notification.name) model: Model<Notification>) {
    super(model);
  }

  list(filter: FilterQuery<Notification>, page: number, limit: number): Promise<Notification[]> {
    return this.model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<Notification[]>().exec();
  }

  markRead(ids: string[], recipient: string): Promise<unknown> {
    return this.model.updateMany({ _id: { $in: ids }, recipient }, { $set: { isRead: true } }).exec();
  }
}
