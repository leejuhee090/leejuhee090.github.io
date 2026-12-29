// A model can be updated without changing the room transport, movement, camera or collision engine.
// An adapter owns only approved local asset loading and production of a rig with the documented contract.
export function createAvatarAdapters(){
 const entries=new Map()
 return Object.freeze({
  register(id,create){
   if(typeof id!=='string'||!/^[a-z][a-z0-9.-]{2,79}$/.test(id)||typeof create!=='function'||entries.has(id))throw TypeError('Invalid or duplicate avatar adapter')
   entries.set(id,create)
  },
  async build(id,context){
   if(!entries.has(id))throw Error('Unknown avatar adapter')
   const rig=await entries.get(id)(context)
   if(!rig?.avatar||!rig?.body||!rig?.head||!['upperArms','forearms','upperLegs','lowerLegs','ankles'].every(name=>Array.isArray(rig[name])&&rig[name].length===2))throw Error('Unsupported avatar rig contract')
   return rig
  },
  list:()=>[...entries.keys()]
 })
}
