import { Injectable } from '@nestjs/common';
import type { Db } from '../../database/db.js';
import { PrismaService } from '../../database/prisma.service.js';

export interface Session {
  id: string;
  userId: string;
}

@Injectable()
export class SessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    session: { tokenHash: string; expiresAt: Date },
    db: Db,
  ): Promise<void> {
    await db.session.create({ data: { userId, ...session } });
  }

  /** The one lookup without a userId: it is how we learn who the user is. */
  findActive(tokenHash: string, now: Date): Promise<Session | null> {
    return this.prisma.session.findUnique({
      where: { tokenHash, expiresAt: { gt: now } },
      select: { id: true, userId: true },
    });
  }

  async delete(userId: string, sessionId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id: sessionId, userId } });
  }

  async deleteExpired(userId: string, now: Date, db: Db): Promise<void> {
    await db.session.deleteMany({
      where: { userId, expiresAt: { lte: now } },
    });
  }
}
