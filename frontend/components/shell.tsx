'use client';
import {Cloud, Users, Layers3, Activity, LogOut, Menu, X} from 'lucide-react';
import {useState} from 'react';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {api,User} from '@/lib/api';
export function Shell({children}:{children:React.ReactNode}){
 const pathname=usePathname(),router=useRouter(),cache=useQueryClient();const [menu,setMenu]=useState(false);
 const me=useQuery({queryKey:['me'],queryFn:()=>api<User>('/auth/me/'),retry:false});
 async function leave(){try{await api('/auth/logout/',{method:'POST'});}finally{cache.clear();router.push('/login')}}
 return <div className="app"><button className="mobile-menu" onClick={()=>setMenu(!menu)} aria-label="نمایش فهرست">{menu?<X/>:<Menu/>}</button><aside className={'sidebar '+(menu?'open':'')}><div className="brand"><div className="brandicon"><Cloud size={21}/></div><div><b>ابرنما</b><span>مدیریت سرویس‌های ابری</span></div></div><div className="nav-caption">فضای کاری</div><nav><Link className={pathname.startsWith('/customers')?'active':''} href="/customers"><Users size={19}/> مشتریان</Link><Link className={pathname==='/services'?'active':''} href="/services"><Layers3 size={19}/> سرویس‌ها</Link><Link className={pathname==='/system-health'?'active':''} href="/system-health"><Activity size={19}/> وضعیت سامانه</Link></nav><div className="sidebar-bottom"><div className="avatar">{me.data?.email?.[0]?.toUpperCase()||'ا'}</div><div className="user"><b>{me.data?.role==='admin'?'مدیر سامانه':'حساب کاربری'}</b><span dir="ltr">{me.data?.email||'...'}</span></div><button onClick={leave} aria-label="خروج"><LogOut size={18}/></button></div></aside><div className="main"><header className="topbar"><span>فضای کاری <i>/</i> {pathname.startsWith('/customers')?'مشتریان':pathname==='/services'?'سرویس‌ها':'وضعیت سامانه'}</span><div className="top-pill"><span className="dot"/> پنل مدیریت</div></header><main className="content">{children}</main></div></div>
}
