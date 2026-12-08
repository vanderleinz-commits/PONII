const fs=require('node:fs');
function readProfilePhoto(filename,nativeImage){
  if(fs.statSync(filename).size>10*1024*1024)throw new Error('Pilih foto berukuran maksimal 10 MB.');
  const image=nativeImage.createFromPath(filename);if(image.isEmpty())throw new Error('Foto tidak dapat dibaca. Gunakan PNG atau JPG.');
  const {width,height}=image.getSize(),side=Math.min(width,height);
  return image.crop({x:Math.floor((width-side)/2),y:Math.floor((height-side)/2),width:side,height:side}).resize({width:128,height:128,quality:'best'}).toDataURL();
}
module.exports={readProfilePhoto};
