import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { FilterQuery, Model, UpdateQuery } from 'mongoose';
import type { TicketStatus } from '@helpdesk/shared';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Ticket } from '../schemas/ticket.schema.js';

@Injectable()
export class TicketsRepository extends BaseRepository<Ticket> {
  constructor(@InjectModel(Ticket.name) model: Model<Ticket>) {
    super(model);
  }

  async findByNumber(number: string): Promise<Ticket | null> {
    return this.model.findOne({ number }).lean<Ticket>().exec();
  }

  async findScoped(filter: FilterQuery<Ticket>): Promise<Ticket | null> {
    return this.model.findOne(filter).lean<Ticket>().exec();
  }

  async findByStatus(statuses: TicketStatus[]): Promise<Ticket[]> {
    return this.model.find({ status: { $in: statuses } }).lean<Ticket[]>().exec();
  }

  async releaseAssignee(assigneeId: string): Promise<Ticket[]> {
    const tickets = await this.model.find({
      assignee: assigneeId,
      status: { $in: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_REQUESTER', 'ON_HOLD'] },
    }).lean<Ticket[]>().exec();
    await this.model.updateMany(
      { _id: { $in: tickets.map((ticket) => ticket._id) } },
      { $unset: { assignee: 1 }, $inc: { version: 1 } },
    ).exec();
    return tickets;
  }

  async updateWithVersion(
    id: string,
    version: number,
    update: UpdateQuery<Ticket>,
  ): Promise<Ticket | null> {
    return this.model.findOneAndUpdate(
      { _id: id, version },
      { ...update, $inc: { version: 1 } },
      { new: true, runValidators: true },
    ).lean<Ticket>().exec();
  }
}
