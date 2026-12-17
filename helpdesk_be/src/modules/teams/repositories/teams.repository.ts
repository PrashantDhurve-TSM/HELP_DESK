import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Team } from '../schemas/team.schema.js';

@Injectable()
export class TeamsRepository extends BaseRepository<Team> {
  constructor(@InjectModel(Team.name) model: Model<Team>) {
    super(model);
  }

  async listActive(): Promise<Team[]> {
    return this.model.find({ isActive: true }).sort({ name: 1 }).lean<Team[]>().exec();
  }

  // The management page also shows parked teams so they can be re-activated.
  async listAll(): Promise<Team[]> {
    return this.model.find().sort({ name: 1 }).lean<Team[]>().exec();
  }

  // Hard delete is only safe when no ticket routes to this team yet.
  async countTickets(teamId: string): Promise<number> {
    return this.model.db.collection('tickets').countDocuments({ team: teamId });
  }

  async remove(teamId: string): Promise<boolean> {
    const result = await this.model.findByIdAndDelete(teamId).exec();
    return Boolean(result);
  }
}
