'use client';

import {useEffect, useState} from 'react';
import Link from 'next/link';
import {useQuery} from '@tanstack/react-query';
import {ArrowLeft, Search, Server} from 'lucide-react';
import {Shell} from '@/components/shell';
import {api, Page, Service, User, faDate} from '@/lib/api';

const serviceNames: Record<string, string> = {vps: 'VPS', cloud_server: 'سرور ابری', other: 'سایر'};

export default function Services() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const me = useQuery({queryKey: ['me'], queryFn: () => api<User>('/auth/me/'), retry: false});
  useEffect(() => {
    const timer = setTimeout(() => {setSearch(input.trim()); setPage(1);}, 300);
    return () => clearTimeout(timer);
  }, [input]);
  const params = new URLSearchParams({page: String(page)});
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  if (type) params.set('service_type', type);
  const query = useQuery({
    queryKey: ['services', {search, status, type, page}],
    queryFn: () => api<Page<Service>>(`/services/?${params}`),
    enabled: me.data?.role === 'admin',
  });
  const filtered = Boolean(search || status || type);

  return <Shell>
    <div className="page-heading"><div><div className="eyebrow">مدیریت مشتریان و سرویس‌ها</div><h1>سرویس‌ها</h1><p>سرویس‌های ثبت‌شده و وضعیت آن‌ها را یکجا ببینید.</p></div></div>
    <section className="panel" aria-labelledby="service-list-heading">
      <div className="panel-top"><div><h2 id="service-list-heading">فهرست سرویس‌ها</h2><p>{query.data ? `${query.data.count.toLocaleString('fa-IR')} سرویس` : 'مشاهده و مدیریت سرویس‌ها'}</p></div></div>
      <div className="filter-bar">
        <div className="search"><Search size={17}/><input aria-label="جست‌وجوی سرویس یا مشتری" value={input} onChange={event => setInput(event.target.value)} placeholder="جست‌وجوی نام سرویس یا مشتری"/></div>
        <label className="filter-control"><span className="sr-only">وضعیت سرویس</span><select value={status} onChange={event => {setStatus(event.target.value); setPage(1);}}><option value="">همه وضعیت‌ها</option><option value="active">فعال</option><option value="suspended">تعلیق‌شده</option></select></label>
        <label className="filter-control"><span className="sr-only">نوع سرویس</span><select value={type} onChange={event => {setType(event.target.value); setPage(1);}}><option value="">همه نوع‌ها</option><option value="vps">VPS</option><option value="cloud_server">سرور ابری</option><option value="other">سایر</option></select></label>
      </div>
      {me.isError ? <div className="state" role="alert">بررسی حساب کاربری ممکن نشد. <button onClick={() => me.refetch()}>تلاش مجدد</button></div> : me.data?.role === 'customer' ? <div className="state"><b>این صفحه فقط برای مدیر در دسترس است.</b></div> : query.isLoading || me.isLoading ? <div className="state" role="status">در حال دریافت سرویس‌ها...</div> : query.isError ? <div className="state" role="alert">دریافت سرویس‌ها ناموفق بود. <button onClick={() => query.refetch()}>تلاش مجدد</button></div> : !query.data?.results.length ? <div className="state"><Server/><b>{filtered ? 'سرویسی با این مشخصات پیدا نشد' : 'هنوز سرویسی ثبت نشده است'}</b><span>{filtered ? 'فیلتر یا عبارت جست‌وجو را تغییر دهید.' : 'سرویس‌ها پس از ثبت اینجا نمایش داده می‌شوند.'}</span></div> : <>
        <div className="table-wrap"><table><thead><tr><th>نام سرویس</th><th>نوع سرویس</th><th>وضعیت</th><th>تاریخ ایجاد</th><th>مشتری</th></tr></thead><tbody>
          {query.data.results.map(service => <tr key={service.id}><td data-label="سرویس"><b>{service.name}</b></td><td data-label="نوع سرویس">{serviceNames[service.service_type] ?? service.service_type}</td><td data-label="وضعیت"><span className={'badge ' + (service.status === 'active' ? 'green' : 'amber')}>{service.status === 'active' ? 'فعال' : 'تعلیق‌شده'}</span></td><td data-label="تاریخ ایجاد">{faDate(service.created_at)}</td><td data-label="مشتری"><Link className="inline-link" href={`/customers/${service.customer_id}`}>مشاهده مشتری <ArrowLeft size={15}/></Link></td></tr>)}
        </tbody></table></div>
        <div className="table-footer"><span>صفحه {page.toLocaleString('fa-IR')}</span><div><button disabled={page === 1} onClick={() => setPage(current => current - 1)}>قبلی</button><button disabled={!query.data.next} onClick={() => setPage(current => current + 1)}>بعدی</button></div></div>
      </>}
    </section>
  </Shell>;
}
