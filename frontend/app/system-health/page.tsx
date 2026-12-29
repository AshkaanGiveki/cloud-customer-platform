'use client';
import {useQuery} from '@tanstack/react-query';
import {Shell} from '@/components/shell';
export default function Health(){const q=useQuery({queryKey:['health'],queryFn:async()=>{const r=await fetch('/health');if(!r.ok)throw Error();return r.json()},retry:false});return <Shell><div className="page-heading"><div><div className="eyebrow">پایش سامانه</div><h1>وضعیت سامانه</h1><p>وضعیت پاسخ‌گویی سرویس بررسی سلامت.</p></div></div><section className="panel"><div className="panel-top"><div><h2>سرویس بررسی سلامت</h2><p>این وضعیت، سلامت سرورهای مشتریان را نشان نمی‌دهد.</p></div><span className={'badge '+(q.data?'green':'amber')}>{q.isLoading?'در حال بررسی':q.isError?'در دسترس نیست':'در حال پاسخ‌گویی'}</span></div></section></Shell>}
