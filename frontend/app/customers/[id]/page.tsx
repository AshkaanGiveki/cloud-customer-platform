'use client';

import {use, useState} from 'react';
import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {Plus, ArrowRight, Server, Mail, Phone, CalendarDays, X} from 'lucide-react';
import Link from 'next/link';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {Shell} from '@/components/shell';
import {Modal} from '@/components/modal';
import {api, Customer, Service, Page, User, faDate} from '@/lib/api';

const serviceSchema = z.object({name: z.string().trim().min(1, 'نام سرویس را وارد کنید.').max(150, 'حداکثر ۱۵۰ نویسه مجاز است.'), service_type: z.enum(['vps', 'cloud_server', 'other']), status: z.enum(['active', 'suspended'])});
type ServiceFields = z.infer<typeof serviceSchema>;
type History = {id: number; previous_status: string; new_status: string; changed_by_id: number | null; changed_at: string};
const typeLabel: Record<string, string> = {vps: 'VPS', cloud_server: 'سرور ابری', other: 'سایر'};
const statusLabel = (status: string) => status === 'active' ? 'فعال' : 'تعلیق‌شده';

function NewService({id, name, close, refresh}: {id: string; name: string; close: () => void; refresh: () => void}) {
  const {register, handleSubmit, formState: {errors}} = useForm<ServiceFields>({resolver: zodResolver(serviceSchema), defaultValues: {name: '', service_type: 'vps', status: 'active'}});
  const create = useMutation({mutationFn: (values: ServiceFields) => api(`/customers/${id}/services/`, {method: 'POST', body: JSON.stringify(values)}), onSuccess: () => {refresh(); close();}});
  return <Modal labelledBy="new-service-title" onClose={() => {if (!create.isPending) close();}}>
    <div className="dialog-head"><div><h2 id="new-service-title">افزودن سرویس</h2><p>سرویس جدید برای {name}</p></div><button type="button" className="icon-button" onClick={close} disabled={create.isPending} aria-label="بستن"><X/></button></div>
    <form onSubmit={handleSubmit(values => create.mutate(values))} noValidate>
      <label>نام سرویس<input {...register('name')} maxLength={150} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'service-name-error' : undefined} className={errors.name ? 'field-invalid' : ''}/>{errors.name && <span id="service-name-error" className="field-error" role="alert">{errors.name.message}</span>}</label>
      <label>نوع سرویس<select {...register('service_type')}><option value="vps">VPS</option><option value="cloud_server">سرور ابری</option><option value="other">سایر</option></select></label>
      <label>وضعیت اولیه<select {...register('status')}><option value="active">فعال</option><option value="suspended">تعلیق‌شده</option></select></label>
      {create.isError && <p className="status-message" role="alert">ثبت سرویس انجام نشد. اطلاعات و اتصال را بررسی کنید.</p>}
      <div className="dialog-actions"><button className="secondary" type="button" onClick={close} disabled={create.isPending}>انصراف</button><button className="primary" disabled={create.isPending}>{create.isPending ? 'در حال ثبت...' : 'ثبت سرویس'}</button></div>
    </form>
  </Modal>;
}

function HistoryDialog({service, close}: {service: Service; close: () => void}) {
  const [page, setPage] = useState(1);
  const query = useQuery({queryKey: ['service-history', service.id, page], queryFn: () => api<Page<History>>(`/services/${service.id}/status-history/?page=${page}`)});
  return <Modal labelledBy="history-title" onClose={close}>
    <div className="dialog-head"><div><h2 id="history-title">تاریخچه وضعیت</h2><p>{service.name}</p></div><button type="button" className="icon-button" onClick={close} aria-label="بستن"><X/></button></div>
    {query.isLoading ? <div className="state" role="status">در حال دریافت تاریخچه...</div> : query.isError ? <div className="state" role="alert">دریافت تاریخچه ممکن نشد. <button onClick={() => query.refetch()}>تلاش مجدد</button></div> : !query.data?.results.length ? <div className="state">تغییر وضعیتی ثبت نشده است.</div> : <><div className="history-list">{query.data.results.map(item => <div key={item.id}><b>{statusLabel(item.previous_status)} ← {statusLabel(item.new_status)}</b><span>{faDate(item.changed_at)}</span></div>)}</div><div className="table-footer"><span>صفحه {page.toLocaleString('fa-IR')}</span><div><button disabled={page === 1} onClick={() => setPage(current => current - 1)}>قبلی</button><button disabled={!query.data.next} onClick={() => setPage(current => current + 1)}>بعدی</button></div></div></>}
  </Modal>;
}

