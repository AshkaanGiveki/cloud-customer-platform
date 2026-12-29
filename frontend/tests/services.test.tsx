import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Services from '../app/services/page';
import {api} from '../lib/api';

vi.mock('../components/shell', () => ({Shell: ({children}: {children: React.ReactNode}) => <main>{children}</main>}));
vi.mock('next/link', () => ({default: ({children, href}: {children: React.ReactNode; href: string}) => <a href={href}>{children}</a>}));
vi.mock('../lib/api', () => ({api: vi.fn(async (url: string) => url === '/auth/me/' ? {id: 1, role: 'admin', email: 'admin@example.test', customer_id: null} : {count: 1, next: null, previous: null, results: [{id: 1, name: 'سرور آزمایشی', customer_id: 2, service_type: 'vps', status: 'active', created_at: '2026-01-01T00:00:00Z'}]}), faDate: () => 'تاریخ'}));

afterEach(() => {cleanup(); vi.clearAllMocks();});

describe('services list', () => {
  it('sends the selected status filter to the server and links to the customer', async () => {
    const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
    render(<QueryClientProvider client={client}><Services/></QueryClientProvider>);
    expect(await screen.findByText('سرور آزمایشی')).toBeTruthy();
    expect(screen.getByRole('link', {name: /مشاهده مشتری/}).getAttribute('href')).toBe('/customers/2');
    fireEvent.change(screen.getByLabelText('وضعیت سرویس'), {target: {value: 'suspended'}});
    await waitFor(() => expect(vi.mocked(api).mock.calls.some(([url]) => url.includes('status=suspended'))).toBe(true));
  });
});
