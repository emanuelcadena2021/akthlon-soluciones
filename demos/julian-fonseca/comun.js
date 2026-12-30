/* Datos y comportamiento comunes de las 3 demos. Textos de MUESTRA: los llena la campaña. */
window.JF={
 nombre:'Julián Fonseca',pila:'Julián',apellido:'Fonseca',cargo:'Concejo de Piedecuesta',
 temas:['Seguridad','Empleo','Educación','Salud','Movilidad','Agua','Campo','Juventud','Cultura','Deporte'],
 ejes:[['Seguridad','Seguridad en barrios y veredas'],['Empleo','Empleo y emprendimiento'],['Educación','Educación y juventud'],['Salud','Salud cerca de la casa'],['Movilidad','Movilidad y vías'],['Agua','Agua y medio ambiente']],
 ejeTxt:t=>`Borrador: aquí va la propuesta de Julián sobre ${t.toLowerCase()}: qué llevará al Concejo y cómo le hará seguimiento.`,
 ejeDet:'Aquí van los pasos, en cuánto tiempo y cómo se va a medir. Lo escribe la campaña.',
 cards:[['Su historia','Borrador: de qué barrio o vereda es Julián, dónde estudió y en qué ha trabajado.'],['Piedecuesta','Borrador: lo que Julián ve en el municipio y lo que quiere cuidar.'],['Su promesa','Borrador: el compromiso que Julián hace con los piedecuestanos, en una frase.']],
 frase:'Aquí va la frase de Julián que mejor lo resume.',
 agenda:[['Encuentro en el barrio','Barrio por definir','Fecha por definir'],['Recorrido por la vereda','Vereda por definir','Fecha por definir'],['Charla con jóvenes','Lugar por definir','Fecha por definir']],
 concejo:'El Concejo aprueba los acuerdos del municipio, el presupuesto y el plan de desarrollo, y hace control político a la Alcaldía.'
};
(function(){
 const PAGES=[['ocampo-ruiz.html','Ocampo & Ruiz'],['nara.html','Nara'],['madero.html','Madero']];
 const here=location.pathname.split('/').pop()||'index.html';
 const q=new URLSearchParams(location.search).get('foto');
 let saved='1';try{saved=localStorage.getItem('jfFoto')||'1'}catch(e){}
 let foto=q==='2'||q==='1'?q:saved;
 function setFoto(n){foto=n;try{localStorage.setItem('jfFoto',n)}catch(e){}
  document.querySelectorAll('img[data-cand]').forEach(i=>i.src='img/candidato-'+n+'.webp');
  document.querySelectorAll('.demo-bar .sw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===n))}
 window.JF.tick=(el,list,sep)=>{let h='';for(let k=0;k<2;k++)list.forEach(t=>h+=`<span>${t}</span><b>${sep||'✦'}</b>`);el.innerHTML='<div>'+h+'</div>'};
 document.addEventListener('DOMContentLoaded',()=>{
  const bar=document.createElement('div');bar.className='demo-bar';bar.setAttribute('role','note');
  bar.innerHTML=`<span class="lg"><b>Demo de propuesta AKTHLON</b> · no es la página oficial del candidato · textos de muestra · foto creada con IA</span><span class="sh"><b>Demo AKTHLON</b> · no es la página oficial</span>
  <span class="sw" aria-label="Foto de muestra"><button data-f="1">Foto 1</button><button data-f="2">Foto 2</button></span>
  <span>${PAGES.map(([f,n])=>`<a href="${f}"${f===here?' aria-current="page"':''}>${n}</a>`).join(' · ')}</span>`;
  document.body.appendChild(bar);
  bar.querySelectorAll('.sw button').forEach(b=>b.onclick=()=>setFoto(b.dataset.f));
  setFoto(foto);
  document.querySelectorAll('[data-tick]').forEach(el=>JF.tick(el,JF.temas,el.dataset.tick||'✦'));
  document.querySelectorAll('form[data-demo]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const b=f.querySelector('button');b.textContent='Demo: este formulario todavía no envía datos'}));
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
  document.querySelectorAll('.rv').forEach(el=>io.observe(el));
  document.querySelectorAll('.h3d').forEach(initH3d);
 });
 function initH3d(h){
  const st=h.querySelector('.h3d-st'),ls=[...h.querySelectorAll('[data-d]')],img=h.querySelector('img[data-cand]');
  const go=()=>requestAnimationFrame(()=>h.classList.add('ready'));
  if(img.complete&&img.naturalWidth)go();else{img.addEventListener('load',go,{once:true});setTimeout(go,2500)}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let tx=0,ty=0,x=0,y=0,ptr=false,t0=performance.now();
  addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;ptr=true;tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
  (function f(t){
   if(!ptr){const s=(t-t0)/1000;tx=Math.sin(s*.6)*.55;ty=Math.cos(s*.45)*.35}
   x+=(tx-x)*.06;y+=(ty-y)*.06;
   const r=h.getBoundingClientRect(),sy=Math.max(0,Math.min(1,-r.top/Math.max(1,r.height)));
   if(r.bottom>0&&r.top<innerHeight){
    st.style.transform=`rotateY(${x*5}deg) rotateX(${-y*3.5}deg)`;
    ls.forEach(l=>{const d=+l.dataset.d*(innerWidth<820?.35:1);l.style.transform=`translate3d(${x*d*.35}px,${y*d*.22+sy*d*-1.6}px,${d}px) scale(${1+(d<0?0:sy*d/1600)})`});
   }
   requestAnimationFrame(f)})(t0);
 }
})();
