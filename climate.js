import {slider,choose,stat,bars,curves,fmt} from './kit.js'

const hours=Array.from({length:24},(_,h)=>h)
const clock=h=>String(h).padStart(2,'0')+':00'
const dayTicks=[0,6,12,18,23].map(h=>[h/23,clock(h)])
const rad=Math.PI/180
const sum=row=>row.reduce((a,b)=>a+b,0)
const normalised=row=>{const s=sum(row);return row.map(x=>x/s)}
const cap=(x,max=1)=>Math.max(0,Math.min(max,x))

// One equinox day. The 24 bins are hourly energies, not instantaneous readings.
const sunShape=normalised(hours.map(h=>Math.max(0,Math.sin(Math.PI*(h+0.5-6)/12))))
const demandShape=normalised(hours.map(h=>h<6?.2:h<8?.56:h<12?1.06:h<14?.83:h<17?1.1:h<20?.9:h<22?.52:.25))
function solar({count,tilt,sun,use,battery}){
 const kwp=.45*count
 const beam=Math.cos((30-tilt)*rad)/Math.cos(30*rad)
 const diffuse=(1+Math.cos(tilt*rad))/2
 const plane=sun*(.8*beam+.2*diffuse)
 const pv=sunShape.map(part=>kwp*Math.min(1,.84*plane*part))
 const demand=demandShape.map(part=>use*part)
 const eff=Math.sqrt(.9)
 let charge=0,stored=0,fromBattery=0,direct=0,curtailed=0
 const soc=[],grid=hours.map(i=>{
   const now=Math.min(demand[i],pv[i])
   const input=Math.max(0,Math.min(pv[i]-now,battery/2,(battery-charge)/eff))
   charge+=input*eff
   const output=Math.min(demand[i]-now,battery/2,charge*eff)
   charge=Math.max(0,charge-output/eff)
   direct+=now
   fromBattery+=output
   curtailed+=pv[i]-now-input
   stored=Math.max(stored,charge)
   soc.push(charge)
   return Math.max(0,demand[i]-now-output)
 })
 const generated=sum(pv),used=direct+fromBattery,share=100*used/use
 return {
  model:{count,tilt,kwp,generated,used,stored,share,pv,demand,grid,soc,fromBattery,curtailed},
  stats:[stat('Solar generated',generated,'kWh'),stat('Demand met by solar',share,'%')],
  note:count===0?'Without panels, the grid supplies the full <b>'+fmt(use)+' kWh</b>.':
    'The studio buys <b>'+fmt(sum(grid),1)+' kWh</b> from the grid today'+
    (fromBattery>.05?' and uses <b>'+fmt(fromBattery,1)+' kWh</b> from the battery.':curtailed>.05?'. Another <b>'+fmt(curtailed,1)+' kWh</b> of solar goes unused.':'.'),
  graphic:curves('Electricity each hour (kWh)',[pv,demand,grid],['Solar','Studio use','From grid'],dayTicks,0,1,['#307af4','#b16b2c','#299589'])
 }
}

// Sun vector in the west, south, up coordinate system. Project onto the plane
// normal to the glass before deriving the floor footprint and shaded fraction.
function sunAt({season,h,over},hour){
 const lat=40*rad,dec=({Summer:23.44,Spring:0,Winter:-23.44})[season]*rad
 const angle=(hour-12)*15*rad
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle)
 const south=Math.sin(lat)*Math.cos(dec)*Math.cos(angle)-Math.cos(lat)*Math.sin(dec)
 const west=Math.cos(dec)*Math.sin(angle)
 const alt=Math.asin(up)/rad,az=Math.atan2(west,south)/rad
 const front=south>1e-8&&up>1e-8
 const slope=front?up/south:0
 const shaded=front?100*cap(over*slope/h):100
 const depth=front?cap(h/slope-over,6):0
 return {alt,az,h,over,depth,shaded,lit:depth>0,front,slope,hour,season}
}
function daylight(s){
 const m=sunAt(s,s.hour)
 const times=hours.slice(6,19)
 const section=over=>times.map(h=>sunAt({...s,over},h).depth)
 const when=clock(s.hour)
 const note=!m.front?('At <b>'+when+'</b> the sun is '+(m.alt<=0?'below the horizon.':'behind the window.')):
   !m.lit?'The overhang blocks direct sun at <b>'+when+'</b>. Diffuse daylight still enters.':
   'At <b>'+when+'</b> the sun is <b>'+fmt(m.alt)+'°</b> above the horizon. '+(m.depth===6?'Direct light reaches the back wall.':'')
 return {
  model:m,
  stats:[stat('Sun reaches',m.depth,'m',2),stat('Glass in shade',m.shaded,'%',0)],
  note,
  graphic:curves('Sunlit floor depth (m)',[section(s.over),section(0)],['With shade','Without shade'],[6,9,12,15,18].map(h=>[(h-6)/12,clock(h)]),0,1,undefined,s.hour-6)
 }
}

