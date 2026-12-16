import { Injectable } from '@nestjs/common';
import { ErrorCode, type UserCreateInput } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { UsersRepository } from '../repositories/users.repository.js';
import { UserLifecycleService } from '../../../common/services/user-lifecycle.service.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  async list(page = 1, limit = 20) {
    const [items, total] = await Promise.all([
      this.users.list({}, page, limit),
      this.users.count({}),
    ]);
    return { items, meta: { page, limit, total } };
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
