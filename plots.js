export const fmt=(x,n=0)=>Number(x).toLocaleString('en-GB',{minimumFractionDigits:n,maximumFractionDigits:n})
const accent='#155ae6', timber='#986033',pale='#dae6f4',ink='#142846',grid='#d4ddea'
export const key=(labels,colours=[accent,timber])=>'<div class="legend">'+labels.map((x,i)=>'<span class="key" style="--key:'+colours[i]+'">'+x+'</span>').join('')+'</div>'
export const svg=(body,alt,h=308)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" viewBox="0 0 530 ${h}" fill="#42536b">${body}</svg>`
const txt=(x,y,label,anchor='middle',other='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" ${other}>${label}</text>`
const line=(x,y,u,v,c=grid,w=1,dash='')=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash||'none'}" fill="none"/>`
const dot=(x,y,r,fill,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`
export const graphic=(title,art,foot='')=>({title,art,foot})
export function bars(title,data,unit){
 const max=Math.max(...data.flatMap(d=>d.slice(1)))*1.04||1
 const art='<div class="bars">'+data.map(([name,v,ref])=>`<div><div class="bar-label"><span>${name}</span><b>${fmt(v,1)} ${unit}</b></div><div class="track"><span style="width:${100*v/max}%"></span><i style="left:${100*ref/max}%" title="Reference ${fmt(ref,1)} ${unit}"></i></div></div>`).join('')+'</div>'
 return graphic(title,art,key(['Your choice','Starting point'],[accent,'#59432e']))
}
const X=55,Y=22,B=259,R=501
const step=(v)=>{const pow=10**Math.floor(Math.log10(v/4||1));return [1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*pow>=v/4)*pow}
function axes(min,max,ticks,decimals=0){
 const d=step(max-min),low=Math.floor(min/d)*d,hi=Math.ceil(max/d)*d
 const yy=y=>B-(B-Y)*(y-low)/(hi-low||1)
 let a=''
 for(let i=0;i<=(hi-low)/d+.001;i++){
   const v=low+i*d,y=yy(v)
   a+=line(X,y,R,y,v===0?'#bdb1a1':grid,1)+txt(X-10,y+5,fmt(v,decimals),'end')
 }
 a+=ticks.map(([pos,str])=>txt(X+pos*(R-X),B+28,str)).join('')
 return {yy,a}
}
// A monotone cubic goes through the data and flattens at each actual turning point.
// No invented peaks in the power, carbon or cash series.
export function curvePath(points){
 if(!points.length)return ''
 const n=points.length,delta=[]
 for(let i=1;i<n;i++)delta.push((points[i][1]-points[i-1][1])/(points[i][0]-points[i-1][0]))
 const tangent=points.map((_,i)=>{
   if(i===0)return delta[0]
   if(i===n-1)return delta[n-2]
   const a=delta[i-1],b=delta[i]
   return a*b>0?2*a*b/(a+b):0
 })
 let d='M'+points[0].join(' ')
 for(let i=0;i<n-1;i++){
   const [x,y]=points[i],[u,v]=points[i+1],run=(u-x)/3
   d+=' C'+(x+run)+' '+(y+run*tangent[i])+' '+(u-run)+' '+(v-run*tangent[i+1])+' '+u+' '+v
 }
 return d
}
export function curves(title,series,labels,ticks,min=0,decimal=0,colours=[accent,timber],selected=-1){
 const flat=series.flat(),max=Math.max(...flat,0.01)
 const {yy,a}=axes(Math.min(...flat,min),max,ticks,decimal)
 const shapes=series.map((row,j)=>{
   const pairs=row.map((v,i)=>[X+(R-X)*i/(row.length-1),yy(v)])
   return `<path d="${curvePath(pairs)}" fill="none" stroke="${colours[j]}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>`+pairs.map(([x,y],i)=>'<g><title>'+labels[j]+' · '+fmt(row[i],Math.max(decimal,1))+'</title>'+dot(x,y,i===0||i===pairs.length-1?3.6:2.25,colours[j])+'</g>').join('')
 })
 let selectedValue=''
 if(selected>=0&&selected<series[0].length){
  const x=X+(R-X)*selected/(series[0].length-1),v=yy(series[0][selected])
  selectedValue=line(x,Y,x,B,accent,1.5,'4 4')+dot(x,v,8,'#fff')+dot(x,v,5.5,accent)
 }
 return graphic(title,svg(a+shapes.reverse().join('')+selectedValue,title),key(labels,colours))
}
export function scatter(samples,slope,intercept,pick,yhat,xName){
 const maxX=Math.ceil(Math.max(pick,...samples.map(p=>p[0]))/4)*4
 const yRange=[yhat,...samples.map(d=>d[1]).concat(samples.map(d=>slope*d[0]+intercept))]
 const {yy,a}=axes(Math.min(...yRange)-4,Math.max(...yRange)+4,Array.from({length:5},(_,i)=>[i/4,fmt(maxX*i/4)]))
 const xx=x=>X+(R-X)*x/maxX
 const lo=Math.min(...samples.map(d=>d[0]),pick),hi=Math.max(...samples.map(d=>d[0]),pick)
 const points=samples.map(([x,y])=>dot(xx(x),yy(y),3.45,timber,.46)).join('')
 const title='Peak electricity demand (kW)'
 return graphic(title,svg(a+points+line(xx(lo),yy(intercept+slope*lo),xx(hi),yy(intercept+slope*hi),accent,3)+line(xx(pick),yy(yhat),xx(pick),B,accent,1.5,'5 4')+dot(xx(pick),yy(yhat),9,'#fff')+dot(xx(pick),yy(yhat),6.5,accent),title+' against '+xName),'<div class="chart-note">'+xName+'</div>'+key(['Estimate','Each day']))
}
export function cloud(options,winner){
 const maxX=Math.max(...options.map(x=>x.cost)),cap=Math.ceil(maxX/20000)*20
 const {yy,a}=axes(Math.min(...options.map(x=>x.kw))-2,Math.max(...options.map(x=>x.kw))+2,[0,.25,.5,.75,1].map(d=>[d,fmt(d*cap)]))
 let sym=''
 for(let o of options)sym+=dot(X+(R-X)*o.cost/1000/cap,yy(o.kw),o.feasible?4:3,o.feasible?timber:'#bdb4ab',o.feasible?.65:.37)
 const t='Peak heat loss (kW)'
 const x=X+(R-X)*winner.cost/1000/cap
 return graphic(t,svg(a+sym+dot(x,yy(winner.kw),9,'#fff')+dot(x,yy(winner.kw),6,accent),t+' by upgrade cost'),'<div class="chart-note">Upgrade cost (£ thousands)</div>'+key(['Best fit','Within limits','Outside limits'],[accent,timber,'#c4b7a9']))
}
