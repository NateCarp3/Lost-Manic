{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const STORE='https://www.lostmaniac.com',still=matchMedia('(prefers-reduced-motion:reduce)');
const byId=Object.fromEntries(PIECES.map(p=>[p.id,p]));
const src=(p,side='f')=>`${self.ASSETS||''}img/${p.img}-${side}.webp`,usd=n=>'$'+n.toFixed(2);
const range=p=>p.sizes[0]+' to '+p.sizes.at(-1);
const arrow=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d<0?'M15 4 7 12l8 8':'m9 4 8 8-8 8'}"/></svg>`;
const sizes=(p,name,pick)=>`<fieldset class="sizes"><legend class="sr">Size for ${p.short}</legend>${p.sizes.map(s=>`<label><input type="radio" name="${name}" value="${s}" ${s===pick?'checked':''}><span>${s}</span></label>`).join('')}</fieldset>`;

/* ---- bag: kept in this browser, checks out through the real store's cart link ---- */
let bag={};try{bag=JSON.parse(localStorage.getItem('lm-bag'))||{}}catch{}
for(const k in bag)if(!byId[k.split('|')[0]])delete bag[k];
const dlg=$('#bag');
function drawBag(){
 const rows=Object.entries(bag).map(([k,n])=>{const[id,s]=k.split('|');return{k,n,s,p:byId[id]}}),count=rows.reduce((a,r)=>a+r.n,0);
 $('#count').textContent=count;
 $('#lines').innerHTML=rows.length?rows.map(r=>`<li><img src="${src(r.p)}" alt=""><div><b>${r.p.short}</b><small>Size ${r.s}</small><div class="qty"><button data-q="-1" data-k="${r.k}" aria-label="One less ${r.p.short}">−</button><output>${r.n}</output><button data-q="1" data-k="${r.k}" aria-label="One more ${r.p.short}">+</button></div></div><span>${usd(r.p.price*r.n)}</span></li>`).join(''):'<li class="none" style="display:block">Your bag is empty.</li>';
 $('#sum').textContent=usd(rows.reduce((a,r)=>a+r.n*r.p.price,0));
 const go=$('#checkout');go.hidden=!rows.length;
 go.href=STORE+'/cart/'+rows.map(r=>r.p.v[r.p.sizes.indexOf(r.s)]+':'+r.n).join(',');
 try{localStorage.setItem('lm-bag',JSON.stringify(bag))}catch{}
}
const add=(id,s)=>{const k=id+'|'+s;bag[k]=(bag[k]||0)+1};
const openBag=()=>{drawBag();if(!dlg.open)dlg.showModal()};
$('#openbag').onclick=openBag;$('#closebag').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close();const b=e.target.closest('[data-q]');if(b){const k=b.dataset.k,q=b.dataset.q;bag[k]+=+q;if(bag[k]<1)delete bag[k];drawBag();($(`[data-k="${k}"][data-q="${q}"]`)||$('#closebag')).focus()}};

/* ---- 1. line-up: Kade's row of people, one in colour at a time ---- */
const stage=$('.stage'),run=$('.run i'),n=PIECES.length;let cur=0,prev=[];
stage.insertAdjacentHTML('beforeend',PIECES.map((p,i)=>`<a class="look" data-i="${i}" data-k="${p.img}" href="#${p.id}" aria-label="${p.short}, ${usd(p.price)}"><img src="${src(p)}" alt="" draggable="false"></a>`).join(''));
const looks=$$('.look');
function place(){
 const w=stage.clientWidth,phone=innerWidth<=900;
 const X=phone?{'-4':-.7,'-3':-.4,'-2':-.12,'-1':.14,0:.5,1:.87,2:1.15}:{'-4':-.13,'-3':.055,'-2':.2,'-1':.355,0:.595,1:.83,2:.975};
 looks.forEach((el,i)=>{let d=((i-cur)%n+n)%n;if(d>2)d-=n;
  const jump=prev[i]!==undefined&&Math.abs(prev[i]-d)>2;
  if(jump){el.style.transition='none';el.style.opacity=0}
  el.style.transform=`translateX(${X[d]*w}px)`;el.style.zIndex=d?9-Math.abs(d):10;el.classList.toggle('on',!d);
  el.tabIndex=d?-1:0;
  if(jump){el.offsetWidth;el.style.transition='';el.style.opacity=1}prev[i]=d});
 const p=PIECES[cur];$('#now').textContent=p.short;$('#nowp').textContent=usd(p.price);$('#nowa').href='#'+p.id;
}
function tick(){run.classList.remove('go');run.offsetWidth;if(!still.matches)run.classList.add('go')}
const show=i=>{cur=(i+n)%n;place();tick()};
run.addEventListener('animationend',()=>show(cur+1));
stage.addEventListener('click',e=>{const a=e.target.closest('.look');if(a&&+a.dataset.i!==cur){e.preventDefault();show(+a.dataset.i)}});
$('#lprev').onclick=()=>show(cur-1);$('#lnext').onclick=()=>show(cur+1);
const line=$('#lineup'),hold=v=>line.classList.toggle('held',v);
line.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&hold(true));line.addEventListener('pointerleave',()=>hold(false));
line.addEventListener('focusin',e=>e.target.matches(':focus-visible')&&hold(true));line.addEventListener('focusout',()=>hold(false));
let x0=null;stage.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
stage.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>40)show(cur+(d<0?1:-1))},{passive:true});

