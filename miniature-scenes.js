import {WoodModel} from './miniature.js'

// Dimensions in scene units. All models share the same materials, light and scale details.
const ivory='#fffdf5', birch='#f2d39c', oak='#d49b5e', cedar='#95562f', paper='#fffefa', ash='#f4e7d1', glass='#76aec3', bronze='#634b38', blue='#255acc', dark='#224164', sky='#60beed', hot='#ff823d', grass='#92ba65', cool='#2098ef'
const {cos,sin,PI}=Math, tau=PI*2
const tint=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function rect(w,d,r,n=6){
 r=Math.min(w/2-.0001,d/2-.0001,r)
 return times(4,k=>times(n+1,i=>{
  const a=(k+i/n)*PI*.5
  return [(k===0||k===3?1:-1)*(w/2-r)+r*cos(a),(k<2?1:-1)*(d/2-r)+r*sin(a)]
 })).flat()
}
function plate(m,x,y,z,w,h,d,r,c=ivory,mat=0,n=6){
 if(Math.min(h,d,w)<=.00001)return
 if(!r)return m.box(x,y,z,w,h,d,c,mat)
 const top=rect(w,d,r,n).map(([u,v])=>[u+x,y+h,v+z]),bot=top.map(([a,,b])=>[a,y,b])
 m.face(top,c,mat,[0,1,0]);m.face(bot,c,mat,[0,-1,0])
 top.forEach((p,i)=>{
  const j=(i+1)%top.length,a=top[j][2]-p[2],b=p[0]-top[j][0],l=Math.hypot(a,b)||1
  m.face([bot[i],p,top[j],bot[j]],c,mat,[a/l,0,b/l])
 })
}
function seed(w,d,h){
 const m=new WoodModel(w,d,h),r=Math.min(w,d)*.16
 plate(m,0,-.43,0,w-.21,.18,d-.21,r,bronze)
 plate(m,0,-.34,0,w-.06,.23,d-.06,r,birch)
 plate(m,0,-.22,0,w,.22,d,r,ivory,0,10)
 paving(m,w,d,r)
 return m
}
function dots(m,x,y,z,r,c,mat=1,v=1,sides=7,bands=4){
 const a=times(bands+1,i=>times(sides,j=>{
  const t=(j+(i%2)*.45)*tau/sides,f=(i/bands-.5)*PI
  return [x+r*cos(f)*cos(t),y+r*sin(f)*v,z+r*cos(f)*sin(t)]
 }))
 for(let i=0;i<bands;i++)for(let j=0;j<sides;j++){
  const k=(j+1)%sides
  if(i>0)m.face([a[i][j],a[i+1][j],a[i][k]],c,mat)
  if(i<bands-1)m.face([a[i][k],a[i+1][j],a[i+1][k]],c,mat)
 }
}
function tree(m,x,y,z,h,variant=0){
 const color=['#73a652','#a1bb57','#638d52','#85ab4e'][variant%4]
 m.tube([x,y,z],[x,y+h*.8,z],h*.032,cedar,0,6,h*.014)
 for(let j=0;j<5;j++){
  const r=h*(j===4?0:.185),a=j*2.4+variant*4
  const p=[x+r*cos(a),y+h*(.56+j*.073),z+r*sin(a)]
  if(j<4)m.tube([x,y+h*(.24+j*.07),z],p,h*.014,bronze,0,5,.006)
  plantedCrown(m,p,h,color,j)
 }
}
function bed(m,x,y,z,w,d,h,variant=0){
 plate(m,x,y,z,w,h,d,Math.min(w,d)*.43,birch,0,4)
 plate(m,x,y+h,z,w*.97,.036,d*.97,Math.min(w,d)*.43,grass,1,4)
 plantDetails(m,x,y,z,w,d,h)
 const n=Math.min(15,Math.ceil(Math.max(w,d)/Math.min(w,d)*2.8))
 for(let i=0;i<n;i++){
  const t=((i+.5)/n-.5)*.9
  dots(m,x+(w>d?t:Math.sin(i)*.18)*w,y+h+.05,z+(w>d?Math.cos(i)*.19:t)*d,Math.min(w,d)*(.17+.1*Math.abs(sin(7*i+variant))),['#719b53','#9fbb61','#578550'][(i+variant)%3],1,.9,5,3)
 }
}
function steps(m,x,y,z,w,h,n=4,deep=.34){
 for(let i=0;i<n;i++)plate(m,x,y+i*h/n,z-i*deep*.5,w-.085*i,h/n,deep*(n-i),.13,i===n-1?ivory:ash,0,2)
}
function trail(m,a,b,colour,width=2,curve=0){
 const pts=times(13,i=>a.map((p,k)=>p+(b[k]-p)*i/12+(k===1?curve:0)*sin(PI*i/12)))
 m.flow(pts,colour,width)
}
function PV(m,x,y,z,angle,i){
 const pt=(u,v,h=0)=>[x+u,y+h*cos(angle)-v*sin(angle),z+v*cos(angle)+h*sin(angle)]
 const square=(w,d,h)=>[pt(-w,-d,h),pt(-w,d,h),pt(w,d,h),pt(w,-d,h)]
 const up=[0,cos(angle),sin(angle)],outline=square(.543,.965,.054)
 m.selectable.push(outline)
 m.box(x,y-.07-.965*sin(angle),z,.75,.064,1.12,bronze)
 for(const a of [-.41,.41])m.tube([x+a,y-.965*sin(angle)-.07,z-.64*cos(angle)],pt(a,-.64),.034,bronze,1,5)
 m.face(square(.543,.965,0),dark,1,up.map(v=>-v))
 m.face(outline,ivory,1,up)
 m.face(square(.508,.934,.056),i%3===1?'#194d92':'#2257a3',2,up)
 for(const t of [-1,1]){
  m.face([pt(t*.543,-.965),pt(t*.543,.965),pt(t*.543,.965,.054),pt(t*.543,-.965,.054)],dark,1,[t,0,0])
  m.face([pt(-.543,.965*t),pt(.543,.965*t),pt(.543,.965*t,.054),pt(-.543,.965*t,.054)],dark,1,[0,-t*sin(angle),t*cos(angle)])
 }
 for(const a of [-.25,0,.25])m.face([pt(a-.005,-.93,.06),pt(a-.005,.93,.06),pt(a+.005,.93,.06),pt(a+.005,-.93,.06)],'#8bb5de',2,up)
 for(let b=-3;b<=3;b++)m.face([pt(-.51,b*.237-.008,.06),pt(-.51,b*.237+.008,.06),pt(.51,b*.237+.008,.06),pt(.51,b*.237-.008,.06)],b?'#82b3e1':ivory,2,up)
}
export function buildMiniature(id,result,s,view='3d'){
 const type=['solar','comfort','daylight','cooling'].includes(id)?sunStudies:
   ['neural','fabric','optimisation','carbon'].includes(id)?homeStudies:workplaces
 return type(id,result.model,s,view==='detail')
}

function plantedCrown(m,p,h,base,j){
 const [x,y,z]=p, r=h*(.176+j*.009)
 const mids=tint(base,'#b0c969',.13+j*.071)
 dots(m,x,y,z,.93*r,mids,0,1.12,6,3)
 const palette=[tint(mids,'#30552b',.34),tint(mids,'#466825',.2),mids,tint(mids,'#dde981',.35),tint(mids,'#e5edac',.46)]
 for(let i=0;i<44;i++){
  const t=(i+.5)/22-1,a=i*2.39996+j*7.52
  const q=Math.sqrt(1-t*t)
  const size=(.91+sin(i*34+j*2.71)*.135)*r
  const u=x+size*q*cos(a),v=y+size*t*1.03,w=z+size*q*sin(a)
  const l=r*(.22+.06*cos(2.3*i)),b=i*12.21
  const ax=cos(b)*l,az=sin(b)*l
  const colour=palette[Math.max(0,Math.min(4,Math.floor(2.5+1.58*t+sin(i*4.83))))]
  m.face([[u-ax,v-l*.75,w-az],[u+az*.81,v+l*.39,w-ax*.81],[u+ax,v+l,w+az],[u-az*.73,v,w+ax*.73]],colour,0,[cos(a)*q*.8,.42+t*.55,sin(a)*q*.8])
 }
}
function plantDetails(m,x,y,z,w,d,h){
 const span=Math.max(w,d),a=Math.min(w,d)
 const long=w>d
 const v=(u,q)=>[x+(long?u:q),z+(long?q:u)]
 for(let j=0;j<Math.ceil(span*3);j++){
  const [xx,zz]=v(((j+.5)/Math.ceil(span*3)-.5)*span*.92,a*.29*sin(j*7.8))
  const l=Math.min(.38,a*.35)*(.72+.24*cos(j*49))
  for(let i=0;i<5;i++){
   const c=(i*2.4+4*j),u=cos(c)*l*.43,r=sin(c)*l*.43
   const p=y+h+.015
   m.face([[xx,p,zz],[xx+u*.61-r*.41,p+l*.73,zz+r*.61+u*.41],[xx+u*1.4,p+l*(1.18+.33*cos(i*3.6)),zz+r*1.4],[xx+u*.61+r*.41,p+l*.73,zz+r*.61-u*.41]],['#a9bb58','#689040','#8fb849','#64824e','#a9bd68'][i],0,[sin(c)*.63,.68,cos(c)*.63])
  }
 }
}
function paving(m,w,d,r){
 const tile=Math.min(1.44,w/15)
 for(let i=1;i<w/tile;i++){
  const x=-w/2+i*tile
  const distance=Math.max(0,Math.abs(x)-w/2+r)
  const len=d-2*(r-Math.sqrt(Math.max(0,r*r-distance*distance)))-.28
  if(len>.2)m.face([[x,.002,-len*.5],[x,.002,len*.5],[x+.015,.002,len*.5],[x+.015,.002,-len*.5]],'#d8cdb9',1,[0,1,0])
 }
 for(let i=1;i<d/tile;i++){
  const z=d/2-i*tile
  const distance=Math.max(0,Math.abs(z)-d/2+r)
  const len=w-2*(r-Math.sqrt(Math.max(0,r*r-distance*distance)))-.28
  if(len>.2)m.face([[-len*.5,.003,z],[-len*.5,.003,z+.015],[len*.5,.003,z+.015],[len*.5,.003,z]],'#ddd3c1',1,[0,1,0])
 }
 // Exposed strata around the edge of the model board.
 plate(m,0,-.31,0,w+.016,.055,d+.016,r,oak,0,10)
 plate(m,0,-.237,0,w+.011,.06,d+.011,r,birch,0,10)
}
function rails(m,x,y,z,x2,z2,h=.85,gap=1.1){
 const n=Math.ceil(Math.hypot(x-x2,z-z2)/gap)
 for(let i=0;i<=n;i++){
  const a=x+(x2-x)*i/n,b=z+(z2-z)*i/n
  m.tube([a,y,b],[a,y+h,b],.025,bronze,1,5)
 }
 for(const [v,r] of [[.25,.014],[.52,.014],[.78,.014],[1,.041]])m.tube([x,y+h*v,z],[x2,y+h*v,z2],r,v===1?oak:'#b2c9c5',1,5)
}

