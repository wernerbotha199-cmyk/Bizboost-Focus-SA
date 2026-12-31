(function(){
const D=window.BBGAMES,$=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const say=(id,t)=>{$(id).textContent=t};
/* crossword */
(function(){const g=D.cw.grid,t=$('cw'),inp={};let dir='a';
const num={};D.cw.words.forEach(w=>num[w.r+','+w.c]=w.n);
g.forEach((row,r)=>{const tr=el('tr');row.forEach((ch,c)=>{const td=el('td',ch?'on':'off');if(ch){if(num[r+','+c])td.appendChild(el('i',null,num[r+','+c]));const i=el('input');i.maxLength=2;i.autocomplete='off';i.autocapitalize='characters';i.spellcheck=false;i.setAttribute('aria-label','Row '+(r+1)+' column '+(c+1));
i.oninput=()=>{i.value=i.value.slice(-1).toUpperCase();td.classList.remove('bad','good');if(i.value){const n=dir==='a'?inp[r+','+(c+1)]:inp[(r+1)+','+c];if(n)n.focus()}};
i.onfocus=()=>{const h=inp[r+','+(c-1)]||inp[r+','+(c+1)],v=inp[(r-1)+','+c]||inp[(r+1)+','+c];if(!h)dir='d';if(!v)dir='a';i.select()};
i.onclick=()=>{if(i.dataset.f){dir=dir==='a'?'d':'a'}i.dataset.f=1};i.onblur=()=>{delete i.dataset.f};
inp[r+','+c]=i;td.appendChild(i)}tr.appendChild(td)});t.appendChild(tr)});
['a','d'].forEach(d=>D.cw.words.filter(w=>w.d===d).forEach(w=>{const li=el('li',null,w.clue+' ('+w.w.length+')');li.value=w.n;$('cw-'+d).appendChild(li)}));
const each=f=>Object.keys(inp).forEach(k=>{const [r,c]=k.split(',');f(inp[k],g[r][c])});
$('cw-check').onclick=()=>{let ok=0,n=0;each((i,a)=>{n++;const td=i.parentNode;td.classList.remove('bad','good');if(i.value){td.classList.add(i.value===a?'good':'bad');if(i.value===a)ok++}});say('cw-msg',ok===n?'Solved! Well done.':ok+' of '+n+' letters correct.')};
$('cw-clear').onclick=()=>{each(i=>{i.value='';i.parentNode.classList.remove('bad','good')});say('cw-msg','')};})();
/* word search */
(function(){const g=D.ws.grid,t=$('ws'),cells=[],found=new Set();let first=null;
const init=()=>say('ws-msg','Tap the first letter of a word, then its last letter.');
g.forEach((row,r)=>{const tr=el('tr');cells[r]=[];[...row].forEach((ch,c)=>{const td=el('td'),b=el('button',null,ch);b.type='button';b.onclick=()=>pick(r,c);td.appendChild(b);cells[r][c]=b;tr.appendChild(td)});t.appendChild(tr)});
D.ws.words.forEach(w=>{const s=el('span',null,w);s.id='w-'+w;$('ws-list').appendChild(s)});
function pick(r,c){if(!first){first=[r,c];cells[r][c].classList.add('sel');return}
const [a,b]=first;cells[a][b].classList.remove('sel');first=null;if(a!==r&&b!==c){init();return}
const n=Math.max(Math.abs(r-a),Math.abs(c-b)),path=[];for(let k=0;k<=n;k++)path.push([a+Math.sign(r-a)*k,b+Math.sign(c-b)*k]);
const str=path.map(p=>g[p[0]][p[1]]).join(''),rev=[...str].reverse().join(''),w=D.ws.words.find(x=>x===str||x===rev);
if(!w){say('ws-msg','Not one of the words. Try again.');return}
found.add(w);path.forEach(p=>cells[p[0]][p[1]].classList.add('hit'));$('w-'+w).className='done';say('ws-msg',found.size===D.ws.words.length?'All words found! Well done.':'Found '+w+'. '+(D.ws.words.length-found.size)+' to go.')}
$('ws-clear').onclick=()=>{found.clear();first=null;cells.flat().forEach(b=>b.className='');D.ws.words.forEach(w=>$('w-'+w).className='');init()};init();})();
/* sudoku */
(function(){const [p,s]=D.su,t=$('su'),inp=[];
for(let r=0;r<9;r++){const tr=el('tr');for(let c=0;c<9;c++){const k=r*9+c,td=el('td'),i=el('input');i.inputMode='numeric';i.maxLength=2;i.autocomplete='off';i.setAttribute('aria-label','Row '+(r+1)+' column '+(c+1));if(p[k]!=='0'){i.value=p[k];i.readOnly=true;td.className='giv'}
i.oninput=()=>{i.value=i.value.replace(/[^1-9]/g,'').slice(-1);td.classList.remove('bad','good')};i.onfocus=()=>i.select();inp.push(i);td.appendChild(i);tr.appendChild(td)}t.appendChild(tr)}
const reset=()=>inp.forEach((i,k)=>{if(p[k]==='0'){i.value='';i.parentNode.className=''}});
$('su-check').onclick=()=>{let ok=0,left=0;inp.forEach((i,k)=>{if(p[k]!=='0')return;left++;const td=i.parentNode;td.className='';if(i.value){td.className=i.value===s[k]?'good':'bad';if(i.value===s[k])ok++}});say('su-msg',ok===left?'Solved! Well done.':ok+' of '+left+' squares correct.')};
$('su-clear').onclick=()=>{reset();say('su-msg','')};})();
/* quiz */
(function(){let score=0,done=0;const box=$('quiz');
function draw(){box.textContent='';score=done=0;say('qz-msg','');D.quiz.forEach((q,n)=>{const d=el('div','q');d.appendChild(el('p',null,(n+1)+'. '+q[0]));q[1].forEach((o,k)=>{const b=el('button','opt',o);b.type='button';b.onclick=()=>{if(d.dataset.done)return;d.dataset.done=1;done++;if(k===q[2]){score++;b.classList.add('good')}else{b.classList.add('bad');d.querySelectorAll('.opt')[q[2]].classList.add('good')}say('qz-msg',done===D.quiz.length?'You scored '+score+' out of '+D.quiz.length+'.':'')};d.appendChild(b)});box.appendChild(d)})}
$('qz-clear').onclick=draw;draw();})();
})();
