(() => {
"use strict"
const {sin,cos,PI}=Math, T=2*PI
function unit([x,y,z]){
  const l=Math.hypot(x,y,z)
  return [x/l,y/l,z/l]
}
function cross([x,y,z],[a,b,c]){return [y*c-z*b,z*a-x*c,x*b-y*a]}
function diff(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function trefoil(t){return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.11*sin(3*t)]}
function knot(t,u){
  const p=trefoil(t),next=trefoil(t+.001),prev=trefoil(t-.001)
  const axis=unit(diff(next,prev)),normal=unit(cross(axis,[0,0,1])),binormal=cross(axis,normal)
  const w=.67
  return p.map((x,i)=>x+w*cos(u)*normal[i]+w*sin(u)*binormal[i])
}
function roll([x,y,z],alpha,beta,gamma){
 let yy=y*cos(alpha)-z*sin(alpha),zz=z*cos(alpha)+y*sin(alpha)
 let xx=x*cos(beta)+zz*sin(beta),d=zz*cos(beta)-x*sin(beta)
 return [xx*cos(gamma)-yy*sin(gamma),yy*cos(gamma)+xx*sin(gamma),d]
}
function build(M=160,N=66){
  const xyz=[],indices=[]
  for(let j=0;j<M;j++) for(let i=0;i<N;i++){
    xyz.push(knot(T*j/M,T*i/N))
    const a=(j+1)%M*N
    indices.push([j*N+i,a+(i)%N,a+(i+1)%N,j*N+(i+1)%N])
  }
  return {xyz,indices}
}
function getFaces(mesh,angles){
 let points=mesh.xyz.map(p=>roll(p,...angles))
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
 for (const [x,y] of points){
   xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
 }
 const scale=Math.min(565/(xmax-xmin),465/(ymax-ymin)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2
 points=points.map(([x,y,z])=>[290+(x-cx)*scale,240+(y-cy)*scale,z*scale])
 const faces=[]
 for(let i=0;i<mesh.indices.length;i++){
  const ids=mesh.indices[i],a=points[ids[0]],b=points[ids[1]],c=points[ids[2]],d=points[ids[3]]
  const n=cross(diff(c,a),diff(d,b))
  if(n[2]>0)continue
  const [x,y,z]=unit(n),depth=(a[2]+b[2]+c[2]+d[2])*.25
  const illum=Math.max(0,Math.min(1, .36-.57*z+.16*x+.31*y+depth/910))
  faces.push({a,b,c,d,depth,illum})
 }
 return faces.sort((a,b)=>a.depth-b.depth)
}
function gradient(low,high,q){
 return 'rgb('+[0,1,2].map(i=>Math.round(low[i]+(high[i]-low[i])*q)).join(',')+')'
}
function colors(k){
 return [gradient([55,88,219],[253,254,255],k),gradient([10,32,162],[48,97,248],k),gradient([54,76,194],[195,206,255],k)]
}

// A tube follows the trefoil curve. Only outward-facing quads are painted.
const canvas=document.querySelector('#knot'),ctx=canvas.getContext('2d')
const reset=document.querySelector('#reset'),hint=document.querySelector('#hint')
const mesh=build(), start=[.37,-.1,.44], angles=start.slice()
const light=Array.from({length:101},(_,i)=>colors(i/100))
const dark=Array.from({length:101},(_,i)=>{
  const k=i/100
  return [gradient([22,34,73],[51,80,163],k),gradient([77,111,220],[189,217,255],k),gradient([48,72,132],[92,134,235],k)]
})
let frame
function draw(){
  const palette=document.documentElement.dataset.theme==='dark'?dark:light
  const width=canvas.getBoundingClientRect().width
  const pixels=Math.round(Math.min(1800,Math.max(720,width*Math.max(devicePixelRatio,2))))
  if(canvas.width!==pixels){
    canvas.width=pixels
    canvas.height=Math.round(pixels*480/580)
  }
  ctx.setTransform(canvas.width/580,0,0,canvas.height/480,0,0)
  ctx.clearRect(0,0,580,480)
  ctx.lineJoin='round'
  const faces=getFaces(mesh,angles)
  for (const {a,b,c,d,illum} of faces){
    const [fill,contour,transverse]=palette[Math.round(100*illum)]
    ctx.beginPath()
    ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(d[0],d[1]); ctx.closePath()
    ctx.fillStyle=fill; ctx.fill()
    ctx.strokeStyle=transverse; ctx.lineWidth=.86; ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1])
    ctx.strokeStyle=contour; ctx.lineWidth=1.1; ctx.stroke()
  }
}
function requestDraw(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
function changed(away=true){
  hint.hidden=away
  reset.hidden=!away
  requestDraw()
}
function home(){angles.splice(0,3,...start);changed(false)}
reset.addEventListener('click',()=>{home(); canvas.focus({preventScroll:true})})
let drag
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0 || !event.isPrimary) return
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,a:angles[0],b:angles[1]}
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId) return
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y
  if(Math.hypot(dx,dy)<2)return
  const ratio=PI/canvas.clientWidth
  angles[0]=drag.a-dy*ratio; angles[1]=drag.b+dx*ratio
  changed()
})
canvas.addEventListener('lostpointercapture',()=>drag=null)
canvas.addEventListener('keydown',event=>{
 const delta={ArrowLeft:[0,-.13],ArrowRight:[0,.13],ArrowUp:[.13,0],ArrowDown:[-.13,0]}[event.key]
 if(event.key==='Home'){event.preventDefault();home();return}
 if(!delta)return
 event.preventDefault()
 angles[0]+=delta[0];angles[1]+=delta[1]
 changed()
})
new ResizeObserver(requestDraw).observe(canvas)
window.addEventListener('colorchange',requestDraw)
draw()

})();
