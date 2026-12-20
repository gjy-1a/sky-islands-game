import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRunner} from '../src/parkour/runner.js';
import {createParkourCourse} from '../src/parkour/course.js';
import {sampleIslandTopHeight} from '../src/world/islands.js';
import {ISLAND_DEFS,SATELLITE_ISLETS} from '../src/world/layout.js';
import {makeSkyways,walkingRoute} from '../src/world/skyways.js';

const mock=new Proxy(()=>{},{get:()=>mock,apply:()=>mock});
globalThis.document={createElement:()=>({getContext:()=>mock})};
const scene=new THREE.Scene(),runner=createRunner(scene,{});
runner.setVisible(true);
const sound=new Proxy({},{get:()=>()=>{}});
const islands=[...ISLAND_DEFS,...SATELLITE_ISLETS];
const paths=makeSkyways(sampleIslandTopHeight);
const terrain={islandColliders:islands,sampleIslandTopHeight,bridgeSegs:paths};
const neutral={forward:0,back:0,left:0,right:0};
const spawn=(s,x=0,z=0)=>new THREE.Vector3(s.x+x,s.y+sampleIslandTopHeight(s,x,z)+.6,s.z+z);

function walk(start,points,dt,label){
  runner.fullReset(start);
  let i=0;
  function handle(type){
    if(type==='arrived') i++;
    assert.notEqual(type,'fall',label+' at waypoint '+i);
  }
  for(let t=0;i<points.length && t<150;t+=dt)
    runner.update(dt,t,neutral,0,null,sound,handle,points[i],terrain);
  assert.equal(i,points.length,label);
}

test('walk the 27 stairways in both directions',()=>{
  assert.equal(paths.length,27);
  for(const {from,to,a,b} of paths){
    walk(spawn(from),[a,b,spawn(to)],1/30,from.name+' -> '+to.name);
    walk(spawn(to),[b,a,spawn(from)],1/30,to.name+' -> '+from.name);
  }
});

test('all 462 walks between 22 destinations finish without falling',()=>{
  assert.equal(islands.length,22);
  for(const a of islands) for(const b of islands) if(a!==b){
    const start=spawn(a,Math.min(3.5,a.radius*.32),Math.min(10,a.radius*.36));
    walk(start,walkingRoute(paths,start,b).points,.05,a.name+' -> '+b.name);
  }
});

const course=createParkourCourse(scene,new Proxy({},{get:()=>new THREE.Texture()}));
course.setVisible(true);
test('stage numbers and collectible locations are distinct',()=>{
  assert.ok(course.platforms.length>300);
  assert.equal(course.totalCheckpoints,48);
  assert.ok(course.totalCrystals>120);
  assert.equal(course.stageNames.length,48);
  assert.equal(new Set(course.crystals.map(c=>c.pos.toArray().join(','))).size,course.totalCrystals);
  for(const [i,cp] of course.checkpoints.entries()) assert.equal(cp.index,i);
});

// Find viable individual jumps with moving platforms and hazards enabled.
function cross(a,b,phase,secondJumpFrame){
  const dt=1/60;
  course.reset();
  course.update(0,phase,a.baseZ);
  const spring=a.type==='bounce';
  const grapple=a.baseZ-b.baseZ>18 && a.d<10 && b.d<10;
  runner.fullReset(new THREE.Vector3(a.x,a.y+a.h/2,a.z-Math.max(0,a.d/2-2)));
  const s=runner.state;
  s.grounded=!spring;
  s.invulnTimer=0;
  s.queuedGrapple=grapple;
  s.queuedJump=!spring && !grapple;
  s.velocity.set(0,spring?a.bouncePower:0,-10.6);
  let bounced=false;
  for(let f=0;f<130;f++){
    course.update(dt,phase+(f+1)*dt,s.position.z);
    const dx=b.x-s.position.x,dz=b.z-s.position.z;
    const len=Math.max(1.6,Math.hypot(dx,dz));
    const control={...neutral,right:dx/len,forward:-dz/len};
    if(f===secondJumpFrame && !spring) s.queuedJump=true;
    runner.update(dt,f*dt,control,0,course,sound,(type,p)=>{
      if(type==='bounce' && p===b) bounced=true;
    });
    if(s.standingPlat===b || bounced) return true;
    if(s.falls || s.grounded) return false;
  }
  return false;
}

