const clamp = (value, low, high) => Math.min(high,Math.max(low,value))
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
const sub = (a,b) => a.map((value,i)=>value-b[i])
const dot = (a,b) => a.reduce((total,value,i)=>total+value*b[i],0)
const unit = a => {const length=Math.hypot(...a)||1;return a.map(value=>value/length)}
const light = unit([-1.5,2.3,1.2])
const lightSide = unit(cross([0,1,0],light))
const lightUp = cross(light,lightSide)
// The first light is the key. Three broad panels add soft indirect light
// to the open side of each model and keep recessed shelves in shadow.
const lights=[light, unit([.10,.12,1.5]),unit([1.25,1.1,-.45]),unit([-1.35,1.72,-.7])].map(sun=>{
 const right=unit(cross([0,1,0],sun))
 return {sun,right,up:cross(sun,right)}
})
const colours = new Map()

function rgb(hex){
 if(!colours.has(hex))colours.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
 return colours.get(hex)
}

export class WoodModel {
 constructor(width,depth,height){
  this.width=width
  this.depth=depth
  this.height=height
  this.draws=[]
  this.labels=[]

  this.selectable=[]
  this.motion=[]
 }
 get vertices(){
  const len=this.draws.reduce((n,item)=>n+item.points.length-2,0)
  const v=new Float32Array(len*30)
  let i=0
  for(const {points,colour,material,normal} of this.draws){
   const c=rgb(colour)
   for(let a=1;a<points.length-1;a++)for(let b=0;b<3;b++){
    const p=points[b===0?0:a+b-1]
    v[i++]=p[0];v[i++]=p[1];v[i++]=p[2]
    v[i++]=normal[0];v[i++]=normal[1];v[i++]=normal[2]
    v[i++]=c[0];v[i++]=c[1];v[i++]=c[2];v[i++]=material
   }
  }
  return v
 }
 face(points,colour,material=0,facing=null){
  if(points.length<3)return
  const normal=facing??unit(cross(sub(points[1],points[0]),sub(points[2],points[0])))
  const lightNormal=normal
  this.draws.push({points,colour,normal:lightNormal,material})
 }
 box(x,y,z,w,h,d,colour,material=0){
  if(Math.min(w,h,d)<.0001)return
  const a=[x-w/2,y,z-d/2], b=[x+w/2,y,z-d/2], c=[x+w/2,y,z+d/2], e=[x-w/2,y,z+d/2]
  const [f,g,j,k]=[a,b,c,e].map(([xx,,zz])=>[xx,y+h,zz])
  this.face([f,k,j,g],colour,material,[0,1,0])
  this.face([a,f,g,b],colour,material,[0,0,-1])
  this.face([b,g,j,c],colour,material,[1,0,0])
  this.face([c,j,k,e],colour,material,[0,0,1])
  this.face([e,k,f,a],colour,material,[-1,0,0])
  this.face([e,a,b,c],colour,material,[0,-1,0])
 }
 tube(a,b,radius,colour,material=0,sides=11,endRadius=radius){
  const direction=unit(sub(b,a))
  if(Math.hypot(...direction)<.1)return
  const u=unit(cross(direction,Math.abs(direction[1])>.94?[1,0,0]:[0,1,0]))
  const v=cross(direction,u)
  const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
   const angle=i*2*Math.PI/sides
   return p.map((n,j)=>n+r*(u[j]*Math.cos(angle)+v[j]*Math.sin(angle)))
  })
  const start=ring(a,radius),end=ring(b,endRadius)
  start.forEach((p,i)=>{
   const j=(i+1)%sides
   this.face([p,start[j],end[j],end[i]],colour,material,unit(sub(p.map((x,k)=>(x+start[j][k])/2),a)))
  })
  this.face(end,colour,material,direction)
  this.face(start.slice().reverse(),colour,material,direction.map(x=>-x))
 }
 flow(points,colour,width=2){
  this.motion.push({points,colour,width})
 }
 label(text,x,y,z,tone=''){
  this.labels.push({text,point:[x,y,z],tone})
 }
}

