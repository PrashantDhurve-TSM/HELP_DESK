import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BaseRepository } from '../../../common/base/BaseRepository.js';
import { Category } from '../schemas/category.schema.js';

@Injectable()
export class CategoriesRepository extends BaseRepository<Category> {
  constructor(@InjectModel(Category.name) model: Model<Category>) {
    super(model);
  }

  async listActive(): Promise<Category[]> {
    return this.model.find({ isActive: true }).sort({ name: 1 }).lean<Category[]>().exec();
  }
}
