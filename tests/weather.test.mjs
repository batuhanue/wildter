import test from 'node:test'
import assert from 'node:assert/strict'
import {weatherAt,spell,nextRain,groundOf,dice,forecast} from '../src/simulation/weather.ts'

test('the sky follows the clock and nothing else',()=>{
 for(const [d,m] of [[1,900],[4,130],[12,777]])assert.deepEqual(weatherAt(d,m),weatherAt(d,m))
 // Midnight does not cut a shower: the last minute of a day and the first of the next agree.
 for(let d=1;d<60;d++){const a=weatherAt(d,1439.99),b=weatherAt(d+1,0);for(const k of ['cloud','rain','wet'])assert.ok(Math.abs(a[k]-b[k])<.01,`gün ${d} ${k}`)}
})
test('the first morning is dry, the first shower comes after lunch',()=>{
 for(let m=0;m<13*60;m+=5)assert.equal(weatherAt(1,m).cloud,0)
 const w=weatherAt(1,15.5*60);assert.ok(w.rain>.4&&w.cloud>.99&&w.wet===1);assert.equal(groundOf(w),'wet')
 assert.ok(weatherAt(1,14*60).cloud>.5&&weatherAt(1,14*60).rain===0,'bulut yağmurdan önce toplanır')
 const after=weatherAt(1,18*60+40);assert.ok(after.rain===0&&after.wet>.4,'yer sonra kurur')
 assert.equal(groundOf(weatherAt(1,21*60)),'dry')
})
test('most hours stay sunny and nothing jumps',()=>{
 let grey=0,rain=0,n=0,last=weatherAt(1,0)
 for(let d=1;d<=120;d++)for(let m=0;m<1440;m+=2){
  const w=weatherAt(d,m);n++;grey+=w.cloud>.5;rain+=w.rain>.05
  for(const k of ['cloud','rain','wet','storm']){assert.ok(w[k]>=0&&w[k]<=1);assert.ok(Math.abs(w[k]-last[k])<.16,`${k} gün ${d} ${m}`)}
  last=w
 }
 assert.ok(rain/n>.08&&rain/n<.2,`yağmur payı ${(rain/n).toFixed(3)}`);assert.ok(grey/n<.27,`kapalı payı ${(grey/n).toFixed(3)}`)
})
test('the forecast agrees with the sky',()=>{
 for(let d=1;d<40;d++)for(const m of [0,400,800,1200]){
  const h=nextRain(d,m);if(h===Infinity)continue
  const t=m+h*60+(h?30:0),w=weatherAt(d+Math.floor(t/1440),t%1440);assert.ok(w.rain>.03||h===0&&w.cloud>.5,`gün ${d} ${m} ${h}`)
 }
 assert.equal(nextRain(1,540),5.5);let s=0;for(let i=0;i<4000;i++)s+=dice(i,1);assert.ok(Math.abs(s/4000-.5)<.03);assert.ok(spell(0)===null)
})

test('the radio says it in words',()=>{
 assert.equal(forecast(1,480),'14:30 sularında yağmur');assert.equal(forecast(1,16*60),'yağmur 17:30 gibi diner')
 for(let d=1;d<40;d++)for(const m of [30,500,900,1300]){
  const h=nextRain(d,m),say=forecast(d,m);assert.equal(/yok/.test(say),h>24,`${d} ${m} ${h} ${say}`);assert.equal(/diner/.test(say),h===0)
  if(h>0&&h<=24)assert.equal(/yarın/.test(say),m+h*60>=1440)
 }
})