const sunWood='#e9c498',sunAsh='#f6e5cd',sunSand='#f3d5ab',sunBrass='#ad835b',sunCore='#a27952',sunFrame='#684c39',sunGrey='#485552',sunWhite='#fff3e0',sunBlue='#95aca9'
function sunBase(w,d,h){
 const m=new WoodModel(w,d,h)
 for(const [offset,y,t,col] of [[.17,-.43,.11,sunFrame],[0,-.32,.09,sunWood],[.005,-.23,.028,sunCore],[0,-.202,.08,sunWood],[.003,-.122,.02,sunBrass],[0,-.102,.102,sunAsh]])plate(m,0,y,0,w-offset,t,d-offset,.145,col,0,4)
 return m
}
function sunDeck(m,x,y,z,w,d,n){
 m.box(x,y,z,w,.18,d,sunCore)
 for(let i=0;i<n;i++)m.box(x-w*.5+w*(i+.5)/n,y+.18,z,w/n-.009,.05,d,[sunSand,sunWood,'#efd0a5','#eccba1'][i%4])
}
function sunPlant(m,x,y,z,h,t=0) {
 m.tube([x,y,z],[x,y+.23*h,z],h*.105,sunWhite,1,9,h*.135)
 m.tube([x,y+.23*h,z],[x,y+.239*h,z],h*.121,sunFrame,1,9)
 for(let i=0;i<13;i++){
  const a=i*2.4+t,w=h*(.17+sin(i*33)*.048),r=h*(.236-.013*i),s=h*(.42+.041*i)
  const p=(a1,b,c)=>[x+a1*cos(a)-b*sin(a),y+c,z+b*cos(a)+a1*sin(a)]
  let u=p(0,0,h*.23),v=p(.67*r,0,s*.87),tip=p(r*1.36,.01,s)
  m.tube(u,v,h*.006,'#8b845c',1,4,h*.002)
  for(const j of [-1,1])m.face([p(.18*r,0,s*.75),p(r*.76,j*w*.31,s*.944),tip,v],['#7c8b6d','#627c65','#a6af79','#869362'][(i+(j+1)/2)%4],1,[.45*cos(a),.83,.45*sin(a)])
 }
}
function sunSeats(m,x,y,z,k=1) {
 for(const j of [-1,1])for(const i of [-1,1])m.box(x+i*.19*k,y,z+j*.192*k,.041*k,.46*k,.041*k,sunCore)
 plate(m,x,y+.46*k,z,.51*k,.068*k,.48*k,.055*k,sunSand,0,3)
 for(const i of [-1,1])m.box(x+.2*i*k,y+.48*k,z+.207*k,.045*k,.402*k,.045*k,sunCore)
 plate(m,x,y+.702*k,z+.208*k,.509*k,.19*k,.062*k,.026*k,sunWood,0,2)
}
function sunBoard(m,x,y,z,w,d,top=.74) {
 for(const j of [-1,1])for(const i of [-1,1])m.box(x+i*(w/2-.09),y,z+j*(d/2-.085),.056,top,.056,sunCore)
 m.box(x,y+top,z,w,.066,d,sunWood)
 m.box(x,y+top+.066,z,w+.008,.013,d+.008,sunAsh)
}
function sunBooks(m,x,y,z,w,h,n=6){
 m.box(x,y,z,w,h,.37,sunCore)
 for(const i of [-1,1])m.box(x+i*(w/2-.026),y,z+.1,.064,h,.35,sunWood)
 for(let i=0;i<n;i++){
  const t=h/n,p=y+t*i
  m.box(x,p,z+.106,w,.04,.39,sunSand)
  let a=-w*.5+.09
  for(let j=0;a<w/2-.1;j++){
   const b=.042+.065*(cos(i*31+j*72)*.5+.5)
   if(sin(j*13.4+i*44)<.89)m.box(x+a+b/2,p+.04,z+.16,b-.006,t*(.66+.17*sin(j*48+i*29)),.21+.04*sin(j*19),[sunAsh,sunWood,'#bf9b79','#9da994','#d4ceb9',sunGrey][(7*i+j)%6],1)
   a+=b
  }
 }
 m.box(x,y+h,z+.08,w+.024,.047,.45,sunSand)
}
function sunArray(q,s){
 const m=sunBase(18.9,13.5,5.53),a=s.tilt*PI/180
 // One deep eave over a glazed studio, cut open at the front.
 sunDeck(m,0,0,-.38,15.3,10.94,44)
 const y=.23,h=3.37,z=4.73
 for(const i of [-1,1]){
  m.box(i*7.18,y,-.47,.18,h,10.4,sunWood)
  for(let j=0;j<50;j++)m.box(i*7.306,y,-5.54+.206*j,.096,h,.116,sunSand)
  for(let j=0;j<9;j++)m.box(i*7.684,0,4.26-j*.86,.64,.05,.78,'#e3d1b5')
 }
 m.box(0,y,-5.56,14.31,h,.09,sunAsh)
 for(let j=0;j<=8;j++){
  const x=-7.1+j*1.775
  m.box(x,y,z,.139,h,.159,sunCore)
  m.box(x,y,z+.081,.115,h,.052,sunSand)
  m.box(x,y,-5.4,.15,h,.29,sunCore)
  m.box(x,y+h-.256,-.47,.125,.25,10.5,sunWood)
  if(![0,1,7].includes(j))continue
  m.box(x+.8875,y,z,1.64,h-.104,.067,sunBlue,4)
  m.box(x+.8875,y+2.52,z+.07,1.68,.092,.12,sunBrass)
 }
 // Battery rack, joinery, control displays.
 m.box(4.51,y,2.1,5,h,.148,sunWood)
 m.box(4.52,y,2.55,4.94,.144,1.07,sunCore)
 m.box(4.52,y+2.61,2.2,4.75,.053,.26,sunGrey,1)
 for(let i=0;i<Math.ceil(s.battery/10);i++){
  const x=2.55+i*.785
  m.box(x,y+.144,2.72,.736,1.96,.607,sunAsh)
  m.box(x,y+.17,3.04,.68,1.86,.025,sunWhite,1)
  m.box(x,y+1.56,3.06,.42,.23,.014,sunGrey,1)
  m.box(x-.171+.171*q.stored/s.battery,y+1.604,3.07,.342*q.stored/s.battery,.12,.019,'#90b7a7',2)
  for(let j=0;j<5;j++)m.box(x,y+.26+.066*j,3.06,.51,.023,.01,sunBrass)
  m.tube([x,y+2.09,2.59],[x,y+2.62,2.281],.032,sunGrey,1,6)
 }
 sunPlant(m,5.96,y,3.94,1.85)
 sunBooks(m,-2.66,y,.119,1.78,2.38)
 sunBoard(m,-1.14,y,2.81,3.75,1.33)
 for(let j=0;j<3;j++){
  const x=-2.36+1.23*j
  sunSeats(m,x,y,3.77)
  m.box(x,y+.82,2.68,.57,.347,.041,sunGrey,1)
  m.box(x,y+.84,2.709,.531,.301,.02,sunBlue,2)
  m.box(x,y+.817,2.882,.58,.017,.38,sunBlue,1)
 }
 for(const i of [-2.5,-.6,2.89,5.5]){
  m.tube([i,3.6,3.06],[i,2.71,3.06],.016,sunGrey,1,5)
  m.tube([i,2.65,3.06],[i,2.89,3.06],.255,sunSand,0,12,.064)
  m.tube([i,2.633,3.06],[i,2.651,3.06],.226,'#ffde9e',2,12)
 }
 for(let j=0;j<2;j++)m.box(-1.19,.115*j,6.17-j*.22,4.24-j*.1,.115,.91-.44*j,sunWood)
 for(const [x,z,h] of [[-8.21,-4.28,4.66],[-8.45,.07,2.97],[8.26,-4.05,3.91]])tree(m,x,0,z,h,1)
 for(const x of [-5.51,4.44])bed(m,x,0,5.91,4.42,.68,.34)
 // Roof cassette, rounded downpipe and small channels.
 m.box(0,3.6,-.37,15.76,.26,11.15,sunWood)
 m.box(0,3.86,-.37,15.86,.075,11.25,sunCore)
 m.box(0,3.935,-.37,15.97,.097,11.32,sunAsh)
 for(let j=0;j<24;j++)m.box(0,4.032,-5.777+.47*j,15.74,.026,.458,'#ead6b9')
 for(const i of [-1,1]){
  m.box(i*7.92,4.032,-.37,.109,.173,11.28,sunWood)
  m.box(0,4.032,-.37+i*5.594,15.74,.173,.105,sunWood)
  m.tube([i*7.52,.057,4.41],[i*7.52,3.66,4.41],.063,sunBrass,1,9)
 }
 const count=s.count
 for(let j=0;j<4;j++){
  const z=-.37+(j-1.5)*2.605
  for(const zz of [-.6,.6])m.box(0,4.056,z+zz,14.95,.062,.108,sunBrass,1)
  const row=Math.floor(count/4)+Number(j<count%4)
  for(let i=0;i<row;i++){
   const panel=m.selectable.length
   const x=(i-(row-1)/2)*1.221,k=4.21+.965*sin(a)
   const base=m.draws.length
   PV(m,x,k,z,a,panel)
   for(let n=base;n<m.draws.length;n++){
    const f=m.draws[n]
    if(f.material===2){f.material=3;f.colour=f.colour==='#194d92'?'#264160':f.colour==='#2257a3'?'#2e5075':'#a0b1b9'}
   }
   for(const sign of [-1,1])m.tube([x+sign*.398,4.111,z+.6],[x+sign*.398,k-.6*sin(a),z+.6*cos(a)],.023,sunGrey,1,4)
  }
 }
 return m
}

