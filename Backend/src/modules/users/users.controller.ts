import { Body, Controller, Patch } from '@nestjs/common';
import { ResponseSchema } from '../../common/response-schema.decorator.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import type { Session } from '../auth/sessions.repository.js';
import {
  type UpdateUser,
  updateUserSchema,
  type User,
  userSchema,
} from './users.schemas.js';
import { UsersService } from './users.service.js';

/** Reading the profile is `GET /auth/me`. */
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch('me')
  @ResponseSchema(userSchema)
  update(
    @CurrentSession() { userId }: Session,
    @Body({ schema: updateUserSchema }) body: UpdateUser,
  ): Promise<User> {
    return this.users.update(userId, body);
  }
}