/* ---- 2. build the fit ---- */
const fit={Tops:{i:0,s:'L'},Bottoms:{i:0,s:'L'}},of=k=>PIECES.filter(p=>p.kind===k);
const rails={Tops:$('.rail.t'),Bottoms:$('.rail.b')};
function panel(){
 const ps=['Tops','Bottoms'].map(k=>{const p=of(k)[fit[k].i];if(!p.sizes.includes(fit[k].s))fit[k].s=p.sizes.at(-1);return p});
 $('#chosen').innerHTML=ps.map((p,i)=>`<div><div class="row"><h3><a href="#${p.id}">${p.short}</a></h3><span>${usd(p.price)}</span></div>${sizes(p,'fit-'+p.kind,fit[p.kind].s)}</div>`).join('');
 $('#fitsum').textContent=usd(ps[0].price+ps[1].price);
}
for(const[k,r]of Object.entries(rails)){
 r.innerHTML=of(k).map((p,i)=>`<button data-i="${i}" data-k="${p.img}" class="${i?'':'on'}" aria-label="${p.short}"><img src="${src(p)}" alt=""></button>`).join('');
 const go=i=>{const b=r.children[Math.max(0,Math.min(r.children.length-1,i))];r.scrollTo({left:b.offsetLeft+b.offsetWidth/2-r.clientWidth/2,behavior:still.matches?'auto':'smooth'})};
 r.onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
 r.addEventListener('scroll',()=>{const c=r.scrollLeft+r.clientWidth/2;let best=0,m=1e9;[...r.children].forEach((b,i)=>{const d=Math.abs(b.offsetLeft+b.offsetWidth/2-c);if(d<m)m=d,best=i});
  if(best!==fit[k].i){fit[k].i=best;[...r.children].forEach((b,i)=>b.classList.toggle('on',i===best));panel()}},{passive:true});
 $$(`[data-rail=${k}]`).forEach(b=>b.onclick=()=>{const l=r.children.length;go((fit[k].i+ +b.dataset.d+l)%l)});
}
$('#chosen').onchange=e=>{fit[e.target.name.slice(4)].s=e.target.value};
$('#addfit').onclick=()=>{for(const k in fit)add(of(k)[fit[k].i].id,fit[k].s);openBag()};

/* ---- 3. the list: Kade's stock list, full-width band and a piece leaning in ---- */
const rows=$('#rows'),band=$('.band'),lean=$('.lean');let kind='All';
lean.innerHTML=PIECES.map(p=>`<img data-id="${p.id}" src="${src(p)}" alt="" loading="lazy">`).join('');
function mark(a){if(!a)return;$$('a',rows).forEach(r=>r.classList.toggle('on',r===a));
 band.style.height=a.offsetHeight+'px';band.style.transform=`translateY(${a.offsetTop}px)`;
 lean.style.transform=`translateY(${Math.max(-6,Math.min(rows.offsetHeight-lean.offsetHeight,a.offsetTop+a.offsetHeight/2-lean.offsetHeight/2))}px)`;
 $$('img',lean).forEach(i=>i.classList.toggle('on',i.dataset.id===a.dataset.id))}
function list(k){kind=k;const ps=PIECES.filter(p=>k==='All'||p.kind===k);
 rows.innerHTML=ps.map(p=>`<li><a class="grid" data-id="${p.id}" href="#${p.id}"><b>${p.short}</b><span class="s">${range(p)}</span><span class="f">${p.gsm}</span><span class="p">${usd(p.price)}</span></a></li>`).join('');
 $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===k));mark($('a',rows))}
rows.addEventListener('pointerover',e=>mark(e.target.closest('a')));rows.addEventListener('focusin',e=>mark(e.target.closest('a')));
$('.tabs').onclick=e=>{const b=e.target.closest('button');if(b)list(b.dataset.t)};

