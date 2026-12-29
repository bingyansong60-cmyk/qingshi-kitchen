const assert=require('assert'),fs=require('fs')
const {plans,act}=require('../menu')
let app,stored
global.Page=o=>{app=o;app.setData=d=>Object.assign(app.data,d)}
global.wx={
 getStorageSync:()=>stored&&JSON.parse(stored),setStorageSync:(k,v)=>stored=JSON.stringify(v),
 showToast(){},pageScrollTo(){},showModal:o=>o.success({confirm:true})
}
require('../pages/home/home')
const event=i=>({currentTarget:{dataset:{i}}})
app.onLoad()
assert(app.data.choosing)
const lists=[]
for(let i=0;i<3;i++){
 app.choose(event(i));app.start()
 lists.push(JSON.stringify(app.data.lists))
 assert.equal(plans[i].length,90)
 assert.equal(act.length,30)
 for(let d=0;d<30;d++){
  app.go(event(app.db.start+d))
  assert.equal(app.data.day,d+1)
  assert(app.data.num>0)
  for(let m=0;m<3;m++){
   app.recipe(event(m))
   let meal=app.data.meal
   assert(meal.a&&meal.b&&meal.name&&meal.food.length)
   assert(fs.existsSync(__dirname+'/..'+meal.src))
   assert(!/米饭|大米/.test(JSON.stringify(meal)))
   if(i===1)assert(!/炸锅|破壁|煎|烤|炒/.test(JSON.stringify(meal)))
   meal.food.forEach(f=>assert(app.data.lists.some(g=>g.items.some(x=>x.name===f))))
  }
 }
 app.toggle(event(0));assert.equal(app.data.total,0)
}
assert.equal(new Set(lists).size,3)
app.go(event(app.db.start))
for(let i=0;i<5;i++)app.toggle(event(i))
assert.equal(app.data.stars,1)
app.edit(event(0));app.data.draft='面包和蛋';app.submit()
app.choose(event(0));app.start();app.onLoad()
assert.equal(app.data.r[0],'面包和蛋')
app.buy({currentTarget:{dataset:{f:app.data.lists[0].items[0].name}}})
assert.equal(app.data.bought,1)
app.people({detail:{value:'2'}});assert.equal(app.data.people,3)
app.weigh(event());app.data.kg='60';app.record()
app.units();assert.equal(app.data.latest,120)
app.target();app.setData({adult:true,cm:175,loss:10});app.goalSave();assert(!app.db.goal)
app.data.kg='160';app.record();app.setData({cm:170,loss:12});app.goalSave();assert(!app.db.goal)
app.data.loss=4;app.goalSave();assert.equal(app.db.goal.end,78)
app.onLoad();assert.equal(app.data.latest,160)
app.remove(event(app.now));assert.equal(app.data.history.length,0)
const xml=fs.readFileSync(__dirname+'/../pages/home/home.wxml','utf8')
for(let match of xml.matchAll(/(?:bind|catch)\w+="(\w+)"/g))assert.equal(typeof app[match[1]],'function',match[1])
console.log('Passed · 3 plans, 270 meals, lists, logs, units, goals, persistence, events')
