// One atlas for every driver. The number is stable across saves and on the wire.
// New portraits should be appended without changing these IDs.
const names=[
 'Night visor','Apex red','Silver streak','Checkered flag',
 'Frost wolf','Ember dragon','Panther','Fox mask',
 'Pop-ups','Supercharged','After rain','Open wheel',
 'Crosswind','Dusk','Sunset','Blue hour'
]
export const validPicture=value=>Number.isInteger(value)&&value>=0&&value<names.length
export function pictureId(value,driver=''){
 if(validPicture(value))return value
 // Existing profiles have never picked a portrait. Use a stable choice
 // without adding anything to the public record until they sign in.
 return /^[a-z0-9]{8}$/.test(driver)?parseInt(driver,36)%names.length:0
}
export function driverPic(value,driver){
 const id=pictureId(value,driver)
 const axis=i=>(.5+33*i)+'%'
 return '<em class="driverPic" aria-hidden="true" data-portrait="'+id+'" style="background-position:'+axis(id%4)+' '+axis(id>>2)+'"></em>'
}
export function portraitSheet(live,signup=false){
 const title=signup?'Create your driver':'Profile picture'
 const picker=names.map((name,i)=>'<button type="button" data-picture="'+i+'" aria-label="'+name+'" title="'+name+'">'+driverPic(i)+'</button>').join('')
 const intro=signup?'<label for="username">Username</label><input id="username" placeholder="Driver name" maxlength="16" minlength="3" required autocomplete="off" spellcheck="false" autofocus><p id="nameHint" role="status">3–16 letters, numbers or underscores</p>':
  '<div class="profileName">'+live.name+'</div>'
 const info=signup?'Your nickname, picture, rank, car and best scores are public. Progress stays in this browser.':'Friends see this picture above your car, in join requests and on the leaderboard.'
 const actions=signup?'<button class="primary" id="enterGarage">Enter garage</button>':'<button id="cancelPicture" type="button">Cancel</button><button class="primary" id="savePicture">Save picture</button>'
 return '<form id="joinDrive"><div class="overline">YesHesi &nbsp; / &nbsp; Pacific Loop</div><h2>'+title+'</h2>'+
  '<div class="profileSplit"><div class="profileInfo"><div class="profileView"><div id="profilePreview"></div><span id="portraitName" aria-live="polite"></span></div><div>'+intro+'</div></div>'+
  '<div id="portraitGrid" role="group" aria-label="Choose a profile picture">'+picker+'</div></div>'+
  '<div class="profileEnd"><p>'+info+'</p><div>'+actions+'</div></div></form>'
}
export function bindPortraits(form,start){
 const grid=form.querySelector('#portraitGrid'),all=[...grid.children]
 let chosen
 function select(i){
  if(chosen===i||!validPicture(i))return
  chosen=i
  for(const [j,btn] of all.entries()){
   btn.setAttribute('aria-pressed',String(i===j))
   btn.tabIndex=i===j?0:-1
  }
  form.querySelector('#profilePreview').innerHTML=driverPic(i)
  form.querySelector('#portraitName').textContent=names[i]
 }
 for(const [i,b] of all.entries())b.onclick=()=>select(i)
 grid.onkeydown=e=>{
  const move={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key]
  if(!move)return
  e.preventDefault()
  const i=all.indexOf(e.target.closest('button'))
  const j=(i+move+all.length)%all.length
  select(j);all[j].focus()
 }
 select(pictureId(start))
 return ()=>chosen
}
