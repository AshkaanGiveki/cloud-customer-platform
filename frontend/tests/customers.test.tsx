import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Customers from '../app/customers/page';
import {api} from '../lib/api';

vi.mock('../components/shell', () => ({Shell: ({children}: {children: React.ReactNode}) => <main>{children}</main>}));
vi.mock('next/link', () => ({default: ({children, href}: {children: React.ReactNode; href: string}) => <a href={href}>{children}</a>}));
vi.mock('next/navigation', () => ({useRouter: () => ({replace: vi.fn(), push: vi.fn()})}));
vi.mock('../lib/api', async importOriginal => {
  const original = await importOriginal<typeof import('../lib/api')>();
  return {...original, api: vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/auth/me/') return {id: 1, role: 'admin', email: 'admin@example.test', customer_id: null};
    if (init?.method === 'POST') throw new original.ApiError(400, {email: ['این ایمیل قبلاً ثبت شده است.']});
    return {count: 0, next: null, previous: null, results: []};
  })};
});

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {this.setAttribute('open', '');};
  HTMLDialogElement.prototype.close = function () {this.removeAttribute('open');};
});
afterEach(() => {cleanup(); vi.clearAllMocks();});

describe('customer form', () => {
  it('blocks invalid submission and shows an API validation error alongside the field', async () => {
    const client = new QueryClient({defaultOptions: {queries: {retry: false}, mutations: {retry: false}}});
    render(<QueryClientProvider client={client}><Customers/></QueryClientProvider>);
    fireEvent.click(await screen.findByRole('button', {name: /افزودن مشتری/}));
    fireEvent.click(screen.getByRole('button', {name: 'ثبت مشتری'}));
    expect(await screen.findByText('نام و نام خانوادگی را وارد کنید.')).toBeTruthy();
    expect(vi.mocked(api).mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(/نام و نام خانوادگی/), {target: {value: 'آرمان رضایی'}});
    fireEvent.change(screen.getByLabelText(/^ایمیل/), {target: {value: 'duplicate@example.test'}});
    fireEvent.change(screen.getByLabelText(/^شماره تماس/), {target: {value: '09120000000'}});
    fireEvent.click(screen.getByRole('button', {name: 'ثبت مشتری'}));
    await waitFor(() => expect(screen.getByText('این ایمیل قبلاً ثبت شده است.')).toBeTruthy());
  });
});
