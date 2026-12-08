(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SpaceBasket=factory();})(globalThis,()=>{
 const gravity=980, hoop={x:440,y:72,half:30};
 function velocity(pull){const length=Math.hypot(pull.x,pull.y),k=length>120?120/length:1;return {x:-pull.x*k*7,y:-pull.y*k*7};}
 function point(start,pull,t){const v=velocity(pull);return {x:start.x+v.x*t,y:start.y+v.y*t+gravity*t*t/2};}
 function crossing(start,pull){const v=velocity(pull),disc=v.y*v.y-2*gravity*(start.y-hoop.y);if(disc<0)return null;const t=(-v.y+Math.sqrt(disc))/gravity;if(t<=0||v.y+gravity*t<=0)return null;const p=point(start,pull,t);return {t,x:p.x,hit:Math.abs(p.x-hoop.x)<=hoop.half};}
 function clampStart(p){return {x:Math.max(45,Math.min(555,p.x)),y:Math.max(112,Math.min(225,p.y))};}
 function assistedPull(start){const t=.80;return {x:-(hoop.x-start.x)/t/7,y:(start.y+gravity*t*t/2-hoop.y)/t/7};}
 return {gravity,hoop,velocity,point,crossing,clampStart,assistedPull};
});