function sunStudies(id,q,s,close=false){
 if(id==='solar')return sunArray(q,s)
 if(id==='daylight')return sunOffice(q,s)
 if(id==='comfort')return sunFlat(q,s)
 if(id==='cooling')return sunFactory(q,s,close)
}
function sunOffice(q,s){
 // A roofless six-metre section, looking towards the glazed south elevation.
 const m=sunBase(10.8,9.18,4.02),front=3.94,back=front-6,H=s.h,B=.23+H
 sunDeck(m,0,0,front-3,9.36,6.23,38)
 for(let i=0;i<8;i++)m.box(0,0,-2.36-i*.247,9.29,.055,.22,sunWood)
 m.box(-4.55,.23,.94,.17,3.5,6.16,sunAsh)
 m.box(-4.55,3.73,.94,.18,.066,6.16,sunCore)
 for(let j=0;j<11;j++)m.box(-4.446,.23,1.99+.186*j,.095,3.5,.079,sunWood)
 // Slim mullions with exposed heads and sill. Glazing omitted so that the solar footprint stays visible.
 for(let j=-3;j<=3;j++){
  const x=j*1.49
  m.box(x,.23,back,.091,H,.153,sunCore)
  m.box(x,.23,back+.083,.059,H,.034,sunSand)
  m.box(x,.23,back-.073,.144,H,.071,sunSand)
 }
 m.box(0,.23,back,9.13,.066,.15,sunCore)
 m.box(0,B,back,9.22,.156,.26,sunCore)
 m.box(0,B+.156,back,9.22,.032,.28,sunSand)
 if(s.over>0){
  m.box(0,B+.012,back-s.over*.5,9.22,.145,s.over,sunAsh)
  m.box(0,B+.012,back-s.over,9.23,.146,.055,sunWood)
  for(let j=0;j<Math.floor(s.over/.21);j++)m.box(0,B+.158,back-.106-j*.21,9.19,.022,.153,sunWood)
 }
 for(let j=0;j<7;j++)m.box(4.636,.23,back+j,.44,.018,.012,sunFrame)
 if(q.lit&&q.depth>.004){
  // The illuminated part is normal to a wide continuous opening.
  // The sun's azimuth shifts each mullion shadow along the exposed floorboards.
  const drift=Math.tan(q.az*PI/180),d=q.depth
  for(let j=0;j<38;j++){
   const x=(j-18.5)*9.36/38
   if(Math.abs(x)>4.47)continue
   m.box(x,.2305,back+d*.5,9.36/38-.011,.004,d,['#ffd286','#ffce79','#ffdd94'][j%3],2)
  }
  // Clip diagonal reveals to both inside wall faces.
  const L=-4.425,R=4.425
  for(let i=-3;i<=3;i++){
   const x=i*1.49
   const a=(L-x)/(drift||1e-8),b=(R-x)/(drift||1e-8)
   const t=Math.max(0,Math.min(a,b)),u=Math.min(d,Math.max(a,b))
   if(u-t<.001)continue
   const p=(z,sgn)=>[x+drift*z+sgn*.047,.236,back+z]
   m.face([p(t,-1),p(u,-1),p(u,1),p(t,1)],sunBrass,1,[0,1,0])
  }
 }
 sunShelfLeft(m,-4.226,.237,.954,1.98,2.18,5)
 for(let j=0;j<2;j++){
  m.box(-4.437,1.2,-.508-.88*j,.073,1.23,.779,sunCore)
  m.box(-4.391,1.245,-.508-.88*j,.022,1.14,.694,sunWhite)
  for(let k=0;k<5;k++)m.box(-4.373,1.357,-.717-.88*j+k*.096,.015,.4+.485*(sin(k*2+j)+1)*.5,.087,[sunWood,sunBlue,sunBrass][(k+j)%3],1)
 }
 sunPlant(m,-2.253,.236,1.266,1.7)
 sunPlant(m,4.96,0,-2.9,2.03)
 sunBoard(m,1.08,.235,2.069,5.285,1.145)
 for(let j=-1;j<=1;j++){
  const x=1.06+j*1.72,y=1.054,z=2.06
  sunSeats(m,x,.235,2.998)
  m.box(x,y,z-.22,.396,.03,.19,sunGrey,1)
  m.box(x,y,z-.22,.062,.372,.069,sunGrey,1)
  m.box(x,y+.14,z-.22,.898,.542,.053,sunGrey,1)
  m.box(x,y+.163,z-.189,.842,.485,.014,'#b9cccd',2)
  m.box(x,y+.19,z-.18,.218,.43,.01,'#68808a',1)
  m.box(x,y,z+.188,.58,.024,.197,sunWhite,1)
  for(let k=0;k<4;k++)m.box(x,y+.023,z+.13+k*.04,.56,.009,.009,sunCore)
  m.tube([x+.56,y,z+.115],[x+.56,y+.176,z+.115],.071,sunWhite,1,10,.082)
  m.tube([x+.56,y+.169,z+.115],[x+.56,y+.181,z+.115],.058,sunFrame,1,10)
  for(let k=0;k<3;k++)m.box(x-.559,y+.033*k,z+.12+k*.032,.33,.032,.451,[sunCore,sunWhite,sunBlue][k])
 }
 // Low storage cabinet beneath the drawing rail.
 m.box(-3.253,.235,3.223,1.88,.757,.655,sunCore)
 for(let j=0;j<4;j++){
  m.box(-3.946+j*.46,.276,3.549,.444,.677,.049,sunSand)
  m.box(-3.946+j*.46,.807,3.578,.146,.027,.04,sunFrame)
 }
 m.box(-3.253,.991,3.223,1.93,.053,.685,sunAsh)
 sunPlant(m,-3.743,1.044,3.262,.776)
 return m
}

