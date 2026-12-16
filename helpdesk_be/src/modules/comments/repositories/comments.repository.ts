import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { FilterQuery, Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Comment } from '../schemas/comment.schema.js';

@Injectable()
export class CommentsRepository extends BaseRepository<Comment> {
  constructor(@InjectModel(Comment.name) model: Model<Comment>) {
    super(model);
  }

  async list(filter: FilterQuery<Comment>): Promise<Comment[]> {
    return this.model.find(filter).sort({ createdAt: 1 }).lean<Comment[]>().exec();
  }
}
