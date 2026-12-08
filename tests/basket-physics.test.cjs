const test=require('node:test'),assert=require('node:assert/strict'),P=require('../app/basket-physics.js');
test('basket crossing accepts descending score only; pull controls aim and power',()=>{const start={x:170,y:180};const good=P.crossing(start,P.assistedPull(start));assert.ok(good.hit);assert.ok(Math.abs(good.x-440)<1);assert.equal(P.crossing(start,{x:20,y:10}),null);assert.equal(P.crossing(start,{x:10,y:90}).hit,false);assert.ok(P.velocity({x:-1000,y:1000}).x<600);assert.deepEqual(P.clampStart({x:-30,y:500}),{x:45,y:225});});

test('assisted throw scores from every legal court corner',()=>{for(const start of [{x:45,y:112},{x:45,y:225},{x:555,y:112},{x:555,y:225}])assert.equal(P.crossing(start,P.assistedPull(start)).hit,true,JSON.stringify(start));});

