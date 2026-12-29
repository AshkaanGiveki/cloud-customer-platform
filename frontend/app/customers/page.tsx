'use client';

import {useEffect, useState} from 'react';
import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {Plus, Search, ArrowLeft, Users, X} from 'lucide-react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {Shell} from '@/components/shell';
import {Modal} from '@/components/modal';
import {api, ApiError, Customer, Page, User, faDate} from '@/lib/api';

const schema = z.object({
  full_name: z.string().trim().min(1, 'نام و نام خانوادگی را وارد کنید.').max(150, 'حداکثر ۱۵۰ نویسه مجاز است.'),
  email: z.string().trim().email('ایمیل معتبر وارد کنید.').max(254, 'ایمیل بیش از حد طولانی است.'),
  phone: z.string().trim().min(1, 'شماره تماس را وارد کنید.').max(30, 'حداکثر ۳۰ نویسه مجاز است.').regex(/^[\p{Nd}+()\- ]+$/u, 'شماره تماس معتبر وارد کنید.'),
});
type Fields = z.infer<typeof schema>;

function NewCustomer({close}: {close: () => void}) {
  const router = useRouter();
  const cache = useQueryClient();
  const {register, handleSubmit, setError, formState: {errors}} = useForm<Fields>({resolver: zodResolver(schema), defaultValues: {full_name: '', email: '', phone: ''}});
  const create = useMutation({
    mutationFn: (values: Fields) => api<Customer>('/customers/', {method: 'POST', body: JSON.stringify(values)}),
    onSuccess: customer => {cache.invalidateQueries({queryKey: ['customers']}); close(); router.push(`/customers/${customer.id}`);},
    onError: error => {
      if (!(error instanceof ApiError) || !error.details || typeof error.details !== 'object') return;
      const details = error.details as Record<string, unknown>;
      for (const field of ['full_name', 'email', 'phone'] as const) {
        const value = details[field];
        if (Array.isArray(value) && typeof value[0] === 'string') setError(field, {message: value[0]});
      }
    },
  });
  return <Modal labelledBy="new-customer-title" onClose={() => {if (!create.isPending) close();}}>
    <div className="dialog-head"><div><h2 id="new-customer-title">افزودن مشتری</h2><p>اطلاعات مشتری جدید را وارد کنید.</p></div><button type="button" className="icon-button" onClick={close} disabled={create.isPending} aria-label="بستن"><X/></button></div>
    <form onSubmit={handleSubmit(values => create.mutate(values))} noValidate>
      <label>نام و نام خانوادگی<input {...register('full_name')} maxLength={150} autoComplete="name" aria-invalid={Boolean(errors.full_name)} aria-describedby={errors.full_name ? 'customer-name-error' : undefined} className={errors.full_name ? 'field-invalid' : ''}/>{errors.full_name && <span id="customer-name-error" className="field-error" role="alert">{errors.full_name.message}</span>}</label>
      <label>ایمیل<input {...register('email')} type="email" dir="ltr" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'customer-email-error' : undefined} className={errors.email ? 'field-invalid' : ''}/>{errors.email && <span id="customer-email-error" className="field-error" role="alert">{errors.email.message}</span>}</label>
      <label>شماره تماس<input {...register('phone')} type="tel" dir="ltr" autoComplete="tel" maxLength={30} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'customer-phone-error' : undefined} className={errors.phone ? 'field-invalid' : ''}/>{errors.phone && <span id="customer-phone-error" className="field-error" role="alert">{errors.phone.message}</span>}</label>
      {create.isError && !Object.keys(errors).length && <p className="status-message" role="alert">ثبت مشتری انجام نشد. اتصال و اطلاعات را بررسی کنید.</p>}
      <div className="dialog-actions"><button type="button" className="secondary" onClick={close} disabled={create.isPending}>انصراف</button><button className="primary" disabled={create.isPending}>{create.isPending ? 'در حال ثبت...' : 'ثبت مشتری'}</button></div>
    </form>
  </Modal>;
}

