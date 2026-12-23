import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ExportCsvButton from './ExportCsvButton.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { endpoints } from '../api/client.js';
import * as csv from '../utils/csv.js';

const row = { id: 'r1', name: 'Ayesha Khan', phone: '03001234567', address: 'House 14', zone: 'Saddar', day: 'Tuesday', timeRange: '10:00–12:00', materials: ['paper'], weight: 5, credit: 200, status: 'pending' };
const filters = { status: 'pending', zone: '', q: '' };
const show = (props) => render(<ToastProvider><ExportCsvButton filters={filters} {...props} /></ToastProvider>);

afterEach(() => vi.restoreAllMocks());

describe('ExportCsvButton', () => {
  it('downloads the filtered requests and says how many', async () => {
    const get = vi.spyOn(endpoints, 'requests').mockResolvedValue({ requests: [row], pages: 1 });
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(await screen.findByText('Exported 1 request.')).toBeInTheDocument();
    expect(get.mock.calls[0][0]).toMatchObject(filters);
    expect(download.mock.calls[0][0]).toContain('Ayesha Khan');
  });

  it('shows the server message and no file when the request fails', async () => {
    vi.spyOn(endpoints, 'requests').mockRejectedValue(new Error('Please log in first.'));
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(await screen.findByText('Please log in first.')).toBeInTheDocument();
    expect(download).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Export CSV' })).toBeEnabled());
  });

  it('is disabled when there is nothing to export', () => {
    show({ disabled: true });
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });
});