function sunShelfLeft(m,x,y,z,w,h,n){
 const first=m.draws.length
 sunBooks(m,0,y,0,w,h,n)
 for(let i=first;i<m.draws.length;i++){
  const f=m.draws[i]
  f.points=f.points.map(([u,v,a])=>[x+a,v,z-u])
  f.normal=[f.normal[2],f.normal[1],-f.normal[0]]
 }
}
function sunFlat(q,s){
 const m=sunBase(11.6,8.55,3.36),thickness={Light:.114,Medium:.237,Heavy:.44}[s.mass],y=.23,b=-2.653,h=2.8
 sunDeck(m,0,0,b+3,10.21,6.14,42)
 // Living room with concertina doors and a rising timber blind.
 m.box(5+thickness/2,y,b+3,thickness,h,6.04,sunAsh)
 m.box(5+thickness/2,y+h,b+3,thickness+.008,.047,6.04,sunWood)
 m.box(0,0,b-.623,10.21,.15,1.15,sunCore)
 for(let j=0;j<6;j++)m.box(0,.15,b-.08-j*.195,10.21,.075,.187,sunWood)
 m.box(0,y+h,b-.16,10.34,.19,.67,sunSand)
 m.box(0,y+h+.19,b-.16,10.34,.067,.67,sunCore)
 for(const k of [-1,1]){
  m.box(k*4.96,y,b,.127,h,.23,sunCore)
  m.box(k*4.96,y,b+.125,.088,h,.046,sunSand)
  m.box(k*4.637,y,b,.551,h,.057,sunBlue,4)
  for(let i=0;i<=3;i++){
   const x=k*(4.33-i*1.442*(1-q.open*.858))
   m.box(x,y,b+.073-.052*i,.061,h,.071,sunCore)
   if(i===3)m.box(x+.048*k,y+.85,b-.035,.048,.48,.079,sunBrass,1)
  }
 }
 m.box(0,y,b,10,.077,.281,sunCore)
 const drop=s.shade/100*h
 if(drop>0){
  const n=Math.ceil(drop/.146)
  for(let j=0;j<n;j++)m.box(0,y+h-(j+1)*drop/n,b-.267,10,.078,.21,j%4===2?sunWood:sunSand)
  for(let i=-3;i<=3;i++)m.box(i*1.488,y+h-drop,b-.143,.031,drop,.028,sunBrass)
  m.box(0,y+h-drop,b-.2,10,.072,.307,sunCore)
 }
 const rug=tint('#a4babe','#d9a57e',Math.min(1,Math.max(0,(q.inside-22)/14)))
 plate(m,1.679,y,.343,5.218,.027,4.048,.219,rug,1,5)
 for(const k of [-1,1])for(let j=0;j<3;j++)m.box(1.679,y+.027,.343+k*(1.713+.08*j),5.142,.009,.019,sunAsh,1)
 for(let j=0;j<14;j++)m.box(5-.107,y,b+3.04+j*.215,.114,h,.089,sunWood)
 // Carved lounge, individually profiled linen cushions and paired turned side tables.
 const x=3.843,z=.131
 for(const k of [-1,1])for(const i of [-1,1])m.box(x+.58*k,y+.027,z+i*1.599,.09,.228,.092,sunCore)
 plate(m,x,y+.233,z,1.577,.309,3.718,.089,sunCore)
 plate(m,x+.61,y+.341,z,.373,.979,3.718,.114,'#ad9f81',1)
 for(const k of [-1,1])plate(m,x,y+.341,z+1.764*k,1.558,.573,.206,.098,'#cab89c',1)
 for(let j=0;j<3;j++){
  plate(m,x-.175,y+.541,z+(j-1)*1.077,1.184,.237,1.052,.127,'#e2d3b9',1)
  plate(m,x+.356,y+.766,z+(j-1)*1.077,.256,.519,1.05,.116,sunWhite,1)
 }
 for(const j of [-1,1])plate(m,x+.05,y+.767,z+j*1.291,.534,.412,.498,.134,j===1?sunWood:'#819085',1)
 for(const [u,v,w,top] of [[1.569,.099,.731,.534],[.505,.822,.406,.359],[3.668,2.655,.478,.727]]){
  const a=(u<2?y+.029:y)
  m.tube([u,a,v],[u,a+top,v],w*.395,sunCore,0,18,w*.248)
  m.tube([u,a+top,v],[u,a+top+.081,v],w,sunWood,0,24)
  if(u>3){sunPlant(m,u,a+top+.081,v,.848);continue}
  m.box(u,a+top+.082,v,.335,.037,.452,sunAsh)
  m.box(u+.051,a+top+.119,v-.021,.264,.04,.393,u<1?sunFrame:sunBlue)
 }
 // Warm reading lamp beside the sofa.
 m.tube([4.127,y,-2.061],[4.127,y+.07,-2.061],.296,sunGrey,1,15)
 m.tube([4.127,y,-2.061],[4.127,y+1.941,-2.061],.03,sunCore,1,7)
 m.tube([4.127,y+1.622,-2.061],[4.127,y+2.151,-2.061],.451,sunWhite,q.hour<6||q.hour>=18?2:1,18,.326)
 sunPlant(m,4.502,y,2.755,1.49)
 // Dining table and the kitchen island.
 sunBoard(m,-2.795,y,-.221,2.083,1.134)
 for(let i of [-1,1]){
  sunSeats(m,-2.795+i*.551,y,.689)
  m.tube([-2.795+i*.51,y+.821,.052],[-2.795+i*.51,y+.851,.052],.213,sunWhite,1,14)
 }
 sunPlant(m,-2.795,y+.821,-.31,.66)
 sunPlant(m,-4.388,y,-1.925,1.89)
 m.box(-2.793,y,2.626,3.705,.978,.934,sunCore)
 for(let j=0;j<6;j++){
  m.box(-4.318+j*.612,y+.076,3.122,.593,.89,.068,sunWood)
  m.box(-4.318+j*.612,y+.812,3.167,.238,.021,.028,sunFrame)
 }
 m.box(-2.793,y+.971,2.626,3.814,.101,1.067,sunAsh)
 m.box(-3.814,y+1.073,2.6,.977,.023,.687,sunGrey,1)
 m.box(-3.814,y+1.097,2.6,.861,.02,.592,sunBlue,1)
 m.tube([-3.814,y+1.076,3.027],[-3.814,y+1.601,3.027],.032,sunFrame,1,7)
 m.tube([-3.814,y+1.585,3.027],[-3.814,y+1.585,2.643],.034,sunFrame,1,7)
 m.tube([-3.814,y+1.585,2.643],[-3.814,y+1.462,2.643],.032,sunFrame,1,7)
 m.tube([-1.628,y+1.076,2.631],[-1.628,y+1.246,2.631],.165,sunWood,0,18,.279)
 for(let i=0;i<4;i++)dots(m,-1.628+.12*cos(1.57*i),y+1.271,2.631+.12*sin(1.57*i),.101,i%2?'#b6b582':'#d09e63',1,1,7,4)
 if(q.open)for(let j of [-1,0,1])trail(m,[j,1.16,b-.97],[j*.936,1.73,b+4.55],'#4c9da7',1+q.open,.405)
 return m
}
function sunFactory(q,s,close){
 const w=q.width,d=q.depth,y=.23,t=Math.min(1,d/12),b=-d/2
 const m=sunBase(w+4.5*t,d+4.5*t,6.88)
 sunDeck(m,0,0,0,w+.48,d+.49,Math.round(w/.57))
 // The back elevation carries the glass. The other side is cut through the factory floor.
 const h=4*s.glass/100
 m.box(0,y,b,w,4-h,.167,sunAsh)
 m.box(0,y+4-h,b,w,h,.145,sunBlue,4)
 const n=Math.max(8,Math.round(w/1.8))
 for(let j=0;j<=n;j++){
  const x=w*(j/n-.5)
  m.box(x,y,b,.143,4,.296,sunCore)
  m.box(x,y,b+.14,.131,4,.102,sunWood)
  m.box(x,y,b-.25,.156,4,.117+s.shade*.011,sunSand)
 }
 m.box(0,y+4-h,b+.094,w+.11,.123,.226,sunWood)
 m.box(0,y+4,b-.333*t,w+.43,.102,.62*t+s.shade*.016*t,sunWood)
 m.box(-w/2,y,0,.219,4,d,sunWood)
 for(let j=0;j<9;j++)m.box(-w/2+.149,y,b+(j+.5)*d/9,.15,4,.083,sunCore)
 const zRoof=b+d*.187
 m.box(0,y+4,zRoof,w+.56,.293,d*.402,sunWood)
 m.box(0,y+4.293,zRoof,w+.62,.131,d*.416,sunCore)
 m.box(0,y+4.424,zRoof,w+.68,.069,d*.422,sunAsh)
 for(const a of [-.496,.495]){
  m.box(a*w,y,d*.32,.216,4,.225,sunCore)
  m.box(a*w,y+4,0,.209,.226,d+.23,sunWood)
  m.box(a*w,y,b+d*.383,.23,4,.256,sunCore)
 }
 // Cooling unit fan, casing, filters, condenser fins and return duct.
 for(let j=0;j<q.units;j++){
  const unit=Math.min(2.67,(w-1.5)/q.units),k=unit/2.67,x=(j-(q.units-1)/2)*unit,z=zRoof,T=y+4.493
  for(const u of [-.81,.81])m.box(x+k*u,T,z,.15*k,.16,1.985,sunFrame)
  m.box(x,T+.157,z,2.304*k,1.56,1.99,sunWhite,1)
  m.box(x,T+.29,z+1.002,2.071*k,1.277,.043,sunGrey,1)
  for(let i=0;i<9;i++)m.box(x,T+.304+i*.147,z+1.036,2.082*k,.055,.059,sunBlue,1)
  m.box(x,T+.165,z+1.024,2.296*k,.102,.064,sunBrass)
  m.box(x-.774*k,T+.29,z+1.067,.457*k,1.31,.118,sunSand)
  m.box(x-.774*k,T+1.28,z+1.135,.261*k,.191,.027,'#82ab9c',2)
  m.tube([x,T+1.704,z],[x,T+1.83,z],.913*k,sunBrass,1,18)
  m.tube([x,T+1.813,z],[x,T+1.842,z],.806*k,sunGrey,1,18)
  for(let i=0;i<8;i++){
   const a=i*.7854
   m.tube([x,T+1.859,z],[x+.701*k*cos(a),T+1.859,z+.701*k*sin(a)],.051*k,sunBlue,1,4,.116*k)
  }
  m.tube([x,T+1.833,z],[x,T+1.991,z],.239*k,sunWhite,1,10)
  for(const a of [-.302,.302]){
   const u=x+unit*a
   m.tube([u,T+.332,z-.92],[u,T+.332,z-1.371],.082*k,sunGrey,1,6)
   m.tube([u,T+.33,z-1.371],[u,T,z-1.371],.08*k,sunGrey,1,6)
  }
 }
 // Supply air trunk. Rows of slotted diffusers alternate with warm task lighting.
 const duct=b+d*.344
 m.box(0,y+3.14,duct,w-.38,.637,.731,sunBlue,1)
 for(let j=0;j<Math.round(w/2.53);j++){
  const x=-w/2+1.32+j*2.53
  m.box(x,y+3.209,duct+.382,1.33,.457,.049,sunGrey,1)
  for(let k=0;k<4;k++)m.box(x,y+3.247+k*.111,duct+.407,1.281,.036,.047,sunWhite,1)
  m.box(x-.919,y+3.103,duct,.098,.892,.794,sunCore)
  m.box(x,y+3.787,duct+.666,1.998,.166,.153,sunFrame,1)
  m.box(x,y+3.774,duct+.742,1.969,.147,.12,'#ffe5bb',2)
  for(let k of [-.727,.727])m.box(x+k,y+3.903,duct+.661,.023,.124,.047,sunFrame)
 }
 const N=Math.ceil(q.machines/10),step=Math.min(3.32,(w-5*t)/Math.max(1,N)),r=Math.min(.965,.34*step)
 const z=d*.121
 // Brushed tanks and warm copper return pipework. Scale in blocks of 10 kW.
 for(let i=0;i<N;i++){
  const x=(i-(N-1)/2)*step,H=2.063+.45*Math.min(1,(q.machines-10*i)/10),top=y+H
  for(let k of [-1,1])for(let f of [-1,1])m.box(x+.55*r*k,y,z+.55*r*f,.134,.37,.134,sunFrame)
  m.tube([x,y+.347,z],[x,top,z],r,'#d3b693',0,20)
  m.tube([x,top,z],[x,top+.221,z],r,sunSand,0,20,.52*r)
  m.tube([x,top+.219,z],[x,top+.34,z],r*.496,sunCore,1,14)
  for(let b of [y+.346,y+.65,top-.384,top-.077])m.tube([x,b,z],[x,b+.078,z],r+.034,sunWhite,1,20)
  m.tube([x,top+.317,z],[x,top+.697,z],.083,sunBrass,1,7)
  m.tube([x,top+.624,z],[x,top+.624,duct],.081,sunBrass,1,7)
  m.tube([x,top+.634,duct],[x,y+3.324,duct],.082,sunBrass,1,7)
  m.tube([x,y+1.558,z+r-.021],[x,y+1.558,z+r+.13],.225,sunGrey,1,13)
  m.tube([x,y+1.558,z+r+.128],[x,y+1.558,z+r+.153],.19,sunWhite,1,13)
  m.tube([x,y+1.558,z+r+.162],[x+.072,y+1.674,z+r+.162],.018,sunFrame,1,4)
  m.tube([x,y+.498,z+.702*r],[x,y+.498,z+1.39*r],.081,sunBrass,1,6)
  m.tube([x,y+.498,z+1.39*r],[x,y+.89,z+1.39*r],.079,sunBrass,1,6)
  m.tube([x,y+.89,z+1.39*r],[x,y+.997,z+1.39*r],.171,'#b06946',1,9)
 }
 for(const k of [-1,1]){
  const x=k*(w/2-1.64*t),z=d*.307
  m.box(x,y,z,1.82*t,1.654,.826,sunCore)
  for(let j of [-1,1]){
   m.box(x+j*.446*t,y+.075,z+.418,.861*t,1.51,.077,sunSand)
   m.box(x+j*.217*t,y+.614,z+.485,.067,.334,.078,sunFrame)
   for(let n=0;n<4;n++)m.box(x+j*.446*t,y+1.077+n*.117,z+.465,.591*t,.042,.048,sunBrass)
  }
  m.box(x,y+1.633,z,1.842*t,.092,.853,sunAsh)
  bed(m,k*(w/2+1.097*t),0,-d*.162,1.298*t,d*.555,.228)
  tree(m,k*(w/2+1.09*t),.228,-d*.309,3.574*t,2)
 }
 // Service ladders, tool cribs and process benches preserve the centre aisle.
 if(w>=23)for(const side of [-1,1]){
  const x=side*(w/2-2.943*t),z=-.029*d
  sunBoard(m,x,y,z,2.75,1.061,1.031)
  m.box(x,y+.13,z,2.48,.11,.78,sunWood)
  for(let j of [-1,1]){
   for(let i=0;i<(j===1?3:2);i++){
    m.box(x+j*.534,y+.24+.276*i,z,.87,.267,.66,sunSand)
    m.box(x+j*.534,y+.26+.276*i,z+.335,.821,.19,.017,sunCore)
    m.box(x+j*.534,y+.33+.276*i,z+.355,.226,.052,.014,sunWhite)
   }
  }
  m.box(x,y+1.11,z-.374,2.674,1.054,.119,sunCore)
  for(let i=-4;i<=4;i++){
   m.box(x+i*.276,y+1.513,z-.266,.084,.429,.103,sunGrey,1)
   m.box(x+i*.276,y+1.318,z-.266,.119,.363,.128,i%2?sunWood:sunAsh)
  }
  m.box(x+.774,y+1.105,z+.164,.651,.378,.408,sunGrey,1)
  m.box(x+.774,y+1.145,z+.381,.571,.271,.037,sunBlue,2)
  const xx=side*(w/2-.563),high=y+4.54
  for(const j of [-1,1]){
   m.tube([xx+j*.356,y,b+d*.437],[xx+j*.356,high+.61,b+d*.437],.044,sunGrey,1,6)
   m.tube([xx+j*.356,high+.588,b+d*.437],[xx+j*.356,high+.588,b+d*.361],.044,sunGrey,1,6)
   m.tube([xx+j*.356,high+.588,b+d*.361],[xx+j*.356,high-.13,b+d*.361],.044,sunGrey,1,6)
  }
  for(let j=1;j<15;j++)m.tube([xx-.356,y+j*.323,b+d*.437],[xx+.356,y+j*.323,b+d*.437],.031,sunBrass,1,6)
 }
 if(!close){
  for(const k of [-1,1]){
   const Z=zRoof+.173*d*k
   for(let j=0;j<=n;j++)m.box(w*(j/n-.5),y+4.493,Z,.053,.698,.053,sunCore)
   for(let j of [.359,.693])m.box(0,y+4.493+j,Z,w+.072,.052,.052,sunWood)
  }
 }
 // Low entrance apron, storage plinths and strip markings.
 for(let i=0;i<2;i++)m.box(0,.115*i,d/2+.747*t-i*.21*t,6.94*t-i*.12,.115,.846*t-.407*i*t,sunWood)
 for(const k of [-1,1]){
  m.box(k*(w/2-1.24*t),y,0,.048,.013,d-.52,sunWhite,1)
  m.box(0,y,k*d*.395,w-2.54*t,.012,.058,sunWhite,1)
 }
 return m
}

