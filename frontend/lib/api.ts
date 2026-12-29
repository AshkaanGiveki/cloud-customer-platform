export type Customer={id:number;full_name:string;email:string;phone:string;service_count:number;created_at:string};
export type Service={id:number;customer_id:number;name:string;service_type:string;status:'active'|'suspended';created_at:string};
export type User={id:number;email:string;role:'admin'|'customer';customer_id:number|null};
export type Page<T>={count:number;next:string|null;previous:string|null;results:T[]};
export class ApiError extends Error { constructor(public status:number, public details:unknown) { super(status===403?'دسترسی به این بخش امکان‌پذیر نیست.':status===404?'اطلاعات درخواستی پیدا نشد.':'در انجام درخواست مشکلی پیش آمد.'); } }
function csrf(){ return document.cookie.split('; ').find(x=>x.startsWith('csrftoken='))?.split('=').slice(1).join('=') || ''; }
export async function api<T>(url:string, init:RequestInit={}):Promise<T>{
 const method=(init.method||'GET').toUpperCase(); const headers=new Headers(init.headers);
 if(init.body) headers.set('Content-Type','application/json');
 if(!['GET','HEAD','OPTIONS'].includes(method)) headers.set('X-CSRFToken',decodeURIComponent(csrf()));
 const r=await fetch('/api/v1'+url,{...init,headers,credentials:'same-origin'});
 if(r.status===204) return undefined as T;
 const result=await r.json().catch(()=>null); if(!r.ok) throw new ApiError(r.status,result); return result;
}
export function faDate(value:string){return new Intl.DateTimeFormat('fa-IR',{year:'numeric',month:'short',day:'numeric'}).format(new Date(value))}
