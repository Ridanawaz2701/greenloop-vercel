import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StateBox from './StateBox.jsx';
import StatusBadge from './StatusBadge.jsx';

describe('StateBox', () => {
  it('announces errors assertively and loading politely', () => {
    const { rerender } = render(<StateBox kind="error" title="Could not load" message="Cannot reach the server." />);
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
    rerender(<StateBox kind="loading" title="Loading…" />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });
  it('renders the empty state action', () => {
    render(<StateBox kind="empty" title="Nothing here" action={<button>Reset</button>} />);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });
});

describe('StatusBadge', () => {
  it('shows a readable label per status', () => {
    render(<><StatusBadge status="pending" /><StatusBadge status="collected" /></>);
    expect(screen.getByText('Pending')).toHaveClass('badge-pending');
    expect(screen.getByText('Collected')).toHaveClass('badge-collected');
  });
});
