(function(){
const all=[...document.querySelectorAll('.hi')];
if(!('IntersectionObserver' in window))return;
document.documentElement.classList.add('pop');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.6});
all.forEach(h=>{io.observe(h);const c=h.querySelector('.cam');c.onclick=()=>{c.classList.remove('jump');void c.offsetWidth;c.classList.add('jump')}});
})();
