import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public } from '../modules/auth/public.decorator.js';
import { ResponseSchema } from '../common/response-schema.decorator.js';

const healthSchema = z.object({ status: z.literal('ok') });

/** Liveness only: says the process is up and never touches the database. */
@Controller('health')
@SkipThrottle()
@Public()
export class HealthController {
  @Get()
  @ResponseSchema(healthSchema)
  check(): z.infer<typeof healthSchema> {
    return { status: 'ok' };
  }
}
