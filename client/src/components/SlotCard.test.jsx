import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SlotCard from './SlotCard.jsx';

const slot = { id: 's1', zone: 'Saddar', day: 'Tuesday', timeRange: '10:00–12:00', capacity: 10, booked: 4, spaceLeft: 6, maxKg: 60, materials: ['paper', 'metal'] };
const materials = { paper: { label: 'Paper & newspaper' }, metal: { label: 'Metal & cans' } };
const show = (s, user) => render(<MemoryRouter><SlotCard slot={s} materials={materials} user={user} /></MemoryRouter>);

describe('SlotCard', () => {
  it('shows the slot details, material names and places left', () => {
    show(slot, null);
    expect(screen.getByRole('heading', { name: 'Saddar' })).toBeInTheDocument();
    expect(screen.getByText('Paper & newspaper')).toBeInTheDocument();
    expect(screen.getByText('6 of 10 places left')).toBeInTheDocument();
  });

  it('offers "Request this slot" with the slot id in the link', () => {
    show(slot, { role: 'resident' });
    expect(screen.getByRole('link', { name: 'Request this slot' })).toHaveAttribute('href', '/request?slot=s1');
  });

  it('disables the button and says so when the slot is full', () => {
    show({ ...slot, booked: 10, spaceLeft: 0 }, { role: 'resident' });
    expect(screen.getByText('Fully booked')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Slot full' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'Request this slot' })).not.toBeInTheDocument();
  });

  it('is role-aware: coordinators get an edit link instead of a booking button', () => {
    show(slot, { role: 'coordinator' });
    expect(screen.queryByRole('link', { name: 'Request this slot' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit this slot' })).toHaveAttribute('href', '/coordinator/slots?edit=s1');
  });
});
