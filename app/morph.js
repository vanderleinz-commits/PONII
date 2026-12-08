/* The curtain owns roll height. Only panel changes use a captured height. */
window.PoniiMorph=(()=>{
 const root=document.querySelector('#island');let animation,frame,captured=null,lastModule='';
 const reduced=()=>document.body.dataset.motion==='minimal'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function capture(){captured={height:root.getBoundingClientRect().height,mode:root.dataset.surface};}
 function sync(mode,module){
   root.dataset.surface=mode;
   if(module&&module!==lastModule){lastModule=module;const el=document.querySelector('#content:not([hidden]),#compact-content:not([hidden])');if(el&&!reduced())el.animate([{opacity:.3,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});}
   cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
     frame=null;const before=captured;captured=null;
     animation?.cancel();animation=null;root.classList.remove('morphing');
     // CSS alone owns face/rolled transitions, including rapid reversal.
     if(!before||['face','rolled'].includes(mode)||reduced())return;
     const to=root.getBoundingClientRect().height;
     if(!before.height||Math.abs(before.height-to)<2)return;
     root.classList.add('morphing');const current=root.animate([{height:before.height+'px'},{height:to+'px'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'});animation=current;
     const done=()=>{if(animation===current){animation=null;root.classList.remove('morphing');}};current.onfinish=done;current.oncancel=done;
   });
 }
 window.addEventListener('beforeunload',()=>{cancelAnimationFrame(frame);animation?.cancel();});
 return {sync,capture};
})();
