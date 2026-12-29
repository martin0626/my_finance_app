import { applyDecorators, HttpStatus, SerializeOptions } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type { z } from 'zod';

/** Shapes a response with a Zod schema and documents it with the same schema. */
export const ResponseSchema = (
  schema: z.ZodType,
  status: HttpStatus = HttpStatus.OK,
) =>
  applyDecorators(
    SerializeOptions({ schema }),
    ApiResponse({ status, standardSchema: schema }),
  );
