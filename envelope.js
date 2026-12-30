import {slider,stat,bars,curves,fmt,cloud} from './kit.js'

// One synthetic office, shared by the four experiments. No project data.
const footprint=20*12, height=6.4, volume=footprint*height
const facade=2*(20+12)*height, deltaT=22
const standard={wall:40,roof:60,glass:2.8,ratio:40,air:.5}
const design={wall:140,roof:180,glass:1.4,ratio:40,air:.5}
const windowArea=ratio=>facade*ratio/100
const insulatedU=(mm,fixedR)=>1/(fixedR+mm/36)
function solve({wall,roof,glass,ratio,air}){
 const glazing=windowArea(ratio),factor=deltaT/1000
 const parts={
  wall:(facade-glazing)*insulatedU(wall,.42)*factor,
  roof:footprint*insulatedU(roof,.32)*factor,
  glass:glazing*glass*factor,
  air:.33*air*volume*factor,
  floor:footprint*.22*factor
 }
 const kw=Object.values(parts).reduce((a,b)=>a+b,0)
 return {wall,roof,glass,ratio,air,parts,kw}
}
const basic=solve(standard),start=solve(design)
const studio='The example uses a 20 × 12 m studio with two floors and 6.4 m of external walls. The model enlarges thin layers so you can see them.'
const conditions='At 20°C indoors and −2°C outside, each surface loses heat in proportion to its area and how easily heat passes through it.'
const physics='Insulation conducts 0.036 W/mK. Other layers provide thermal resistance of 0.42 m²K/W in walls and 0.32 m²K/W in the roof. Floor heat transfer is 0.22 W/m²K. Each cubic metre of air carries 0.33 Wh per degree. This example ignores heat from the sun, people and equipment.'
const insulation=()=>[
 slider('wall','Wall insulation',design.wall,40,240,10,'mm'),
 slider('roof','Roof insulation',design.roof,60,300,10,'mm'),
 slider('glass','Heat through glass',design.glass,.8,2.8,.1,'W/m²K',1)
]
const heatSettings=()=>[...insulation(),
 slider('ratio','Glass area',design.ratio,20,60,5,'%'),
 slider('air','Air changes per hour',design.air,.2,1.2,.05,'',2)]
const names={wall:'Walls',roof:'Roof',glass:'Windows',air:'Air leaks',floor:'Floor'}
function fabric(s){
 const model=solve(s)
 const [largest]=Object.keys(names).sort((a,b)=>model.parts[b]-model.parts[a])
 return {model,stats:[stat('Heat loss',model.kw,'kW',2),stat('Per square metre',model.kw*1000/(2*footprint),'W/m²')],
  note:'<b>'+fmt(100*model.parts[largest]/model.kw)+'%</b> of heat escapes through '+(largest==='air'?'':'the ')+names[largest].toLowerCase()+'. The windows cover '+fmt(windowArea(s.ratio),1)+' m².',
  graphic:bars('Heat loss by source',Object.keys(names).map(k=>[names[k],model.parts[k],start.parts[k]]),'kW')}
}

