window.VanotchExtras=(()=>{
  let apps=[],feedback='',busy=false,monthOffset=0,onChange=()=>{},deviceStatus='connecting';
  let picking=false,catalog=[],filter='',scanning=false,catalogRequest=0;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={apps:'Fast App',calendar:'Kalender · Jam',camera:'Mirror · Kamera'};
  function catalogList(){const matches=catalog.filter(a=>a.name.toLocaleLowerCase().includes(filter.toLocaleLowerCase()));return matches.length?matches.map(a=>`<button data-extra-action="select-app" data-id="${esc(a.id)}" ${busy?'disabled':''}>${a.icon?`<img src="${esc(a.icon)}" alt="">`:`<i class="catalog-monogram" aria-hidden="true">${esc(a.name.slice(0,1))}</i>`}<span>${esc(a.name)}</span><small>${esc(a.source)}</small><b>+</b></button>`).join(''):`<p class="extra-feedback">${scanning?'Membaca aplikasi…':'Tidak ditemukan. Pilih berkas aplikasi lewat tombol di atas.'}</p>`;}
  function pickerView(){return `<section class="app-picker" aria-label="Pilih aplikasi"><div class="app-picker-heading"><button class="text-button" data-extra-action="close-picker">← Kembali</button><button class="text-button" data-extra-action="browse-app" ${busy?'disabled':''}>Pilih berkas lain ↗</button></div><input id="app-search" type="search" placeholder="Cari aplikasi di Desktop / Start Menu" aria-label="Cari aplikasi" value="${esc(filter)}"><p class="extra-feedback" role="status">${esc(feedback)}</p><div class="app-catalog">${catalogList()}</div></section>`;}
  function dial(){return `<div class="orbit-clock" aria-hidden="true"><span class="orbit-dot"></span><span class="clock-hand hours"></span><span class="clock-hand minutes"></span><span class="clock-hand seconds"></span><span class="clock-center"></span><i>12</i><i>3</i><i>6</i><i>9</i></div>`;}
  function mirror(compact,icon){return `<div class="calendar-mirror ${compact?'mirror-small':''}"><button data-extra-action="mirror" aria-label="Aktifkan Mirror kamera depan" aria-pressed="false"><span class="camera-orb"><video id="inline-mirror" autoplay playsinline muted hidden></video><span class="camera-orb-icon">${icon('mirror')}</span></span></button><span class="mirror-label">Mirror</span><span id="mirror-status" role="status">Kamera depan</span></div>`;}
  function calendar(compact,icon){
    const now=new Date(),month=new Date(now.getFullYear(),now.getMonth()+monthOffset,1),year=month.getFullYear(),m=month.getMonth();
    const title=month.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    if(compact){const monday=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7);return `<section class="calendar-compact"><div class="clock-card">${dial()}<div><time class="digital-clock"></time><span class="clock-date"></span></div></div><div class="week-card"><div><span>${esc(now.toLocaleDateString('en-GB',{month:'long',year:'numeric'}))}</span><button class="text-button" data-expand-tab="calendar">Month ${icon('arrow')}</button></div><div class="week-dates">${Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return `<span class="${d.toDateString()===now.toDateString()?'today':''}"><small>${['M','T','W','T','F','S','S'][i]}</small><b>${d.getDate()}</b></span>`;}).join('')}</div></div></section>`;}
    const start=(month.getDay()+6)%7,days=new Date(year,m+1,0).getDate();
    return `<section class="calendar-module"><div class="clock-card">${dial()}<time class="digital-clock"></time><span class="clock-date"></span><small class="clock-zone">${esc(Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' '))}</small></div><div class="month-card"><div class="month-heading"><button class="icon-button" data-extra-action="month" data-step="-1" aria-label="Previous month">${icon('chevronLeft')}</button><strong>${esc(title)}</strong><button class="icon-button" data-extra-action="month" data-step="1" aria-label="Next month">${icon('chevronRight')}</button></div><div class="month-grid">${['Sen','Sel','Rab','Kam','Jum','Sat','Min'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(start)}${Array.from({length:days},(_,i)=>`<span class="${year===now.getFullYear()&&m===now.getMonth()&&i+1===now.getDate()?'today':''}">${i+1}</span>`).join('')}</div><button class="text-button calendar-today" data-extra-action="today">Today</button></div></section>`;
  }
  function view(key,compact,icon){
    if(key==='calendar')return calendar(compact,icon);
    if(key==='camera')return `<section class="camera-module ${compact?'camera-compact':''}" aria-label="Mirror dan kamera"><div class="camera-preview">${mirror(compact,icon)}</div><div class="camera-options"><div class="camera-modes" role="group" aria-label="Mode kamera"><button data-camera-mode="mirror" aria-pressed="true">Mirror</button><button data-camera-mode="camera" aria-pressed="false">Kamera</button></div><p class="camera-help">Kamera depan laptop</p><button class="secondary" data-camera-action="capture" disabled>${icon('camera')} Ambil foto</button><span id="camera-feedback" role="status"></span></div></section>`;

    if(key==='apps')loadApps();
    if(key==='apps'&&picking)return pickerView();
    if(key==='apps')return `<section class="fast-module ${compact?'fast-compact':''}" aria-label="Fast App"><div class="fast-heading"><span>${apps.length}/5 aplikasi</span><button class="text-button" data-extra-action="add-app" ${apps.length>=5||busy?'disabled':''}>${icon('plus')} Tambah aplikasi</button></div><div class="fast-app-grid">${apps.map(a=>`<div class="fast-app"><button data-extra-action="launch-app" data-id="${esc(a.id)}" title="${esc(a.name)}${a.available?'':' · tidak ditemukan'}" ${busy?'disabled':''}>${a.icon?`<img src="${esc(a.icon)}" alt="">`:icon('apps')}<span>${esc(a.name)}</span>${a.available?'':'<small>Tambahkan ulang</small>'}</button><button class="remove-fast" data-extra-action="remove-app" data-id="${esc(a.id)}" aria-label="Hapus pintasan ${esc(a.name)}">×</button></div>`).join('')}${!apps.length?`<button class="fast-empty" data-extra-action="add-app" ${busy?'disabled':''}>${icon('plus')} Pilih aplikasi favoritmu</button>`:''}</div><p class="extra-feedback" role="status">${esc(feedback)}</p></section>`;
    return '';
  }
  function clock(){const now=new Date();for(const el of document.querySelectorAll('.digital-clock'))el.textContent=now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).replaceAll('.',':');for(const el of document.querySelectorAll('.clock-date'))el.textContent=now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'short'});for(const el of document.querySelectorAll('.orbit-clock')){el.style.setProperty('--hour',((now.getHours()%12)*30+now.getMinutes()/2)+'deg');el.style.setProperty('--minute',(now.getMinutes()*6+now.getSeconds()/10)+'deg');el.style.setProperty('--second',now.getSeconds()*6+'deg');}}
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-extra-action]');if(!b||b.disabled)return;const action=b.dataset.extraAction;
    if(action==='month'){monthOffset=Math.max(-1200,Math.min(1200,monthOffset+Number(b.dataset.step)));onChange('calendar');return;}
    if(action==='today'){monthOffset=0;onChange('calendar');return;}
    if(action==='mirror')return;
    if(action==='close-picker'){picking=false;feedback='';onChange('apps');return;}
    if(action==='add-app'){
      const ticket=++catalogRequest;picking=true;filter='';feedback='';scanning=true;onChange('apps');
      try{const result=await window.desktop.fastCatalog();if(ticket!==catalogRequest)return;catalog=result;}catch{feedback='Daftar aplikasi belum terbaca. Pilih berkas lain untuk menambahkan langsung.';}finally{if(ticket===catalogRequest){scanning=false;onChange('apps');document.querySelector('#app-search')?.focus();}}return;
    }
    if(busy)return;busy=true;feedback='';onChange('apps');
    try{
      if(action==='browse-app'||action==='select-app'){const result=await (action==='browse-app'?window.desktop.addFastApp():window.desktop.selectFastApp(b.dataset.id));apps=result.apps;feedback=result.error||'';if(!result.error&&apps.length){picking=false;}}
      if(action==='remove-app')apps=await window.desktop.removeFastApp(b.dataset.id);
      if(action==='launch-app'){const result=await window.desktop.launchFastApp(b.dataset.id);feedback=result.ok?'':result.error;}
    }catch{feedback='Belum berhasil. Coba lagi.';}finally{busy=false;onChange('apps');}
  });
  document.addEventListener('input',e=>{if(e.target.id==='app-search'){filter=e.target.value;const list=document.querySelector('.app-catalog');if(list)list.innerHTML=catalogList();}});
  let loaded=false,loading=false;
  function loadApps(){if(loaded||loading)return;loading=true;window.desktop.fastApps().then(value=>{apps=value;loaded=true;onChange('apps');}).catch(()=>{feedback='Pintasan belum dapat dibaca.';}).finally(()=>loading=false);}
  function release(){catalogRequest++;picking=false;catalog=[];filter='';scanning=false;}
  window.desktop.deviceStatus().then(value=>deviceStatus=value).catch(()=>deviceStatus='error');window.desktop.on('device-status',value=>{deviceStatus=value;const el=document.querySelector('#device-monitor-status');if(el)el.textContent=statusLabel();});
  const statusLabel=()=>deviceStatus==='ready'?'Device alerts ready':deviceStatus==='error'?'Device alerts unavailable · retrying':'Connecting device alerts…';
  return {view,clock,labels,statusLabel,release,configure:callback=>onChange=callback};
})();
