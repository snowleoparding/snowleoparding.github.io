import {slider,choose,stat,bars,curves,fmt,scatter} from './kit.js'

// A fictional studio with 12 desks on each 120 m² floor.
const floorArea=120, floorDesks=12, typicalFloors=3
const area=typicalFloors*floorArea
const series=(count,fn)=>Array.from({length:count},(_,i)=>fn(i))
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const distribute=(desks,floors=typicalFloors)=>series(floors,i=>Math.floor(desks/floors)+(i<desks%floors?1:0))
const officeStart={desks:24,watts:110,days:5,lighting:6,hours:9}
const background=0.8, fans=0.84
function officePower({desks,watts,days,lighting,hours}){
 const openHours=days*hours*52, lights=area*lighting/1000, equipment=desks*watts/1000
 const bands=[equipment*openHours,lights*openHours,fans*openHours,background*8760]
 return {desks,occupied:distribute(desks),openHours,bands,kwh:sum(bands),kw:equipment+lights+fans+background,lights:lighting/12}
}
const reference=officePower(officeStart)
function officeRun(s){
 const model=officePower(s)
 const delta=model.kwh-reference.kwh
 const chart=['Desks','Lighting','Fans','Always on'].map((label,i)=>[label,model.bands[i]/1000,reference.bands[i]/1000])
 return {
  model,
  stats:[stat('Yearly electricity',model.kwh/1000,'MWh',2),stat('While open',model.kw,'kW',2)],
  note:Math.abs(delta)<.5?'Even with empty desks, the lights and fans use <b>'+fmt((model.bands[1]+model.bands[2])/1000,1)+' MWh</b> during opening hours each year.':
   'This schedule uses <b>'+fmt(Math.abs(delta))+' kWh '+(delta<0?'less':'more')+'</b> per year than the starting example.',
  graphic:bars('Yearly electricity by use',chart,'MWh')
 }
}

const hourlyStart={hour:11,start:8,hours:10,equipment:8,base:0.8}
const clock=h=>String(h).padStart(2,'0')+':00'
function shift(s){
 const staff=[],profile=series(24,h=>{
  const offset=h-s.start,open=offset>=0&&offset<s.hours
  // The first and final hours have fewer people. The two-hour workshop starts
  // after staff arrive, so even the shortest shift includes both hours.
  const desks=!open?0:offset===0||offset===s.hours-1?12:offset===Math.floor(s.hours/2)?18:30
  staff.push(desks)
  const machines=offset===2||offset===3?s.equipment:0
  return s.base+(open?area*.006+fans:0)+desks*.11+machines
 })
 const peak=Math.max(...profile),peakHour=profile.indexOf(peak),desks=staff[s.hour]
 return {hour:s.hour,open:desks>0,desks,occupied:distribute(desks),kw:profile[s.hour],peak,peakHour,profile,base:s.base,
  running:s.hour===s.start+2||s.hour===s.start+3,dayEnergy:sum(profile)}
}
const typicalShift=shift(hourlyStart)
function hourlyRun(s){
 const model=shift(s)
 return {
  model,
  stats:[stat('Power at '+clock(s.hour),model.kw,'kW',2),stat('Daily electricity',model.dayEnergy,'kWh',1)],
  note:'Demand first reaches its peak of <b>'+fmt(model.peak,2)+' kW</b> at <b>'+clock(model.peakHour)+'</b>.',
  graphic:curves('Electricity demand by hour (kW)',[model.profile,typicalShift.profile],['Your day','Starting day'],[0,6,12,18,23].map(h=>[h/23,clock(h)]),0,1,undefined,s.hour)
 }
}

// Deliberately synthetic observations. Both weather groups span the full
// slider at every sample size, and every run re-fits the selected sample.
const observations=(()=>{
 let state=355
 function noise(){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return state/4294967296
 }
 return series(80,day=>{
  const hot=day%2===1
  const desks=day<2?6:day<4?36:6+Math.floor(noise()*31)
  const kw=3.8+.11*desks+(hot?3.6+.035*desks:0)+1.6*(noise()-.5)
  return {desks,hot,kw:Math.round(kw*100)/100}
 })
})()
function regressionRun(s){
 const hot=s.weather==='Hot'
 const points=observations.slice(0,s.sample).filter(d=>s.weather==='All days'||d.hot===hot).map(d=>[d.desks,d.kw])
 const mx=mean(points.map(d=>d[0])),my=mean(points.map(d=>d[1]))
 const slope=sum(points.map(([x,y])=>(x-mx)*(y-my)))/sum(points.map(([x])=>(x-mx)**2))
 const intercept=my-slope*mx
 const residual=sum(points.map(([x,y])=>(y-intercept-slope*x)**2))
 const r2=1-residual/sum(points.map(([,y])=>(y-my)**2))
 const yhat=intercept+slope*s.desks
 return {
  model:{desks:s.desks,occupied:distribute(s.desks),points,slope,intercept,yhat,r2,hot},
  stats:[stat('Estimated peak',yhat,'kW',2),stat('Variation explained',r2*100,'%',1)],
  note:'Across <b>'+points.length+' sample days</b>, each extra occupied desk adds about <b>'+fmt(1000*slope)+' W</b> to the estimate.',
  graphic:scatter(points,slope,intercept,s.desks,yhat,'Desks in use')
 }
}

