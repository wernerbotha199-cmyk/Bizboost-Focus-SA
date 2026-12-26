;(function(){if(window.__bbDesignAI)return;window.__bbDesignAI=1;
var last=null,box=null;
function ok(){try{var r=S.authStore.record;return S.authStore.isValid&&r&&(r.role==="admin"||r.role==="team")}catch(_){return false}}
function base(){return String(S.baseURL||"").replace(/\/+$/,"")||location.origin}
function post(p,b){return fetch(base()+p,{method:"POST",headers:{"content-type":"application/json",authorization:S.authStore.token},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.message||j.error||r.status);return j})})}
document.addEventListener("focusin",function(e){var t=e.target;if(t&&(t.tagName==="TEXTAREA"||(t.tagName==="INPUT"&&/^(text|search|)$/.test(t.type)))&&!(box&&box.contains(t)))last=t},true);
function el(t,s,x){var e=document.createElement(t);if(s)e.style.cssText=s;if(x)e.textContent=x;return e}
function mount(){if(box||!ok())return;
var btn=el("button","position:fixed;left:12px;bottom:12px;z-index:99999;background:linear-gradient(135deg,#7b3fe4,#25113f);color:#fff;border:0;border-radius:24px;padding:12px 16px;font-weight:800;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer","✨ Design AI");
var p=el("div","position:fixed;left:8px;right:8px;bottom:64px;max-width:380px;z-index:99999;background:#25113f;color:#fff;border-radius:14px;padding:12px;display:none;box-shadow:0 8px 28px rgba(0,0,0,.5);font:14px system-ui,sans-serif");
var inp=el("textarea","width:100%;box-sizing:border-box;border-radius:8px;border:1px solid #4a3470;background:#2a1a45;color:#fff;padding:8px;font:inherit");inp.rows=3;inp.placeholder="Describe the picture, or what to write…";
var out=el("div","margin-top:8px;font-size:13px;max-height:260px;overflow:auto");
var row=el("div","display:flex;gap:6px;margin-top:6px;flex-wrap:wrap");
function b(t,f){var x=el("button","flex:1;min-height:40px;background:#7b3fe4;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer",t);x.onclick=f;row.appendChild(x);return x}
b("Make image",function(){var q=inp.value.trim();if(q.length<5){out.textContent="Describe the picture first.";return}out.textContent="Making your picture…";post("/api/bizboost/design/image",{prompt:q}).then(function(j){if(!j.image){out.textContent=j.error||"No picture.";return}out.innerHTML="";var i=el("img","max-width:100%;border-radius:8px");i.src=j.image;out.appendChild(i);var a=el("a","display:inline-block;margin-top:6px;color:#cdb6ff","Download");a.href=j.image;a.download="design.jpg";out.appendChild(a);out.appendChild(el("div","opacity:.7;margin-top:4px",(j.left!=null?j.left+" free pictures left today":"")))}).catch(function(e){out.textContent=e.message})});
b("Write text",function(){var q=inp.value.trim();if(!q){out.textContent="Say what to write.";return}out.textContent="Writing…";post("/api/bizboost/studio/write",{prompt:q,current:last?last.value:""}).then(function(j){out.innerHTML="";out.appendChild(el("div","white-space:pre-wrap;background:#2a1a45;padding:8px;border-radius:8px",j.text));if(last){var u=el("button","margin-top:6px;background:#35214f;color:#fff;border:0;border-radius:8px;padding:8px 12px;cursor:pointer","Put in the field I was editing");u.onclick=function(){var pr=last.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(pr,"value").set.call(last,j.text);last.dispatchEvent(new Event("input",{bubbles:true}));out.textContent="Done."};out.appendChild(u)}}).catch(function(e){out.textContent=e.message})});
var s=b("Studio",function(){window.open(base()+"/studio","_blank")});s.style.background="#35214f";
p.appendChild(inp);p.appendChild(row);p.appendChild(out);
btn.onclick=function(){p.style.display=p.style.display==="none"?"block":"none"};
box=el("div");box.appendChild(btn);box.appendChild(p);document.body.appendChild(box)}
setInterval(function(){if(ok())mount();else if(box){box.remove();box=null}},1500)})();
