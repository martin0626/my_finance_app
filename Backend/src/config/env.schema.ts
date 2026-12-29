import { z } from 'zod';

const isHttps = (url: string) => new URL(url).protocol === 'https:';

// abort: later checks parse the URL, so they must not run on an invalid one.
const httpUrl = z.url({ protocol: /^https?$/, abort: true });

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    // Compared with the browser's Origin header, so it must be a bare origin.
    FRONTEND_URL: httpUrl
      .refine((url) => {
        const { pathname, search, hash } = new URL(url);
        return pathname === '/' && !search && !hash;
      }, 'Must be an origin without a path, such as http://localhost:5173')
      .transform((url) => new URL(url).origin),
    GOOGLE_CLIENT_ID: z.string().trim().min(1),
    GOOGLE_CLIENT_SECRET: z.string().trim().min(1),
    GOOGLE_REDIRECT_URI: httpUrl,
    ALLOWED_EMAILS: z
      .string()
      .transform((value) =>
        value
          .split(',')
          .map((email) => email.trim().toLowerCase())
          .filter((email) => email !== ''),
      )
      .pipe(z.array(z.email()).min(1)),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    // Session cookies are Secure in production, so plain HTTP can't work.
    for (const key of ['FRONTEND_URL', 'GOOGLE_REDIRECT_URI'] as const) {
      if (!isHttps(env[key])) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'Must use https in production',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;
