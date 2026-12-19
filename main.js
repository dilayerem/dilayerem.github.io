const $ = selector => document.querySelector(selector)
const root = document.documentElement
const nav = $('#nav'), theme = $('#theme'), menu = $('#menu')
function syncTheme() {
  const dark = root.dataset.theme==='dark'
  theme.querySelector('use').setAttribute('href',dark?'#sun':'#moon')
  theme.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')
  window.dispatchEvent(new Event('colorchange'))
}
theme.addEventListener('click',()=>{
  root.dataset.theme = root.dataset.theme==='dark'?'light':'dark'
  try {localStorage.setItem('dek-color',root.dataset.theme)} catch {}
  syncTheme()
})
syncTheme()

function showMenu(open) {
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation')
}
menu.addEventListener('click',()=>showMenu(!nav.classList.contains('open')))
document.addEventListener('click',event=>{if(!menu.contains(event.target)) showMenu(false)})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('open')){showMenu(false);menu.focus()}
})
document.addEventListener('focusin',event=>{if(!event.target.closest('header'))showMenu(false)})
matchMedia('(max-width:740px)').addEventListener('change',()=>showMenu(false))
const links = [...nav.querySelectorAll('a')], parts = links.map(a=>$(a.hash))
function highlight() {
  let active = parts.findLastIndex(s=>s.getBoundingClientRect().top<=Math.max(104,innerHeight*.32))
  if(scrollY+innerHeight>=root.scrollHeight-4) active=parts.length-1
  links.forEach((link,n)=>{
    if(n===Math.max(0,active))link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
addEventListener('load',highlight)
document.querySelectorAll('details').forEach(detail=>detail.addEventListener('toggle',highlight))
highlight()

// The map (x,y) to (x + k*y,y) shifts the upper edge by k units.
const shear=$('#shear')
function showShear(){
  const k=Number(shear.value)
  const shift=Math.round(100*k)
  $('#sheared').setAttribute('points','155,130 255,130 '+(255+shift)+',30 '+(155+shift)+',30')
  $('#upper').setAttribute('transform','translate('+shift+' 0)')
  $('#value').textContent=k.toFixed(1).replace('-','−')
  const direction=k<0?'left':'right'
  const magnitude=Math.abs(k).toFixed(1)
  const unit=Math.abs(k)===1?'unit':'units'
  const description=k===0?'The square is unchanged.':'The top edge shifts '+magnitude+' '+unit+' '+direction+'.'
  $('#shear-plot').setAttribute('aria-label','Horizontal shear of a unit square. '+description)
  $('#result').textContent=description+' The area remains 1.'
}
shear.addEventListener('input',showShear)
showShear()
