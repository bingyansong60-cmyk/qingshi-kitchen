const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict')
const ctx=vm.createContext({console,assert,Page:()=>{},require:()=>require('../menu')})
for(const file of ['smart.js','pages/home/home.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
vm.runInContext(`
const sig=m=>m.food.filter(f=>!qty[f]&&!/核桃|南瓜籽仁|芝麻酱/.test(f)).sort().join()
const results=[]
const verbs=[/粥|煮|焖|水位/,/炒|煎|干烙/,/煮|焯|汆/,/蒸/,/烤|炸篮|烘/,/冷打|冷饮|打成|打匀/,/微波|加热/]
for(const rice of [true,false]){
 const plansByMask=[]
 for(let mask=0;mask<128;mask++){
  const gear=gearNames.map((_,i)=>i).filter(i=>mask>>i&1)
  const pref={gear,rice,avoid:[],level:0}
  const menus=Array.from({length:90},(_,j)=>mealFor(pref,Math.floor(j/3),j%3))
  const combinations=menus.map(sig)
  for(const k of gear)assert(menus.some(m=>m.device===k),'unused '+mask+' '+k)
  for(const [idx,m] of menus.entries()){
   const steps=m.a+' '+m.b
   assert(m.device===7||gear.includes(m.device))
   if(m.device!==7)assert(verbs[m.device].test(steps),m.tool+' '+m.name+' '+steps)
   gearNames.forEach((g,j)=>{if(steps.includes(g))assert(gear.includes(j),steps)})
   if(idx%3===2)assert.notEqual(combinations[idx],combinations[idx-1])
   if(!gear.some(k=>[0,1,2,4].includes(k)))assert(!m.food.some(f=>['鸡腿肉','鸡胸肉','里脊肉','牛肉片','鱼片','虾仁'].includes(f)))
  }
  const carts=[]
  for(let j=0;j<30;j+=3){
   const {cart}=smartPlan({pref,days:{},start:0,people:1},j)
   const expected={}
   for(let m of menus.slice(j*3,j*3+9))for(let f of m.food)expected[f]=(expected[f]||0)+1
   assert.deepEqual(cart,expected);carts.push(JSON.stringify(Object.entries(cart).sort()))
  }
  plansByMask.push({combinations,carts,menus})
 }
 const edges=[]
 for(let mask=0;mask<128;mask++)for(let k=0;k<7;k++){
  if(mask>>k&1)continue
  const a=plansByMask[mask],b=plansByMask[mask|1<<k]
  const changed=a.combinations.filter((s,i)=>s!==b.combinations[i]).length
  const carts=a.carts.filter((s,i)=>s!==b.carts[i]).length
  const steps=a.menus.filter((s,i)=>s.a+s.b!==b.menus[i].a+b.menus[i].b).length
  edges.push({mask,k,changed,carts,steps})
 }
 console.log({rice,pairs:edges.length,minChanged:Math.min(...edges.map(p=>p.changed)),minCarts:Math.min(...edges.map(p=>p.carts)),minSteps:Math.min(...edges.map(p=>p.steps)),failed:edges.filter(p=>!p.changed||!p.carts||!p.steps).slice(0,15)})
 assert(edges.every(p=>p.changed&&p.carts&&p.steps))
}
`,ctx)