// A small 5–12–1 neural network fitted from scratch on first use.
// Hidden layers use tanh. All weights and biases are fitted by backpropagation
// and Adam, with fixed normalisation and a local seed for repeatable results.
const ranges=[['wall',40,240],['roof',60,300],['glass',.8,2.8],['ratio',20,60],['air',.2,1.2]]
// Use the heat transfer rates, rather than millimetres, as network inputs.
const feature=(key,v)=>key==='wall'?insulatedU(v,.42):key==='roof'?insulatedU(v,.32):v
const encode=s=>ranges.map(([key,a,b])=>{
 const low=feature(key,a),high=feature(key,b)
 return 2*(feature(key,s[key])-low)/(high-low)-1
})
const decode=x=>Object.fromEntries(ranges.map(([key,a,b],i)=>[key,a+(x[i]+1)*.5*(b-a)]))
let learned
function fit(){
 let seed=13037
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const n=12,last=6*n,bias=last+n
 const w=Float64Array.from({length:bias+1},()=>rand()-.5)
 const grad=new Float64Array(w.length),m=new Float64Array(w.length),v=new Float64Array(w.length)
 const h=new Float64Array(n)
 function forward(x){
  let out=w[bias]
  for(let i=0;i<n;i++){
   const off=i*6
   let a=w[off+5]
   for(let j=0;j<5;j++)a+=w[off+j]*x[j]
   h[i]=Math.tanh(a)
   out+=w[last+i]*h[i]
  }
  return out
 }
 const samples=Array.from({length:384},(_,i)=>{
  const x=ranges.map((_,j)=>i<32?((i>>j)&1)*2-1:rand()<.18?(rand()>.5?1:-1):2*rand()-1)
  const example=decode(x)
  return {x:encode(example),target:(solve(example).kw-16)/10}
 })
 let t=0
 for(let epoch=0;epoch<190;epoch++){
  const rate=.012/(1+epoch/80)
  for(let k=0;k<samples.length;k+=32){
   grad.fill(0)
   for(let q=k;q<k+32;q++){
    const {x,target}=samples[q],error=forward(x)-target
    grad[bias]+=error
    for(let i=0;i<n;i++){
     const d=error*w[last+i]*(1-h[i]*h[i])
     grad[last+i]+=error*h[i]
     const off=i*6
     for(let j=0;j<5;j++)grad[off+j]+=d*x[j]
     grad[off+5]+=d
    }
   }
   t++
   const step=rate*Math.sqrt(1-.999**t)/(1-.9**t)
   for(let i=0;i<w.length;i++){
    m[i]=.9*m[i]+.1*grad[i]
    v[i]=.999*v[i]+.001*grad[i]**2
    w[i]-=step*m[i]/(Math.sqrt(v[i])+1e-8)
   }
  }
 }
 return s=>{
  const predicted=16+10*forward(encode(s))
  return {predicted,activations:Array.from(h)}
 }
}
function neural(s){
 learned??=fit()
 const thermal=solve(s),{predicted,activations}=learned(s)
 const error=Math.abs(predicted-thermal.kw)
 const check=Array.from({length:9},(_,i)=>({...s,ratio:20+i*5}))
 const model={...thermal,predicted,error,activations}
 return {model,stats:[stat('AI estimate',predicted,'kW',2),stat('Heat loss formula',thermal.kw,'kW',2)],
  note:'The AI learned from <b>384 example designs</b>. For this one, its prediction is '+(error<.005?'within <b>0.005 kW</b> of':'<b>'+fmt(error,2)+' kW '+(predicted>thermal.kw?'above':'below')+'</b>')+' the calculated heat loss.',
  graphic:curves('Heat loss as glass area changes (kW)',[check.map(x=>learned(x).predicted),check.map(x=>solve(x).kw)],['AI estimate','Heat calculation'],[0,.25,.5,.75,1].map(t=>[t,(20+t*40)+'%']),0,1,undefined,(s.ratio-20)/5)}
}

