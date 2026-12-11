export async function api(path, options={}) {
  const res=await fetch(`/api${path}`,{credentials:'include',headers:{'content-type':'application/json',...(options.headers||{})},...options});
  const type=res.headers.get('content-type')||'';
  if(!res.ok){let data={};try{data=type.includes('json')?await res.json():{error:await res.text()}}catch{};throw new Error(data.error||`Request failed (${res.status})`)}
  if(type.includes('text/csv'))return res.blob();
  return type.includes('json')?res.json():null;
}
export const qs=params=>{const p=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==''&&v!=null)p.set(k,v)});return p.toString()};