const varying = `
 varying vec3 location;
 varying vec3 normal;
 varying vec3 colour;
 varying float material;
 varying vec3 sunPoint;
`
const sunProjection = `
 vec3 inSun(vec3 p){
  float x=dot(p,uLightSide),y=dot(p,uLightUp),z=dot(p,uSun);
  return vec3(x,y,-z)/(uExtent*1.4);
 }
`
const vertex = `
 attribute vec3 aPosition;
 attribute vec3 aNormal;
 attribute vec3 aColour;
 attribute float aMaterial;
 uniform vec3 uRight,uUp,uEye,uLightSide,uLightUp,uSun,uCentre;
 uniform vec2 uSize,uOffset;
 uniform float uExtent,uShadowPass;
 ${varying}
 ${sunProjection}
 void main(){
  vec3 p=aPosition-uCentre;
  location=aPosition;
  normal=aNormal;
  colour=aColour;
  material=aMaterial;
  sunPoint=inSun(p);
  vec2 frame=vec2(dot(p,uRight),dot(p,uUp))*uSize+uOffset;
  gl_Position=uShadowPass>.5?vec4(sunPoint,1.):vec4(frame,-dot(p,uEye)/(uExtent*1.8),1.);
 }
`
const fragment = `
 precision highp float;
 uniform vec3 uSun,uEye,uCentre;
 uniform float uExtent;
 uniform sampler2D uDepth;
 uniform float uNight,uShadowPass,uShadows;
 ${varying}
 float noise(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float grain(vec2 v){
   vec2 i=floor(v),a=fract(v);a=a*a*(3.-2.*a);
   return mix(mix(noise(i),noise(i+vec2(1.,0.)),a.x),mix(noise(i+vec2(0.,1.)),noise(i+vec2(1.)),a.x),a.y);
 }
 float sampleLight(vec2 p,float z) {
   vec2 o=texture2D(uDepth,p).rg;
   return step(z,o.x+o.y/255.);
 }
 float visible(vec3 s,vec2 tile,float slope) {
   if(uShadows<.5)return 1.;
   vec2 pos=s.xy*.25+vec2(.25)+tile;
   float z=s.z*.5+.5-.00062-.00095*(1.-slope);
   // A small shadow kernel at the contact, becoming broader with distance.
   vec2 t=texture2D(uDepth,pos).rg;
   float block=z-(t.x+t.y/255.);
   float r=.00065+clamp(block*.022,0.,.0036);
   float f=sampleLight(pos,z)*2.;
   f+=sampleLight(pos+vec2(r,.34*r),z)+sampleLight(pos-vec2(r,.34*r),z);
   f+=sampleLight(pos+vec2(.34*r,-r),z)+sampleLight(pos-vec2(.34*r,-r),z);
   f+=sampleLight(pos+vec2(r*.55,-r*.41),z)+sampleLight(pos-vec2(r*.55,-r*.41),z);
   return f*.125;
 }
 void main(){
   vec3 n=normalize(normal);
   vec3 p=(location-uCentre)/(uExtent*1.4);
   ${lights.map(({sun,right,up},i)=>{
    const v=q=>'vec3('+q.map(x=>x.toFixed(6)).join(',')+')'
    return 'float d'+i+'=max(dot(n,'+v(sun)+'),0.); float v'+i+'=visible(vec3(dot(p,'+v(right)+'),dot(p,'+v(up)+'),-dot(p,'+v(sun)+')),vec2('+(i%2*.5).toFixed(1)+','+(i>1?.5:0).toFixed(1)+'),d'+i+');'
   }).join('\n')}
   float ao=(v0+v1+v2+v3)*.25;
   vec3 base=colour;
   if(material<.5){
     vec2 uv=abs(n.y)>.56?location.xz:vec2(location.x+location.z,location.y);
     float knots=grain(uv*vec2(.63,2.));
     float fiber=grain(uv*vec2(1.7,19.)+vec2(0.,knots*.96));
     float marks=.50*grain(uv*vec2(3.82,49.))+.50*fiber;
     base*=vec3(.973,.91,.85)+vec3(.080,.155,.20)*(marks-.29);
     base+=.011*(noise(floor(location.xy*100.+location.z*127.))-.5);
   }
   float top=max(n.y,0.);
   vec3 bounce=vec3(.493,.448,.407)+vec3(.18,.19,.21)*ao+top*.064;
   vec3 lit=bounce + vec3(.44,.42,.39)*d0*v0+vec3(.176,.173,.17)*d1*v1+vec3(.164,.171,.184)*d2*v2;
   vec3 dusk=vec3(.29,.205,.165)+vec3(.112,.136,.174)*ao+vec3(.28,.30,.39)*v3*d3+
   vec3(.31,.227,.16)*v1*d1+vec3(.19,.12,.052)*(1.-ao)+vec3(.14,.077,.025)*max(n.x,0.)*v2;
   if(material<.5 && base.r>=base.g && base.g>=base.b){
    base=mix(base,vec3(1.,.855,.69),.22);
    lit+=.06+.036*max(n.x,0.);
   }
   vec3 finish=base*mix(lit,dusk,uNight);
   float sheen=pow(max(dot(n,normalize(uSun+uEye)),0.),15.);
   finish+=vec3(.043,.04,.038)*sheen*v0;
   if(material>1.5&&material<2.5){
    finish=mix(finish,colour*vec3(1.12,1.035,.94),mix(.69,.96,uNight));
   }else if(material>2.5&&material<3.5){
    finish=mix(finish,colour,.32)+sheen*vec3(.23,.28,.32);
   }else if(material>3.5){
    float fresnel=pow(1.-abs(dot(n,uEye)),3.);
    float gleam=smoothstep(.32,.67,fract(dot(location,vec3(.043,.161,.073))+.26*uEye.x));
    finish=mix(colour*vec3(.80,.85,.87),vec3(.82,.88,.9),.12+.35*fresnel+.17*gleam);
    finish=mix(finish,vec3(1.,.77,.51)*(.87+.08*gleam+.07*v1),uNight);
   }
   gl_FragColor=vec4(finish,1.);
 }
`
const shadowFragment = `
 precision highp float;
 void main(){
  float d=gl_FragCoord.z;
  gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.);
 }
`

