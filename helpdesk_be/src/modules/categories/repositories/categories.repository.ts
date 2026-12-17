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

  // The admin management page also shows parked categories.
  async listAll(): Promise<Category[]> {
    return this.model.find().sort({ name: 1 }).lean<Category[]>().exec();
  }

  // Hard delete is only safe when no ticket references this category.
  async countTickets(categoryId: string): Promise<number> {
    return this.model.db.collection('tickets').countDocuments({ category: categoryId });
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.model.findByIdAndDelete(id).exec();
    return Boolean(result);
  }
}
