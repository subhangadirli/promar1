// Derive a repeating kiosk asset without changing any commissioned frame.
// The original single-play WebP remains untouched for historical baselines.
const fs = require('node:fs');
const path = require('node:path');
const input = path.join(__dirname, 'pin-brand-motion-v2.webp');
const output = path.join(__dirname, 'pin-brand-motion-loop-v3.webp');
const source = fs.readFileSync(input);
const cycle = 12000;
if (source.toString('ascii',0,4) !== 'RIFF' || source.toString('ascii',8,12) !== 'WEBP' ||
    source.readUInt32LE(4)+8 !== source.length) throw new Error('Invalid WebP container');
const frames = [];
let animOffset = -1;
for(let offset=12;offset+8<=source.length;) {
  const name=source.toString('ascii',offset,offset+4),size=source.readUInt32LE(offset+4),data=offset+8;
  if(data+size>source.length)throw new Error('Truncated WebP chunk');
  if(name==='ANIM') {
    if(size!==6||animOffset!==-1)throw new Error('Unexpected ANIM header');
    animOffset=data;
  }
  if(name==='ANMF') {
    if(size<16)throw new Error('Invalid ANMF header');
    frames.push({durationOffset:data+12,duration:source.readUIntLE(data+12,3)});
  }
  offset=data+size+(size%2);
}
const duration=frames.reduce((n,f)=>n+f.duration,0);
if(animOffset<0||!frames.length||duration>=cycle)throw new Error('Unexpected original animation');
const derived=Buffer.from(source),last=frames.at(-1);
// 0 = repeat indefinitely; add a still hold to the final frame.
derived.writeUInt16LE(0,animOffset+4);
derived.writeUIntLE(last.duration+cycle-duration,last.durationOffset,3);
fs.writeFileSync(output,derived);
console.log(JSON.stringify({frames:frames.length,originalDurationMs:duration,cycleMs:cycle,repeatPauseMs:cycle-duration,finalFrameMs:last.duration+cycle-duration}));
