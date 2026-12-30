import {icon} from './icons.js'

// The clock is an illustration of a day, independent of the measured lab inputs.
export function lightTable(changeTheme) {
 const find=q=>document.querySelector(q)
 const hero=find('.hero'), clock=find('#clock-slider'), time=find('#hour'), play=find('#time-play')
 const scan=find('.scan'), drawing=find('.cut'), split=find('#cut-position')
 const bound=n=>Math.min(1,Math.max(n,0))
 const root=document.documentElement
 let running=false, startTime, frame, initial, timer
 const pad=n=>String(n).padStart(2,'0')
 function illuminate(t,drag=false){
  const hour=t/60
  const dark=hour<9?bound((6.65-hour)/1.55):bound((hour-18.1)/1.9)
  const gold=hour<9?bound((9-hour)/2.5):bound((hour-14.5)/3.5)
  if(drag)hero.classList.add('scrubbing')
  else hero.classList.remove('scrubbing')
  const mode=dark>=.53?'night':'day'
  hero.style.setProperty('--dusk',gold)
  hero.style.setProperty('--night',dark)
  const crossed=mode!==root.dataset.theme
  const blend=mode==='night'?1-dark:dark
  hero.style.setProperty('--veil-strength',Math.min(.84,.27+blend*1.07))
  if(!drag&&crossed)hero.classList.add('flipping')
  else hero.classList.remove('flipping')
  if(root.dataset.theme!==mode)changeTheme(mode)
  const display=pad(Math.floor(t/60))+':'+pad(t%60)
  clock.value=t
  clock.setAttribute('aria-valuetext',display)
  if(time.textContent!==display)time.textContent=display
 }
 function stop(){
  cancelAnimationFrame(frame)
  running=false
  play.title='Play a day'
  play.setAttribute('aria-label',play.title)
  play.innerHTML=icon('play')
  hero.classList.remove('scrubbing')
 }
 function animate(now){
  if(!running)return
  const delta=Math.floor((now-startTime)/60)*5
  const t=initial-300+delta
  if(delta>=1080){illuminate(initial,true);stop();return}
  illuminate(t%1080+300,true)
  frame=requestAnimationFrame(animate)
 }
 play.onclick=()=>{
  if(running){stop();return}
  running=true
  play.innerHTML=icon('pause')
  play.title='Pause time'
  play.setAttribute('aria-label',play.title)
  startTime=performance.now()
  initial=Number(clock.value)
  frame=requestAnimationFrame(animate)
 }
 clock.oninput=()=>{
  if(running)stop()
  illuminate(Number(clock.value),true)
  clearTimeout(timer)
  timer=setTimeout(()=>hero.classList.remove('scrubbing'),220)
 }
 for(const b of document.querySelectorAll('[data-mode]')){
  b.onclick=()=>{
   stop()
   illuminate(b.dataset.mode==='day'?720:1260)
  }
 }
 const observer=new IntersectionObserver(entries=>{
   if(!entries[0].isIntersecting&&running)stop()
 })
 observer.observe(hero)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()})
 function cut(){
  const pos=100-Number(split.value)
  hero.style.setProperty('--divider',pos+'%')
  split.setAttribute('aria-valuetext',split.value+'% drawing')
 }
 split.oninput=cut
 cut()
 function xray(open){
  scan.setAttribute('aria-pressed',String(open))
  scan.querySelector('span').textContent=open?'Close X-ray':'X-ray view'
  drawing.hidden=!open
  hero.classList.toggle('inspecting',open)
  find('.pins').inert=open
  if(open){
    if(running)stop()
    split.value=49
    cut()
    if(document.activeElement===scan&&scan.matches(':focus-visible'))split.focus({preventScroll:true})
  }
 }
 scan.onclick=()=>xray(!hero.classList.contains('inspecting'))
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||hero.getBoundingClientRect().bottom<110)return
  if(e.key.toLowerCase()==='x'&&!e.target.closest('input:not(#cut-position),select,textarea'))scan.click()
  if(e.key==='Escape'&&!drawing.hidden){xray(false);scan.focus({preventScroll:true})}
 })
 const start=root.dataset.theme==='night'?'night':'day'
 changeTheme(start)
 illuminate(start==='night'?1260:720)
}