// Architectural sections. Every simulation retains the same envelope areas.
// Layer thicknesses are enlarged for a readable section at thumbnail scale.
const homeW={wall:'#eed7b5',edge:'#ad784e',ply:'#eed3a1',timber:'#cf9c69',floor:'#eedcbd',cloth:'#829488',oak:'#976443',pine:'#e1bd89',paper:'#fff9ed',felt:'#59796b',metal:'#615744',ins:'#edac55',dark:'#6b4e34'}
function homeBase(w,d,h) {
 const m=new WoodModel(w,d,h), c=homeW
 for(const [y,t,margin,col] of [[-.44,.09,.26,c.oak],[-.35,.13,.15,c.pine],[-.22,.042,.07,c.edge],[-.178,.178,0,c.floor]])plate(m,0,y,0,w-margin,t,d-margin,.22,col)
 return m
}
function homeWood(m,x,y,z,w,d,t=.18){
 const c=homeW
 m.box(x,y,z,w,t-.045,d,c.edge)
 m.box(x,y+t-.045,z,w,.045,d,c.ply)
 const n=Math.ceil(d/.31)
 for(let i=0;i<n;i++)m.box(x,y+t,z-d/2+(i+.5)*d/n,w,.016,d/n-.01,tint(c.floor,c.pine,(sin(2*i)+1)*.17))
}
function homeLamp(m,x,y,z,h){
 const c=homeW
 m.tube([x,y+h,z],[x,y+.18,z],.014,c.metal,1,6)
 m.tube([x,y+.038,z],[x,y+.29,z],.265,c.timber,0,15,.09)
 m.tube([x,y,z],[x,y+.042,z],.27,'#fff0bd',2,15)
}
function homePot(m,x,y,z,k){
 const c=homeW,r=.26*k
 m.tube([x,y,z],[x,y+.43*k,z],r*.74,c.paper,1,12,r)
 m.tube([x,y+.425*k,z],[x,y+.441*k,z],r*.9,c.dark,0,12)
 for(let i=0;i<12;i++){
  const a=2.399*i,h=.5+.56*absHome(sin(a*2.45)),w=.16+.27*absHome(cos(a*2.45))
  const p=(r,b,u=0)=>[x+k*(r*cos(a)+u*sin(a)),y+k*b,z+k*(r*sin(a)-u*cos(a))]
  const col=['#9eab79','#849361','#577052','#788c5e'][i%4]
  m.tube(p(0,.43),p(w*.53,h*.65+.26),.013*k,col,1,4)
  const A=p(.15*w,h*.39+.32),B=p(.52*w,h*.68+.39,.126),C=p(w,h+.2),D=p(.52*w,h*.68+.39,-.126),E=p(w*.54,h*.68+.44)
  for(const tri of [[A,E,B],[B,E,C],[C,E,D],[D,E,A]])m.face(tri,col,1,[.25,.92,.29])
 }
 function absHome(x){return Math.abs(x)}
}
function homeBooks(m,x,y,z,w,h,rows=4){
 const c=homeW
 m.box(x,y,z-.16,w,h,.07,c.edge)
 for(const u of [-1,1])m.box(x+u*(w/2-.035),y,z,.07,h,.37,c.timber)
 for(let i=0;i<=rows;i++){
  const v=y+(h-.05)*i/rows
  m.box(x,v,z,w,.05,.39,c.ply)
  if(i===rows)continue
  const n=Math.floor((w-.23)/.112)
  for(let j=0;j<n;j++){
   const k=i*11+j
   if((k%17)>=13)continue
   const col=[c.paper,c.pine,c.cloth,c.floor,c.oak,c.felt][(k*37+i)%6]
   m.box(x+(j+.5-n/2)*.112,v+.05,z+.012,.103,(h/rows-.09)*(.84+.15*cos(k*7)),.279,col,1)
  }
 }
}
function homeTable(m,x,y,z,w=2.45,d=1.06){
 const c=homeW
 for(const u of [-1,1])for(const v of [-1,1]){
  const a=x+u*(w/2-.17)
  m.box(a,y,z+v*(d/2-.09),.081,.72,.081,c.oak)
  const b=x+u*w*.257,g=z+v*(d*.5+.18)
  m.box(b,y+.416,g,.51,.082,.49,c.timber)
  m.box(b,y+.485,g+v*.208,.51,.403,.076,c.timber)
  for(const i of [-1,1])for(const j of [-1,1])m.box(b+.186*i,y,g+.182*j,.051,.417,.051,c.edge)
 }
 plate(m,x,y+.718,z,w,.088,d,.094,c.pine,0,3)
 m.box(x-.3,y+.81,z+.18,.6,.026,.42,c.paper)
 for(let i=0;i<3;i++)m.box(x+.59,y+.81+.049*i,z-.1,.34-.017*i,.049,.52,[c.edge,c.paper,c.felt][i])
 m.tube([x-.61,y+.81,z-.25],[x-.61,y+1.04,z-.25],.092,c.paper,1,9,.11)
}
function homeSofa(m,x,y,z,w){
 const c=homeW
 plate(m,x,y+.014,z+.61,w+.8,.019,2.8,.08,'#d6c6af',1)
 for(const u of [-1,1])for(const v of [-1,1])m.box(x+u*(w*.5-.21),y+.032,z+v*.39,.09,.2,.09,c.oak)
 plate(m,x,y+.207,z,w,.21,1.01,.1,c.cloth,1)
 plate(m,x,y+.37,z-.401,w,.566,.22,.09,c.cloth,1)
 for(const u of [-1,1]){
  plate(m,x+u*(w/2-.102),y+.36,z,.207,.335,1.02,.085,c.cloth,1)
  plate(m,x+u*(w-.47)/4,y+.38,z+.11,w/2-.24,.173,.79,.083,'#a9b39b',1)
  plate(m,x+u*(w/2-.51),y+.53,z-.16,.44,.352,.207,.068,u>0?c.pine:c.paper,1)
 }
 m.tube([x,y+.033,z+1.45],[x,y+.38,z+1.45],.17,c.oak,0,12,.116)
 m.tube([x,y+.38,z+1.45],[x,y+.45,z+1.45],.529,c.ply,0,22)
 m.box(x,y+.45,z+1.48,.421,.059,.312,c.felt)
}
function homeWall(m,q,x,z,y,w,h,side=0,n=4){
 // Local u follows the facade. The exposed sawn ends reveal each layer.
 const c=homeW, ins=.044+q.wall*.00196,t=.228+ins
 const add=(a,b,v,L,H,D,col,mat=0)=>side?m.box(x+side*v,y+b,z+a,D,H,L,col,mat):m.box(x+a,y+b,z-v,L,H,D,col,mat)
 const layers=(a,b,L,H)=>{
  add(a,b,.05,L,H,.1,c.floor)
  add(a,b,.1+ins/2,L,H,ins,c.ins)
  add(a,b,t-.064,L,H,.128,c.timber)
  const count=Math.ceil(L/.219)
  for(let i=0;i<count;i++)add(a-L/2+L*(i+.5)/count,b,t+.023,L/count-.012,H,.046,tint(c.pine,c.timber,(i%3)*.24))
 }
 const gh=h*(.152+.92*q.ratio/100),sill=(h-gh)*.56
 layers(0,0,w,sill)
 layers(0,sill+gh,w,h-sill-gh)
 for(const a of [-1,1])layers(a*(w/2-.137),sill,.274,gh)
 const fw=w-.548,g=(q.glass-.8)/2
 add(0,sill+0.063,t*.44,fw,gh-.126,.036+.102*(1-g),tint('#7b9b9b','#c0d3ce',g),4)
 for(let j=0;j<=n;j++)add((fw-.096)*(j/n-.5),sill,t*.48,.096,gh,t+.049,c.edge)
 for(const b of [sill,sill+gh-.069])add(0,b,t*.49,fw,.069,t+.175,c.ply)
 add(0,sill+gh*.736,t*.47,fw,.05,t+.04,c.ply)
 const gap=Math.max(0,q.air-.2)*.35
 for(let i=0;i<n;i++)add((fw-.096)*((i+.5)/n-.5),sill+gh*.736+.044,t*.52,fw/n-.135,gap,.135,c.dark,1)
}
function homeCottage(m,q){
 const c=homeW, r=.121+q.roof*.00187, half=5.45+q.wall*.00196, pitch=.535, ridge=6.65+pitch*5, depth=5.8
 homeWood(m,0,0,0,half*2,depth,.31)
 homeWood(m,-1.1,3.315,0,7.8,depth,.2)
 homeWood(m,4.6,3.315,0,.8,depth,.2)
 homeWood(m,3.5,3.315,1.87,1.4,2.06,.2)
 for(const x of [2.78,4.22]){
  for(let i=0;i<=12;i++)m.box(x,3.53,-1.8+i*.22,.031,.76,.031,c.oak)
  m.box(x,4.275,-.475,.072,.056,2.712,c.pine)
 }
 for(let i=0;i<=6;i++)m.box(2.84+i*.219,3.53,.84,.033,.758,.033,c.oak)
 m.box(3.495,4.275,.84,1.49,.056,.072,c.pine)
 for(let j=0;j<2;j++){
  const y=j*3.2+.331
  homeWall(m,q,0,-2.9,y,10,3.205,0,6)
  for(const sign of [-1,1])homeWall(m,q,sign*5,0,y,depth,3.205,sign,4)
  m.box(0,y+3.015,2.79,10,.1,.219,c.timber)
 }
 for(const u of [-1,1]){
  const beam=(a,b,y,h,z,d,col)=>{
   const p=(x,k,v)=>[x*u,ridge-x*pitch+y+k,z+v]
   const v=[[a,0],[b,0],[b,h],[a,h]],A=v.map(([x,k])=>p(x,k,-d/2)),B=v.map(([x,k])=>p(x,k,d/2))
   m.face(A,col,0,[0,0,-1]);m.face(B,col,0,[0,0,1])
   for(let i=0;i<4;i++){const j=(i+1)%4
    m.face([A[i],A[j],B[j],B[i]],col,0,[[u*-.471,-.882,0],[u,0,0],[u*.471,.882,0],[-u,0,0]][i])
   }
  }
  beam(0,half+.145,0,.106,-.175,6.5,c.ply)
  beam(0,half+.077,.106,r,-.175,6.5,c.ins)
  beam(0,half+.192,.106+r,.123,-.175,6.5,c.edge)
  for(let i=0;i<12;i++)beam(0,half+.192,.229+r,.066,-3.425+(i+.5)*6.5/12,6.5/12-.012,c.pine)
  for(let j=0;j<6;j++)beam(0,4.99,-.188,.191,2.83-j*1.124,.15,c.timber)
 }
 m.box(0,ridge-.25,-.1,.27,.248,6.175,c.oak)
 m.face([[-5,6.64,-2.89],[5,6.64,-2.89],[0,ridge,-2.89]],c.wall,0,[0,0,1])
 for(let j=-9;j<=9;j++)m.box(j*.5,6.64,-2.851,.044,ridge-6.64-Math.abs(j)*.268,.115,c.timber)
 m.box(0,6.651,2.831,9.97,.175,.147,c.oak)
 for(const u of [-1,1])m.tube([0,6.708,2.83],[u*2.43,ridge-1.4,2.83],.082,c.oak,0,6)
 m.box(0,6.797,2.84,.135,ridge-6.97,.146,c.oak)
 homeSofa(m,-2,3.531,-.62,3.1)
 homeBooks(m,.801,3.531,-2.586,2.92,2.31,5)
 homeLamp(m,-1.27,5.56,.72,ridge-pitch*1.27-5.56)
 homePot(m,3.532,3.531,1.96,1.24)
 homeTable(m,-.88,.331,.62,3.09,1.22)
 homeLamp(m,-.88,2.34,.593,.975)
 homeBooks(m,-3.36,.331,-2.601,2.62,2.22,5)
 homePot(m,-4.14,.331,1.64,1.13)
 // Mezzanine stair and timber handrail.
 for(let j=0;j<16;j++){
  const y=.331+(j+1)*.2,z=2.39-j*.287
  m.box(3.49,y-.161,z,1.183,.14,.294,c.pine)
  if(j%2===0)for(const sign of [-1,1])m.box(3.49+sign*.55,y-.026,z,.042,.772,.042,c.oak)
 }
 for(const sign of [-1,1]){
  const x=3.49+sign*.55
  m.tube([x,1.244,2.429],[x,4.267,-1.904],.047,c.ply,0,8)
  m.tube([x,.323,2.429],[x,3.323,-1.882],.118,c.timber,0,6)
 }
 m.box(3.5,3.316,-2.344,1.4,.197,1.112,c.ply)
 tree(m,-6.541,0,-1.044,4.93,2)
 bed(m,6.383,0,.069,1.003,4.77,.243,2)
 steps(m,-1,0,3.608,3.22,.322,3,.427)
}
function homeRoof(m,q,x,z,y,w,d,n=9){
 const c=homeW,t=.047+q.roof*.00223
 m.box(x,y,z,w,.092,d,c.ply)
 m.box(x,y+.092,z,w-.054,t,d-.012,c.ins)
 m.box(x,y+.092+t,z,w,.041,d,c.oak)
 m.box(x,y+.133+t,z,w+.092,.093,d+.055,c.floor)
 for(let i=0;i<=n;i++){
  let a=x+(i/n-.5)*(w-.104)
  m.box(a,y-.146,z,.119,.146,d-.06,c.timber)
  m.box(a,y+.226+t,z,.032,.036,d-.01,c.timber)
 }
}
function homeThermal(q){
 const c=homeW,m=homeBase(10.43,8.27,5.56),w=7.68,h=3.975
 // Section through a reading room, exposing the floor and eaves.
 m.box(-.22,.001,-.31,w+.8,.177,6.52,c.timber)
 for(let i=0;i<15;i++){
  const x=-4.152+i*.55
  m.box(x,.178,-.31,.098,.246,6.52,c.edge)
  m.box(x+.275,.178,-.31,.452,.246,6.465,c.pine)
 }
 homeWood(m,-.22,.424,-.31,w+.8,6.52,.201)
 homeWall(m,q,-.5,-2.737,.641,w,h,0,5)
 homeWall(m,q,3.34,.114,.641,5.679,h,1,4)
 // Partial roof allows a clear view of the exposed build-up.
 homeRoof(m,q,-.16,-1.917,.641+h,8.582,3.443,11)
 m.box(3.659,.641+h,.73,.638,.136,4.485,c.ply)
 for(let j=0;j<5;j++) {
  const x=-4.075+j*.621
  m.box(x,.641,-2.631,.117,h,.127,c.timber)
  m.box(x,h+.497,.018,.117,.144,5.362,c.timber)
  m.box(x,.641,2.69,.117,h,.118,c.timber)
 }
 homeSofa(m,.5,.641,.143,3.34)
 homeBooks(m,-3.025,.641,-2.292,2.16,2.81,6)
 homePot(m,-2.682,.641,1.938,1.1)
 homePot(m,2.494,.641,-1.837,1.426)
 homeLamp(m,-.593,3.05,-.796,1.566)
 homeLamp(m,.576,3.05,-.796,1.566)
 bed(m,4.513,0,-.37,.856,5.79,.16,2)
 return m
}
function homeCompare(q){
 const c=homeW,m=homeBase(16.74,8.2,6.18)
 // Two matching window bays. The existing section is on the left.
 for(const sign of [-1,1]){
  const x=sign*3.435
  const a=sign===1?q:{wall:40,roof:60,ratio:40,glass:2.8,air:.5}
  homeWood(m,x,0,-.24,6.11,5.27,.303)
  homeWall(m,a,x,-2.124,.318,5.144,4.58,0,3)
  homeWall(m,a,x+2.572,.128,.318,4.534,4.58,1,3)
  homeRoof(m,a,x+.156,-.216,4.898,6.209,5.23,8)
  m.box(x-2.589,.318,1.973,.18,4.58,.182,c.timber)
  m.box(x-2.589,.318,-1.58,.18,4.58,.182,c.timber)
  m.box(x-2.589,4.575,.128,.18,.178,4.456,c.timber)
  homeTable(m,x-.037,.32,.389,2.241,1.052)
  homeLamp(m,x-.034,2.941,.402,1.96)
  homePot(m,x-1.78,.32,-1.12,1.49)
  homeBooks(m,x+1.65,.32,-1.873,1.473,1.21,3)
  steps(m,x,0,2.971,2.754,.308,3,.362)
 }
 bed(m,-7.323,0,0,1.377,6.968,.171)
 tree(m,-7.461,.16,-1.411,4.859,2)
 bed(m,7.33,0,-.7,1.588,5.511,.194,2)
 tree(m,7.486,.18,-2.08,3.774,1)
 return m
}
function homeChoice(q){
 const c=homeW,m=homeBase(18.45,10.331,7.799),w=13.2,d=6.811
 homeWood(m,0,0,-.63,w+1.458,d+.823,.337)
 for(let j=0;j<2;j++){
  const y=.353+j*3.2
  homeWall(m,q,0,-3.642,y,w,3.2,0,8)
  for(const u of [-1,1])homeWall(m,q,u*w/2,-.31,y,d,3.2,u,4)
  // Fully glazed meeting wing beside a cut-away studio.
  homeWall(m,q,3.61,3.11,y,6.084,3.2,0,4)
  for(const x of [-6.463,.507])m.box(x,y,3.002,.226,3.2,.204,c.edge)
  m.box(-3.071,y+2.971,3.002,6.745,.229,.204,c.timber)
  if(!j){
   homeWood(m,0,3.351,-.252,14.23,d+.175,.186)
   homeTable(m,-2.855,y,.82,3.21,1.064)
   homeBooks(m,-4.35,y,-3.209,3.607,2.26,5)
   homePot(m,-5.64,y,1.76,1.46)
   homeLamp(m,-2.74,2.57,.716,.781)
  }else{
   homeSofa(m,-2.606,y,-.441,3.56)
   homeLamp(m,-2.476,5.644,.463,.91)
   homePot(m,-5.367,y,.949,1.46)
  }
  homeTable(m,3.493,y,-.21,2.454,1.32)
  homeLamp(m,3.431,y+2.193,-.171,1.007)
 }
 homeRoof(m,q,0,-.636,6.553,14.688,7.888,15)
 for(let i=0;i<15;i++)m.box(6.66,.357,2.877-i*.429,.334,6.225,.084,c.ply)
 for(const u of [-1,1])bed(m,8.19*u,0,0,1.517,8.61,.171)
 tree(m,-8.221,.16,-1.411,5.886,2)
 tree(m,8.271,.16,-2.082,4.47,3)
 steps(m,-2.872,0,3.995,4.32,.34,4,.391)
 bed(m,3.42,0,3.96,6.578,.977,.352,1)
 return m
}
function homeStudies(id,q,s,close){
 if(id==='neural'){
  const m=homeBase(14.71,8.67,9.91)
  homeCottage(m,q)
  return m
 }
 if(id==='fabric')return homeThermal(q)
 if(id==='carbon')return homeCompare(q)
 if(id==='optimisation')return homeChoice(q)
}