export default function Detail({params}: {params: Promise<{id: string}>}) {
  const {id} = use(params);
  const [showNew, setShowNew] = useState(false);
  const [servicePage, setServicePage] = useState(1);
  const [selected, setSelected] = useState<Service | null>(null);
  const [history, setHistory] = useState<Service | null>(null);
  const [notice, setNotice] = useState('');
  const cache = useQueryClient();
  const me = useQuery({queryKey: ['me'], queryFn: () => api<User>('/auth/me/'), retry: false});
  const customer = useQuery({queryKey: ['customer', id], queryFn: () => api<Customer>(`/customers/${id}/`)});
  const services = useQuery({queryKey: ['customer-services', id, servicePage], queryFn: () => api<Page<Service>>(`/customers/${id}/services/?page=${servicePage}`)});
  const refresh = () => {cache.invalidateQueries({queryKey: ['customer-services', id]}); cache.invalidateQueries({queryKey: ['customer', id]}); cache.invalidateQueries({queryKey: ['services']}); cache.invalidateQueries({queryKey: ['customers']});};
  const change = useMutation({mutationFn: (service: Service) => api(`/services/${service.id}/status/`, {method: 'PATCH', body: JSON.stringify({status: service.status === 'active' ? 'suspended' : 'active'})}), onSuccess: (_, service) => {refresh(); cache.invalidateQueries({queryKey: ['service-history', service.id]}); setSelected(null); setNotice('وضعیت سرویس با موفقیت تغییر کرد.');}, onError: () => {refresh();}});
  return <Shell>
    {notice && <div className="notice" role="status"><span>{notice}</span><button type="button" aria-label="بستن پیام" onClick={() => setNotice('')}><X size={15}/></button></div>}
    {me.data?.role === 'admin' && <Link className="back" href="/customers"><ArrowRight size={16}/> بازگشت به مشتریان</Link>}
    {customer.isLoading ? <div className="state" role="status">در حال دریافت اطلاعات...</div> : customer.isError ? <div className="state" role="alert">اطلاعات مشتری پیدا نشد یا اجازه دسترسی ندارید. <button onClick={() => customer.refetch()}>تلاش مجدد</button></div> : <>
      <div className="detail-heading"><div className="large-avatar">{customer.data?.full_name.slice(0, 1)}</div><div><div className="eyebrow">پروفایل مشتری · #{id}</div><h1>{customer.data?.full_name}</h1><p>اطلاعات و سرویس‌های این مشتری را مدیریت کنید.</p></div></div>
      <section className="panel info" aria-label="اطلاعات تماس"><div><Mail/><span>ایمیل<b dir="ltr">{customer.data?.email}</b></span></div><div><Phone/><span>شماره تماس<b dir="ltr">{customer.data?.phone}</b></span></div><div><CalendarDays/><span>تاریخ ثبت<b>{customer.data && faDate(customer.data.created_at)}</b></span></div></section>
      <section className="panel service-panel"><div className="panel-top"><div><h2>سرویس‌های مشتری</h2><p>فهرست سرویس‌ها و وضعیت فعلی آن‌ها</p></div>{me.data?.role === 'admin' && <button className="primary" onClick={() => setShowNew(true)}><Plus size={18}/> افزودن سرویس</button>}</div>
        {services.isLoading ? <div className="state" role="status">در حال دریافت سرویس‌ها...</div> : services.isError ? <div className="state" role="alert">دریافت سرویس‌ها ناموفق بود. <button onClick={() => services.refetch()}>تلاش مجدد</button></div> : !services.data?.results.length ? <div className="state"><Server/><b>هنوز سرویسی ثبت نشده است</b><span>سرویس‌های این مشتری اینجا نمایش داده می‌شوند.</span></div> : <><div className="service-list">{services.data.results.map(service => <div className="service-row" key={service.id}><div className="service-icon"><Server size={19}/></div><div className="service-name"><b>{service.name}</b><span>{typeLabel[service.service_type] ?? service.service_type} · {faDate(service.created_at)}</span></div><span className={'badge ' + (service.status === 'active' ? 'green' : 'amber')}>{statusLabel(service.status)}</span><button className="secondary" onClick={() => setHistory(service)}>تاریخچه</button>{me.data?.role === 'admin' && <button className="secondary" onClick={() => {change.reset(); setSelected(service);}}>{service.status === 'active' ? 'تعلیق سرویس' : 'فعال‌سازی'}</button>}</div>)}</div>{services.data.count > 20 && <div className="table-footer"><span>صفحه {servicePage.toLocaleString('fa-IR')}</span><div><button disabled={servicePage === 1} onClick={() => setServicePage(current => current - 1)}>قبلی</button><button disabled={!services.data.next} onClick={() => setServicePage(current => current + 1)}>بعدی</button></div></div>}</>}
      </section>
    </>}
    {showNew && customer.data && <NewService id={id} name={customer.data.full_name} close={() => setShowNew(false)} refresh={() => {setServicePage(1); refresh(); setNotice('سرویس جدید ثبت شد.');}}/>}
    {history && <HistoryDialog service={history} close={() => setHistory(null)}/>}
    {selected && <Modal labelledBy="confirm-status-title" onClose={() => {if (!change.isPending) setSelected(null);}}><div className="dialog-head"><div><h2 id="confirm-status-title">{selected.status === 'active' ? 'تعلیق سرویس' : 'فعال‌سازی سرویس'}</h2><p>آیا می‌خواهید وضعیت «{selected.name}» را تغییر دهید؟</p></div></div>{change.isError && <p className="status-message" role="alert">تغییر وضعیت انجام نشد. لطفاً دوباره تلاش کنید.</p>}<div className="dialog-actions"><button type="button" className="secondary" disabled={change.isPending} onClick={() => setSelected(null)}>انصراف</button><button type="button" className="primary" disabled={change.isPending} onClick={() => change.mutate(selected)}>{change.isPending ? 'در حال انجام...' : 'تأیید تغییر'}</button></div></Modal>}
  </Shell>;
}