function makeProgram(gl,fragmentCode){
 const compile=(type,source)=>{
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader))
  return shader
 }
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragmentCode)
 const program=gl.createProgram()
 gl.attachShader(program,vs)
 gl.attachShader(program,fs)
 gl.linkProgram(program)
 gl.deleteShader(vs)
 gl.deleteShader(fs)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
 const variables=['uRight','uUp','uEye','uLightSide','uLightUp','uSun','uCentre','uSize','uOffset','uExtent','uShadowPass','uDepth','uNight','uShadows']
 const uniforms=Object.fromEntries(variables.map(key=>[key,gl.getUniformLocation(program,key)]))
 const attributes=['aPosition','aNormal','aColour','aMaterial'].map(name=>gl.getAttribLocation(program,name))
 return {program,uniforms,attributes}
}

function webGLScene(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'})
 if(!gl)return null
 const normal=makeProgram(gl,fragment),shadow=makeProgram(gl,shadowFragment)
 const buffer=gl.createBuffer()
 const depth=gl.createTexture(),fbo=gl.createFramebuffer(),depthBuffer=gl.createRenderbuffer()
 const side=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE))
 gl.bindTexture(gl.TEXTURE_2D,depth)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
 for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,side,side)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,depth,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer)
 const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.enable(gl.DEPTH_TEST)
 let count=0
 function draw({program,uniforms:u,attributes},camera,shadowPass,source=lights[0]){
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  for(const [i,location] of attributes.entries()){
   if(location<0)continue
   gl.enableVertexAttribArray(location)
   gl.vertexAttribPointer(location,i===3?1:3,gl.FLOAT,false,40,12*i)
  }
  gl.uniform3fv(u.uLightSide,source.right)
  gl.uniform3fv(u.uLightUp,source.up)
  gl.uniform3fv(u.uSun,source.sun)
  gl.uniform3fv(u.uCentre,camera.centre)
  gl.uniform1f(u.uExtent,camera.extent)
  gl.uniform1f(u.uShadowPass,shadowPass)
  gl.uniform3fv(u.uRight,camera.right)
  gl.uniform3fv(u.uUp,camera.up)
  gl.uniform3fv(u.uEye,camera.eye)
  gl.uniform2fv(u.uSize,camera.size)
  gl.uniform2fv(u.uOffset,camera.offset)
  gl.uniform1f(u.uNight,camera.night)
  gl.uniform1i(u.uDepth,0)
  gl.uniform1f(u.uShadows,Number(shadows))
  gl.drawArrays(gl.TRIANGLES,0,count)
 }
 return {
  mesh(model,camera){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   const data=model.vertices
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
   count=data.length/10
   if(!shadows)return
   gl.bindTexture(gl.TEXTURE_2D,null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
   gl.viewport(0,0,side,side)
   gl.clearColor(1,1,1,1)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   lights.forEach((source,i)=>{
    gl.viewport(i%2*side/2,i>1?side/2:0,side/2,side/2)
    draw(shadow,camera,1,source)
   })
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   gl.bindTexture(gl.TEXTURE_2D,depth)
  },
  render(camera){
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.clearColor(0,0,0,0)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   draw(normal,camera,0)
  }
 }
}

