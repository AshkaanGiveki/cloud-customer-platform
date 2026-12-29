'use client';

import {Activity, Cloud, Layers3, LogOut, Menu, Users, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {api, ApiError, User} from '@/lib/api';

export function Shell({children}: {children: React.ReactNode}) {
  const pathname = usePathname();
  const router = useRouter();
  const cache = useQueryClient();
  const [menu, setMenu] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const me = useQuery({queryKey: ['me'], queryFn: () => api<User>('/auth/me/'), retry: false});
  const sessionExpired = me.error instanceof ApiError && [401, 403].includes(me.error.status);

  useEffect(() => {
    if (sessionExpired) {
      cache.clear();
      router.replace('/login');
    }
  }, [sessionExpired, cache, router]);

  async function leave() {
    setLeaving(true);
    setLogoutError(false);
    try {
      await api('/auth/logout/', {method: 'POST'});
      cache.clear();
      router.replace('/login');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        cache.clear();
        router.replace('/login');
      } else {
        setLogoutError(true);
      }
    } finally {
      setLeaving(false);
    }
  }

  const isAdmin = me.data?.role === 'admin';
  const customerLink = me.data?.customer_id ? `/customers/${me.data.customer_id}` : null;
  return (
    <div className="app">
      <button className="mobile-menu" onClick={() => setMenu(!menu)} aria-label={menu ? 'بستن فهرست' : 'باز کردن فهرست'} aria-expanded={menu} aria-controls="main-navigation">
        {menu ? <X/> : <Menu/>}
      </button>
      <aside className={'sidebar ' + (menu ? 'open' : '')} id="main-navigation">
        <div className="brand"><div className="brandicon"><Cloud size={21}/></div><div><b>رسپینا</b><span>مدیریت مشتریان و سرویس‌ها</span></div></div>
        <div className="nav-caption">فضای کاری</div>
        <nav aria-label="ناوبری اصلی">
          {isAdmin && <>
            <Link aria-current={pathname.startsWith('/customers') ? 'page' : undefined} className={pathname.startsWith('/customers') ? 'active' : ''} href="/customers" onClick={() => setMenu(false)}><Users size={19}/> مشتریان</Link>
            <Link aria-current={pathname === '/services' ? 'page' : undefined} className={pathname === '/services' ? 'active' : ''} href="/services" onClick={() => setMenu(false)}><Layers3 size={19}/> سرویس‌ها</Link>
            <Link aria-current={pathname === '/system-health' ? 'page' : undefined} className={pathname === '/system-health' ? 'active' : ''} href="/system-health" onClick={() => setMenu(false)}><Activity size={19}/> وضعیت سامانه</Link>
          </>}
          {me.data?.role === 'customer' && customerLink && <Link className="active" aria-current="page" href={customerLink} onClick={() => setMenu(false)}><Users size={19}/> حساب و سرویس‌های من</Link>}
        </nav>
        <div className="sidebar-bottom"><div className="avatar">{me.data?.email?.[0]?.toUpperCase() || 'ا'}</div><div className="user"><b>{isAdmin ? 'مدیر سامانه' : 'حساب کاربری'}</b><span dir="ltr">{me.data?.email || '...'}</span></div><button onClick={leave} aria-label="خروج" disabled={leaving}><LogOut size={18}/></button></div>
        {logoutError && <p className="sidebar-error" role="alert">خروج انجام نشد. دوباره تلاش کنید.</p>}
      </aside>
      <div className="main"><header className="topbar"><span>فضای کاری <i>/</i> {pathname.startsWith('/customers') ? 'مشتریان' : pathname === '/services' ? 'سرویس‌ها' : 'وضعیت سامانه'}</span><div className="top-pill"><span className="dot"/> پنل مدیریت</div></header><main className="content">{children}</main></div>
    </div>
  );
}