// Cut-away scale models of occupied spaces. All wall, furniture and desk
// dimensions are expressed in metres. The front edge faces positive Z.
const workPly='#e8c99b', workMaple='#f3deba', workCream='#fff3da', workOak='#bd8556',
 workClay='#ae7453', workChar='#51433a', workCopper='#94623c', workStone='#ddd5c7',
 workLight='#ffe3a7', workGlass='#adc0bc', workMoss='#7f8967'

function workplaces(id,q,s,close=false){
 if(id==='office')return workStudio(q,s,close)
 if(id==='loads')return workAtelier(q,s,close)
 if(id==='regression')return workArch(q,s,close)
 return workRental(q,s,close)
}
function workFloor(m,x,y,z,w,d,t=.34){
 m.box(x,y,z,w-.08,.077,d-.07,workOak)
 m.box(x,y+.077,z,w,t-.102,d,workPly)
 m.box(x,y+t-.025,z,w+.008,.025,d+.008,workMaple)
 m.box(x,y+t-.095,z+d/2,.999*w,.017,.01,workOak)
}
function workLamp(m,x,y,z,l,light,hang=.31){
 const on=light>0
 for(const d of [-.39,.39])m.box(x+d*l,y-hang,z,.022,hang,.022,workCopper,1)
 m.box(x,y-hang-.055,z,l,.065,.134,workOak)
 m.box(x,y-hang-.102,z,l-.06,.048,.115,on?tint('#e6b279','#fff8d5',light):workStone,on?2:1)
}
function workPot(m,x,y,z,k=1){
 m.tube([x,y,z],[x,y+.4*k,z],.2*k,workCream,0,10,.26*k)
 m.tube([x,y+.396*k,z],[x,y+.422*k,z],.235*k,workChar,1,10)
 for(let i=0;i<14;i++){
  const a=i*2.4,h=(.64+.36*sin(i*12.91))*k,r=k*(.46-.19*sin(i*12.91)),b=y+.42*k
  const leaf=(t,u,v)=>[x+r*t*cos(a)-u*k*sin(a),b+h*v,z+r*t*sin(a)+u*k*cos(a)]
  const v=leaf(.47,0,.83),l=leaf(.54,-.091,.77),p=leaf(1,0,.92),o=leaf(.54,.091,.77),s=leaf(0,0,0)
  for(const tri of [[s,v,l],[s,o,v],[v,p,l],[v,o,p]])m.face(tri,['#787f55','#9c9d69','#6d7850','#a8a772'][i%4],1,[.64*cos(a),.6,.64*sin(a)])
 }
}
function workDesk(m,x,y,z,on,watts=110,k=1,person=true){
 const b=(u,v,w,dx,dy,dz,c,f=0)=>m.box(x+u,y+v,z+w,dx*k,dy,dz,c,f)
 const lamp=tint('#ffc77e','#fff5c8',Math.max(0,Math.min(1,(watts-40)/120)))
 for(const i of [-1,1])b(i*.604*k,0,0,.064,.728,.671,workOak)
 b(0,.723,0,1.48,.066,.814,workPly)
 b(0,.789,-.104,.34,.024,.227,workChar,1)
 b(0,.799,-.154,.05,.221,.047,workChar,1)
 b(0,.929,-.17,.83,.49,.061,workChar,1)
 b(0,.961,-.135,.77,.429,.017,on?lamp:'#696960',on?2:1)
 b(0,.79,.204,.45,.026,.155,workStone,1)
 const v=on?.79:.61
 b(0,0,v,.446,.056,.375,workOak)
 b(0,.052,v,.086,.38,.085,workCopper)
 b(0,.422,v,.529,.09,.477,on?workMoss:workStone,1)
 b(0,.484,v+.21,.518,.478,.076,on?workMoss:workStone,1)
 if(!on||!person)return
 // Seated birch maquette with turned head, shoulders and arms.
 const p=(u,a,b)=>[x+u,y+a,z+v+b]
 m.tube(p(0,.498,0),p(0,1,-.042),.117,workCream,0,7,.158)
 dots(m,...p(0,1.123,-.063),.129,workMaple,0,1.15,7,4)
 for(const h of [-1,1]){
  m.tube(p(h*.145,.952,-.06),p(h*.193,.802,-.26),.053,workCream,0,5)
  m.tube(p(h*.193,.802,-.26),p(h*.104,.833,-.56),.045,workMaple,0,5)
  m.tube(p(h*.092,.556,0),p(h*.092,.536,-.396),.071,workCream,0,5)
  m.tube(p(h*.092,.536,-.396),p(h*.106,.026,-.427),.061,workCream,0,5,.041)
 }
}
function workWindow(m,x,y,z,w,h,n,side=false){
 const panel=(u,v,l,a,b,c,f=0)=>m.box(x+(side?0:u),y+v,z+(side?u:0),side?b:l,a,side?l:b,c,f)
 panel(0,.004,w,.64,.17,workMaple)
 panel(0,.644,w,h-.644,.044,workGlass,4)
 panel(0,.597,w,.111,.332,workPly)
 panel(0,h-.608,w,.067,.13,workOak)
 for(let j=0;j<=n;j++) panel((j/n-.5)*w,0,.106,h,.165,workPly)
}
function workBookcase(m,x,y,z,w,h,n,side=false){
 const b=(u,v,t,dx,dy,dz,c)=>m.box(x+(side?t:u),y+v,z+(side?u:t),side?dz:dx,dy,side?dx:dz,c)
 b(0,0,0,w,h,.039,workOak)
 const count=Math.round(h/.49),len=w/n
 for(let j=0;j<=count;j++)b(0,j*h/count,.205,w,.052,.428,workMaple)
 for(let i=0;i<=n;i++)b((i/n-.5)*w,0,.202,.059,h,.4,workPly)
 for(let j=0;j<count;j++)for(let i=0;i<n;i++){
  const k=i*3+j*7
  if(k%5===2)continue
  const p=(i+.5)*len-w*.5
  if(k%3===0)b(p,j*h/count+.052,.22,.73*len,.23,.34,workStone)
  else for(let a=0;a<4;a++)b(p+(a*.143-.32)*len,j*h/count+.052,.208,.13*len,.23+.055*((a+k)%3),.29,[workClay,workStone,workPly,workMoss][(a+k)%4])
 }
}
function workStudio(q,s,close){
 const m=seed(17.8,10.42,11.79),rise=3.44
 for(let j=0;j<3;j++){
  const y=.34+j*rise
  if(j===0)workFloor(m,0,y-.34,0,15,8)
  else {
   workFloor(m,1.28,y-.34,0,12.44,8)
   workFloor(m,-6.22,y-.34,2.4,2.56,3.2)
   workFloor(m,-6.22,y-.34,-3.53,2.56,.94)
   workFloor(m,-7.43,y-.34,-1.93,.14,2.26)
  }
  workWindow(m,0,y,-3.88,14.9,rise-.34,11)
  workWindow(m,7.38,y,0,7.8,rise-.34,6,true)
  // Section through the stair. The staggered opening leaves both flights visible.
  m.box(-4.91,y,0,.143,3.1,7.88,workMaple)
  for(const i of [-1,1])m.box(-6.18,y,i*3.84,2.5,.115,.16,workOak)
  if(j<2){
   for(let i=0;i<19;i++){
    const z=2.99-i*.32,x=-6.18,top=y+(i+1)*rise/19
    m.box(x,top-.112,z,2.02,.11,.36,workPly)
    if(i%2===0)m.box(x-1,top,z,.032,.796,.034,workCopper)
   }
   for(const x of [-7.17,-5.19])m.tube([x,y+.045,3.09],[x,y+rise-.196,-2.85],.108,workOak,0,5)
   m.tube([-7.18,y+.97,3.03],[-7.18,y+rise+.79,-2.8],.045,workOak,0,7)
  }else{
   workBookcase(m,-6.18,y,-3.64,2.28,2.54,2)
   workPot(m,-6.4,y,2.5,1.4)
   rails(m,-7.32,y,.81,-5.1,.81,.81,.6)
  }
  for(const z of [-3.66,0,3.66])m.box(-7.35,y,z,.171,3.1,.17,workOak)
  for(let a=0;a<6;a++){
   const x=1.14+(a-2.5)*1.73+(a>2?.3:-.3)
   for(let i=0;i<2;i++){
    const on=(a*5+i*6+j*7)%12<q.occupied[j]
    workDesk(m,x,y,-1.89+3.74*i,on,s.watts)
   }
  }
  for(const x of [-1.74,4.04]){
   m.box(x,y+2.916,0,.17,.184,7.94,workPly)
   for(const z of [-1.84,1.95])workLamp(m,x,y+2.913,z,3.79,q.lights,.36)
  }
  workPot(m,6.82,y,3.252,1.12)
  workPot(m,-4.27,y,-.081,.98)
  for(let i=0;i<8;i++){
   const z=2.12+i*.207
   m.box(7.526,y,z,.374,3.09,.063,workOak)
  }
 }
 // Timber roof battens and clerestory over the open desks.
 const t=rise*3
 workFloor(m,0,t,0,15.45,8.33,.3)
 const roof=t+.3
 for(const z of [-3.41,3.41])m.box(0,roof,z,14.68,.135,.146,workOak)
 for(let i=0;i<21;i++)m.box(-7.28+i*.695,roof+.131,0,.118,.134,7.22,workPly)
 m.box(2.195,roof,-.46,6.586,.349,3.87,workMaple)
 m.box(2.195,roof+.349,-.46,6.397,.052,3.66,workGlass,4)
 for(let i=0;i<=6;i++)m.box(-1.005+i*1.066,roof+.401,-.46,.078,.085,3.81,workPly)
 for(const z of [-2.3,-.46,1.38])m.box(2.196,roof+.4,z,6.55,.086,.074,workPly)
 for(let i=0;i<2;i++)bed(m,i?6.24:-6.24,0,4.414,2.19,.61,.25,i)
 steps(m,-1.23,0,4.46,6.97,.34,3,.27)
 tree(m,-8.072,0,-2.64,3.09,1)
 tree(m,8.19,0,1.42,2.42,2)
 return m
}

