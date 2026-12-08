window.VanotchMirror=(()=>{
  let stream=null,busy=false,visible=false,request=0,mode='mirror',saving=false,feedback='',message='Klik bulatan untuk menyalakan kamera laptop.';
  function paint(){
    const video=document.querySelector('#inline-mirror'),button=document.querySelector('[data-extra-action="mirror"]'),status=document.querySelector('#mirror-status');
    if(video){video.hidden=!stream;if(stream && video.srcObject!==stream){video.srcObject=stream;video.play().catch(()=>{});}}
    if(button){button.classList.toggle('mirror-active',!!stream);button.classList.toggle('mirror-loading',busy);button.setAttribute('aria-pressed',String(!!stream));button.setAttribute('aria-label',stream?'Matikan Mirror':busy?'Menghubungkan kamera':'Aktifkan Mirror');button.disabled=busy;}
    const description=button?.querySelector(':scope > span:last-child');if(description && !description.classList.contains('camera-orb'))description.textContent=stream?'Klik lagi untuk mematikan.':busy?'Menyiapkan kamera…':'Klik bulatan untuk mulai.';
    if(status){status.title=message;status.textContent=busy?'Menyiapkan…':stream?'Kamera laptop aktif':message;}
    document.querySelector('.camera-module')?.classList.toggle('camera-mode',mode==='camera');
    document.querySelectorAll('[data-camera-mode]').forEach(el=>{el.setAttribute('aria-pressed',String(el.dataset.cameraMode===mode));});
    const capture=document.querySelector('[data-camera-action="capture"]');if(capture){capture.hidden=mode!=='camera';capture.disabled=!stream||busy||saving;capture.textContent=saving?'Menyimpan…':'Ambil foto';}
    const label=document.querySelector('.mirror-label');if(label)label.textContent=mode==='camera'?'Kamera':'Mirror';
    const result=document.querySelector('#camera-feedback');if(result)result.textContent=feedback;
  }
  function stop(){request++;if(stream)stream.getTracks().forEach(track=>track.stop());stream=null;busy=false;message='Klik bulatan untuk menyalakan kamera laptop.';window.desktop.revokeMirror().catch(()=>{});paint();}
  async function capture(){
    const video=document.querySelector('#inline-mirror');if(!stream||saving||mode!=='camera'||!video?.videoWidth)return;
    saving=true;feedback='';paint();
    try{const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d').drawImage(video,0,0);const result=await window.desktop.saveCameraPhoto(canvas.toDataURL('image/png'));feedback=result.canceled?'Penyimpanan dibatalkan.':result.ok?'Foto tersimpan.':result.error||'Foto belum bisa disimpan.';}catch{feedback='Foto belum bisa disimpan. Coba lagi.';}finally{saving=false;paint();}
  }
  async function toggle(){
    if(stream){stop();return;}if(busy)return;busy=true;const ticket=++request;paint();
    try{
      await window.desktop.authorizeMirror();
      const value=await window.VanotchFrontCamera.open(navigator.mediaDevices);
      if(ticket!==request || !visible){value.getTracks().forEach(track=>track.stop());return;}
      stream=value;message='Kamera depan aktif · klik bulatan untuk mematikan.';
      value.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===value){stop();message='Kamera terputus. Klik bulatan untuk mencoba lagi.';paint();}}));
    }catch(error){if(ticket===request){message=({NotAllowedError:'Izin kamera belum diberikan. Aktifkan akses kamera untuk aplikasi desktop di Windows.',NotFoundError:'Kamera laptop tidak ditemukan. Kamera Phone Link tidak digunakan. Periksa izin kamera di Windows.',NotReadableError:'Kamera sedang dipakai atau belum siap. Tutup kamera di aplikasi lain lalu coba lagi.',AbortError:'Kamera belum siap. Klik bulatan untuk mencoba lagi.'})[error.name]||'Kamera belum bisa dibuka. Coba lagi.';await window.desktop.revokeMirror().catch(()=>{});}}
    finally{if(ticket===request){busy=false;paint();}}
  }
  document.addEventListener('click',e=>{const choice=e.target.closest('[data-camera-mode]');if(choice){mode=choice.dataset.cameraMode;feedback='';paint();return;}if(e.target.closest('[data-camera-action="capture"]'))capture();if(e.target.closest('[data-extra-action="mirror"]'))toggle();});
  window.addEventListener('beforeunload',()=>{if(stream)stream.getTracks().forEach(t=>t.stop());});
  return {sync(value){visible=value;if(!value&&(stream||busy))stop();else paint();},stop};
})();
