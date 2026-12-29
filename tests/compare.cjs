const vm=require('vm'),fs=require('fs')
const ctx=vm.createContext({console,Page:()=>{},require:()=>require('../menu')})
for(const f of [process.argv[2]||'smart.js','pages/home/home.js']) vm.runInContext(fs.readFileSync(f,'utf8'),ctx)
vm.runInContext(`
const keyFood=m=>m.food.filter(f=>!qty[f]&&!/核桃|南瓜籽仁|芝麻酱/.test(f)).sort().join()
const menus=(gear,rice=true)=>Array.from({length:90},(_,k)=>mealFor({gear,avoid:[],rice},Math.floor(k/3),k%3))
for(let rice of [true,false]){
const ms=gearNames.map((_,i)=>menus([i],rice))
console.log(rice?'米饭':'无米饭')
ms.forEach((arr,k)=>console.log(gearNames[k],arr.filter(m=>m.tool.includes(gearNames[k])).length,'使用',new Set(arr.map(keyFood)).size,'组合',arr[1].name))
for(let [a,b] of [[0,1],[0,2],[1,2],[0,4],[5,6],[[1,2],[0,3]],[[0,3],[0,3,4,5]]]){
 let x=ms[a]||menus(a,rice),y=ms[b]||menus(b,rice)
 console.log(a,b,'主料相同',x.filter((m,j)=>keyFood(m)===keyFood(y[j])).length,'做法完全相同',x.filter((m,j)=>m.a+m.b===y[j].a+y[j].b).length)
}
}
`,ctx)
