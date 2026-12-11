// BizBoost SA Marketing Engine: AI Marketing Team, Campaigns (with AI Autopilot) and Content Calendar.
// Rendered as extra tabs inside the existing Admin cockpit. Uses the site's existing classes.
import React,{useEffect,useRef,useState} from 'react';
import {api,csrfHeader} from './api';

const CHANNELS=['WhatsApp','WhatsApp Status','Facebook','Facebook Group','Instagram','TikTok','Google Business','LinkedIn','Email','Blog'];
const CONTENT_STATUS=['idea','drafted','approved','scheduled','published'];
const CAMPAIGN_STATUS=['draft','active','paused','completed'];
const zar=n=>new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR',maximumFractionDigits:0}).format(Number(n)||0);
const isoLocal=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const asList=v=>Array.isArray(v)?v:(()=>{try{return JSON.parse(v||'[]')}catch{return []}})();

async function streamText(path,body,onText){
  const res=await fetch(`/api${path}`,{method:'POST',credentials:'include',headers:{'content-type':'application/json',...(await csrfHeader('POST'))},body:JSON.stringify(body)});
  if(!res.ok){let e='';try{e=(await res.json()).error}catch{};throw new Error(e||`Request failed (${res.status})`)}
  const reader=res.body.getReader(),dec=new TextDecoder();let acc='';
  for(;;){const {done,value}=await reader.read();if(done)break;acc+=dec.decode(value,{stream:true});onText(acc)}
  return acc;
}
const copy=t=>navigator.clipboard?.writeText(t).catch(()=>{});

export function AiTeam({preset}){
  const [info,setInfo]=useState(null),[agentId,setAgentId]=useState(preset?.agent||'strategist'),[msgs,setMsgs]=useState([]),[text,setText]=useState(preset?.text||''),[busy,setBusy]=useState(false),[err,setErr]=useState('');
  const end=useRef(null);
  useEffect(()=>{api('/admin/ai/agents').then(setInfo).catch(e=>setErr(e.message))},[]);
  useEffect(()=>{if(preset){setAgentId(preset.agent);setText(preset.text);setMsgs([])}},[preset]);
  useEffect(()=>{end.current?.scrollIntoView({behavior:'smooth',block:'nearest'})},[msgs]);
  const agent=info?.agents.find(a=>a.id===agentId);
  const send=async t=>{if(!t.trim()||busy)return;const next=[...msgs,{role:'user',content:t}];setMsgs([...next,{role:'assistant',content:''}]);setText('');setBusy(true);
    try{await streamText('/admin/ai/chat',{agentId,messages:next},acc=>setMsgs([...next,{role:'assistant',content:acc}]))}catch(e){setMsgs([...next,{role:'assistant',content:`⚠️ ${e.message}`}])}finally{setBusy(false)}};
  if(err)return <div className="notice">{err}</div>;
  if(!info)return <div className="loading">Loading the AI team…</div>;
  return <>
    {!info.configured&&<div className="notice">The AI team is installed but not switched on. Add <b>ANTHROPIC_API_KEY</b> to the server .env file and restart.</div>}
    <div className="metric-grid ai-agents">{info.agents.map(a=><button key={a.id} className={`metric ai-agent ${a.id===agentId?'active':''}`} onClick={()=>{setAgentId(a.id);setMsgs([])}}><span className="ai-icon">{a.icon}</span><b>{a.name}</b><small>{a.blurb}</small></button>)}</div>
    <div className="admin-panel ai-chat">
      <div className="section-heading"><h2>{agent?.icon} {agent?.name}</h2>{msgs.length>0&&<button className="btn outline" onClick={()=>setMsgs([])}>New chat</button>}</div>
      <div className="ai-msgs">
        {!msgs.length&&<div className="quick-asks">{agent?.starters.map(s=><button key={s} onClick={()=>send(s)}>{s}</button>)}</div>}
        {msgs.map((m,i)=><div key={i} className={`ai-msg ${m.role}`}>{m.content||'Thinking…'}{m.role==='assistant'&&m.content&&!busy&&<div><button className="ai-copy" onClick={()=>copy(m.content)}>Copy</button></div>}</div>)}
        <div ref={end}/>
      </div>
      <form className="ai-input" onSubmit={e=>{e.preventDefault();send(text)}}>
        <textarea value={text} onChange={e=>setText(e.target.value)} placeholder={`Ask the ${agent?.name||'team'}…`} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(text)}}}/>
        <button className="btn primary" disabled={busy||!text.trim()}>{busy?'Working…':'Send'}</button>
      </form>
      <p className="fineprint">AI drafts can contain mistakes. Check facts, prices and claims before publishing.</p>
    </div>
  </>;
}

