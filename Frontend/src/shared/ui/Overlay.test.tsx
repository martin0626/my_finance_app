import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Overlay } from './Overlay';

function Example() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open
      </button>
      {isOpen && (
        <Overlay title="Add expense" onClose={() => setIsOpen(false)}>
          <p>Content</p>
        </Overlay>
      )}
    </>
  );
}

it.each(['Escape', 'the close button'])(
  'closes with %s and gives the focus back',
  async (way) => {
    const user = userEvent.setup();
    render(<Example />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);

    const dialog = await screen.findByRole('dialog', { name: 'Add expense' });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    if (way === 'Escape') await user.keyboard('{Escape}');
    else await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await vi.waitFor(() => expect(opener).toHaveFocus());
  },
);
