import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { openApp } from './flows/openApp';
import { apiError, apiUrl, server, user } from '../../test/server';

const heading = (name: string) =>
  screen.findByRole('heading', { level: 1, name });

// There is no CSS in these tests, so the sidebar and the tab bar both show.
const sidebar = () => {
  const [first] = screen.getAllByRole('navigation');
  if (!first) throw new Error('No navigation');
  return within(first);
};

const failMe = (status: number, code: string) =>
  server.use(http.get(apiUrl('/auth/me'), () => apiError(status, code)));

/** Collects what the app saves in the profile. */
function recordChanges() {
  const changes: unknown[] = [];
  let profile = { ...user };
  server.use(
    http.patch(apiUrl('/users/me'), async ({ request }) => {
      const body = (await request.json()) as Partial<typeof user>;
      changes.push(body);
      profile = { ...profile, ...body };
      return HttpResponse.json(profile);
    }),
  );
  return changes;
}

afterEach(() => sessionStorage.clear());

describe('language before sign-in', () => {
  it('starts in English, whatever the browser prefers', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('bg-BG');
    await openApp('/sign-in');
    expect(await heading('See where each day goes')).toBeVisible();
    expect(document.documentElement.lang).toBe('en');
    // Nobody chose it, so nothing is saved.
    expect(localStorage.getItem('language')).toBeNull();
  });

  it('starts in the saved language', async () => {
    localStorage.setItem('language', 'bg');
    await openApp('/sign-in');
    expect(await heading('Вижте къде отива всеки ден')).toBeVisible();
    expect(document.documentElement.lang).toBe('bg');
  });

  it('starts in English when the saved value is damaged', async () => {
    localStorage.setItem('language', 'nonsense');
    await openApp('/sign-in');
    expect(await heading('See where each day goes')).toBeVisible();
  });
});

describe('session', () => {
  it('asks for sign-in, and keeps the page to return to', async () => {
    failMe(401, 'unauthenticated');
    const { location } = await openApp('/month?month=2026-11');
    expect(await heading('See where each day goes')).toBeVisible();
    expect(location()).toBe('/sign-in?returnTo=%2Fmonth%3Fmonth%3D2026-11');
  });

  it('leaves once when several requests find the session gone', async () => {
    let tries = 0;
    server.use(
      http.get(apiUrl('/auth/me'), () => {
        tries += 1;
        return apiError(401, 'unauthenticated');
      }),
      http.get(apiUrl('/currencies'), async () => {
        await delay(20);
        return apiError(401, 'unauthenticated');
      }),
    );
    const { location, router } = await openApp('/settings');
    const visited: string[] = [];
    router.subscribe(({ navigation }) => {
      if (navigation.state === 'loading')
        visited.push(navigation.location.pathname);
    });
    expect(await heading('See where each day goes')).toBeVisible();
    await delay(50);
    expect(location()).toBe('/sign-in?returnTo=%2Fsettings');
    expect(visited.length).toBeLessThanOrEqual(1);
    expect(tries).toBe(1);
  });

  it('shows a failure in words and can try again', async () => {
    failMe(400, 'something_new');
    const { user: person } = await openApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Try again.',
    );
    server.resetHandlers();
    await person.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await heading('Home')).toBeVisible();
  });
});

