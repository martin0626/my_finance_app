import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { takeReturnTo } from '@/shared/routing';
import { SignInPage } from '.';

const open = (address: string) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <SignInPage />
    </MemoryRouter>,
  );

describe('SignInPage', () => {
  it('goes to Google as a full page', async () => {
    open('/sign-in');
    expect(
      await screen.findByRole('link', { name: 'Sign in with Google' }),
    ).toHaveAttribute('href', '/api/v1/auth/google');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['not_allowed', /^This Google account can’t use the app/],
    ['sign_in_failed', /^Signing in didn’t finish/],
  ])('explains %s', async (code, text) => {
    open(`/sign-in?error=${code}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('ignores an unknown error in the address', async () => {
    open('/sign-in?error=<b>hello</b>');
    await screen.findByRole('link');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('remembers the page to return to when signing in starts', async () => {
    open('/sign-in?returnTo=%2Fmonth%3Fmonth%3D2026-11');
    const link = await screen.findByRole('link');
    // jsdom can't leave the page.
    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    expect(takeReturnTo()).toBe('/month?month=2026-11');
  });

  it('switches the language at once', async () => {
    open('/sign-in');
    await userEvent.click(
      await screen.findByRole('button', { name: 'БГ, Български' }),
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Вижте къде отива всеки ден',
      }),
    ).toBeVisible();
  });
});
