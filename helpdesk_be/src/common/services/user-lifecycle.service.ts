import { Injectable } from '@nestjs/common';

type DeactivationListener = (userId: string) => Promise<void>;

@Injectable()
export class UserLifecycleService {
  private readonly listeners: DeactivationListener[] = [];

  onDeactivated(listener: DeactivationListener): void {
    this.listeners.push(listener);
  }

  async deactivate(userId: string): Promise<void> {
    await Promise.all(this.listeners.map((listener) => listener(userId)));
  }
}