function workMill(m,x,y,z,running,power){
 // A gantry cutting table, cross-head, sliding rail and a roll of veneer.
 const p=running?Math.min(1,power/15):0,light=p>0?workLight:workGlass
 for(const a of [-1,1])for(const b of [-1,1])m.box(x+a*1.22,y,z+b*.88,.143,.88,.144,workCopper)
 m.box(x,y+.74,z,3.12,.24,2.26,workOak)
 for(let i=0;i<11;i++)m.box(x+(i-5)*.236,y+.983,z,.203,.04,2.21,workPly)
 m.box(x,y+1.024,z,2,.084,1.52,workMaple)
 const u=z-.63+p*1.39
 for(const a of [-1,1]){
  m.box(x+a*1.451,y+.984,z,.124,.126,2.266,workChar,1)
  m.box(x+a*1.45,y+1.105,u,.19,.98,.268,workPly)
 }
 m.box(x,y+1.909,u,3.34,.244,.302,workOak)
 m.box(x,y+1.912,u+.158,3.31,.053,.029,light,p>0?2:1)
 const v=x+.74-p*1.58
 m.tube([v,y+1.243,u+.257],[v,y+2.291,u+.257],.216,workCopper,1,13)
 m.tube([v,y+1.114,u+.257],[v,y+1.33,u+.257],.073,workChar,1,8)
 m.tube([v,y+1.224,u+.257],[v,y+1.27,u+.257],.238,light,p>0?2:1,12)
 m.box(x+1.2,y+.548,z+1.237,.56,.467,.259,workChar,1)
 m.box(x+1.2,y+.608,z+1.37,.43,.279,.019,light,p>0?2:1)
}
function workAtelier(q,s,close){
 const m=seed(26.6,17.76,6.32),y=.32
 workFloor(m,0,0,0,24,15,y)
 workWindow(m,0,y,-7.37,23.82,4.14,17)
 workWindow(m,-11.88,y,0,14.85,4.14,10,true)
 // Open drafting hall under a row of timber portal frames.
 for(const z of [-7.18,-3.66,-.14,3.38,6.92]){
  const top=4.46
  for(const a of [-1,1]){
   const x=a*11.75
   m.box(x,y,z,.204,4.14,.212,workOak)
   if(z>-.2)continue
   m.tube([x,top,z],[0,6.04,z],.204,workPly,0,4)
   m.tube([a*5.87,top,z],[a*3.17,top+.98,z],.093,workOak,0,4)
   m.box(a*6,top,z,.103,.768,.104,workPly)
  }
  if(z>-.2)continue
  m.box(0,top-.117,z,23.67,.23,.23,workOak)
  m.box(0,top,z,.163,1.54,.16,workPly)
  for(let i=0;i<4;i++)workLamp(m,(i-1.5)*5.82,top-.11,z,4.21,q.open?.79:0,.531)
 }
 for(let i=0;i<17;i++){
  const x=(i-8)*1.473,h=6.1-Math.abs(x)*.132
  m.box(x,h,-3.74,.137,.18,7.74,workPly)
  if(i!==16){
   const x2=x+1.473,t=6.1-Math.abs(x2)*.132
   m.face([[x,h,-7.49],[x,h,-5.43],[x2,t,-5.43],[x2,t,-7.49]],workMaple)
  }
 }
 for(let j=0;j<6;j++)for(let i=0;i<5;i++){
  const x=-9.88+i*2.064+(i>2?1:0),z=-5.84+j*2.24+(j>2?.48:0)
  workDesk(m,x,y,z,(j*5+i)*7%30<q.desks,110)
 }
 workBookcase(m,6.71,y,-7.21,8.14,2.62,7)
 for(const z of [-3.64,3.83])for(const x of [3.61,8.65])workMill(m,x,y,z,q.running,s.equipment)
 m.box(5.91,y,-.04,11.04,.37,.87,workOak)
 for(let i=0;i<12;i++)m.tube([.98+i*.856,y+.602,-.25],[.98+i*.856,y+.602,.25],.232,i%2?workCream:workPly,0,10)
 for(const z of [-6.74,-.11,6.7])workPot(m,.013,y,z,1.39)
 for(const z of [-3.9,3.94])tree(m,12.39,0,z,2.89,z>0?2:1)
 steps(m,.12,0,7.93,5.37,.32,3,.31)
 for(const x of [-7.62,7.62])bed(m,x,0,8.038,6.57,.89,.28)
 return m
}
function workFan(m,x,y,z,size,output,hot){
 const r=.597*size,f=hot?'#cb9668':'#adbcad'
 m.box(x,y,z,2.06*size,1.375*size,1.9*size,workMaple)
 m.box(x,y+.14*size,z+.962*size,1.89*size,.91*size,.061*size,workChar,1)
 for(let i=0;i<8;i++)m.box(x,y+(.19+i*.111)*size,z+1.013*size,1.856*size,.048*size,.081*size,workPly)
 m.box(x,y+1.144*size,z+.964*size,1.895*size,.088*size,.052*size,workStone,1)
 const length=Math.min(1.89,output*.128)*size
 m.box(x+(length-1.89*size)/2,y+1.144*size,z+1.001*size,length,.088*size,.024*size,f,2)
 const t=y+1.405*size
 m.tube([x,t-.04,z],[x,t,z],r,workChar,1,24)
 for(let i=0;i<7;i++){
  const a=i*6.283/7+output*.251
  const p=(d,b)=>[x+d*r*cos(a+b),t+.003,z+d*r*sin(a+b)]
  m.face([p(.08,0),p(.17,.767),p(.86,.176),p(.95,-.269)],f,1,[0,1,0])
 }
 m.tube([x,t,z],[x,t+.108*size,z],r*.213,workCopper,0,9)
}
function workArch(q,s,close){
 const m=seed(22.6,15.7,7.31),y=.34
 workFloor(m,-1.42,0,0,16.66,13,y)
 workWindow(m,-1.42,y,-6.38,16.54,3.33,13)
 workWindow(m,-9.65,y,0,12.8,3.33,10,true)
 // Parallel vaulted roof, with the outermost ribs exposed in section.
 for(const z of [-4.82,1.38])for(const k of [0,1,2]){
  const at=u=>[-1.44-8.24*cos(u),3.68+3.47*sin(u),z+k*1.866-1.512]
  const a=at(0),b=at(Math.PI)
  for(const [x,h,w] of [a,b])m.box(x,y,w,.19,3.34,.19,workOak)
  for(let i=0;i<28;i++){
   const u=i*Math.PI/28,v=(i+1)*Math.PI/28,p=at(u),r=at(v)
   m.tube(p,r,.117,workPly,0,5)
   if(z<0&&k<2&&!(i>=12&&i<16))m.face([p,[p[0],p[1],p[2]+1.866],[r[0],r[1],r[2]+1.866],r],workMaple,0,[-cos((u+v)*.5),sin((u+v)*.5),0])
  }
 }
 for(const a of [.24,.38,.62,.76]){
  const x=-1.44-8.24*cos(a*3.14159),h=3.68+3.47*sin(a*3.14159)
  m.box(x,h,-1.375,.147,.146,10.055,workOak)
  for(const z of [-4.14,1.53]){
   for(const k of [-1,1])m.box(x,3.71,z+k*1.207,.025,h-3.71,.025,workCopper)
   m.box(x,3.66,z,.132,.071,3.11,workOak)
   m.box(x,3.59,z,.107,.07,3.074,workLight,2)
  }
 }
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
  workDesk(m,-7.96+i*2.259+(i>2?1.53:0),y,-5.07+j*1.99,(j*6+i)*7%36<q.desks,110)
 }
 for(const z of [-5.36,.14,5.12])workPot(m,-1.55,y,z,1.03)
 workFloor(m,8.815,0,0,3.71,12.36,.47)
 for(let i=0;i<3;i++){
  const z=(i-1)*3.51
  workFan(m,8.75,.47,z,1.47,q.yhat,q.hot)
  m.tube([7.41,2.154,z],[6.77,2.154,z],.069,workCopper,1,8)
 }
 m.box(6.81,y,0,.15,2.91,12.92,workPly)
 m.box(6.81,3.25,0,.19,.16,12.97,workOak)
 const shade=s.weather==='Hot'?16:s.weather==='Mild'?4:10
 for(let i=0;i<shade;i++)m.box(7.083,2.99,5.87-i*.77,.79,.16,.143,workOak)
 for(const x of [-6.36,3.35])bed(m,x,0,7.047,5.794,.62,.23)
 steps(m,-1.46,0,6.97,3.38,.34,3,.267)
 tree(m,-10.253,0,4.41,3.36,1)
 return m
}

