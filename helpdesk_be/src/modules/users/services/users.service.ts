import { Injectable } from '@nestjs/common';
import { ErrorCode, type UserCreateInput, type UserListQuery } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { UsersRepository } from '../repositories/users.repository.js';
import { UserLifecycleService } from '../../../common/services/user-lifecycle.service.js';
import { escapeRegExp } from '../../../common/utils/text.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  async list(query: UserListQuery) {
    // Search is regex-escaped so it matches literally (same ReDoS rule as tickets).
    const escaped = query.search ? escapeRegExp(query.search) : undefined;
    const filter: Record<string, unknown> = {
      ...(query.role ? { role: query.role } : {}),
      ...(typeof query.isActive === 'boolean' ? { isActive: query.isActive } : {}),
      ...(escaped
        ? {
            $or: [
              { name: { $regex: escaped, $options: 'i' } },
              { email: { $regex: escaped, $options: 'i' } },
              { department: { $regex: escaped, $options: 'i' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.users.list(filter, query.page, query.limit, { name: 1 }),
      this.users.count(filter),
    ]);
    // The lean User class doesn't declare _id; the runtime id is read via unknown.
    return {
      items: items.map((user) => ({ ...user, id: (user as unknown as { _id: { toString(): string } })._id.toString() })),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async create(input: UserCreateInput) {
    if (await this.users.findByEmail(input.email)) {
      throw new AppException(ErrorCode.CONFLICT, 'Email already exists', 409);
    }
    return this.users.create({ ...input, isActive: true });
  }

  async get(id: string) {
    const user = await this.users.findById(id);
    if (!user) {
      throw this.notFound();
    }
    return user;
  }

  async update(id: string, input: Partial<UserCreateInput>) {
    const user = await this.users.updateById(id, { $set: input });
    if (!user) {
      throw this.notFound();
    }
    return user;
  }

  async setActive(id: string, isActive: boolean) {
    const user = await this.users.updateById(id, { $set: { isActive } });
    if (!user) {
      throw this.notFound();
    }
    if (!isActive) {
      await this.lifecycle.deactivate(id);
    }
    return user;
  }

  private notFound(): AppException {
    return new AppException(ErrorCode.NOT_FOUND, 'User not found', 404);
  }
}
