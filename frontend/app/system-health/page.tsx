'use client';
import {useQuery} from '@tanstack/react-query';
import {Shell} from '@/components/shell';
import {api, User} from '@/lib/api';

export default function Health() {
  const me = useQuery({queryKey: ['me'], queryFn: () => api<User>('/auth/me/'), retry: false});
  const health = useQuery({
    queryKey: ['health'], enabled: me.data?.role === 'admin', retry: false,
    queryFn: async () => {const response = await fetch('/health', {cache: 'no-store', signal: AbortSignal.timeout(5000)}); if (!response.ok) throw new Error('unavailable'); const data: {status?: string} = await response.json(); if (data.status !== 'healthy') throw new Error('unexpected status'); return data;},
  });
  return <Shell><div className="page-heading"><div><div className="eyebrow">پایش سامانه</div><h1>وضعیت سامانه</h1><p>وضعیت پاسخ‌گویی سرویس بررسی سلامت.</p></div></div><section className="panel"><div className="panel-top"><div><h2>سرویس بررسی سلامت</h2><p>این وضعیت، سلامت سرورهای مشتریان را نشان نمی‌دهد.</p>{health.dataUpdatedAt > 0 && <p>آخرین بررسی موفق: {new Intl.DateTimeFormat('fa-IR', {dateStyle: 'medium', timeStyle: 'short'}).format(health.dataUpdatedAt)}</p>}</div>{me.data?.role === 'admin' && <span className={'badge ' + (health.data && !health.isError ? 'green' : 'amber')} role="status">{health.isLoading ? 'در حال بررسی' : health.isError ? 'در دسترس نیست' : 'در حال پاسخ‌گویی'}</span>}</div>{me.data?.role === 'customer' && <div className="state"><b>این صفحه فقط برای مدیر در دسترس است.</b></div>}{me.isError && <div className="state" role="alert">بررسی حساب کاربری ممکن نشد. <button onClick={() => me.refetch()}>تلاش مجدد</button></div>}{me.data?.role === 'admin' && <div className="health-actions"><button className="secondary" onClick={() => health.refetch()} disabled={health.isFetching}>{health.isFetching ? 'در حال بررسی...' : 'بررسی دوباره'}</button></div>}</section></Shell>;
}
