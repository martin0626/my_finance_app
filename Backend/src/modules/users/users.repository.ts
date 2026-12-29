import { Injectable } from '@nestjs/common';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { User } from './users.schemas.js';

export interface GoogleProfile {
  googleSub: string;
  email: string;
  displayName: string;
}

const userFields = {
  id: true,
  email: true,
  displayName: true,
  baseCurrency: true,
} as const;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: userFields,
    });
  }

  upsertByGoogleSub(profile: GoogleProfile, db: Db): Promise<User> {
    const { googleSub, email, displayName } = profile;
    return db.user.upsert({
      where: { googleSub },
      create: { googleSub, email, displayName },
      update: { email, displayName },
      select: userFields,
    });
  }
}