export function Campaigns({data,reload,setMsg}){
  const [brief,setBrief]=useState(''),[busy,setBusy]=useState(false),[open,setOpen]=useState(null),[manual,setManual]=useState(false);
  const [f,setF]=useState({name:'',goal:'',audience:'',channels:'',budget_zar:'',start_date:'',end_date:''});
  const autopilot=async()=>{setBusy(true);setMsg('The AI team is building your campaign. This takes 1 to 2 minutes…');
    try{const r=await api('/admin/ai/autopilot',{method:'POST',body:JSON.stringify({brief,start_date:isoLocal(new Date())})});setMsg(r.message);setBrief('');setOpen(r.id);reload()}catch(e){setMsg(e.message)}finally{setBusy(false)}};
  const create=async e=>{e.preventDefault();try{await api('/admin/campaigns',{method:'POST',body:JSON.stringify({...f,channels:f.channels.split(',').map(s=>s.trim()).filter(Boolean),budget_zar:Number(f.budget_zar)||0})});setMsg('Campaign created.');setManual(false);reload()}catch(e){setMsg(e.message)}};
  const patch=async(id,body)=>{try{await api(`/admin/campaigns/${id}`,{method:'PATCH',body:JSON.stringify(body)});reload()}catch(e){setMsg(e.message)}};
  const del=async id=>{if(!window.confirm('Delete this campaign and its content?'))return;await api(`/admin/campaigns/${id}`,{method:'DELETE'});setMsg('Campaign deleted.');reload()};
  return <>
    <div className="admin-panel">
      <div className="section-heading"><h2>⚡ AI Campaign Autopilot</h2><button className="btn outline" onClick={()=>setManual(!manual)}>{manual?'Close':'＋ Manual campaign'}</button></div>
      <p>Describe the goal, audience, area, budget and timing. The AI team returns a full strategy and two weeks of ready-to-post content in the calendar.</p>
      <div className="form-grid"><label className="span2">Campaign brief<textarea rows="4" value={brief} onChange={e=>setBrief(e.target.value)} placeholder="e.g. Grow Growth Partner applications in KwaZulu-Natal. Budget R6,000 over 4 weeks. Focus on Durban and Pietermaritzburg, WhatsApp and Facebook groups."/></label></div>
      <button className="btn primary" disabled={busy||brief.trim().length<20} onClick={autopilot}>{busy?'Working…':'Generate campaign'}</button>
      {manual&&<form className="form-grid" onSubmit={create}>
        {[['name','Campaign name'],['goal','Goal'],['audience','Audience'],['channels','Channels (comma separated)']].map(([k,l])=><label key={k}>{l}<input value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})} required={k==='name'}/></label>)}
        <label>Budget (R)<input type="number" value={f.budget_zar} onChange={e=>setF({...f,budget_zar:e.target.value})}/></label>
        <label>Start date<input type="date" value={f.start_date} onChange={e=>setF({...f,start_date:e.target.value})}/></label>
        <label>End date<input type="date" value={f.end_date} onChange={e=>setF({...f,end_date:e.target.value})}/></label>
        <div><button className="btn primary">Save campaign</button></div>
      </form>}
    </div>
    <div className="admin-panel"><h2>Campaigns ({data.campaigns.length})</h2>
      {!data.campaigns.length&&<p>No campaigns yet. Give the Autopilot a brief to create your first one.</p>}
      {data.campaigns.map(c=>{const items=data.content.filter(x=>String(x.campaign_id)===String(c.id));return <div className="admin-row wrap-row" key={c.id}>
        <div><b>{c.name}{c.ai_generated&&' ✨'}</b><small>{c.goal}</small><small>{zar(c.budget_zar)} · {c.start_date?.slice(0,10)||'—'} → {c.end_date?.slice(0,10)||'open'} · {asList(c.channels).join(', ')} · {items.length} posts</small></div>
        <div className="row-actions"><select value={c.status} onChange={e=>patch(c.id,{status:e.target.value})}>{CAMPAIGN_STATUS.map(s=><option key={s}>{s}</option>)}</select><button onClick={()=>setOpen(open===c.id?null:c.id)}>{open===c.id?'Hide':'Details'}</button><button onClick={()=>del(c.id)}>Delete</button></div>
        {open===c.id&&<div className="campaign-detail">
          {c.audience&&<p><b>Audience:</b> {c.audience}</p>}
          {asList(c.kpis).length>0&&<p><b>KPIs:</b> {asList(c.kpis).join(' · ')}</p>}
          {c.strategy&&<div className="ai-msg assistant">{c.strategy}</div>}
          {items.map(i=><div className="admin-row" key={i.id}><div><b>{i.publish_date} · {i.channel} · {i.title}</b><small className="pre">{i.body}</small></div><span className={`status ${i.status}`}>{i.status}</span></div>)}
        </div>}
      </div>})}
    </div>
  </>;
}

