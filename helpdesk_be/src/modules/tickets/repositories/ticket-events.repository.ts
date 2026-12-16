import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { TicketEvent } from '../schemas/ticket-event.schema.js';

@Injectable()
export class TicketEventsRepository extends BaseRepository<TicketEvent> {
  constructor(@InjectModel(TicketEvent.name) model: Model<TicketEvent>) {
    super(model);
  }

  async listForTicket(ticketId: string): Promise<TicketEvent[]> {
    return this.model.find({ ticket: ticketId }).sort({ createdAt: 1 }).lean<TicketEvent[]>().exec();
  }
}
