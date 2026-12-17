import { Injectable } from '@nestjs/common';
import { ErrorCode, type CategoryCreateInput, type CategoryUpdateInput } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { CategoriesRepository } from '../repositories/categories.repository.js';

// Slug is derived, not trusted from the client.
function toSlug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  list() {
    return this.categories.listActive();
  }

  // The admin management page also shows parked categories so they can be
  // re-activated or deleted.
  listAll() {
    return this.categories.listAll();
  }

  async create(input: CategoryCreateInput) {
    const slug = toSlug(input.name);
    const existing = await this.categories.findOne({ slug });
    if (existing) {
      throw new AppException(ErrorCode.CONFLICT, 'A category with this name already exists', 409);
    }
    return this.categories.create({
      name: input.name,
      slug,
      description: input.description,
      defaultTeam: input.defaultTeam,
      extraQuestions: input.extraQuestions ?? [],
    });
  }

  async update(id: string, input: CategoryUpdateInput) {
    const updates: Record<string, unknown> = {
      ...(input.name ? { name: input.name } : {}),
      // The Mongoose field is `defaultTeam`; the old `defaultTeamId` key in
      // the schema silently no-op'd the team routing change.
      ...(input.defaultTeam ? { defaultTeam: input.defaultTeam } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.extraQuestions ? { extraQuestions: input.extraQuestions } : {}),
      ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
    };
    const category = await this.categories.updateById(id, { $set: updates });
    if (!category) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Category not found', 404);
    }
    return category;
  }

  // A category that tickets reference can only be parked, never deleted, so
  // the history behind those tickets keeps its routing.
  async remove(id: string) {
    const inUse = await this.categories.countTickets(id);
    if (inUse > 0) {
      throw new AppException(ErrorCode.CONFLICT, 'Category has tickets; deactivate it instead', 409);
    }
    if (!(await this.categories.remove(id))) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Category not found', 404);
    }
  }
}
