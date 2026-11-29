// Motion graphic. Hanya tampilan; data dan perhitungan ada di index.html.
(()=>{
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
const moving=document.documentElement.classList.contains('anim');

// Pita harga: menyalin angka yang tampil di halaman
const items=[['tBuy','Antam beli'],['tSell','Buyback'],['tGap','Selisih'],['lXau','Emas dunia /ons'],['lIdr','Kurs US$'],['lPrem','Premi Antam']];
const tk=document.createElement('div');tk.className='ticker';tk.title='Ketuk untuk jeda';
tk.innerHTML='<div class="belt">'+[0,1].map(n=>items.map(([id,l])=>`<span${n?' aria-hidden="true"':''}>${l} <b data-k="${id}">–</b></span>`).join('')).join('')+'</div>';
tk.onclick=()=>tk.classList.toggle('paused');
q('.hero').after(tk);
const sync=id=>{const el=document.getElementById(id);if(!el.dataset.counting)qa(`[data-k="${id}"]`,tk).forEach(b=>b.textContent=el.textContent)};
items.forEach(([id])=>{new MutationObserver(()=>sync(id)).observe(document.getElementById(id),{childList:true});sync(id)});

// Tandai menu sesuai bagian yang sedang dibaca
const strip=q('nav .strip'),targets=qa('nav .strip a').map(a=>q(a.getAttribute('href'))).concat(q('#hitung'),q('#sumber')).filter(Boolean);
targets.sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1);
let cur='';
function mark(){
  const line=innerHeight*.35;let id='atas';
  for(const t of targets)if(t.id!=='atas'&&t.getBoundingClientRect().top<line)id=t.id;
  if(id===cur)return;cur=id;
  qa('nav .links a:not(.btn)').forEach(a=>a.getAttribute('href')==='#'+id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
  const a=q('nav .strip a[aria-current]');if(a&&strip.clientWidth)strip.scrollTo({left:a.offsetLeft-strip.offsetLeft-(strip.clientWidth-a.offsetWidth)/2,behavior:'smooth'});
}
addEventListener('scroll',mark,{passive:true});addEventListener('resize',mark);mark();

if(!moving)return;

// Angka menghitung naik, sekali saat pertama terlihat
function countUp(el){
  const final=el.textContent,m=final.match(/^(\D*)(\d[\d.]*(?:,\d+)?)(.*)$/);
  if(!m)return false;
  const dec=(m[2].split(',')[1]||'').length,end=parseFloat(m[2].replace(/\./g,'').replace(',','.'));
  let last=final,t0;
  el.dataset.counting='1';
  const done=()=>{if(!el.dataset.counting)return;delete el.dataset.counting;if(el.textContent===last)el.textContent=final;sync(el.id)};
  const step=t=>{
    if(!el.dataset.counting)return;
    if(el.textContent!==last)return done(); // data baru masuk, jangan ditimpa
    t0??=t;const k=Math.min(1,(t-t0)/1500),v=end*(1-Math.pow(1-k,4));
    if(k>=1)return done();
    el.textContent=last=m[1]+v.toLocaleString('id-ID',{minimumFractionDigits:dec,maximumFractionDigits:dec})+m[3];
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);setTimeout(done,2200);return true;
}
items.forEach(([id])=>{
  const el=document.getElementById(id);let seen=false,ran=false;
  const go=()=>{if(seen&&!ran&&/\d/.test(el.textContent)){ran=true;countUp(el)}};
  const mo=new MutationObserver(()=>{go();if(ran)mo.disconnect()});mo.observe(el,{childList:true});
  new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){seen=true;go();o.disconnect()}}).observe(el);
});

// Garis grafik tergambar
function drawLines(){qa('#chart polyline').forEach(p=>{const n=p.getTotalLength();if(n)p.animate([{strokeDasharray:`${n} ${n}`,strokeDashoffset:n},{strokeDasharray:`${n} ${n}`,strokeDashoffset:0}],{duration:1800,easing:'cubic-bezier(.4,0,.2,1)'})})}
const chart=q('#chartWrap');
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting&&q('#chart polyline')){drawLines();o.disconnect()}},{threshold:.5}).observe(chart);
qa('[data-range]').forEach(b=>b.addEventListener('click',drawLines));
qa('[data-h]').forEach(b=>b.addEventListener('click',()=>{const f=qa('#bars .fill');f.forEach((x,i)=>x.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:900,delay:i*90,fill:'backwards',easing:'ease-out'}))}));
const u=q('.lane u');if(u)q('#proj').style.setProperty('--now',u.style.left);

// Panggung hero: radar dan debu emas
const img=q('.hero-img'),stage=document.createElement('div');stage.className='stage';img.before(stage);
const floor=document.createElement('div');floor.className='floor';floor.setAttribute('aria-hidden','true');
floor.innerHTML=[[24,38,.6],[70,30,1.7],[62,72,2.9],[30,66,4]].map(([x,y,d])=>`<i style="left:${x}%;top:${y}%;animation-delay:${d}s"></i>`).join('');
stage.append(floor,img);
const hero=q('.hero'),cv=document.createElement('canvas');cv.className='dust';cv.setAttribute('aria-hidden','true');hero.prepend(cv);
const c=cv.getContext('2d');let W,H,on=false,raf=0,prev=0;
const rnd=(a,b)=>a+Math.random()*(b-a);
const dots=Array.from({length:innerWidth<640?42:80},()=>({x:Math.random(),y:Math.random(),r:rnd(.5,2.1),v:rnd(.008,.035),p:rnd(0,6.3)}));
function size(){const d=Math.min(2,devicePixelRatio||1);W=hero.clientWidth;H=hero.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
new ResizeObserver(size).observe(hero);
function frame(t){
  const dt=Math.min(.05,(t-prev)/1000||0);prev=t;c.clearRect(0,0,W,H);
  for(const o of dots){o.y-=o.v*dt;if(o.y<-.02){o.y=1.02;o.x=Math.random()}
    c.globalAlpha=.2+.6*Math.abs(Math.sin(t/900+o.p));c.fillStyle='#f3d680';c.beginPath();c.arc(o.x*W+Math.sin(t/2200+o.p)*9,o.y*H,o.r,0,7);c.fill()}
  raf=on?requestAnimationFrame(frame):0;
}
new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on&&!raf){prev=0;raf=requestAnimationFrame(frame)}}).observe(hero);

// Garis kemajuan gulir
const bar=document.createElement('i');bar.id='prog';q('nav').append(bar);
const prog=()=>{const m=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${m>0?scrollY/m:0})`};
addEventListener('scroll',prog,{passive:true});prog();

// Kartu miring mengikuti kursor (hanya mouse)
if(matchMedia('(hover:hover) and (pointer:fine)').matches)qa('.cause,.world').forEach(el=>{
  el.classList.add('tilt');
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');el.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
});
})();
