import { act, fireEvent, render, screen } from '@testing-library/react';
import { hideToast, showToast } from './toast';
import { Toaster } from './Toaster';

describe('Toaster', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<Toaster />);
  });

  afterEach(() => {
    act(hideToast);
    vi.useRealTimers();
  });

  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('announces a message and hides it after a while', () => {
    act(() => showToast({ message: 'Saved' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    wait(8000);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('keeps a sticky message until it is answered', () => {
    const onPress = vi.fn();
    act(() =>
      showToast({
        message: 'New version',
        action: { label: 'Update', onPress },
        isSticky: true,
      }),
    );
    wait(60_000);
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('gives a second message its full time', () => {
    act(() => showToast({ message: 'First' }));
    wait(6000);
    act(() => showToast({ message: 'Second' }));
    wait(6000);
    expect(screen.getByRole('status')).toHaveTextContent('Second');
  });

  it('runs its action once and closes', () => {
    const onPress = vi.fn();
    act(() =>
      showToast({ message: 'Deleted', action: { label: 'Undo', onPress } }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('stays while someone is on it', () => {
    act(() =>
      showToast({
        message: 'Deleted',
        action: { label: 'Undo', onPress: vi.fn() },
      }),
    );
    fireEvent.focus(screen.getByRole('button', { name: 'Undo' }));
    wait(20_000);
    expect(screen.getByRole('button', { name: 'Undo' })).toBeVisible();
    fireEvent.blur(screen.getByRole('button', { name: 'Undo' }));
    wait(8000);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
