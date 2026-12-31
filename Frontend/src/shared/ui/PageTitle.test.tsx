import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router';

/** Which title was on screen last is kept in the module, so load it fresh. */
async function openPages(first: 'loading' | 'ready') {
  vi.resetModules();
  const { PageTitle } = await import('./PageTitle');
  render(
    <MemoryRouter>
      <Routes>
        <Route
          element={
            <>
              <Link to="/">First</Link>
              <Link to="/second">Second</Link>
              <Outlet />
            </>
          }
        >
          <Route
            index
            element={first === 'ready' && <PageTitle>First page</PageTitle>}
          />
          <Route path="second" element={<PageTitle>Second page</PageTitle>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const title = (name: string) => screen.getByRole('heading', { name });

it('does not take the focus on the page the app opens with', async () => {
  await openPages('ready');
  expect(title('First page')).not.toHaveFocus();
});

it('takes the focus after navigation, in both directions', async () => {
  await openPages('ready');
  await userEvent.click(screen.getByRole('link', { name: 'Second' }));
  expect(title('Second page')).toHaveFocus();
  await userEvent.click(screen.getByRole('link', { name: 'First' }));
  expect(title('First page')).toHaveFocus();
});

it('leaves the focus alone when only the parameters change before it is ready', async () => {
  vi.resetModules();
  const { PageTitle } = await import('./PageTitle');
  const Slow = () => {
    const [isReady, setIsReady] = useState(false);
    return (
      <>
        <Link to="/?entry=new">Open</Link>
        <button type="button" onClick={() => setIsReady(true)}>
          Finish loading
        </button>
        {isReady && <PageTitle>First page</PageTitle>}
      </>
    );
  };
  render(
    <MemoryRouter>
      <Slow />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('link', { name: 'Open' }));
  await userEvent.click(screen.getByRole('button'));
  expect(title('First page')).not.toHaveFocus();
});

it('takes the focus when the user left before the first page was ready', async () => {
  await openPages('loading');
  await userEvent.click(screen.getByRole('link', { name: 'Second' }));
  expect(title('Second page')).toHaveFocus();
});
