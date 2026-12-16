import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { HydratedDocument, Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { User } from '../schemas/user.schema.js';

@Injectable()
export class UsersRepository extends BaseRepository<User> {
  constructor(@InjectModel(User.name) model: Model<User>) {
    super(model);
  }

  async findByEmail(email: string): Promise<HydratedDocument<User> | null> {
    return this.model
      .findOne({ email: email.toLowerCase() })
      .select('+refreshTokenHash +refreshExpiresAt')
      .exec();
  }

  async findAuthUserById(id: string): Promise<HydratedDocument<User> | null> {
    return this.model
      .findById(id)
      .select('+refreshTokenHash +refreshExpiresAt')
      .exec();
  }

  async upsertSeedUser(
    email: string,
    data: Partial<User>,
  ): Promise<HydratedDocument<User>> {
    const user = await this.model.findOneAndUpdate(
      { email: email.toLowerCase() },
      { $set: data },
      { new: true, upsert: true, runValidators: true },
    );
    return user;
  }

  async listTeamMembers(teamId: string): Promise<HydratedDocument<User>[]> {
    return this.model.find({ team: teamId, isActive: true }).sort({ name: 1 }).lean<HydratedDocument<User>[]>().exec();
  }
}