test('both forks and every new crossing have a playable landing',()=>{
  const next=course.platforms.filter(p=>p.baseZ<=-167.5);
  const seen=new Set(), failures=[];
  for(const left of [true,false]){
    const lane=next.filter(p=>p.baseZ>-190 || p.baseZ< -220 || (p.baseX<11.5)===left);
    for(let i=1;i<lane.length;i++){
      const a=lane[i-1],b=lane[i];
      const id=[a.baseX,a.baseZ,b.baseX,b.baseZ].join('/');
      if(seen.has(id)) continue;
      seen.add(id);
      if(![0,1,2,3].some(t=>[24,32,16,-1].some(frame=>cross(a,b,t,frame)))) failures.push(id);
    }
  }
  assert.equal(seen.size,next.length);
  assert.deepEqual(failures,[]);
});
test('airborne dash can be redirected on consecutive frames, held, and released',()=>{
  runner.fullReset(new THREE.Vector3(0,100,0));
  let n=0;
  function frame(input){
    runner.update(1/60,0,{...neutral,...input},0,null,sound,t=>{if(t==='dash')n++});
  }
  runner.state.queuedDash=true;
  frame({forward:1});
  runner.state.queuedDash=true;
  frame({right:1});
  assert.equal(n,2);
  assert.ok(runner.state.velocity.x>24);
  for(let i=0;i<120;i++)frame({dash:true,right:1});
  assert.ok(n>=10);
  assert.equal(runner.state.position.y,100);
  const count=n;
  for(let i=0;i<20;i++)frame({});
  assert.equal(n,count);
  assert.ok(runner.state.position.y<100);
});
test('held dash crosses open air between main islands, uphill and downhill',()=>{
  for(const open of [terrain,{...terrain,bridgeSegs:[]}]){
  const failures=[];
  for(const from of ISLAND_DEFS)for(const to of ISLAND_DEFS)if(from!==to){
    runner.fullReset(spawn(from));
    const p=runner.state.position;
    for(let i=0;i<1000;i++){
      const dx=to.x-p.x,dz=to.z-p.z;
      const d=Math.hypot(dx,dz);
      if(d<to.radius*.55)break;
      runner.update(1/30,i/30,{...neutral,dash:true,right:dx/d,forward:-dz/d},0,null,sound,null,null,open);
      if(runner.state.falls)break;
    }
    for(let i=0;i<65;i++)runner.update(1/30,i/30,neutral,0,null,sound,null,null,open);
    if(!runner.state.grounded || runner.state.falls || Math.hypot(p.x-to.x,p.z-to.z)>to.radius*.94)
      failures.push(from.name+'->'+to.name);
  }
  assert.deepEqual(failures,[]);
  }
});
test('freefall only resets below the entire stroll map, even without input',()=>{
  const s=runner.state;
  runner.fullReset(spawn(ISLAND_DEFS[6]));
  const safe=s.position.clone();
  s.position.set(260,85,270);
  while(s.position.y>-34){
    const last=s.position.y;
    runner.update(1/60,0,neutral,0,null,sound,null,null,terrain);
    assert.equal(s.falls,0);
    assert.ok(s.position.y<last);
  }
  for(let i=0;i<3 && !s.falls;i++) runner.update(1/60,0,neutral,0,null,sound,null,null,terrain);
  assert.equal(s.falls,1);
  assert.ok(s.position.distanceTo(safe)<.01);
});
test('jump from the crown to lower islands with direction only, no dash or teleport',()=>{
  const high=ISLAND_DEFS[6],s=runner.state;
  for(const fps of [20,30,60]) for(const target of [ISLAND_DEFS[0],ISLAND_DEFS[3],ISLAND_DEFS[4]]){
    const d=Math.hypot(target.x-high.x,target.z-high.z);
    const u=(target.x-high.x)/d,v=(target.z-high.z)/d;
    runner.fullReset(spawn(high,u*high.radius*.88,v*high.radius*.88));
    for(let i=0;i<fps;i++)runner.update(1/fps,i/fps,neutral,0,null,sound,null,null,terrain);
    assert.ok(s.grounded);
    s.queuedJump=true;
    let glided=false;
    for(let i=0;i<fps*16;i++){
      const x=target.x-s.position.x,z=target.z-s.position.z;
      const len=Math.hypot(x,z);
      const input=len<target.radius*.50?neutral:{...neutral,right:x/len,forward:-z/len};
      runner.update(1/fps,i/fps,input,0,null,sound,null,null,terrain);
      glided ||= s.gliding;
      if(s.grounded && s.landingIsland===target)break;
    }
    assert.ok(glided && !s.falls && s.grounded && s.landingIsland===target,
      [target.name,fps,s.falls,s.position.toArray()].join(' '));
  }
});
test('every practice gate restores the correct platform, including the old finish',()=>{
  const s=runner.state;
  for(const cp of course.checkpoints){
    course.reset(cp.index);
    const start=cp.pos.clone().add(new THREE.Vector3(0,.85,0));
    runner.fullReset(start);
    s.checkpointIndex=cp.index;
    for(let i=0;i<30;i++){
      course.update(1/60,i/60,s.position.z);
      runner.update(1/60,i/60,neutral,0,course,sound);
    }
    assert.equal(s.standingPlat.type,'checkpoint');
    assert.equal(s.standingPlat.group.parent.visible,true);
    assert.equal(s.checkpointIndex,cp.index);
    assert.equal(course.checkpoints.filter(c=>c.activated).length,cp.index+1);
    s.position.y=start.y-29;
    runner.update(1/60,1,neutral,0,course,sound);
    assert.equal(s.falls,1);
    assert.ok(s.position.distanceTo(start)<.01);
  }
  runner.fullReset(course.goalPos);
  let goal=false;
  runner.update(1/60,0,neutral,0,course,sound,type=>{if(type==='goal')goal=true});
  assert.ok(goal);
});
test('old 12-stage times and 24-stage times remain separate',async()=>{
  const {createRecordsManager}=await import('../src/ui/records.js');
  let json=JSON.stringify({courseLength:12,bestParkourTime:150,achievements:{first_beacon:123}});
  globalThis.window={localStorage:{getItem:()=>json,setItem:(_,raw)=>{json=raw;}}};
  try {
    const manager=createRecordsManager();
    assert.equal(manager.getData().bestParkourTime,null);
    assert.equal(manager.getData().legacyTwelveStageBest,150);
    manager.recordParkourWin(350,50);
    const restored=createRecordsManager().getData();
    assert.equal(restored.bestParkourTime,350);
    assert.equal(restored.legacyTwelveStageBest,150);
    assert.equal(restored.achievements.first_beacon,123);
  } finally { delete globalThis.window; }
});
