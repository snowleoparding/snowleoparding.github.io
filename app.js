import {lightTable} from './light.js'
import {skyView} from './sky.js'
import {icon} from './icons.js'
import {labs} from './labs.js'
import {fmt} from './plots.js'

import {makeMiniature} from './miniature.js'
import {buildMiniature} from './miniature-scenes.js'

const $=(query,root=document)=>root.querySelector(query)
const $$=(query,root=document)=>Array.from(root.querySelectorAll(query))
$$('i[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon))
const nav=$('#nav'),burger=$('.hamburger')
function menu(open){
 nav.classList.toggle('open',open);burger.innerHTML=icon(open?'x':'menu')
 burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'Close navigation':'Open navigation')
}
burger.onclick=()=>{menu(!nav.classList.contains('open'));if(nav.classList.contains('open'))$('a',nav)?.focus({preventScroll:true})}
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.composedPath().includes(burger))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);burger.focus()}})
const sections=$$('main>section')
function scrollSpy(){
 $('#topbar').classList.toggle('scrolled',scrollY>10)
 const current=sections.filter(s=>s.getBoundingClientRect().top<=130).at(-1)??sections[0]
 $$('#nav a').forEach(a=>{if(a.hash==='#'+current.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
addEventListener('scroll',scrollSpy,{passive:true})
const openDialog=d=>{if(!d.open)d.showModal()}
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$$('dialog').forEach(d=>d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})
$$('[data-contact]').forEach(b=>b.onclick=()=>{$('#notice').textContent='';openDialog($('#contact'))})
async function copyText(value){
 if(navigator.clipboard)try{await navigator.clipboard.writeText(value);return true}catch{}
 const input=document.createElement('textarea')
 input.style.cssText='position:fixed;left:-9000px;top:0;opacity:0';input.value=value
 const active=document.activeElement;($('dialog[open]')||document.body).append(input);input.focus();input.select()
 let ok=false
 try{ok=document.execCommand('copy')}catch{}
 input.remove();active?.focus({preventScroll:true});return ok
}
$('#email-copy').onclick=async()=>$('#notice').textContent=await copyText('gaurav.kataria.ucl@gmail.com')?'Email address copied.':'Select the email address to copy it.'
const tabs=$('#tabs'),space=$('#workspace')
const get=id=>labs.find(l=>l.id===id)
const order=['solar','office','cooling','fabric','daylight','comfort','loads','regression','neural','optimisation','carbon','investment']
tabs.innerHTML=order.map(get).map(l=>`<button type="button" role="tab" class="lab-tile" aria-controls="workspace" id="tab-${l.id}" data-lab="${l.id}" aria-label="${l.label}">${icon(l.id)}<b>${l.label}</b></button>`).join('')
const gallery=$('#gallery'),bench=$('.bench'),backToModels=$('#models-back')
const captions={solar:'Rooftop solar',office:'Office energy',cooling:'Workshop cooling',fabric:'Heat loss',daylight:'Sun & shade',comfort:'Summer comfort',loads:'Hourly use',regression:'Peak power',neural:'AI heat loss check',optimisation:'Design options',carbon:'Carbon payback',investment:'Rental returns'}
const cues={solar:'How much can the roof power?',office:'What if fewer desks are used?',cooling:'How much cooling is needed?',fabric:'Where does the heat escape?',daylight:'How far does sunlight reach?',comfort:'When should the windows open?',loads:'When does demand peak?',regression:'Will hotter days raise demand?',neural:'How close is the prediction?',optimisation:'What fits the budget?',carbon:'When do upgrades pay back?',investment:'What if a floor sits empty?'}
gallery.innerHTML=order.map(id=>{
 const name=captions[id]
 return `<a href="#lab/${id}" aria-label="Open ${name}" class="model-card"><div class="preview"><img loading="lazy" width="700" height="500" src="assets/views/${id}.webp" alt=""><img loading="lazy" width="700" height="500" src="assets/views/${id}-night.webp" alt=""></div><div><div><b>${name}</b><small>${cues[id]}</small></div><span>${icon('arrow')}</span></div></a>`
}).join('')
function collection(open){
 gallery.hidden=!open
 $('#gallery-hint').hidden=!open
 backToModels.hidden=open
 bench.hidden=open
}
const states=new Map()
const atmosphere=skyView($('#sky'))
const motion=$('#motion')
function motionIcon(){
 const title=atmosphere.paused?'Play sky animation':'Pause sky animation'
 motion.setAttribute('aria-label',title);motion.title=title
 motion.innerHTML=icon(atmosphere.paused?'play':'pause')
}
motion.onclick=()=>{atmosphere.toggle();motionIcon()}
motionIcon()
function setMode(mode){
 const night=mode==='night'
 const root=document.documentElement
 root.classList.add('switching-mode')
 root.dataset.theme=mode
 requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('switching-mode')))
 try{localStorage.setItem('gk-appearance',mode)}catch{}
 $('meta[name="theme-color"]').content=night?'#030f28':'#dfedfe'
 for(const button of $$('[data-mode]'))button.setAttribute('aria-pressed',mode===button.dataset.mode)

 if(active){
  refresh(active)
  active.scene?.repaint?.()
 }
}

const palette={'#307af4':'#79b7ff','#b16b2c':'#ffb770','#299589':'#61ddb9','#138465':'#5fd5af','#bc5926':'#ff985b','#155ae6':'#78b6ff','#986033':'#e3b174','#d4ddea':'#3a5068','#42536b':'#c5d5ea','#1660e8':'#76abff','#a96328':'#e7aa67','#309782':'#59d4bf','#df5a1b':'#ff955b','#956d48':'#9dc6e8','#d7c4ac':'#486478','#38322c':'#e4efff','#ded6c9':'#344459','#695f55':'#c0d0e3','#59432e':'#b1eaf7','#9d7043':'#be966d','#a79583':'#c7a282','#b3a394':'#d1b092','#bdb1a1':'#667a92','#bdb4ab':'#6f8197','#c4b7a9':'#8195ad','#c5aa8b':'#637e98','#cdb59d':'#50778b','#dfcdb8':'#4c657c','#e5c49d':'#826549','#e7d8c6':'#4c657c','#fcfaf6':'#152c40','#fff':'#0d1a2d'}
function paletteArt(text){return text.replace(/#[0-9a-fA-F]{3,8}\b/g,c=>palette[c]||c)}
function lit(g){
 if(!g||document.documentElement.dataset.theme!=='night')return g
 return {...g,art:paletteArt(g.art),foot:paletteArt(g.foot)}
}
let active,reportRows=[]
const defaults=l=>Object.fromEntries(l.inputs.map(i=>[i.id,i.value]))
function validated(l,{...values}){
 const base=defaults(l)
 for(const c of l.inputs){
  const v=values[c.id]
  if(typeof v!=='number'&&typeof v!=='string')continue
  if(c.values){base[c.id]=c.values.find(x=>String(x)===String(v))??base[c.id];continue}
  if(!Number.isFinite(+v))continue
  const bounded=Math.min(c.max,Math.max(c.min,+v))
  base[c.id]=+(c.min+Math.round((bounded-c.min)/c.step)*c.step).toFixed(5)
 }
 return base
}
const formatted=(c,value)=>['start','hour'].includes(c.id)?String(value).padStart(2,'0')+':00':c.values?String(value):c.unit==='£'?'£'+fmt(value):fmt(value,c.digits)+(c.unit?(['%','°'].includes(c.unit)?'':' ')+c.unit:'')
function controls(l){
 return l.inputs.map(c=>{
 const start=`<div class="control" data-control="${c.id}"><div class="label"><${c.values&&c.values.length<6?'span':'label for="c-'+l.id+'-'+c.id+'"'} id="label-${l.id}-${c.id}">${c.name}</${c.values&&c.values.length<6?'span':'label'}>`
 if(c.values?.length>5)return start+`</div><select id="c-${l.id}-${c.id}">${c.values.map(v=>'<option>'+v+'</option>').join('')}</select></div>`
 if(c.values)return start+`</div><div class="segment" role="group" aria-labelledby="label-${l.id}-${c.id}">${c.values.map(v=>'<button data-choice="'+v+'">'+v+'</button>').join('')}</div></div>`
 return start+`<output for="c-${l.id}-${c.id}"></output></div><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" id="c-${l.id}-${c.id}"></div>`
 }).join('')
}
const viewsFor=l=>[['3d','3D'],['detail','Detail'],['plan','Plan'],['front','Front'],['chart','Chart']]
import {viewpoints,details} from './angles.js'
function sceneMarkup(l){
 const buttons=viewsFor(l).map(([view,name],i)=>`<button type="button" data-view="${view}" aria-pressed="${i===0}">${name}</button>`).join('')
 return `<div class="view-actions"><div class="segment" role="group" aria-label="Model view">${buttons}</div>
 <button type="button" class="circle focus-study" aria-pressed="false" aria-label="Enlarge study" title="Enlarge study">${icon('fit')}</button></div>
 <div class="scene model-mount"></div>
 <div class="chart-view" hidden><h4></h4><div class="chart"></div><div class="chart-foot"></div></div>
 <div class="caption"><span id="${l.id}-focus"></span><div class="zoomers"><small class="turn-hint">Drag to turn</small><button class="circle" aria-label="Zoom out" data-zoom="out">${icon('minus')}</button><button class="circle" aria-label="Zoom in" data-zoom="in">${icon('plus')}</button><button class="circle" aria-label="Reset camera" data-camera>${icon('reset')}</button></div></div>`
}
// Only rebuild a mesh if a setting that affects its geometry or light has changed.
const numericOnly={office:['days','hours'],carbon:['years','grid'],investment:['rent','price','years'],loads:['base']}
function showModel(r){
 const {l,result,values,view,field}=r
 if(!result||view==='chart'||!r.scene)return
 const physical=l.inputs.filter(c=>!numericOnly[l.id]?.includes(c.id))
 const key=JSON.stringify([physical.map(c=>values[c.id]),view==="detail"])
 if(r.modelKey===key){r.scene.repaint();return}
 r.modelKey=key
 r.scene.set(()=>{
   const model=buildMiniature(l.id,result,values,view,field)
   // Only the exact studio pose and settings use the precomputed exposure.
   if(physical.every(c=>values[c.id]===c.value))model.exposure=l.id
   return model
 })
}
function enlarge(r,open){
 const button=$('.focus-study',r.el)
 button.setAttribute('aria-pressed',String(open))
 button.innerHTML=icon(open?'x':'fit')
 button.title=open?'Close enlarged view':'Enlarge study'
 button.setAttribute('aria-label',button.title)
 $('.bench').classList.toggle('enlarged',open)
 for(const n of $$('main>section:not(#labs),#topbar,footer,.lab-tabs,#labs .section-title'))n.inert=open
 if(open)space.scrollTop=0;else button.focus({preventScroll:true})
 r.scene.repaint()
}
document.addEventListener('keydown',e=>{
 if(!$('.bench.enlarged')||$('dialog[open]'))return
 if(e.key==='Escape')enlarge(active,false)
})
addEventListener('hashchange',()=>{if($('.bench.enlarged'))enlarge(active,false)})
function sceneCaption(id,q,s){
 switch(id){
 case 'solar':return q.count?fmt(q.count)+' panels · Pick a panel':'No panels fitted'
 case 'daylight':return !q.front?'No direct sun':fmt(q.alt)+'° sun angle · '+fmt(q.depth,1)+' m sunlit'
 case 'comfort':return q.open?'Windows '+fmt(q.open*100)+'% open':'Closed · '+fmt(q.outside,1)+'°C outside'
 case 'cooling':return q.units+' cooling unit'+(q.units===1?'':'s')+' · 10 kW each'
 case 'office':return q.desks+' desks · '+fmt(q.openHours)+' hours a year'
 case 'loads':return String(q.hour).padStart(2,'0')+':00 · '+q.desks+' desks in use'
 case 'regression':return q.points.length+' days · '+q.desks+' desks'
 case 'investment':return fmt(q.area*s.occupancy/100)+' m² let'
 case 'fabric':return 'Heat through glass · '+fmt(q.parts.glass,1)+' kW'
 case 'neural':return s.ratio+'% glass · '+s.wall+' mm wall insulation'
 case 'carbon':return 'Original on the left · Upgrade on the right'
 case 'optimisation':return q.best.wall+' mm walls · '+q.best.roof+' mm roof · '+q.best.ratio+'% glass'
 }
}
function connectScene(ref){
 const {l,el}=ref
 const visual=$('.visual',el),mount=$('.model-mount',el),caption=$('.caption span',el)
 ref.describeScene=index=>{
  if(index!==undefined&&l.id==='solar'){
   caption.textContent='Panel '+(index+1)+' · 450 W · '+ref.values.tilt+'°'
  }else{
   caption.textContent=ref.result?sceneCaption(l.id,ref.result.model,ref.values):''
   mount.title='Drag to turn the model. Double-click for a closer look.'
  }
 }
 const [yaw,pitch]=viewpoints[l.id]
 ref.scene=makeMiniature(mount,{label:l.title+' scale model',yaw,pitch,detail:details[l.id],onPick:l.id==='solar'?ref.describeScene:undefined,onTurn:()=>{if(!['3d','detail'].includes(ref.view))ref.camera('3d',false,true)}})
 ref.camera=(view,reset=false,preserve=false)=>{
  ref.view=view
  const chart=view==='chart'
  mount.hidden=chart
  $('.chart-view',visual).hidden=!chart
  $('.caption',visual).hidden=chart
  if(!chart&&!preserve)ref.scene.reset(view)
  $$('[data-view]',el).forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.view)))
  showModel(ref)
  ref.describeScene()
 }
 mount.ondblclick=()=>ref.camera(ref.view==='detail'?'3d':'detail')
 ref.camera(ref.view)
 $$('[data-view]',el).forEach(b=>b.onclick=()=>ref.camera(b.dataset.view))
 $('[data-camera]',el).onclick=()=>ref.camera('3d',true)
 $('.focus-study',el).onclick=()=>enlarge(ref,!$('.bench.enlarged'))
 $$('[data-zoom]',el).forEach(b=>b.onclick=()=>ref.scene.zoom(b.dataset.zoom==='in'?1.16:1/1.16))
}
function stage(l){
 const el=document.createElement('article')
 el.className='stage';el.dataset.study=l.id
 el.innerHTML=`<div class="stage-title">
 <div><h3>${l.title}</h3><p>${l.desc}.</p></div>
 <div class="tools"><a class="text-btn return-labs" href="#labs">${icon('grid')}Labs</a><button class="text-btn" data-reset>${icon('reset')}Reset</button><button class="text-btn" data-compare>${icon('compare')}Compare</button><button class="btn small black" data-report>${icon('file')}Report</button></div>
 </div>
 <div class="app-grid">
 <div class="visual">${sceneMarkup(l)}</div>
 <div class="settings"><div class="stat-row" aria-live="polite" aria-atomic="true"></div><div class="prediction-check" hidden></div><div class="input-set">${controls(l)}</div></div>
 </div>
 <p class="insight"></p>
 <div class="stage-foot"><details class="method"><summary>${icon('info')}How it works${icon('plus')}</summary><p>${l.method} All figures are illustrative.</p></details>
 <button data-link class="text-btn">${icon('share')}Copy link</button></div>`
 $('#app-content').append(el)
 const ref={l,el,values:defaults(l),baseline:defaults(l),view:viewsFor(l)[0][0]}
 states.set(l.id,ref)
 $$('[data-control]',el).forEach(field=>{
  const id=field.dataset.control
  const highlight=()=>{
   if(ref.field===id)return
   ref.field=id
   showModel(ref)
  }
  const update=v=>{
   ref.field=id
   ref.values=validated(l,{...ref.values,[id]:v})
   refresh(ref)
   cleanLink()
  }
  const input=$('input,select',field)
  if(input){
   input.oninput=()=>update(input.value)
   input.onfocus=highlight
  }
  $$('[data-choice]',field).forEach(b=>b.onclick=()=>update(b.dataset.choice))
 })
 $('[data-reset]',el).onclick=()=>{
   ref.values=defaults(l);ref.baseline=defaults(l);ref.field=undefined;refresh(ref);ref.camera(viewsFor(l)[0][0],true);cleanLink()
 }
 $('[data-report]',el).onclick=()=>showReport(ref)
 $('[data-compare]',el).onclick=()=>showComparison(ref)
 const share=$('[data-link]',el)
 share.onclick=async()=>{
   const args=new URLSearchParams(ref.values)
   for(const [k,v] of Object.entries(ref.baseline))if(v!==defaults(l)[k])args.set('ref_'+k,v)
   const path='#lab/'+l.id+'?'+args
   history.replaceState(null,'',path)
   const success=await copyText(location.href)
   share.innerHTML=success?icon('check')+'Link copied':icon('check')+'Link in address bar'
   clearTimeout(ref.timer);ref.timer=setTimeout(()=>{share.innerHTML=icon('share')+'Copy link'},2600)
 }
 return ref
}
function cleanLink(){if(location.hash.includes('?'))history.replaceState(null,'','#lab/'+active.l.id)}
function refresh(r){
 const {l,el,values}=r
 for(const c of l.inputs){
   const field=$('[data-control="'+c.id+'"]',el),v=values[c.id]
   const inp=$('input,select',field)
   if(c.values){
     if(inp)inp.value=v
     $$('[data-choice]',field).forEach(b=>b.setAttribute('aria-pressed',String(v)===b.dataset.choice))
   }else{
     inp.value=v
     inp.style.setProperty('--filled',100*(v-inp.min)/(inp.max-inp.min)+'%')
     inp.setAttribute('aria-valuetext',formatted(c,v))
     $('output',field).textContent=formatted(c,v)
   }
 }
 const result=l.run(values);result.graphic=lit(result.graphic);r.result=result
 $('.stat-row',el).innerHTML=result.stats.map(([lab,x,u])=>`<div class="stat"><small>${lab}</small><strong>${x}<span>${u==='%'?'':' '}${u}</span></strong></div>`).join('')
 if(l.id==='neural'){
  const {kw,predicted,error}=result.model
  const check=$('.prediction-check',el)
  const gap=error/kw*100
  check.hidden=false
  const difference=gap<.05?'Less than 0.1% apart':fmt(gap,1)+'% '+(predicted>kw?'above':'below')+' the formula'
  check.innerHTML='<b>Prediction gap</b><span>'+difference+'</span>'
 }
 $('.insight',el).innerHTML=result.note
 if(result.graphic){
   const g=result.graphic
   $('.chart-view h4',el).textContent=g.title
   $('.chart',el).innerHTML=g.art
   $('.chart-foot',el).innerHTML=g.foot
 }
 showModel(r)
 r.describeScene()
}
function buildTabs(l){
 for(const button of $$('[data-lab]',tabs)){
   const selected=button.dataset.lab===l.id
   button.setAttribute('aria-selected',selected)
   button.tabIndex=selected?0:-1
 }
 space.setAttribute('aria-labelledby','tab-'+l.id)
}

