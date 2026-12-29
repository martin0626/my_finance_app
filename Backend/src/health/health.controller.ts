import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { ResponseSchema } from '../common/response-schema.decorator.js';

const healthSchema = z.object({ status: z.literal('ok') });

/** Liveness only: says the process is up and never touches the database. */
@Controller('health')
@SkipThrottle()
export class HealthController {
  @Get()
  @ResponseSchema(healthSchema)
  check(): z.infer<typeof healthSchema> {
    return { status: 'ok' };
  }
}
