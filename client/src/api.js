const readCsrf=()=>document.cookie.split('; ').find(c=>c.startsWith('bb_csrf='))?.slice(8)||'';
export async function csrfHeader(method='GET'){
  if(['GET','HEAD','OPTIONS'].includes(String(method).toUpperCase()))return {};
  if(!readCsrf())await fetch('/api/health',{credentials:'include'}).catch(()=>{});
  return {'x-csrf-token':readCsrf()};
}
export async function api(path, options={}) {
  const csrfH=await csrfHeader(options.method);
  const headers=options.headers?{...options.headers,...csrfH}:{'content-type':'application/json',...csrfH};
  const res=await fetch(`/api${path}`,{credentials:'include',...options,headers});
  const type=res.headers.get('content-type')||'';
  if(!res.ok){let data={};try{data=type.includes('json')?await res.json():{error:await res.text()}}catch{};throw new Error(data.error||`Request failed (${res.status})`)}
  if(type.includes('text/csv'))return res.blob();
  return type.includes('json')?res.json():null;
}
export const qs=params=>{const p=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==''&&v!=null)p.set(k,v)});return p.toString()};