// Six pairs of window bays spread equally between front and back. The
// tenancies are distributed vertically so changes remain legible at a glance.
function workRental(q,s,close){
 const n=q.floors,storey=3.06,m=seed(17.1,13.32,n*storey+1.77)
 workFloor(m,0,0,0,13.62,11.18,.43)
 for(let j=0;j<n;j++){
  const y=.43+storey*j,rise=storey-.28
  const reveal=close&&j>=n-2
  m.box(-5.83,y,0,.222,rise,9.86,workMaple)
  m.box(5.83,y,0,.222,rise,9.86,workMaple)
  for(const sign of [1,-1]){
   for(let a=0;a<6;a++){
    const p=(a*5+(sign<0?6:0)+3*j)%12,on=p<q.occupied[j]
    const x=(a-2.5)*1.956,z=sign*4.844
    if(!reveal||sign<0){
     m.box(x,y,z,1.964,.44,.12,workMaple)
     m.box(x,y+.44,z,1.89,2.26,.092,on?'#ffd995':'#879796',on?2:4)
     const drop=.099+((a+j*7)%3)*.12
     m.box(x,y+rise-drop,z+sign*.065,1.826,drop,.053,workPly)
     m.box(x-.34,y+.44,z+.085*sign,.041,2.27,.127,workOak)
     m.box(x,y+2.06,z+.08*sign,1.88,.047,.126,workOak)
     m.box(x,y+.413,z+.061*sign,1.937,.092,.31,workPly)
    }else if(on){
     workDesk(m,x,y,2.85,true,90,1,false)
     workLamp(m,x,y+rise,2.85,1.54,.73,.272)
    }
    m.box(x-.974,y,z,.119,rise,.194,workOak)
   }
   m.box(5.868,y,sign*4.844,.119,rise,.194,workOak)
   // Recessed side loggias framed in timber.
   for(let a=0;a<6;a++){
    const z=(a-2.5)*1.61
    m.box(sign*5.989,y+.35,z,.114,2.34,1.492,(a*5+j*3+1)%12<q.occupied[j]?'#ffe1a4':'#819494',(a*5+j*3+1)%12<q.occupied[j]?2:4)
    for(let i=0;i<3;i++)m.box(sign*6.112,y,z+(i-1)*.55,.235,rise,.064,workOak)
   }
  }
  const edge=j%2?-1:1
  for(let a=0;a<8;a++)m.box(edge*(5.77-a*.293),y,5.092,.071,rise,.476,workPly)
  m.box(0,y+.04,5.45,12.19,.047,.139,workOak)
  for(let i=0;i<=31;i++)m.box((i/31-.5)*12.16,y,5.455,.034,.884,.051,workCopper)
  m.box(0,y+.878,5.455,12.23,.067,.094,workPly)
  const l=1.72*edge
  m.box(l,y,5.21,2.094,.354,.47,workOak)
  for(let i=0;i<7;i++)dots(m,l+(i-3)*.282,y+.411,5.217,.207,i%2?workMoss:'#a6a072',1,1.16,6,3)
  if(reveal){m.box(0,y,.61,11.62,rise,.141,workPly);workBookcase(m,-3,y,.69,4.18,1.98,4);workPot(m,4.61,y,1.48,1.27)}
  workFloor(m,.04*edge,y+rise,.26,13.26,10.874,.28)
 }
 const t=.43+n*storey
 m.box(0,t,0,12.17,.212,9.85,workMaple)
 for(const sign of [-1,1]){
  m.box(0,t+.21,sign*4.85,12.07,.24,.142,workOak)
  m.box(sign*6,t+.21,0,.132,.24,9.84,workOak)
 }
 m.box(-2.74,t+.215,-1.81,4.14,.795,3.85,workPly)
 m.box(-2.74,t+1.014,-1.81,4.37,.141,4.064,workCream)
 m.box(1.98,t+.215,-.39,4.84,.194,5.47,workGlass,4)
 for(let i=0;i<=7;i++)m.box(-.438+i*.69,t+.41,-.39,.117,.093,5.62,workPly)
 for(const z of [-3.05,-.39,2.27])m.box(1.984,t+.412,z,5.027,.094,.117,workPly)
 for(const side of [-1,1]){
  bed(m,side*7.49,0,0,1.45,9.63,.27)
  tree(m,side*7.41,.27,-2.6,3.84,1)
  tree(m,side*7.48,.27,2.63,2.47,2)
 }
 steps(m,0,0,6.01,5.52,.43,3,.315)
 return m
}
