// t throttle ign starter holdRpm holdNm  (hold 0 = engine free, idles on its own)
const [idle,top]=process.argv.slice(2).map(Number)
const k=[];let last
// Each key first repeats the previous state just before t, so changes step instead of ramp;
// ramp:true keys glide from the previous one (load pulls and engine braking).
const key=(...a)=>{const ramp=a.length>6&&a.pop();if(last&&!ramp)k.push([a[0]-.02,...last.slice(1)].join(' '));k.push(a.join(' '));last=a}
key(0,0,0,1,0,0)           // key turned: starter only
key(.85,.12,1,1,0,0)       // fuel and spark
key(1.15,0,1,0,0,0)        // starter out, catches, settles to its own idle
key(5,.4,1,0,0,0)          // light blip
key(5.25,0,1,0,0,0)
key(7.4,.75,1,0,0,0)       // bigger blip
key(7.75,0,1,0,0,0)
key(10.6,.3,1,0,idle+60,0) // clutch out: the load holds the engine
key(11.2,1,1,0,idle+200,0,true) // full throttle, climbing under load
key(19.5,1,1,0,top,0,true)
key(19.65,0,1,0,top,0)     // lift off: engine braking down
key(24.4,0,1,0,idle+250,0,true)
key(24.6,0,1,0,0,0)        // clutch in: back to idle
key(27.5,0,0,0,0,0)        // key off
key(29.5,0,0,0,0,0)
console.log(k.join('\n'))