// Single room with a lumped heat capacity. Integrate each five-minute interval
// exactly at its midpoint weather, then repeat until the next morning matches.
const steps=12,stepSeconds=3600/steps
function comfort({peak,shade,opening,mass,hour}){
 const capacity=({Light:3,Medium:8,Heavy:16})[mass]*1e6
 const outdoors=h=>peak-5+5*Math.cos((h-15)*Math.PI/12)
 const aperture=(t,out)=>t>23&&t>out?opening/100:0
 const flow=open=>.5+6*open
 const weather=Array.from({length:24*steps},(_,i)=>{
  const h=(i+.5)/steps
  const sun=1800*Math.max(0,Math.sin((h-6)*Math.PI/12))*(1-shade/100)
  return {out:outdoors(h),gain:sun+(h<8||h>=18?240:110)}
 })
 const temps=[],air=hours.map(outdoors)
 let t=peak-4,warmHours=0,high=-Infinity
 for(let day=0;day<42;day++){
  const start=t
  warmHours=0
  high=-Infinity
  for(const [i,{out,gain}] of weather.entries()){
   if(i%steps===0)temps[i/steps]=t
   const leak=45+(.335*168)*flow(aperture(t,out))
   const steady=out+gain/leak
   const next=steady+(t-steady)*Math.exp(-stepSeconds*leak/capacity)
   if((t+next)/2>26)warmHours++
   high=Math.max(high,t,next)
   t=next
  }
  if(Math.abs(start-t)<.0001)break
 }
 warmHours/=steps
 const inside=temps[hour],outside=air[hour],open=aperture(inside,outside)
 return {
  model:{inside,outside,vent:flow(open),open,hour,temps,air,peak:high,warmHours},
  stats:[stat('Inside at '+clock(hour),inside,'°C'),stat('Time above 26°C',warmHours,'h')],
  note:'The room peaks at <b>'+fmt(high,1)+'°C</b>. At '+clock(hour)+' it is '+fmt(outside,1)+'°C outside and the windows are '+(open?'open.':'closed.'),
  graphic:curves('Temperature through the day (°C)',[temps,air],['Room','Outdoors'],dayTicks,Math.floor(Math.min(...temps,...air))-1,1,undefined,hour)
 }
}

// Illustrative sensible heat balance at a single design hour.
function workshop({temp,glass,machines,shade,area}){
 const width=Math.sqrt(2*area),depth=area/width
 const delta=temp-24
 const glassArea=4*width*glass/100
 const opaque=8*(width+depth)-glassArea
 const fabric=(.32*opaque+.2*area+1.4*glassArea)*delta/1000
 const air=.335*area*4*1.8*delta/1000
 const people=Math.ceil(area/30)*.085,lights=.007*area
 const solar=.5*.44*glassArea*(1-shade/100)
 const kw=machines+solar+fabric+air+people+lights
 return {kw,area,width,depth,glassArea,solar,machines,fabric,air,people,lights,units:Math.ceil(kw/10)}
}
const baseHall={temp:36,glass:40,machines:32,shade:30,area:450}
const reference=workshop(baseHall)
function cooling(s){
 const m=workshop(s)
 const sources=[['Machines',m.machines,reference.machines],['Sun through glass',m.solar,reference.solar],['Outside air',m.air,reference.air],['Walls, roof and glass',m.fabric,reference.fabric],['People and lights',m.people+m.lights,reference.people+reference.lights]]
 const top=sources.reduce((a,b)=>a[1]>b[1]?a:b)
 return {
  model:m,stats:[stat('Cooling needed',m.kw,'kW'),stat('Per square metre',1000*m.kw/m.area,'W/m²',0)],
  note:'<b>'+top[0]+'</b> '+(top[0]==='Machines'||top[0]==='People and lights'||top[0].startsWith('Walls')?'account':'accounts')+' for <b>'+fmt(100*top[1]/m.kw)+'%</b> of the heat at this hour.',
  graphic:bars('Sources of heat (kW)',sources,'kW')
 }
}