function rasterise(points,w,h,write){
 const a=points[0]
 for(let i=1;i<points.length-1;i++){
  const b=points[i],d=points[i+1]
  const bx=b.x-a.x,by=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y
  const det=bx*dy-by*dx
  if(Math.abs(det)<.025)continue
  const left=Math.max(0,Math.floor(Math.min(a.x,b.x,d.x)))
  const right=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,d.x)))
  const top=Math.max(0,Math.floor(Math.min(a.y,b.y,d.y)))
  const bottom=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,d.y)))
  const bz=b.z-a.z,dz=d.z-a.z
  for(let y=top;y<=bottom;y++){
   for(let x=left;x<=right;x++){
    const px=x+.5-a.x,py=y+.5-a.y
    const u=(px*dy-py*dx)/det,v=(bx*py-by*px)/det
    if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)write(y*w+x,a.z+u*bz+v*dz,x,y,u,v,i)
   }
  }
 }
}

// Devices without WebGL still render the same geometry, using software depth and shadow buffers.
export function canvasScene(canvas){
 const context=canvas.getContext('2d')
 const size=856
 let model,image,depth,shadows,lightCache
 function skyProject(point){
  const extent=Math.hypot(model.width,model.height,model.depth)
  const scale=size/(extent*1.4)
  return {x:size/2+dot(point,lightSide)*scale,y:size/2+dot(point,lightUp)*scale,z:dot(point,light)}
 }
 return {
  mesh(next){
   model=next
   shadows=new Float32Array(size*size).fill(-Infinity)
   lightCache=model.draws.map(face=>face.points.map(skyProject))
   for(const points of lightCache)rasterise(points,size,size,(index,z)=>{
    if(z>shadows[index])shadows[index]=z
   })
  },
  render(camera){
   const {width:w,height:h}=canvas
   if(!image||image.width!==w||image.height!==h){
    image=context.createImageData(w,h)
    depth=new Float32Array(w*h)
   }
   const pixels=image.data
   pixels.fill(0)
   depth.fill(-Infinity)
   const sx=w/camera.width,sy=h/camera.height
   const project=point=>{
    const q=camera.project(point)
    return {x:q.x*sx,y:q.y*sy,z:q.z}
   }
   for(const [faceIndex,{points,normal,colour,material}] of model.draws.entries()){
    const sun=Math.max(0,dot(normal,light))
    const top=Math.max(0,normal[1]),front=Math.max(0,normal[2])
    const ambient=.48+.117*top+.127*front+.068*Math.max(0,normal[0])
    const nd=Math.abs(normal[1])
    const base=rgb(colour)
    const stem=material===0
    const veneer=stem&&base[0]>=base[1]&&base[1]>=base[2]
    const direct=.197+.365*sun
    const tone=base.map((v,i)=>camera.night?
      (v*[.852,.755,.674][i]+[.032,.04,.07][i]):
      (veneer?v*[.72,.728,.766][i]+[.285,.233,.177][i]:v*.8+.14))
    const glow=material>1.5?(camera.night?.66:.45):0
    const shadowAllowance=Math.hypot(model.width,model.height,model.depth)/size*(.87+2.7*(1-sun))
    const lightPoints=lightCache[faceIndex]
    const lightA=lightPoints[0]
    rasterise(points.map(project),w,h,(index,z,x,y,u,v,i)=>{
     if(z<=depth[index])return
     depth[index]=z
     const b=lightPoints[i],d=lightPoints[i+1]
     const X=Math.floor(lightA.x+u*(b.x-lightA.x)+v*(d.x-lightA.x))
     const Y=Math.floor(lightA.y+u*(b.y-lightA.y)+v*(d.y-lightA.y))
     const Z=lightA.z+u*(b.z-lightA.z)+v*(d.z-lightA.z)+shadowAllowance
     let shade=1
     if(X>=1&&Y>=1&&X<size-1&&Y<size-1){
      const j=Y*size+X
      shade=1-.208*(Number(shadows[j]>Z)+Number(shadows[j+1]>Z)+Number(shadows[j+size]>Z)+Number(shadows[j-1]>Z))
     }
     const fill=front*.18 + .112*top
     const brightness=ambient+direct*shade+(camera.night?.04:fill*(1-shade))
     let grain=0
     if(stem){
      const p=points[0],t=points[i],r=points[i+1],k=nd>.67?2:1
      const across=p[k]+u*(t[k]-p[k])+v*(r[k]-p[k])
      const along=nd>.67?X*.017:x*.011
      grain=(((x*29^y*13^x*y)&15)-7)*.32+2.*Math.sin(across*66.+Math.sin(across*5.+along)*2.+along)
     }
     const pixel=index*4
     if(material>3.5){
      const p=points[0],t=points[i],r=points[i+1]
      const sx=p[0]+u*(t[0]-p[0])+v*(r[0]-p[0]),sy=p[1]+u*(t[1]-p[1])+v*(r[1]-p[1]),sz=p[2]+u*(t[2]-p[2])+v*(r[2]-p[2])
      const wave=sy*1.66+.32*sx+.5*sz+.98*normal[0]+1.51*camera.eye[0]
      const k=.5+.5*Math.sin(wave),stripe=.5+.5*Math.cos(wave*8+sy*.45)
      const shine=.63+.15*shade+.23*k+.05*stripe+.125*stripe**24*k
      if(camera.night){
        pixels[pixel]=246*shine;pixels[pixel+1]=(131+52*k)*shine;pixels[pixel+2]=(51+35*k)*shine
      }else{
        pixels[pixel]=base[0]*251*shine+20*k
        pixels[pixel+1]=base[1]*248*shine+17*k
        pixels[pixel+2]=base[2]*254*shine+15*k
      }
      pixels[pixel+3]=255
      return
     }
     pixels[pixel]=255*mixValue(tone[0]*brightness,base[0],glow)+grain
     pixels[pixel+1]=255*mixValue(tone[1]*brightness,base[1],glow)+grain
     pixels[pixel+2]=255*mixValue(tone[2]*brightness,base[2],glow)+grain
     pixels[pixel+3]=255
    })
   }
   // A contact shadow where adjacent surfaces meet. Work at the supersampled resolution.
   const steps=[2,w*2,-2,-w*2,5+w*4,-5-w*4,4-w*5,-4+w*5,10*w+1,-10*w-1,9-w*3,-9+w*3]
   const K=3. * camera.extent/w
   for(let p=11*w;p<depth.length-11*w;p++){
    const z=depth[p]
    if(z===-Infinity)continue
    let occlusion=0
    for(const di of steps){
     const dz=depth[p+di]-z
     if(dz>K && dz<1.3)occlusion+=1-dz/1.31
    }
    if(!occlusion)continue
    const factor=1-occlusion*.034
    pixels[4*p]*=factor;pixels[4*p+1]*=factor;pixels[4*p+2]*=factor
   }
   context.putImageData(image,0,0)
  }
 }
}

