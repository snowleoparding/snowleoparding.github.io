/* Light and motion are composited by CSS. The original Batak colour layers follow the viewport. */
export function skyView(){
 const settings=matchMedia('(prefers-reduced-motion: reduce)')
 const root=document.documentElement
 let paused=settings.matches
 try{ paused=settings.matches||localStorage.getItem('gk-sky-paused')==='yes' }catch{}
 function apply(){root.classList.toggle('sky-paused',paused)}
 apply()
 settings.addEventListener('change',event=>{
   if(event.matches){paused=true;apply()
     const button=document.querySelector('#motion')
     button.title='Play sky animation'
     button.setAttribute('aria-label',button.title)
     button.innerHTML='<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="m7 4 12 8-12 8Z"/></svg>'
   }
 })
 return {
  get paused(){return paused},
  toggle(){paused=!paused;root.classList.toggle('sky-requested',!paused);apply()
    try{localStorage.setItem('gk-sky-paused',paused?'yes':'no')}catch{}
    return paused
  }
 }
}
