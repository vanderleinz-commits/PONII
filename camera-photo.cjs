function decodePhoto(value){
  if(typeof value!=='string'||value.length>6000000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))throw new Error('Foto tidak valid.');
  const bytes=Buffer.from(value.slice(22),'base64');
  if(bytes.length<33||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.toString('ascii',12,16)!=='IHDR')throw new Error('Foto tidak valid.');
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);if(!width||!height||width>4096||height>4096||width*height>12000000)throw new Error('Ukuran foto tidak valid.');
  return bytes;
}
module.exports={decodePhoto};
