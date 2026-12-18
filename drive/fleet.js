import {specs,mod} from './sim.js'
export const carStyles=['Sport coupe','Supercar','Sport sedan','Performance SUV','Open roadster','Classic muscle','Super SUV','Muscle coupe','Mid-engine coupe','Widebody sedan','Rear-engine coupe','Performance wagon','Grand tourer','Hypercar','Electric sedan','Electric pickup','Hypercar','Hypercar','Hypercar']
const classes=[
 ['All',[]],['Hypercars',[16,17,18,13]],['Supercars',[1,8,10,12]],['Sports',[0,4,2]],['Muscle',[5,7,9]],['SUVs & trucks',[6,3,15]],['Sedans & wagons',[11,2,9,14]],['Electric',[14,15]]
]
const categories=classes.map(([title,ids])=>[title,ids.filter(i=>specs[i])]).filter(([,ids],i)=>!i||ids.length)
categories[0][1]=[...new Set(categories.flatMap(c=>c[1]))]
let current=0,sort=0,buttons=[]
function ids(){
 const row=categories[current][1].slice()
 if(sort===1)row.sort((a,b)=>specs[b].limit-specs[a].limit)
 if(sort===2)row.sort((a,b)=>specs[a].name.localeCompare(specs[b].name))
 return row
}
export function nextCar(selected,delta){
 const cars=ids(),pos=cars.indexOf(selected)
 return cars[pos<0?(delta<0?cars.length-1:0):mod(pos+delta,cars.length)]
}
export function displayCars(cfg,select,center){
 const strip=document.getElementById('cars'),nav=document.getElementById('carTypes')
 if(!buttons.length){
  for(const [i,[label]] of categories.entries()){
   const b=document.createElement('button');b.textContent=label
   b.onclick=()=>{
    current=i;apply()
    if(!ids().includes(cfg.car))strip.scrollLeft=0
    else center()
   }
   nav.append(b)
  }
  const order=document.createElement('button')
  order.id='orderCars';order.setAttribute('aria-label','Sort cars')
  order.onclick=()=>{sort=(sort+1)%3;apply();center()}
  nav.append(order)
  buttons=specs.map((car,i)=>{
   const b=document.createElement('button')
   const src='drive/car'+i+'.jpg'
   b.innerHTML='<img src="'+(window.media?.[src]||src)+'" alt=""><span><b></b><small></small></span>'
   b.querySelector('b').textContent=car.name
   b.onclick=()=>{select(i);if(b.matches(':focus-visible'))b.focus({preventScroll:true})}
   strip.append(b)
   return b
  })
  strip.onwheel=e=>{
   if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&strip.scrollWidth>strip.clientWidth){e.preventDefault();strip.scrollLeft+=e.deltaY}
  }
 }
 function apply(){
  const list=ids()
  for(let i=0;i<categories.length;i++)nav.children[i].setAttribute('aria-pressed',String(current===i))
  document.getElementById('orderCars').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h11M4 18h6"/></svg>'+['Class','Fastest','Name'][sort]
  strip.dataset.short=list.length<7?'yes':'no'
  buttons.forEach((b,i)=>{
   const n=list.indexOf(i)
   b.hidden=n===-1;b.style.order=n;b.classList.toggle('active',cfg.car===i)
   b.setAttribute('aria-pressed',String(cfg.car===i))
   const speed=Math.round(specs[i].limit*(cfg.units?3.6:2.23694))+(cfg.units?' km/h':' mph')
   b.querySelector('small').textContent=sort===1?speed:carStyles[i]
   b.title=carStyles[i]+' · '+speed+' stock'
  })
 }
 apply();center()
}
