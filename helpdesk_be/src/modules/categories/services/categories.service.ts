import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { CategoriesRepository } from '../repositories/categories.repository.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  list() {
    return this.categories.listActive();
  }

  async update(id: string, input: Record<string, unknown>) {
    const category = await this.categories.updateById(id, { $set: input });
    if (!category) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Category not found', 404);
    }
    return category;
  }
}
