import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Health from '../app/system-health/page';
import {api} from '../lib/api';
vi.mock('../components/shell', () => ({Shell: ({children}: {children: React.ReactNode}) => <main>{children}</main>}));
vi.mock('../lib/api', () => ({api: vi.fn(async () => ({id: 2, role: 'customer', email: 'customer@example.test', customer_id: 1}))}));
afterEach(() => {cleanup(); vi.unstubAllGlobals();});
describe('system health permissions', () => {
  it('does not request the health data for a customer', async () => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
    render(<QueryClientProvider client={client}><Health/></QueryClientProvider>);
    expect(await screen.findByText('این صفحه فقط برای مدیر در دسترس است.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('shows an error instead of a green status after a failed recheck', async () => {
    vi.mocked(api).mockResolvedValueOnce({id: 1, role: 'admin', email: 'admin@example.test', customer_id: null});
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({status: 'healthy'}), {status: 200})).mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
    render(<QueryClientProvider client={client}><Health/></QueryClientProvider>);
    expect(await screen.findByText('در حال پاسخ‌گویی')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', {name: 'بررسی دوباره'}));
    await waitFor(() => expect(screen.getByText('در دسترس نیست').className).toContain('amber'));
  });
});