export default function Customers() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [ordering, setOrdering] = useState('-created_at');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const me = useQuery({queryKey: ['me'], queryFn: () => api<User>('/auth/me/'), retry: false});
  useEffect(() => {if (me.data?.role === 'customer' && me.data.customer_id) router.replace(`/customers/${me.data.customer_id}`);}, [me.data, router]);
  useEffect(() => {const timer = setTimeout(() => {setSearch(input.trim()); setPage(1);}, 300); return () => clearTimeout(timer);}, [input]);
  const query = useQuery({queryKey: ['customers', {search, ordering, page}], queryFn: () => api<Page<Customer>>(`/customers/?${new URLSearchParams({search, ordering, page: String(page)})}`), enabled: me.data?.role === 'admin'});
  return <Shell>
    <div className="page-heading"><div><div className="eyebrow">مدیریت ارتباط با مشتریان</div><h1>مشتریان</h1><p>همه مشتریان و سرویس‌هایشان، در یک نگاه.</p></div>{me.data?.role === 'admin' && <button className="primary" onClick={() => setOpen(true)}><Plus size={18}/> افزودن مشتری</button>}</div>
    <section className="panel" aria-labelledby="customers-heading"><div className="panel-top"><div><h2 id="customers-heading">فهرست مشتریان</h2><p>{query.data ? `${query.data.count.toLocaleString('fa-IR')} مشتری ثبت شده` : 'مشاهده و مدیریت مشتریان'}</p></div></div>
      <div className="filter-bar"><div className="search"><Search size={17}/><input aria-label="جست‌وجوی مشتری" value={input} onChange={event => setInput(event.target.value)} placeholder="جست‌وجوی نام، ایمیل یا شماره تماس"/></div><label className="filter-control"><span className="sr-only">ترتیب نمایش مشتریان</span><select value={ordering} onChange={event => {setOrdering(event.target.value); setPage(1);}}><option value="-created_at">جدیدترین</option><option value="created_at">قدیمی‌ترین</option><option value="full_name">نام مشتری</option></select></label></div>
      {me.isLoading || query.isLoading && me.data?.role === 'admin' ? <div className="state" role="status">در حال دریافت اطلاعات...</div> : me.isError ? <div className="state" role="alert">بررسی حساب کاربری انجام نشد. <button onClick={() => me.refetch()}>تلاش مجدد</button></div> : me.data?.role === 'customer' && !me.data.customer_id ? <div className="state"><b>حساب شما به پرونده مشتری متصل نشده است.</b></div> : me.data?.role === 'customer' ? <div className="state">در حال انتقال به حساب شما...</div> : query.isError ? <div className="state" role="alert">دریافت اطلاعات ناموفق بود. <button onClick={() => query.refetch()}>تلاش مجدد</button></div> : !query.data?.results.length ? <div className="state"><Users/><b>{search ? 'مشتری‌ای با این مشخصات پیدا نشد' : 'هنوز مشتری‌ای ثبت نشده است'}</b><span>{search ? 'عبارت دیگری را جست‌وجو کنید.' : 'برای شروع، اولین مشتری را اضافه کنید.'}</span></div> : <>
        <div className="table-wrap"><table><thead><tr><th>نام مشتری</th><th>ایمیل</th><th>شماره تماس</th><th>سرویس‌ها</th><th>تاریخ ثبت</th><th><span className="sr-only">جزئیات</span></th></tr></thead><tbody>{query.data.results.map(customer => <tr key={customer.id}><td data-label="مشتری"><Link className="customer-name" href={`/customers/${customer.id}`}><span className="name-avatar">{customer.full_name.slice(0, 1)}</span><b>{customer.full_name}</b></Link></td><td data-label="ایمیل"><bdi dir="ltr">{customer.email}</bdi></td><td data-label="شماره تماس"><bdi dir="ltr">{customer.phone}</bdi></td><td data-label="سرویس‌ها">{customer.service_count.toLocaleString('fa-IR')} سرویس</td><td data-label="تاریخ ثبت">{faDate(customer.created_at)}</td><td data-label="جزئیات"><Link className="row-action" aria-label={`جزئیات ${customer.full_name}`} href={`/customers/${customer.id}`}><ArrowLeft size={17}/></Link></td></tr>)}</tbody></table></div>
        <div className="table-footer"><span>صفحه {page.toLocaleString('fa-IR')}</span><div><button disabled={page === 1} onClick={() => setPage(current => current - 1)}>قبلی</button><button disabled={!query.data.next} onClick={() => setPage(current => current + 1)}>بعدی</button></div></div>
      </>}
    </section>{open && <NewCustomer close={() => setOpen(false)}/>}
  </Shell>;
}
