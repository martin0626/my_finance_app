import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { User } from '@/entities/user';

export const user: User = {
  id: '01990000-0000-7000-8000-000000000001',
  email: 'maria@example.com',
  displayName: 'Maria Petrova',
  baseCurrency: 'EUR',
  language: 'en',
  theme: 'light',
};

export const apiUrl = (path: string) =>
  `${window.location.origin}/api/v1${path}`;

/** The body of a backend error. */
export const apiError = (status: number, code: string) =>
  HttpResponse.json({ code, message: `Developer text: ${code}` }, { status });

/** The network in tests: a signed-in user. A test overrides what it needs. */
export const server = setupServer(
  http.get(apiUrl('/auth/me'), () => HttpResponse.json(user)),
);