describe('navigation', () => {
  it('opens every page, moves the focus to its title and names the tab', async () => {
    const { user: person, location } = await openApp('/');
    expect(await heading('Home')).not.toHaveFocus();

    for (const [name, address] of [
      ['Activity', '/activity'],
      ['Month', '/month'],
      ['Savings', '/savings'],
      ['Home', '/'],
    ] as const) {
      await person.click(sidebar().getByRole('link', { name }));
      const title = await heading(name);
      await waitFor(() => expect(title).toHaveFocus());
      expect(location()).toBe(address);
      expect(document.title).toBe(`${name} · Finance App`);
      expect(sidebar().getByRole('link', { name })).toHaveAttribute(
        'aria-current',
        'page',
      );
    }
  });

  it('shows a way back from an unknown address', async () => {
    const { user: person } = await openApp('/nowhere');
    expect(await heading('Page not found')).toBeVisible();
    await person.click(screen.getByRole('link', { name: 'Go to Home' }));
    expect(await heading('Home')).toBeVisible();
  });

  it('opens Add expense over the page, and the back button closes it', async () => {
    const { user: person, location, router } = await openApp('/activity');
    await heading('Activity');
    const [add] = screen.getAllByRole('button', { name: 'Add expense' });
    if (!add) throw new Error('No button');
    await person.click(add);
    expect(
      await screen.findByRole('dialog', { name: 'Add expense' }),
    ).toBeVisible();
    expect(location()).toBe('/activity?entry=new');

    await act(() => router.navigate(-1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(location()).toBe('/activity');
  });
});

describe('Settings', () => {
  it('shows who is signed in, and saves theme and language', async () => {
    const changes = recordChanges();
    const { user: person } = await openApp('/settings');
    await heading('Settings');
    expect(screen.getByText('Maria Petrova')).toBeVisible();
    expect(screen.getByText('maria@example.com')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();

    await person.click(screen.getByRole('radio', { name: 'System' }));
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    await person.click(screen.getByRole('radio', { name: 'Български' }));
    expect(await heading('Настройки')).toBeVisible();
    await waitFor(() =>
      expect(changes).toEqual([{ theme: 'system' }, { language: 'bg' }]),
    );
  });

  it('signs out and forgets the data', async () => {
    server.use(
      http.post(apiUrl('/auth/logout'), () => {
        failMe(401, 'unauthenticated');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user: person, location, router } = await openApp('/settings');
    await heading('Settings');
    await person.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await heading('See where each day goes')).toBeVisible();
    expect(location()).toBe('/sign-in');

    await act(() => router.navigate('/settings'));
    await waitFor(() =>
      expect(location()).toBe('/sign-in?returnTo=%2Fsettings'),
    );
    expect(screen.queryByText('Maria Petrova')).not.toBeInTheDocument();
  });

  it('stays signed in and says so when signing out fails', async () => {
    server.use(http.post(apiUrl('/auth/logout'), () => HttpResponse.error()));
    const { user: person, location } = await openApp('/settings');
    await heading('Settings');
    await person.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText(/^No connection/)).toBeVisible();
    expect(location()).toBe('/settings');
  });
});

describe('theme and language in the profile', () => {
  it('win over the ones on the device, without being sent back', async () => {
    localStorage.setItem('theme', 'light');
    const changes = recordChanges();
    server.use(
      http.get(apiUrl('/auth/me'), () =>
        HttpResponse.json({ ...user, theme: 'dark', language: 'bg' }),
      ),
    );
    await openApp('/');
    expect(await heading('Начало')).toBeVisible();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(localStorage.getItem('language')).toBe('bg');
    expect(changes).toEqual([]);
  });

  it('are saved when the user changes them anywhere', async () => {
    const changes = recordChanges();
    const { user: person } = await openApp('/');
    await heading('Home');
    await person.click(screen.getByRole('button', { name: 'Dark theme' }));
    await waitFor(() => expect(changes).toEqual([{ theme: 'dark' }]));
    await person.click(screen.getByRole('button', { name: 'Light theme' }));
    await waitFor(() =>
      expect(changes).toEqual([{ theme: 'dark' }, { theme: 'light' }]),
    );
  });

  it('say so when saving fails, and are sent again with the next change', async () => {
    server.use(
      http.patch(apiUrl('/users/me'), () => apiError(429, 'rate_limited')),
    );
    const { user: person } = await openApp('/');
    await heading('Home');
    await person.click(screen.getByRole('button', { name: 'Dark theme' }));
    expect(await screen.findByText(/^Too many tries/)).toBeVisible();
    expect(document.documentElement.dataset.theme).toBe('dark');

    const changes = recordChanges();
    await person.click(screen.getByRole('button', { name: 'Light theme' }));
    await waitFor(() => expect(changes).toEqual([{ theme: 'light' }]));
  });
});