function select(l,q){
 buildTabs(l)
 collection(false)
 if(active&&active.l!==l){
  active.el.hidden=true
  active.scene.release()
  active.scene=null
  active.modelKey=null
 }
 active=states.get(l.id)||stage(l)
 active.el.hidden=false
 if(!active.scene)connectScene(active)
 if(q){
  const params=new URLSearchParams(q)
  active.values=validated(l,Object.fromEntries(params))
  active.baseline=validated(l,Object.fromEntries([...params].filter(([k])=>k.startsWith('ref_')).map(([k,v])=>[k.slice(4),v])))
 }
 refresh(active)
}
function go(l,top,focus=true){
 history.pushState(null,'','#lab/'+l.id)
 select(l)
 const panel=matchMedia('(min-width:1101px)').matches?$('.bench'):space
 if(focus)(panel===space?space:$('#tab-'+l.id)).focus({preventScroll:true})
 const rect=panel.getBoundingClientRect()
 if(top||panel===space||rect.top<45||rect.top>innerHeight*.29){
  const section=$('#labs')
  const place=panel!==space && top && (section.getBoundingClientRect().height < innerHeight+58)?section:panel
  place.scrollIntoView({block:'start',behavior:'instant'})
  requestAnimationFrame(()=>{if(!bench.hidden&&active?.l===l)place.scrollIntoView({block:'start',behavior:'instant'})})
 }
}
tabs.onclick=e=>{const b=e.target.closest('button');if(b)go(get(b.dataset.lab),false)}
tabs.onkeydown=e=>{
 const els=$$('button',tabs),idx=els.indexOf(document.activeElement)
 const cols=getComputedStyle(tabs).gridTemplateColumns.split(' ').length
 const next={ArrowRight:idx+1,ArrowLeft:idx-1,ArrowUp:idx-cols,ArrowDown:idx+cols,Home:0,End:els.length-1}[e.key]
 if(next!=null){
  const target=els[(next+els.length)%els.length]
  e.preventDefault()
  els.forEach(button=>button.tabIndex=button===target?0:-1)
  target.focus()
 }
}
// Keep links in previously shared CVs and job applications working.
const legacySections=new Map([
 ['#main','#overview'],['#home','#overview'],['#work','#labs'],['#tools','#labs'],
 ['#about','#cv'],['#journey','#cv'],['#certs','#credentials']
])
function route(){
 const destination=legacySections.get(location.hash)
 if(destination){
   history.replaceState(history.state,'',destination)
   requestAnimationFrame(()=>$(destination).scrollIntoView({block:'start',behavior:'instant'}))
 }
 const [hash,q]=location.hash.split('?')
 if(hash.startsWith('#lab/')){
   select(get(hash.slice(5))||labs[0],q)
   const anchor=()=>{
     if(location.hash.split('?')[0]!==hash)return
     const target=matchMedia('(min-width:1101px)').matches?bench:space
     target.scrollIntoView({behavior:'instant',block:'start'})
     scrollSpy()
   }
   requestAnimationFrame(anchor)
   if(document.readyState!=='complete')addEventListener('load',anchor,{once:true})
 }else if(hash==='#labs'||hash===''||hash==='#overview'){
   const clicked=active&&document.activeElement?.closest('.bench,#models-back')
   collection(true)
   if(clicked&&hash==='#labs')gallery.querySelector('a[href="#lab/'+active.l.id+'"]')?.focus({preventScroll:true})
   if(hash==='#labs')requestAnimationFrame(()=>$('#labs').scrollIntoView({block:'start',behavior:'instant'}))
 }
 scrollSpy()
}
addEventListener('hashchange',route)
$$('.pin,.model-card').forEach(a=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 go(get(a.hash.slice(5)),true,true)
})
lightTable(setMode)
route()

