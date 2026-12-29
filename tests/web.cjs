const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
let elements={},storage={}
const ctx=vm.createContext({queueMicrotask,setTimeout,clearTimeout,console,assert,confirm:()=>true,window:{scrollTo(){},addEventListener(){}},document:{getElementById:k=>elements[k]={showModal(){this.open=true},close(){this.open=false},querySelector(){return {}}},addEventListener(){}},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v}})
for(let f of ['web.js','menu.js','smart.js','plan-pdf.js','pages/home/home.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx)
vm.runInContext(`
paint()
const event=(i,key)=>({currentTarget:{dataset:{i,key}}})
assert(app.data.config.rice)
app.start()
assert(app.data.meals[1].name.includes('米饭'))
const first=app.data.meals[1].name
app.swap({currentTarget:{dataset:{i:1,mode:'pick'}}})
assert.equal(app.data.modal,'alternatives')
paint();assert(root.innerHTML.includes('换一道')||elements.sheet.innerHTML.includes('换一道'))
const choice=app.data.choices[1]
app.swap({currentTarget:{dataset:{i:1,off:choice.off}}})
assert.equal(app.data.meals[1].name,choice.m.name)
assert.equal(app.data.modal,'')
assert.notEqual(app.data.meals[1].name,first)
app.toggle(event(1));app.metric();app.setData({mins:'15',feel:'累',sleep:'8',steps:'3000',water:'250',memo:'<abc>'});app.saveMetric()
app.waterPlus();assert.equal(app.data.r.water,500);assert.equal(app.data.r.mins,15)
assert(app.data.activity.includes('恢复'))
app.settings();app.option(event(0,'rice'));app.start()
assert(!app.data.meals[1].name.includes('米饭'))
assert(app.data.r[1].includes('米饭'))
app.onLoad();assert.equal(app.data.r.mins,15)
app.waterMinus();app.waterMinus();app.waterMinus()
assert.equal(app.data.r.water,0)
app.drink();app.setData({cup:'180',ml:'810'});app.saveDrink();app.waterPlus()
assert.equal(app.data.r.water,990)
app.waterMinus();assert.equal(app.data.r.water,810)
app.workout(event(0));app.setData({sport:'骑行',duration:'40'});app.saveSport()
assert.equal(app.data.activity,'骑行');assert.equal(app.data.r.mins,15)
app.workout(event(1));app.setData({sport:'散步',duration:'12'});app.saveSport()
assert.equal(app.data.r[3],'散步');assert.equal(summary(app.db,app.now,7).move,12)
app.workout(event(0));app.clearSport();assert(app.data.activity.includes('恢复'))
app.workout(event(1));app.clearSport();assert.equal(app.data.r.mins,undefined)
app.weigh(event(app.now));app.setData({kg:'55'});app.record()
app.target();app.setData({cm:168,loss:5,adult:true});app.goalSave();assert(!app.db.goal)
app.close()
for(let tab=0;tab<4;tab++){app.data.tab=tab;paint();assert(!root.innerHTML.includes('<abc>'))}
for(let n=0;n<30;n++)assert(training(n,0,false).activity)
const legacy={start:today()-3,plan:2,days:{[today()-1]:{0:'原有早餐',4:'按时作息'}},weights:{[today()-1]:61.2},buy:{},unit:1,people:1}
wx.setStorageSync(key,legacy)
app.onLoad();app.settings();app.start()
assert.equal(app.db.days[today()-1][0],'原有早餐')
assert.equal(app.data.latest,61.2)
assert.deepEqual(app.db.pref.gear,presets[2])
app.buy({currentTarget:{dataset:{f:'大米'}}})
assert(app.data.bought===1)
app.swap(event(1))
assert(app.data.bought===1)
for(const {items} of app.data.lists){
 for(const item of items)assert(item.amount===amount(item.name,smartPlan(app.db,app.n).cart[item.name]))
}
const exportData=planPDF.snapshot(app.db,app.data,30,true)
assert.equal(exportData.days.length,30)
assert.equal(exportData.batches.length,10)
assert.equal(exportData.days[app.data.day-1].menus[1].name,app.data.meals[1].name)
assert.deepEqual(exportData.batches[Math.floor((app.data.day-1)/3)].items,smartPlan(app.db,app.n).cart)
assert(!JSON.stringify(exportData).includes('原有早餐'))
assert.equal(planPDF.snapshot(app.db,app.data,7,false).batches.length,0)
assert.equal(planPDF.snapshot(app.db,app.data,1,false).days[0].n,app.now)
app.go(event(app.now+1));app.toggle(event(0));assert.equal(app.data.total,0)

for(let mask=0;mask<128;mask++){
 const gear=gearNames.map((v,i)=>i).filter(i=>mask&(1<<i))
 for(let rice of [true,false])for(let avoid of [[],[0,1,2,3,4,5]]){
  let p={gear,rice,avoid}
  for(let n=0;n<30;n++)for(let i=0;i<3;i++){
   let m=mealFor(p,n,i)
   assert(m.food.length>=3&&m.name&&m.a&&m.b&&m.mins)
   const hasRice=m.food.some(x=>/大米|米饭/.test(x))
   if(!rice)assert(!hasRice&&!/米饭|大米/.test([m.name,m.a,m.b].join("|")),JSON.stringify(m))
   if(rice&&i===1)assert(hasRice)
   assert(!avoid.some(k=>avoidRE[k].test(m.food.join(' '))),m.name)
   gearNames.forEach((g,k)=>{if(m.tool.includes(g))assert(gear.includes(k),m.name+' '+m.tool)})
   if(m.tool.includes('炒锅 / 汤锅'))assert(gear.includes(1)&&gear.includes(2))
  }
 }
}
console.log('Passed: 128 kitchens x 2 staples x 2 preference boundaries x 90 meals, swaps, saved logs, recovery, safety, rendering.')
`,ctx)
