import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Attachment } from '../schemas/attachment.schema.js';

@Injectable()
export class AttachmentsRepository extends BaseRepository<Attachment> {
  constructor(@InjectModel(Attachment.name) model: Model<Attachment>) {
    super(model);
  }

  async listForTicket(ticketId: string): Promise<Attachment[]> {
    return this.model.find({ ticket: ticketId }).sort({ createdAt: -1 }).lean<Attachment[]>().exec();
  }
}