const investmentStart={floors:3,rent:1500,occupancy:85,price:14000,years:10}
function property(s){
 const size=floorArea*s.floors,rate=s.occupancy/100
 const units=Math.round(floorDesks*s.floors*rate)
 const value=s.price*size,cost=value*1.02,sale=value*.98
 const income=size*(s.rent*rate-260)
 const cash=series(s.years+1,y=>-cost+y*income+(y===s.years?sale:0))
 return {floors:s.floors,area:size,occupancy:s.occupancy,units,occupied:distribute(units,s.floors),
  income,cost,yield:100*income/cost,cash,profit:cash.at(-1)}
}
function investmentRun(s){
 const model=property(s),initial=property({...investmentStart,years:s.years})
 const years=[...new Set([0,.25,.50,.75,1].map(f=>Math.round(f*s.years)))]
 const ticks=years.map(y=>[y/s.years,fmt(y)])
 const display=m=>m.cash.map(x=>x/1e6)
 return {
  model,
  stats:[stat('Net rental yield',model.yield,'%',2),stat('Total profit',model.profit/1000000,'m AED',2)],
  note:'Over <b>'+s.years+' years</b>, '+fmt(model.area)+' m² brings in <b>AED '+fmt(model.income)+'</b> per year after running costs.',
  graphic:curves('Cash balance by year (AED millions)',[display(model),display(initial)],['Your building','Starting building'],ticks,0,1)
 }
}

export const activity=[
 {
  id:'office',label:'Office energy',title:'Office energy',desc:'Try a shorter working week',
  method:'Three floors share 36 desks and 360 m². Occupied desks, lighting and 0.84 kW of fans run throughout opening hours for 52 weeks. Another 0.8 kW runs all year. Heating and cooling are excluded.',
  inputs:[slider('desks','Desks in use',officeStart.desks,0,36),slider('watts','Power per desk',officeStart.watts,40,160,5,'W'),
   slider('days','Days per week',officeStart.days,1,7),slider('hours','Hours per day',officeStart.hours,4,14),slider('lighting','Lighting power',officeStart.lighting,2,12,1,'W/m²')],
  run:officeRun
 },
 {
  id:'loads',label:'Hourly use',title:'A day at the studio',desc:'Move through a day and find the peak',
  method:'The orange bar marks the selected hour. Lights and fans use 3 kW while open. Each desk draws 110 W. There are 12 people in the first and last hours, 18 at lunch and 30 otherwise. Workshop equipment runs in the third and fourth hours. Background power runs all day.',
  inputs:[slider('hour','Hour of day',hourlyStart.hour,0,23),slider('start','Opening hour',hourlyStart.start,5,12),
   slider('hours','Hours open',hourlyStart.hours,6,12),slider('equipment','Workshop equipment',hourlyStart.equipment,0,15,.5,'kW',1),slider('base','Background power',hourlyStart.base,.5,4,.1,'kW',1)],
  run:hourlyRun
 },
 {
  id:'regression',label:'Peak power',title:'Predicting peak power',desc:'See how weather changes the estimate',
  method:'This example uses invented readings for a 36-desk studio. Half the days are hot, with more cooling. Each dot is one day. Linear regression fits a line to the selected days. A higher percentage means desk use explains more of the variation in peak power.',
  inputs:[slider('desks','Desks in use',24,6,36),choose('weather','Weather',['All days','Mild','Hot']),slider('sample','Days before filtering',60,20,80,10)],
  run:regressionRun
 },
 {
  id:'investment',label:'Investment',title:'Rental returns',desc:'Test the rent, price and share of space let',
  method:'Each floor has 120 m². The lit windows show roughly how much space is let. Net yield is annual rent after running costs divided by purchase cost. This example assumes AED 260 per m² each year to run the whole building, 2% fees on buying and selling, constant rent and a sale at the original price. Profit includes the sale, before financing and taxes.',
  inputs:[slider('floors','Floors',investmentStart.floors,2,6),slider('rent','Yearly rent per m²',investmentStart.rent,600,2400,50,'AED'),
   slider('occupancy','Space let',investmentStart.occupancy,50,100,5,'%'),slider('price','Price per m²',investmentStart.price,8000,24000,500,'AED'),
   slider('years','Years held',investmentStart.years,5,20)],
  run:investmentRun
 }
]
