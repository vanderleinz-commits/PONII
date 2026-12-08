(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./brand.js'));else root.VanotchProfile=factory(root.YourSpaceBrand);})(globalThis,function(Brand){
  const clean=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24):'';
  const name=value=>clean(value)||'Ponii';
  function initial(value){const cleaned=clean(value);if(!cleaned)return 'P';const first=cleaned.split(/\s+/)[0];return (typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(first)][0].segment:Array.from(first)[0]).toLocaleUpperCase();}
  const photo=value=>typeof value==='string'&&value.length<=150000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:'';
  function brand(c){
    Brand.paint(c,128);
  }
  function avatar(value,image){if(photo(image))return image;const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');if(!clean(value)||clean(value)==='Ponii')brand(c);else{c.fillStyle='#c9b9ee';c.beginPath();c.arc(64,64,64,0,Math.PI*2);c.fill();c.fillStyle='#302b46';c.textAlign='center';c.textBaseline='middle';c.font='600 60px "Segoe UI", sans-serif';c.fillText(initial(value),64,67,100);}return canvas.toDataURL('image/png');}
  function welcome(value,hour=new Date().getHours()){return `Selamat ${hour<11?'pagi':hour<15?'siang':hour<18?'sore':'malam'}, ${name(value)}!`;}
  return {name,initial,photo,avatar,welcome};
});