/* ---- sign-up ---- */
$('#signup').onsubmit=e=>{e.preventDefault();$('#msg').textContent='This is a preview, so nothing was sent. Sign-ups start when the site goes live.'};
{const h=self.claude?.hot,em=$('#email');h?.snapshot?.(()=>({email:em.value}));h?.ready?.(d=>{if(d?.email)em.value=d.email})}

/* ---- product page ---- */
let unit='in';
function table(p,on){if(!p.cm)return'';
 const f=v=>unit==='cm'?v:(v/2.54).toFixed(1);
 return`<section class="guide grid"><div class="h"><h2>Size guide</h2><p>Measured flat, in ${unit==='cm'?'centimeters':'inches'}.</p><button class="link" id="unit">Show ${unit==='cm'?'inches':'centimeters'}</button></div><div class="scroll" tabindex="0" role="region" aria-label="Size guide"><table><thead><tr><th>Size</th>${p.sizes.map(s=>`<th scope="col" class="${s===on?'on':''}">${s}</th>`).join('')}</tr></thead><tbody>${Object.entries(p.cm).map(([k,a])=>`<tr><th scope="row">${k}</th>${a.map((v,i)=>`<td class="${p.sizes[i]===on?'on':''}">${f(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`}
function product(p){
 let s='L';const mates=[...PIECES.filter(q=>q.kind!==p.kind),...PIECES.filter(q=>q.kind===p.kind&&q!==p)].slice(0,3),el=$('#product');
 el.innerHTML=`<div class="grid pp"><a class="link back" href="#shop">Back to all pieces</a>
 <div class="shots"><figure><img src="${src(p)}" alt="${p.alt}, front"></figure><figure><img src="${src(p,'b')}" alt="${p.short}, back"></figure></div>
 <div class="buy"><h1 tabindex="-1">${p.short}</h1><p class="cost">${usd(p.price)}</p><p>${p.text}</p>${sizes(p,'psize',s)}<button class="btn" id="addone"><span>Add to bag</span><span>${usd(p.price)}</span></button>
 <dl class="facts"><div><dt>Color</dt><dd>${p.color}</dd></div><div><dt>Fit</dt><dd>${p.fit}</dd></div><div><dt>Fabric weight</dt><dd>${p.gsm}</dd></div>${p.cm?'<div><dt>Care</dt><dd>Machine wash 30°C, tumble dry low, no bleach</dd></div>':''}<div><dt>Shipping</dt><dd>Shown at checkout before you pay</dd></div></dl></div></div>
 <div id="gd">${table(p,s)}</div>
 <section class="with grid"><h2>Wear it with</h2>${mates.map(q=>`<div class="card"><a href="#${q.id}"><div class="im"><img src="${src(q)}" alt=""></div><div class="row"><span>${q.short}</span><span>${usd(q.price)}</span></div></a></div>`).join('')}</section>`;
 const wire=()=>{const u=$('#unit');if(u)u.onclick=()=>{unit=unit==='cm'?'in':'cm';$('#gd').innerHTML=table(p,s);wire();$('#unit').focus()}};wire();
 el.onchange=e=>{if(e.target.name==='psize'){s=e.target.value;$('#gd').innerHTML=table(p,s);wire()}};
 $('#addone').onclick=()=>{add(p.id,s);openBag()};
}

/* ---- which page: #piece-name shows a piece, anything else is home ---- */
function route(first){
 const h=location.hash.slice(1),p=byId[h];if(dlg.open)dlg.close();
 const was=!$('#product').hidden;$('#home').hidden=!!p;$('#product').hidden=!p;
 if(p){product(p);scrollTo({top:0,behavior:'instant'});if(first!==true)$('#product h1').focus({preventScroll:true})}
 else{if(h==='tops'||h==='bottoms')list(h==='tops'?'Tops':'Bottoms');else if(h==='shop'&&!was)list('All');
  place();mark($('a.on',rows)||$('a',rows));
  const t=h==='tops'||h==='bottoms'?'shop':h;if(t&&$('#'+CSS.escape(t)))$('#'+CSS.escape(t)).scrollIntoView({behavior:was?'instant':'auto'});else if(was)scrollTo({top:0,behavior:'instant'})}
}
drawBag();panel();list('All');place();tick();route(true);
addEventListener('hashchange',route);
const refit=new ResizeObserver(()=>{if($('#home').hidden)return;place();mark($('a.on',rows))});refit.observe(document.body);
const film=$('#list video');if(still.matches)film.removeAttribute('autoplay');
else{const see=new IntersectionObserver(([e])=>e.isIntersecting?film.play().catch(()=>{}):film.pause());see.observe(film)}
}
