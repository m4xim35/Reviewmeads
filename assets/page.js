{ // page behaviour that works even if 3D can't load
  const $=s=>document.querySelector(s), dog=$('#dog'), fb=$('#flip');
  fb.onclick=()=>{const o=dog.classList.toggle('old');fb.setAttribute('aria-pressed',o);fb.textContent=o?'Back to the new one':'Show the 2009 version'};
  $('#f').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target,m=$('#msg'),b=f.querySelector('button');b.disabled=true;m.textContent='Sending...';
    try{const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}});if(!r.ok)throw 0;(window.dataLayer=window.dataLayer||[]).push({event:f.need.value==='Google Ads setup'?'quote_form_submit':'design_form_submit',form_id:'designForm'});f.reset();m.textContent="Got it. I'll email you with your design."}
    catch{m.textContent="That didn't send. Email me at maxilefcourt12@gmail.com instead."}
    b.disabled=false});
  // tilt each mockup as it scrolls in, and lean it toward the pointer
  const cons=[...document.querySelectorAll('.con')],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let px=0,py=0,q=0;
  const tilt=()=>{q=0;if(calm)return;const h=innerHeight;for(const c of cons){const t=c.getBoundingClientRect().top;if(t>h*1.1)continue;const k=Math.max(0,Math.min(1,t/h)),m=c.querySelector('.mock').style;m.setProperty('--rx',(k*38-py*3)+'deg');m.setProperty('--ry',(px*5)+'deg');m.setProperty('--s',1-k*.22)}};
  const ask=()=>q||(q=requestAnimationFrame(tilt));
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1;ask()}},{passive:true});tilt();
}