function compareRows(r){
 const {l,values,result,baseline}=r
 const original=l.run(baseline)
 const label=([key,val,u])=>(val+(u==='%'?'':' ')+u).trim()
 const metrics=result.stats.map((stat,i)=>[stat[0]===original.stats[i][0]?stat[0]:original.stats[i][0]+' / '+stat[0], label(original.stats[i]), label(stat)])
 const inputs=l.inputs.filter(c=>values[c.id]!==baseline[c.id]).map(c=>[c.name,formatted(c,baseline[c.id]),formatted(c,values[c.id])])
 return {metrics,inputs}
}
function comparisonTable({metrics,inputs}){
 return '<table class="changes"><thead><tr><th>Results</th><th>Reference</th><th>Current</th></tr></thead><tbody>'+
 [...metrics,...inputs].map(([k,a,b],i)=>(i===metrics.length?'<tr><th colspan="3">What changed</th></tr>':'')+
 '<tr><th scope="row">'+k+'</th><td>'+a+'</td><td>'+b+'</td></tr>').join('')+'</tbody></table>'
}
function showComparison(r){
 const data=compareRows(r),modal=$('#comparison')
 const same=!data.inputs.length
 $('#comparison-body').innerHTML='<h3>'+r.l.title+'</h3>'+comparisonTable(data)+'<p>'+
  (same?'Both options match. Change a setting in the lab, then compare again.':'The report includes this comparison. Set the current option as your reference to test another idea.')+'</p>'
 $('#restore').disabled=same
 $('#pin').disabled=same
 $('#restore').onclick=()=>{
   r.values={...r.baseline};refresh(r);cleanLink();modal.close()
 }
 $('#pin').onclick=()=>{
   r.baseline={...r.values};cleanLink();modal.close()
 }
 openDialog(modal)
 modal.scrollTop=0
}

