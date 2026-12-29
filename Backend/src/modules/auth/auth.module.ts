import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import {
  GoogleOidcClient,
  googleProvider,
  OIDC_PROVIDER,
} from './google-oidc.client.js';
import { SessionsRepository } from './sessions.repository.js';

@Module({
  imports: [UsersModule, CategoriesModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionsRepository,
    GoogleOidcClient,
    { provide: OIDC_PROVIDER, useValue: googleProvider },
  ],
  exports: [AuthService],
})
export class AuthModule {}
