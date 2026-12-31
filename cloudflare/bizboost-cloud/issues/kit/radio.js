(function(){
const box=document.getElementById('radio');if(!box)return;
const btn=document.getElementById('radio-btn'),msg=document.getElementById('radio-msg');
const a=new Audio();a.loop=true;a.volume=.7;
let auto=true,ready=false;
const url=box.dataset.src;
const show=()=>{const on=!a.paused;box.classList.toggle('on',on);btn.textContent=on?'❚❚':'▶';btn.setAttribute('aria-label',on?'Pause the music':'Play the music');msg.textContent=on?'Now playing: Enter the Party':'Tap to play our New Year track'};
a.onplay=a.onpause=show;
function stopAuto(){auto=false;['click','touchend','keydown'].forEach(t=>document.removeEventListener(t,first,true))}
function play(){return a.play().then(stopAuto).catch(()=>{})}
function first(e){if(auto&&ready&&!box.contains(e.target))play()}
btn.onclick=()=>{stopAuto();if(!a.src)a.src=url;a.paused?a.play().catch(()=>{}):a.pause()};
['click','touchend','keydown'].forEach(t=>document.addEventListener(t,first,true));
fetch(url).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{a.src=URL.createObjectURL(b);ready=true;if(window.top===window)play()}).catch(()=>{a.src=url;ready=true});
show();
})();