function showReport(r){
 const {el,l,values,result}=r,g=result.graphic,comparison=compareRows(r)
 const body=$('#report-body')
 const plain=document.createElement('div')
 plain.innerHTML=result.note
 const metricRows=result.stats.map(([a,v,u])=>[a,(v+' '+u).trim()])
 const inputRows=l.inputs.map(c=>[c.name,formatted(c,values[c.id])])
 const image=r.view==='chart'?null:r.scene.snapshot()
 const figure=image?'<img alt="Current model view" src="'+image+'">':g.art
 const caption=image?l.title+' · '+viewsFor(l).find(v=>v[0]===r.view)[1]:g.title
 const chart=image&&g?`<figure>${g.art}<figcaption>${g.title}</figcaption>${g.foot}</figure>`:''

 body.innerHTML=`<div class="report-credits"><b>Gaurav Kataria</b> · Building performance · Example study</div><h3>${l.title}</h3><p>${result.note}</p>
 <figure>${figure}<figcaption>${caption}</figcaption>${!image&&g?g.foot:''}</figure>${chart}
 <dl>${[...metricRows,...inputRows].map(([name,v])=>`<dt>${name}</dt><dd>${v}</dd>`).join('')}</dl>
 ${comparison.inputs.length?comparisonTable(comparison):''}<h4>How it works</h4><p>${l.method}</p>`
 reportRows=[['Study',l.title],['Author','Gaurav Kataria'],['Scope','Example study with sample figures'],...metricRows,...inputRows,['Reading',plain.textContent],['Method',l.method]]
 if(comparison.inputs.length)reportRows.push(['Comparison','Reference','Current'],...comparison.metrics,...comparison.inputs)
 const dlg=$('#report');openDialog(dlg);dlg.scrollTop=0
}
$('#print').onclick=()=>window.print()
$('#save-data').onclick=()=>{
 const text=reportRows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='Gaurav-Kataria-'+active.l.id+'-scenario.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1500)
}
