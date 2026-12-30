import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.js';
import type { Db } from '../../database/db.js';
import { type GoogleProfile, UsersRepository } from './users.repository.js';
import type { UpdateUser, User } from './users.schemas.js';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async get(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw userNotFound();
    return user;
  }

  async update(userId: string, changes: UpdateUser): Promise<User> {
    const user = await this.users.update(userId, changes);
    if (!user) throw userNotFound();
    return user;
  }

  /** Creates the user on first sign-in, and refreshes email and name after. */
  saveFromGoogle(profile: GoogleProfile, tx: Db): Promise<User> {
    return this.users.upsertByGoogleSub(profile, tx);
  }
}

const userNotFound = () =>
  new DomainError('not_found', 'user_not_found', 'User not found');
