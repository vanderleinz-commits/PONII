window.VanotchLife=(()=>{
  const island=document.querySelector('#island');let motion='normal',sound=true,priority=0,timeout,frame,context,audioCleanup,lookTimeout;
  const selectors={eyes:'.notch-eyes,.notch-sleepy-eyes,.eyes,.grumpy-eyes,.curious-eyes,.deadpan-eyes,.gengar-eyes,.live-eyes',brows:'.notch-brows,.live-brows',mouth:'.notch-beak,.notch-smirk,.notch-yawn,.beak,.mouth,.grumpy-frown,.curious-smile,.deadpan-mouth,.gengar-grin,.live-mouth',gaze:'.notch-gaze,.pupil,.grumpy-gaze,.curious-gaze,.deadpan-gaze,.live-gaze'};
  function refresh(){for(const [part,selector]of Object.entries(selectors))document.querySelectorAll(selector).forEach(el=>el.classList.add('react-'+part));}
  function react(kind){const level={task:4,disconnect:3,connect:2,play:1,pause:1,poke:1,welcome:1}[kind];if(!level||priority>level)return;priority=level;clearTimeout(timeout);island.dataset.reaction=kind;island.classList.remove('reaction-pulse');void island.offsetWidth;island.classList.add('reaction-pulse');timeout=setTimeout(()=>{delete island.dataset.reaction;island.classList.remove('reaction-pulse');priority=0;},kind==='welcome'?5500:kind==='task'?7000:kind==='disconnect'?2200:1600);}
  function configure(settings){motion=settings.motion;sound=settings.taskSound!==false;}
  async function chime(){
    if(!sound)return false;
    try{clearTimeout(audioCleanup);context??=new AudioContext();await context.resume();if(context.state!=='running')return false;const start=context.currentTime;
      [659.25,783.99,987.77].forEach((frequency,i)=>{const osc=context.createOscillator(),gain=context.createGain(),time=start+i*.15;osc.type='sine';osc.frequency.value=frequency;gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.055,time+.015);gain.gain.exponentialRampToValueAtTime(.0001,time+.25);osc.connect(gain);gain.connect(context.destination);osc.start(time);osc.stop(time+.27);osc.onended=()=>{osc.disconnect();gain.disconnect();};});audioCleanup=setTimeout(()=>{const old=context;context=null;Promise.resolve(old?.close()).catch(()=>{});},1100);return true;
    }catch{return false;}
  }
  function look(value){if(frame||motion==='minimal'||island.classList.contains('rolled')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;frame=requestAnimationFrame(()=>{frame=null;island.classList.add('tracking-cursor');island.style.setProperty('--look-x',Math.max(-1,Math.min(1,value.x))*3+'px');island.style.setProperty('--look-y',Math.max(-1,Math.min(1,value.y))*2+'px');clearTimeout(lookTimeout);lookTimeout=setTimeout(()=>{island.classList.remove('tracking-cursor');island.style.setProperty('--look-x','0px');island.style.setProperty('--look-y','0px');},2400);});}
  window.desktop.on('cursor-position',look);
  document.addEventListener('pointermove',event=>look({x:(event.clientX-innerWidth/2)/220,y:(event.clientY-32)/160}),{passive:true});
  document.querySelector('#capsule').addEventListener('pointerenter',()=>react('poke'));
  window.addEventListener('beforeunload',()=>{clearTimeout(timeout);clearTimeout(audioCleanup);clearTimeout(lookTimeout);cancelAnimationFrame(frame);context?.close();});
  return {refresh,react,configure,chime,look};
})();
