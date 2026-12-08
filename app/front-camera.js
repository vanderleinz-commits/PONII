(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.VanotchFrontCamera=factory();})(globalThis,function(){
  const rear=label=>/\b(back|rear|environment|world)\b|belakang/i.test(label||'');
  const remote=label=>/phone\s*link|link\s*to\s*windows|connected\s*camera|cross[ -]?device|windows\s*mobile|mobile\s*devices|continuity\s*camera|virtual|\b(phone|mobile|android|iphone|redmi|xiaomi|galaxy|pixel|droidcam|iriun|epoccam|camo|obs)\b|snap camera/i.test(label||'');
  const infrared = label => /\b(?:ir|infrared|windows hello)\b/i.test(label || '');
  function rank(label = '') {
    if (rear(label) || remote(label) || infrared(label)) return -100;
    if (/integrated|built[ -]?in|internal|laptop|chicony|sunplus|bison|facetime/i.test(label)) return 40;
    if (/\b(front|user)\b|depan/i.test(label)) return 30;
    if (/usb.*camera|\b(logitech|webcam)\b|hd.*camera|^fake_device_\d+$/i.test(label)) return 10;
    return 0;
  }
  const choose=devices=>devices.filter(d=>d.kind==='videoinput'&&d.deviceId&&rank(d.label)>0).sort((a,b)=>rank(b.label)-rank(a.label))[0];
  function constraints(device){return {audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:{ideal:'user'},...(device?{deviceId:{exact:device.deviceId}}:{})}};}
  async function open(media){
    const devices=await media.enumerateDevices().catch(()=>[]),preferred=choose(devices);let value;
    // Never open the Windows default to discover labels: that can activate Phone Link.
    if(!preferred)throw new DOMException('Kamera depan laptop tidak ditemukan. Kamera ponsel tidak digunakan.','NotFoundError');
    value=await media.getUserMedia(constraints(preferred));
    try{
      const selected=value.getVideoTracks()[0],actual=selected?.getSettings?.()||{},label=selected?.label||devices.find(d=>d.deviceId===actual.deviceId)?.label||'';
      if(!selected||actual.facingMode==='environment'||rear(label)||remote(label)||infrared(label)||(actual.deviceId&&actual.deviceId!==preferred.deviceId))throw new DOMException('Kamera depan laptop tidak ditemukan. Kamera ponsel tidak digunakan.','NotFoundError');
      return value;
    }catch(error){value.getTracks().forEach(t=>t.stop());throw error;}
  }
  return {rear,remote,rank,choose,constraints,open};
});