export const climate=[
 {id:'solar',label:'Solar',title:'Rooftop solar',desc:'See how much of a day’s electricity the roof can supply',run:solar,
  inputs:[slider('count','Panels',32,0,48),slider('tilt','Panel tilt',25,0,40,5,'°'),slider('sun','Peak sun hours',5.5,1,8,.5,'h',1),slider('use','Daily electricity use',85,20,180,5,'kWh'),slider('battery','Battery size',15,0,60,5,'kWh')],
  method:'The roof fits 48 south-facing panels of 450 W each. This example uses a spring day at 30° north with 12 daylight hours. Sun hours refer to a flat surface. Tilt affects direct and diffuse light. The system loses 16% before storage. The battery starts empty, returns 90% of what goes in and can charge or supply half its capacity per hour. Surplus cannot go to the grid.'},
 {id:'daylight',label:'Sun & shade',title:'Sun and shade',desc:'Move the sun across a south-facing office',run:daylight,
  inputs:[choose('season','Season',['Winter','Spring','Summer'],'Spring'),slider('hour','Solar hour',12,7,17,1,'h'),slider('h','Glass height',2.7,1.8,3.3,.1,'m',1),slider('over','Shade depth',.8,0,2,.1,'m',1)],
  method:'The room is six metres deep at 40° north. Glass starts at the floor. Solar noon is 12:00. The model follows the two solstices and the spring equinox. It measures direct sunlight perpendicular to a wide window with a continuous overhang. It ignores reflections and light from the sky.'},
 {id:'comfort',label:'Summer comfort',title:'Summer comfort',desc:'Keep a flat cool without air conditioning',run:comfort,
  inputs:[slider('peak','Outdoor high',29,24,42,1,'°C'),slider('shade','Sun blocked',65,0,100,5,'%'),slider('opening','Window opening',75,0,100,5,'%'),choose('mass','Construction',['Light','Medium','Heavy'],'Medium'),slider('hour','Hour of day',16,0,23,1,'h')],
  method:'This 60 m² flat has no cooling. Outside air swings by 10°C and peaks at 15:00. The model repeats the same day until temperatures settle. Sun adds up to 1.8 kW before shading. People and appliances add 110 to 240 W. Windows open above 23°C only if it is cooler outside. Air changes rise from 0.5 to 6.5 per hour. Heavy construction stores more heat. The 26°C line is an example for comparison.'},
 {id:'cooling',label:'Cooling',title:'Workshop cooling',desc:'Find the biggest source of heat on a hot afternoon',run:cooling,
  inputs:[slider('temp','Outdoor temperature',baseHall.temp,28,46,1,'°C'),slider('glass','Front wall in glass',baseHall.glass,10,70,5,'%'),slider('machines','Machine heat',baseHall.machines,0,60,1,'kW'),slider('shade','Sun blocked',baseHall.shade,0,100,5,'%'),slider('area','Floor area',baseHall.area,150,900,25,'m²')],
  method:'The workshop is four metres high and twice as wide as it is deep. Each rooftop unit represents 10 kW of cooling. The tanks show machine heat in steps of 10 kW. It stays at 24°C, with 1.8 air changes per hour. The glass admits 44% of 500 W/m² of sunlight before shading. Each 30 m² has one person adding 85 W. Lighting adds 7 W/m². The total includes heat through the walls, roof and glass, but excludes humidity and equipment allowances.'}
]