// Upgrade prices are above the same design with the starting specification.
const designs=[]
for(const wall of [40,120,200])for(const roof of [60,160,260])for(const [glass,premium] of [[2.8,0],[1.8,70],[1.2,135],[.8,225]])for(const ratio of [20,30,40,50,60]){
 const a=windowArea(ratio)
 const cost=(facade-a)*(wall-40)*.35+footprint*(roof-60)*.32+a*premium
 designs.push({...solve({wall,roof,glass,ratio,air:standard.air}),cost})
}
const minLoss=Math.min(...designs.map(d=>d.kw)), maxLoss=Math.max(...designs.map(d=>d.kw))
const ceiling=Math.max(...designs.map(d=>d.cost))
function optimise(s){
 const weight=s.priority/100
 const options=designs.map(d=>({...d,feasible:d.ratio>=s.minGlass&&d.cost<=s.budget+1e-8,
  score:weight*(d.kw-minLoss)/(maxLoss-minLoss)+(1-weight)*d.cost/ceiling}))
 const shortlist=options.filter(d=>d.feasible).sort((a,b)=>a.score-b.score||a.kw-b.kw||a.cost-b.cost)
 const best=shortlist[0]
 return {model:{...best,best,options,feasible:shortlist.length},stats:[stat('Heat loss',best.kw,'kW',2),stat('Upgrade cost','£'+fmt(best.cost))],
  note:'<b>'+shortlist.length+' of 180 designs</b> fit. The best match has '+best.wall+' mm in the walls, '+best.roof+' mm in the roof and '+best.ratio+'% glass ('+fmt(best.glass,1)+' W/m²K).',
  graphic:cloud(options,best)}
}
function carbon(s){
 const building=solve({...standard,...s})
 const glazing=windowArea(standard.ratio)
 const insulationVolume=((facade-glazing)*(s.wall-standard.wall)+footprint*(s.roof-standard.roof))/1000
 const extra=(insulationVolume*50+glazing*(standard.glass-s.glass)*22)/1000
 const heatHours=2400*24/deltaT,efficiency=3
 const savedPower=(basic.kw-building.kw)*heatHours/efficiency
 const original=[0],proposed=[extra]
 let payback=null
 for(let year=1;year<=s.years;year++){
  const intensity=s.grid*.975**(year-1)/1e6
  original.push(original[year-1]+basic.kw*heatHours/efficiency*intensity)
  proposed.push(proposed[year-1]+building.kw*heatHours/efficiency*intensity)
  if(extra>0&&payback===null&&proposed[year]<=original[year])payback=year
 }
 const saved=original.at(-1)-proposed.at(-1)
 return {model:{...building,original,proposed,payback,extra,saved,savedPower},
  stats:[stat('Carbon payback',payback??(extra>0?'Over '+s.years:'None'),extra>0?(payback===1?'year':'years'):'',0),stat('Net carbon saved',saved,'tCO₂e',1)],
  note:extra===0?'Both options use the same materials. Add insulation or improve the windows to compare them.':
    'Extra materials add <b>'+fmt(extra,1)+' tonnes</b> of carbon. The upgrade saves '+fmt(savedPower)+' kWh each year.',
  graphic:curves('Total emissions (tonnes of CO₂e)',[proposed,original],['Upgrade','Original'],[0,.2,.4,.6,.8,1].map(t=>[t,Math.round(s.years*t)]),0,1,['#138465','#bc5926'])}
}
export const envelope=[
 {id:'fabric',label:'Heat loss',title:'Where heat escapes',desc:'Change the insulation and windows',run:fabric,inputs:heatSettings(),
  method:[studio,conditions,'The cutaway shows the insulation inside the roof and walls. Larger windows replace the same area of wall. Lower glass values mean better insulation.',physics].join(' ')},
 {id:'neural',label:'AI heat loss',title:'Can AI predict heat loss?',desc:'Change the walls or windows. Compare the AI prediction with the heat loss formula',run:neural,inputs:heatSettings(),
  method:[studio,conditions,'The heat loss formula adds up heat escaping through the walls, roof, windows, floor and air leaks. A neural network learns the pattern from 384 examples calculated in your browser. Change a setting to see where the two answers differ. The chart varies only the share of glass.'].join(' ')},
 {id:'optimisation',label:'Design options',title:'Which upgrade fits?',desc:'Balance heat loss against cost',run:optimise,inputs:[
  slider('budget','Upgrade budget',30000,0,85000,500,'£'),
  slider('minGlass','Minimum glass area',30,20,60,10,'%'),
  slider('priority','Priority for saving heat',75,0,100,5,'%')],
  method:[studio,'The model shows the best match for your budget and priorities. The search compares three wall thicknesses, three roof thicknesses, four glass grades and five window areas. Each uses half an air change per hour and a 22°C temperature difference. Each design starts with 40 mm in walls, 60 mm in the roof and basic glass. Each extra millimetre costs 35p/m² on walls and 32p/m² on roofs. Better windows add £70, £135 or £225/m². Prices exclude changes to openings. The tool ranks affordable designs on equal scales. At 0% it picks the cheapest option. At 100% it picks the one that loses the least heat.'].join(' ')},
 {id:'carbon',label:'Carbon',title:'When does carbon break even?',desc:'Compare new materials with long-term energy savings',run:carbon,inputs:[...insulation(),
  slider('years','Years to compare',30,10,60,5,'years'),
  slider('grid','Grid emissions',200,40,500,10,'g/kWh')],
  method:[studio,'The original has 40 mm wall and 60 mm roof insulation, 40% glass at 2.8 W/m²K and 0.5 air changes per hour. Dividing heat loss by the 22°C temperature difference gives heat loss per degree. With 2,400 heating degree days per year, a heat pump delivers three units of heat per unit of power. Grid emissions fall 2.5% each year. Extra insulation adds 50 kg CO₂e/m³. Improved glazing adds 22 kg CO₂e/m² per unit drop in heat transfer. This comparison covers extra materials and heating only. It assumes identical maintenance and end of life.'].join(' ')}
]
