import * as THREE from 'three';
import {ISLAND_DEFS,SATELLITE_ISLETS} from './layout.js';

const islands=[...ISLAND_DEFS,...SATELLITE_ISLETS];
const lines=[[0,7,1,13,5,14,2,8,0],[0,9,3,12,2],[0,10,4,11,1],
  [4,16,18,6,17,15,12],[2,20],[4,18],[6,21],[0,19],[19,7]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const half=2.3;

// Render and collide with the same tread heights, including both landings.
export function makeSkyways(height){
  const paths=[];
  function shore(s,t){
    const k=s.radius*.68/distance(s,t);
    const x=(t.x-s.x)*k,z=(t.z-s.z)*k;
    return new THREE.Vector3(s.x+x,s.y+height(s,x,z)+.14,s.z+z);
  }
  for(const line of lines) for(let i=1;i<line.length;i++){
    const from=islands[line[i-1]],to=islands[line[i]];
    const a=shore(from,to),b=shore(to,from),length=distance(a,b);
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
    const n=Math.ceil(Math.max(length/1.18,Math.abs(b.y-a.y)/.31)),step=length/n;
    const points=Array.from({length:n+1},(_,j)=>{
      const p=a.clone().lerp(b,j/n);
      for(const s of [from,to]) if(distance(p,s)<s.radius*.94)
        p.y=Math.max(p.y,s.y+height(s,p.x-s.x,p.z-s.z)+.1);
      return p;
    });
    for(let j=1;j<=n;j++) points[j].y=Math.max(points[j].y,points[j-1].y-step*.95);
    for(let j=n-1;j>=0;j--) points[j].y=Math.max(points[j].y,points[j+1].y-step*.95);
    paths.push({from,to,a,b,dx,dz,length,step,n,points});
  }
  return paths;
}

export function project(path,p,margin=0){
  const x=p.x-path.a.x,z=p.z-path.a.z;
  const u=x*path.dx+z*path.dz;
  if(u< -margin || u>path.length+margin || Math.abs(x*path.dz-z*path.dx)>half+margin) return null;
  return path.points[THREE.MathUtils.clamp(Math.round(u/path.step),0,path.n)];
}

export function strollFloor(config,p,ceiling){
  let y=-Infinity,bridge=null,island=null;
  for(const s of config.islandColliders){
    if(distance(p,s)>=s.radius*.94) continue;
    const top=s.y+config.sampleIslandTopHeight(s,p.x-s.x,p.z-s.z);
    if(top<=ceiling && top>y){y=top;island=s;}
  }
  for(const path of config.bridgeSegs){
    const hit=project(path,p,.16);
    if(hit && hit.y<=ceiling && hit.y>y){y=hit.y;bridge=hit;}
  }
  return {y,bridge,island};
}

// Route through the two shores of each stair so turns happen over land.
export function walkingRoute(paths,p,to){
  const queue=[],seen=new Set();
  const start=islands.find(s=>distance(p,s)<s.radius*.94 && Math.abs(p.y-s.y)<12);
  if(start) queue.push({at:start,cost:0,points:[],edges:[]});
  else for(const path of paths){
    const hit=project(path,p,.25);
    if(!hit || Math.abs(p.y-hit.y)>6) continue;
    for(const [at,exit] of [[path.from,path.a],[path.to,path.b]])
      queue.push({at,cost:distance(p,exit),points:[hit,exit],edges:[path]});
  }
  while(queue.length){
    queue.sort((a,b)=>a.cost-b.cost);
    const cur=queue.shift();
    if(seen.has(cur.at)) continue;
    seen.add(cur.at);
    if(cur.at===to){
      const last=cur.points.at(-1)||p;
      const landing=new THREE.Vector3(to.x,to.y,to.z).lerp(last,.75);
      return {...cur,points:[...cur.points,landing]};
    }
    for(const edge of paths){
      const reverse=edge.to===cur.at;
      if(!reverse && edge.from!==cur.at) continue;
      const [a,b]=reverse?[edge.b,edge.a]:[edge.a,edge.b];
      queue.push({at:reverse?edge.from:edge.to,
        cost:cur.cost+distance(cur.points.at(-1)||p,a)+a.distanceTo(b),
        points:[...cur.points,a,b],edges:[...cur.edges,edge]});
    }
  }
  return null;
}

export function buildSkyways(paths){
  const group=new THREE.Group(),batch=[[],[],[]],dummy=new THREE.Object3D();
  function box(layer,p,w,h,d,color,yaw,pitch=0){
    dummy.position.copy(p);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(pitch,yaw,0,'YXZ');
    dummy.updateMatrix();
    batch[layer].push([dummy.matrix.clone(),color]);
  }
  for(const {points,step,n,dx,dz} of paths){
    const yaw=Math.atan2(dx,dz),spacing=Math.max(1,Math.round(4/step));
    for(let i=0;i<=n;i++){
      const p=points[i],next=points[i+1];
      const depth=Math.max(.26,Math.abs((next||points[i-1]).y-p.y)+.13);
      box(0,p.clone().setY(p.y-depth/2),half*2,depth,step+.015,i%2?'#bd8757':'#d6a471',yaw);
      for(const sign of [-1,1]){
        const stem=p.clone();
        stem.x+=sign*dz*(half-.12);
        stem.z-=sign*dx*(half-.12);
        if(i%spacing===0 || i===n){
          const gate=i===0 || i===n,h=gate?2.05:1.15;
          box(0,stem.clone().setY(p.y+h/2-.13),.2,h+.26,.2,'#694835',yaw);
          box(1,stem.clone().setY(p.y+h),.32,.16,.32,'#ffd182',yaw);
          if(gate || i%(spacing*3)===0){
            box(2,stem.clone().setY(p.y+h+.3),.32,.48,.32,gate?'#89ffed':'#ffdb87',yaw);
            box(1,stem.clone().setY(p.y+h+.6),.5,.14,.5,'#bd8443',yaw);
          }
        }
        if(next){
          const rise=next.y-p.y;
          const mid=stem.add(new THREE.Vector3(dx*step/2,rise/2,dz*step/2));
          box(1,mid.clone().setY(mid.y+1.04),.11,.13,Math.hypot(step,rise)+.03,'#efb669',yaw,-Math.atan2(rise,step));
        }
      }
    }
  }
  const cube=new THREE.BoxGeometry();
  batch.forEach((items,i)=>{
    const mat=i===2?new THREE.MeshBasicMaterial():new THREE.MeshStandardMaterial({roughness:.72,metalness:i===1?.34:0});
    const mesh=new THREE.InstancedMesh(cube,mat,items.length);
    items.forEach(([matrix,color],j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,new THREE.Color(color));});
    group.add(mesh);
  });
  group.visible=false;
  return group;
}
