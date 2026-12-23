import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import WeekStrip from './WeekStrip.jsx';

const slots = [{ day: 'Monday', spaceLeft: 2 }, { day: 'Monday', spaceLeft: 3 }, { day: 'Tuesday', spaceLeft: 0 }];

describe('WeekStrip', () => {
  it('adds up the open places per day and marks full, empty and current days', () => {
    render(<WeekStrip slots={slots} value="" onChange={() => {}} today={2} />);
    expect(screen.getByRole('button', { name: /Monday/ })).toHaveTextContent('5 open');
    expect(screen.getByRole('button', { name: /Tuesday/ })).toHaveTextContent('Full');
    expect(screen.getByRole('button', { name: /Tuesday/ })).toHaveTextContent('today');
    expect(screen.getByRole('button', { name: /Friday/ })).toHaveTextContent('None');
  });

  it('chooses a day, and clears it when the same day is pressed again', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<WeekStrip slots={slots} value="" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: /Monday/ }));
    expect(onChange).toHaveBeenLastCalledWith('Monday');
    rerender(<WeekStrip slots={slots} value="Monday" onChange={onChange} />);
    expect(screen.getByRole('button', { name: /Monday/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: /Monday/ }));
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('moves the truck to the chosen day and turns it when it drives back', () => {
    const spot = (c) => c.querySelector('.truck-spot');
    const { container, rerender } = render(<WeekStrip slots={slots} value="" onChange={() => {}} today={3} />);
    expect(spot(container)).toHaveClass('at-2');
    rerender(<WeekStrip slots={slots} value="Monday" onChange={() => {}} today={3} />);
    expect(spot(container)).toHaveClass('at-0', 'to-left');
    rerender(<WeekStrip slots={slots} value="Friday" onChange={() => {}} today={3} />);
    expect(spot(container)).toHaveClass('at-4');
    expect(spot(container)).not.toHaveClass('to-left');
  });
});