export function ContentCalendar({data,reload,setMsg}){
  const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1)});
  const [edit,setEdit]=useState(null),[aiBusy,setAiBusy]=useState(false);
  const offset=(month.getDay()+6)%7;
  const days=Array.from({length:42},(_,i)=>new Date(month.getFullYear(),month.getMonth(),1-offset+i));
  const today=isoLocal(new Date());
  const add=date=>setEdit({publish_date:date,channel:'Facebook',title:'',body:'',status:'idea',campaign_id:null});
  const save=async()=>{try{const body={publish_date:edit.publish_date,channel:edit.channel,title:edit.title||'Untitled post',body:edit.body,status:edit.status,campaign_id:edit.campaign_id?Number(edit.campaign_id):null};
    if(edit.id)await api(`/admin/content/${edit.id}`,{method:'PATCH',body:JSON.stringify(body)});else await api('/admin/content',{method:'POST',body:JSON.stringify(body)});setEdit(null);setMsg('Content saved.');reload()}catch(e){setMsg(e.message)}};
  const del=async()=>{if(edit.id)await api(`/admin/content/${edit.id}`,{method:'DELETE'});setEdit(null);reload()};
  const aiWrite=async()=>{setAiBusy(true);const c=data.campaigns.find(x=>String(x.id)===String(edit.campaign_id));
    const prompt=`Write the final ready-to-post ${edit.channel} copy for: "${edit.title||'a BizBoost SA post'}". ${edit.body?`Current draft: ${edit.body}.`:''} ${c?`Campaign: ${c.name}; goal: ${c.goal}; audience: ${c.audience}.`:''} Return ONLY the post text (emojis/hashtags if they suit the channel), one version, no commentary.`;
    try{await streamText('/admin/ai/chat',{agentId:edit.channel==='Email'?'crm':'social',messages:[{role:'user',content:prompt}]},acc=>setEdit(x=>({...x,body:acc})));setEdit(x=>({...x,body:x.body.trim(),status:x.status==='idea'?'drafted':x.status}))}catch(e){setMsg(e.message)}finally{setAiBusy(false)}};
  return <div className="admin-panel">
    <div className="section-heading"><h2>Content calendar</h2><div className="row-actions"><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}>←</button><b className="cal-month">{month.toLocaleString('en-ZA',{month:'long',year:'numeric'})}</b><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}>→</button></div></div>
    <p>Click a day to add a post, click a post to edit it. ✨ AI write drafts the copy for you.</p>
    <div className="cal-grid">
      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><div key={d} className="cal-head">{d}</div>)}
      {days.map(d=>{const k=isoLocal(d);return <div key={k} className={`cal-day ${d.getMonth()===month.getMonth()?'':'out'} ${k===today?'today':''}`} onClick={()=>add(k)}>
        <small>{d.getDate()}</small>
        {data.content.filter(c=>c.publish_date===k).map(c=><div key={c.id} className={`cal-item ${c.status}`} onClick={e=>{e.stopPropagation();setEdit({...c})}}><b>{c.channel}</b> {c.title}</div>)}
      </div>})}
    </div>
    {edit&&<div className="ai-modal" onClick={()=>setEdit(null)}><div className="admin-panel" onClick={e=>e.stopPropagation()}>
      <h2>{edit.id?'Edit content':'New content'}</h2>
      <div className="form-grid">
        <label>Date<input type="date" value={edit.publish_date} onChange={e=>setEdit({...edit,publish_date:e.target.value})}/></label>
        <label>Channel<select value={edit.channel} onChange={e=>setEdit({...edit,channel:e.target.value})}>{[...new Set([edit.channel,...CHANNELS])].map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Status<select value={edit.status} onChange={e=>setEdit({...edit,status:e.target.value})}>{CONTENT_STATUS.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Campaign<select value={edit.campaign_id||''} onChange={e=>setEdit({...edit,campaign_id:e.target.value||null})}><option value="">None</option>{data.campaigns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="span2">Title<input value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></label>
        <label className="span2">Copy<textarea rows="9" value={edit.body} onChange={e=>setEdit({...edit,body:e.target.value})}/></label>
      </div>
      <div className="row-actions ai-modal-actions"><button className="btn primary" onClick={save}>Save</button><button className="btn outline" disabled={aiBusy} onClick={aiWrite}>{aiBusy?'Writing…':'✨ AI write'}</button><button className="btn ghost" onClick={()=>copy(edit.body)}>Copy</button>{edit.id&&<button className="btn ghost" onClick={del}>Delete</button>}<button className="btn ghost" onClick={()=>setEdit(null)}>Close</button></div>
    </div></div>}
  </div>;
}

export function MarketingAdmin({tab,setMsg}){
  const [data,setData]=useState(null),[preset,setPreset]=useState(null);
  const load=()=>api('/admin/marketing').then(setData).catch(e=>setMsg(e.message));
  useEffect(()=>{load()},[]);
  if(tab==='ai team')return <AiTeam preset={preset}/>;
  if(!data)return <div className="loading">Loading marketing engine…</div>;
  if(tab==='campaigns')return <Campaigns data={data} reload={load} setMsg={setMsg}/>;
  return <ContentCalendar data={data} reload={load} setMsg={setMsg}/>;
}
