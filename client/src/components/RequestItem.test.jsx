import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RequestItem from './RequestItem.jsx';
import * as calendar from '../utils/calendar.js';

const request = {
  id: 'r1', zone: 'Saddar', day: 'Monday', timeRange: '09:00–11:00', status: 'confirmed', materials: ['paper'],
  weight: 12, credit: 480, phone: '03001234567', address: 'House 14, Street 6, Saddar',
  statusHistory: [{ status: 'confirmed', at: '2026-12-20T10:00:00Z' }],
};
const show = (status) => render(<MemoryRouter><RequestItem request={{ ...request, status }} onCancel={() => {}} /></MemoryRouter>);

afterEach(() => vi.restoreAllMocks());

describe('RequestItem: Add to calendar', () => {
  it('downloads a calendar file for a confirmed pickup', async () => {
    const download = vi.spyOn(calendar, 'downloadIcs').mockImplementation(() => {});
    show('confirmed');
    await userEvent.click(screen.getByRole('button', { name: 'Add to calendar' }));
    expect(download).toHaveBeenCalledOnce();
    expect(download.mock.calls[0][0]).toContain('BEGIN:VEVENT');
  });

  it.each(['pending', 'collected', 'rejected'])('is hidden while a request is %s', (status) => {
    show(status);
    expect(screen.queryByRole('button', { name: 'Add to calendar' })).not.toBeInTheDocument();
  });
});
