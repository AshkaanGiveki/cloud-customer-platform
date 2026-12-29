'use client';
import {FormEvent,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Cloud,ArrowLeft} from 'lucide-react';
import {api,User} from '@/lib/api';
export default function Login(){const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const router=useRouter();useEffect(()=>{api('/auth/csrf/').catch(()=>setError('اتصال به سامانه برقرار نشد.'))},[]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const data=await api<{user:User}>('/auth/login/',{method:'POST',body:JSON.stringify({email,password})});router.push(data.user.role==='admin'?'/customers':`/customers/${data.user.customer_id}`)}catch{setError('ایمیل یا رمز عبور را بررسی کنید.')}finally{setBusy(false)}}
 return <main className="login-page"><div className="login-card"><div className="brand login-brand"><div className="brandicon"><Cloud/></div><div><b>رسپینا</b><span>مدیریت مشتریان و سرویس‌ها</span></div></div><h1>خوش آمدید</h1><p>برای ورود به فضای کاری، اطلاعات حساب خود را وارد کنید.</p><form onSubmit={submit}><label>ایمیل<input type="email" dir="ltr" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" placeholder="name@example.com"/></label><label>رمز عبور<input type="password" dir="ltr" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label>{error&&<p className="error" role="alert">{error}</p>}<button className="primary wide" disabled={busy}>{busy?'در حال ورود...':'ورود به حساب'}<ArrowLeft size={17}/></button></form></div></main>
}
