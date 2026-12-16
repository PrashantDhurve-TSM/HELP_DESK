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
}