const mixValue=(a,b,t)=>a+(b-a)*t

function hitTest(px,py,points){
 let edgeSign=0
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length]
  const sign=Math.sign((b.x-a.x)*(py-a.y)-(b.y-a.y)*(px-a.x))
  if(sign===0)continue
  if(edgeSign&&sign!==edgeSign)return false
  edgeSign=sign
 }
 return edgeSign!==0
}

export function modelCamera(model,width,height,angle,elevation,zoom,night,pivot){
  const c=Math.cos(angle),s=Math.sin(angle),ce=Math.cos(elevation),se=Math.sin(elevation)
  const right=[c,0,-s],up=[-s*se,ce,-c*se],eye=[s*ce,se,c*ce]
  const centre=[0,model.height*.41,0],extent=Math.hypot(model.width,model.depth,model.height)/2
  const bounds=[]
  for(const x of [-model.width/2,model.width/2])for(const z of [-model.depth/2,model.depth/2]){
   for(const y of [-.38,model.height])bounds.push(sub([x,y,z],centre))
  }
  const horizontal=bounds.map(p=>dot(p,right)),vertical=bounds.map(p=>dot(p,up))
  const spreadX=Math.max(...horizontal)-Math.min(...horizontal),spreadY=Math.max(...vertical)-Math.min(...vertical)
  const scale=Math.min(width*.955/spreadX,height*.975/spreadY)*zoom
  const size=[scale*2/width,scale*2/height]
  const offset=[0,-.5*(Math.max(...vertical)+Math.min(...vertical))*size[1]+.02]

  if(pivot){
   const target=sub(typeof pivot==='function'?pivot(model):pivot,centre)
   offset[0]=-dot(target,right)*size[0]
   offset[1]=-dot(target,up)*size[1]
  }
  const project=point=>{
   const p=sub(point,centre)
   return {x:width*(1+dot(p,right)*size[0]+offset[0])/2,y:height*(1-dot(p,up)*size[1]-offset[1])/2,z:dot(p,eye)}
  }
  return {right,up,eye,centre,extent,size,offset,night,width,height,project}
 }

