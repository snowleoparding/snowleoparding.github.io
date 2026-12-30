import {fmt} from './plots.js'
export {fmt,bars,curves,scatter,cloud} from './plots.js'
export const slider=(id,name,value,min,max,step=1,unit='',digits=0)=>({id,name,value,min,max,step,unit,digits})
export const choose=(id,name,values,value=values[0])=>({id,name,values,value})
export const stat=(key,v,unit='',places=1)=>[key,typeof v==='number'?fmt(v,places):v,unit]