// One live study at a time. Reuse its drawing surface and GPU buffers between labs.
let spare
function newSurface(){
 let canvas=document.createElement('canvas'),renderer
 try{renderer=webGLScene(canvas)}catch{canvas=document.createElement('canvas')}
 const accelerated=Boolean(renderer)
 renderer??=canvasScene(canvas)
 canvas.dataset.renderer=accelerated?'webgl':'canvas'
 return {canvas,renderer,accelerated}
}
export function makeMiniature(mount,{label='Interactive scale model',yaw=.48,pitch=.54,detail,onTurn,onPick}={}){
 const {canvas,renderer,accelerated}=spare??newSurface()
 spare=null
 const handlers=new AbortController()
 const listen=(type,callback)=>canvas.addEventListener(type,callback,{signal:handlers.signal})
 let moving=false,settled,dropped=false,pivot=null,snapshotting=false
 canvas.tabIndex=0
 canvas.setAttribute('aria-label',label+'. Arrow keys turn the model. Plus and minus zoom.'+(onPick?' Click a panel or use Page Up and Page Down to inspect it.':''))
 canvas.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown ArrowLeft ArrowRight + - Home'+(onPick?' PageUp PageDown':''))
 const legend=document.createElement('div')
 legend.className='model-labels'
 legend.setAttribute('aria-hidden','true')
 const wind=document.createElementNS('http://www.w3.org/2000/svg','svg')
 wind.classList.add('currents')
 wind.setAttribute('aria-hidden','true')
 const ground=document.createElement('div'),shadow=document.createElement('i')
 ground.className='floor-contact'
 ground.append(shadow)
 const photo=new Image()
 photo.alt=''
 photo.draggable=false
 photo.className='model-exposure'
 photo.hidden=true
 photo.onload=()=>repaint()
 photo.onerror=()=>{canvas.style.opacity='';photo.hidden=true}
 mount.append(ground,canvas,photo,wind,legend)
 let angle=yaw,elevation=pitch,zoom=1,model=null,getModel=null,frame=0,width=0,height=0,lastFit=null,labels=[],projectedItems=[],selectionIndex=-1
 function draw(){
  frame=0
  const rect=mount.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  width=rect.width;height=rect.height
  const resolution=Math.min(1800/width,(moving||drag?.moved)&&!accelerated?1.1:Math.min(2.5,Math.max(2,devicePixelRatio||1)))
  const w=Math.round(width*resolution),h=Math.round(height*resolution)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(getModel){
   model=getModel()
   getModel=null
   lastFit=null
   selectionIndex=-1
   labels=model.labels.map(({text,tone})=>{
    const item=document.createElement('span')
    item.textContent=text
    if(tone)item.dataset.tone=tone
    return item
   })
   legend.replaceChildren(...labels)
  }
  if(!model)return
  const night=Number(document.documentElement.dataset.theme==='night')
  const atHome=angle===yaw&&elevation===pitch&&!pivot
  const atDetail=detail&&pivot&&angle===detail[0]&&elevation===detail[1]
  const refWidth=atDetail?1152:1120,refHeight=atDetail?720:800
  const camera=modelCamera(model,width,height,angle,elevation,zoom,night,pivot)
  if(pivot){
   const base=modelCamera(model,1152,720,angle,elevation,zoom,night,pivot)
   const fit=Math.max(width/1152,height/720)
   const k=base.size[0]*1152*fit/(camera.size[0]*width)
   for(let i=0;i<2;i++){camera.size[i]*=k;camera.offset[i]*=k}
  }
  const renderMatch=model.exposure&&((atHome&&zoom===1)||(atDetail&&zoom===detail[2]))
  let ready=false
  if(renderMatch){
    const path='assets/views/'+model.exposure+(atDetail?'-detail':'')+(night?'-night':'')+'.webp'
    if(photo.getAttribute('src')!==path)photo.src=path
    ready=photo.complete&&photo.naturalWidth>0
    if(ready){
     const reference=modelCamera(model,refWidth,refHeight,angle,elevation,zoom,night,pivot)
     const k=camera.size[0]*width/(reference.size[0]*refWidth)
     const px=refWidth*k,py=refHeight*k
     photo.style.width=px+'px'
     photo.style.height=py+'px'
     photo.style.left=((1+camera.offset[0])*width-(1+reference.offset[0])*px)/2+'px'
     photo.style.top=((1-camera.offset[1])*height-(1-reference.offset[1])*py)/2+'px'
    }
  }
  const X=model.width*.487,Z=model.depth*.48
  shadow.style.clipPath='polygon('+[[-X,-Z],[X,-Z],[X,Z],[-X,Z]].map(([x,z])=>{
    const t=camera.project([x,-.43,z])
    return (t.x+width*.006)+'px '+(t.y+height*.009)+'px'
  }).join(',')+')'
  photo.hidden=!ready
  canvas.style.opacity=ready?'0':'1'
  if(!ready || snapshotting){
   if(model!==lastFit){renderer.mesh(model,camera);lastFit=model}
   renderer.render(camera)
  }
  wind.setAttribute('viewBox','0 0 '+width+' '+height)
  wind.innerHTML=model.motion.map(({colour,points,width:stroke},i)=>{
    const coords=points.map(point=>{const q=camera.project(point);return q.x.toFixed(1)+','+q.y.toFixed(1)})
    return '<path d="M'+coords.join(' L')+'" fill="none" stroke="'+colour+'" stroke-width="'+stroke+'" stroke-linecap="round" style="animation-delay:-'+(i*.27)+'s"/>'
  }).join('')
  if(onPick){
   projectedItems=model.selectable.map(points=>points.map(camera.project))
   if(projectedItems[selectionIndex]){
    const coords=projectedItems[selectionIndex].map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')
    wind.innerHTML+='<polygon points="'+coords+'" fill="#ffcb5244" stroke="#ffb526" stroke-width="2.4" stroke-linejoin="round"/>'
   }
  }
  labels.forEach((item,i)=>{
   const p=camera.project(model.labels[i].point)
   const inset=item.offsetWidth/2+3
   item.style.left=clamp(p.x,inset,width-inset)+'px'
   item.style.top=clamp(p.y,24,height-3)+'px'
  })
 }
 function repaint(){if(!dropped&&!frame)frame=requestAnimationFrame(draw)}
 function adjustZoom(amount){zoom=clamp(zoom*amount,.67,3.5);repaint()}
 function reset(view='3d'){
  selectionIndex=-1
  angle=view==='3d'?yaw:0
  elevation=view==='plan'?Math.PI/2:view==='front'?0:pitch
  zoom=1
  pivot=null
  if(view==='detail'&&detail)[angle,elevation,zoom,pivot]=detail
  repaint()
 }
 let drag
 listen('pointerdown',e=>{
  if(e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  canvas.setPointerCapture(e.pointerId)
 })
 listen('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return
  onTurn?.()
  angle-=(e.clientX-drag.x)*.008
  elevation=clamp(elevation+(e.clientY-drag.y)*.007,.22,1.34)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:true}
  repaint()
 })
 listen('pointerup',event=>{
  if(!onPick||!drag||drag.moved||drag.id!==event.pointerId)return
  const box=canvas.getBoundingClientRect()
  const x=event.clientX-box.left,y=event.clientY-box.top
  let closest=-Infinity
  selectionIndex=-1
  for(const [i,points] of projectedItems.entries()){
   if(!hitTest(x,y,points))continue
   const z=points.reduce((sum,p)=>sum+p.z,0)/points.length
   if(z>closest){closest=z;selectionIndex=i}
  }
  onPick(selectionIndex>=0?selectionIndex:undefined);repaint()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  listen(event,e=>{if(drag?.id===e.pointerId){drag=null;repaint()}})
 }
 listen('keydown',e=>{
  if(onPick&&projectedItems.length&&['PageUp','PageDown'].includes(e.key)){
   selectionIndex=clamp(e.key==='PageDown'?selectionIndex+1:(selectionIndex<0?projectedItems.length-1:selectionIndex-1),0,projectedItems.length-1)
   onPick(selectionIndex);repaint()
   e.preventDefault()
   return
  }
  const step={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]}[e.key]
  if(step){
   onTurn?.()
   angle+=step[0]
   elevation=clamp(elevation+step[1],.22,1.34)
   repaint()
  }else if(e.key==='Home'){onTurn?.();reset()}
  else if(e.key==='+'||e.key==='=')adjustZoom(1.16)
  else if(e.key==='-')adjustZoom(1/1.16)
  else return
  e.preventDefault()
 })
 const observer=new ResizeObserver(repaint)
 observer.observe(mount)
 return {
  release(){
   dropped=true
   photo.onload=photo.onerror=null
   handlers.abort()
   observer.disconnect()
   clearTimeout(settled)
   cancelAnimationFrame(frame)
   mount.replaceChildren()
   spare={canvas,renderer,accelerated}
   model=lastFit=getModel=null
  },
  set(factory){
   if(model&&!accelerated){
    moving=true
    clearTimeout(settled)
    settled=setTimeout(()=>{moving=false;repaint()},145)
   }
   getModel=factory;repaint()
  },
  snapshot(){
   moving=false
   if(frame)cancelAnimationFrame(frame)
   snapshotting=true
   draw()
   snapshotting=false
   if(!photo.hidden){
    const output=document.createElement('canvas')
    output.width=canvas.width
    output.height=canvas.height
    const ctx=output.getContext('2d')
    ctx.scale(output.width/width,output.height/height)
    ctx.drawImage(photo,...['left','top','width','height'].map(k=>parseFloat(photo.style[k])))
    return output.toDataURL('image/png')
   }
   return canvas.toDataURL('image/png')
  },
  zoom:adjustZoom,reset,repaint
 }
}
