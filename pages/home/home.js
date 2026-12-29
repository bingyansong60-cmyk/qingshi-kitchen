const {plans,act}=require('../../menu')
const key='greens_v1'
const kitchens=[
 ['家常炒煮','炒锅 ＋ 汤锅（含蒸架）','煎炒炖煮，家常好上手'],
 ['轻松蒸煮','小电饭锅 ＋ 蒸蛋锅','配蒸架，少油烟'],
 ['全能小家电','空气炸锅 ＋ 破壁机','另需小电饭锅和蒸蛋锅']
]
const labels=['早餐','午餐','晚餐','运动','作息','加餐']
const today=()=>{let d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
const date=n=>new Date(n*86400000).toISOString().slice(0,10)
const dayOf=s=>Date.parse(s+'T00:00:00Z')/86400000
const idx=e=>Number(e.currentTarget.dataset.i)
const toast=title=>wx.showToast({title,icon:'none'})
const blank=()=>({start:today(),plan:-1,days:{},weights:{},buy:{},people:1,unit:1})
const groups=['谷薯主食','肉蛋奶豆','蔬菜水果','坚果酱料']
const qty={燕麦片:55,即食全麦馒头:110,大米:80,微波米饭:200,即食熟米饭:200,南瓜籽仁:15,即食燕麦:55,全麦吐司:90,挂面:90,荞麦面:90,全麦饼:100,馒头:110,花卷:110,红薯:250,土豆:230,玉米:1}
const protein={熟鹰嘴豆:150,即食金枪鱼:100,即食鸡胸肉:120,即食豆干:110,无糖豆浆:250,鸡腿肉:130,鸡胸肉:130,鱼片:150,虾仁:130,牛肉片:120,里脊肉:120,鸡蛋:1,牛奶:250,原味酸奶:200,豆腐:180,豆干:100,豆皮:80,干豆腐:100}
function category(s){return s==='南瓜籽仁'?3:qty[s]?0:protein[s]?1:/核桃|芝麻酱/.test(s)?3:2}
function amount(s,n){
 const v=qty[s]||protein[s]||({紫菜:5,甜玉米粒:100,核桃:15,芝麻酱:15,香菇:70,彩椒:80,青椒:80}[s])||150
 return v*n+({无糖豆浆:' 毫升',玉米:' 根',鸡蛋:' 个',牛奶:' 毫升'}[s]||' 克')
}
function count(r){return labels.slice(0,5).filter((_,i)=>r&&r[i]).length}
function dish(p,i){
 let [tool,name,a,b,food,id]=plans[p][i]
 return {tool,name,a,b,food:food.split(' '),src:'/assets/m'+Math.floor(id/15)+'.jpg',x:-100*(id%3),y:-100*Math.floor(id%15/3)}
}
Page({
 data:{p:-1,kitchens,labels,tabs:['三餐','采购','体重','我的'],icons:['🍽️','🧺','📈','🌱'],tab:0,pick:0,choosing:true,modal:'',slot:0},
 onLoad(){this.db=wx.getStorageSync(key)||blank();this.n=Math.max(this.db.start,today());this.setData({choosing:this.db.plan<0,pick:Math.max(0,this.db.plan)});this.render()},
 onShow(){if(this.db&&this.now!==today()){this.n=Math.max(today(),this.db.start);this.setData({modal:''});this.render()}},
 save(){
  try{wx.setStorageSync(key,this.db)}
  catch(err){this.db=wx.getStorageSync(key)||blank();this.render();toast('保存失败，请检查本机空间');return false}
  this.render();return true
 },
 render(){
  const s=this.db,n=this.n,now=this.now=today(),p=s.plan
  if(p<0)return
  const day=(n-s.start)%30,base=n-day,first=n-day%3,r=s.days[n]||{},total=count(r)
  const smart=this.buildPlan&&this.buildPlan(s,n)
  const meals=[0,1,2].map(i=>Object.assign(smart?smart.menus[i]:dish(p,day*3+i),{label:labels[i],time:['07:30','12:30','18:30'][i],log:r[i]||''}))
  let cart={},batch=[first,p,s.people].join('_')
  if(smart){cart=smart.cart;batch=smart.batch}
  else for(let i=0;i<9;i++)dish(p,(first-base)*3+i).food.forEach(f=>cart[f]=(cart[f]||0)+1)
  let items=Object.keys(cart).map(name=>({name,amount:amount(name,cart[name]*s.people),done:!!(s.buy[batch]||{})[name]}))
  const lists=groups.map((name,i)=>({name,items:items.filter(x=>category(x.name)===i)})).filter(x=>x.items.length)
  const history=Object.keys(s.weights).sort((a,b)=>b-a).map(k=>({k,date:date(k),value:+(s.weights[k]*s.unit).toFixed(2)}))
  let recent=history.slice(0,7).reverse(),values=recent.map(x=>x.value),hi=Math.max(...values),lo=Math.min(...values)
  const chart=recent.map((o,i)=>({label:o.date.slice(5),v:o.value,h:hi===lo?90:40+100*(o.value-lo)/(hi-lo)}))
  const latest=history.length?s.weights[history[0].k]:0,g=s.goal
  let goal='记录习惯',progress=0
  if(g&&latest){
   const left=latest-g.end
   goal=left<=0?'阶段完成，保持规律生活':latest*10000/g.cm/g.cm<24?'已暂停减重目标，保持规律生活':'阶段目标 '+ +(g.end*s.unit).toFixed(2)+' '+(s.unit===1?'kg':'斤')+' · 还差 '+ +(left*s.unit).toFixed(2)
   progress=Math.max(0,Math.min(100,Math.round(100*(g.start-latest)/(g.start-g.end))))
  }
  const days=Array.from({length:30},(_,i)=>({n:base+i,d:i+1,full:count(s.days[base+i])===5}))
  this.setData({p,plan:smart?smart.plan:kitchens[p][0],n,now,day:day+1,days,base,date:date(n),today:date(now),future:n>now,first,batch,range:date(first).slice(5)+' 至 '+date(first+2).slice(5),people:s.people,lists,bought:items.filter(x=>x.done).length,num:items.length,meals,r,activity:smart?smart.activity:act[day],strength:smart?smart.strength:act[day].includes('力量'),total,stars:Object.keys(s.days).filter(k=>count(s.days[k])===5).length,history,chart,goal,progress,hasGoal:!!g,unit:s.unit===1?'kg':'斤',latest:history.length?history[0].value:'—',from:date(s.start)})
 },
 choose(e){this.setData({pick:idx(e)})},
 start(){const s=this.db;if(s.plan<0)s.start=today();s.plan=this.data.pick;this.n=Math.max(today(),s.start);if(this.save())this.setData({choosing:false,tab:1,modal:''});this.top()},
 settings(){this.setData({choosing:true,pick:this.db.plan});this.top()},
 back(){this.setData({choosing:false})},
 top(){wx.pageScrollTo({scrollTop:0,duration:0})},
 tab(e){this.setData({tab:idx(e),modal:''});this.top()},
 go(e){let n=idx(e);if(n<this.db.start)return;this.n=n;this.render();this.close()},
 review(e){this.selectDate(e);this.setData({tab:0});this.top()},
 selectDate(e){this.n=dayOf(e.detail.value);this.render();this.close()},
 open(e){this.setData({modal:e.currentTarget.dataset.m})},
 close(){this.setData({modal:''})},
 noop(){},
 recipe(e){const slot=idx(e),meal=this.data.meals[slot];this.setData({slot,meal,ingredients:meal.food.map(f=>f+' '+amount(f,1)).join('、'),modal:'recipe'})},
 toggle(e){
  let i=idx(e),r=this.data.r
  if(this.n>today())return toast('可提前看计划，当天再打卡')
  if(r[i])return wx.showModal({title:'撤销这条记录？',content:String(r[i]),success:o=>{if(o.confirm)this.log(i,'')}})
  this.log(i,i<3?this.data.meals[i].name:i===3?this.data.activity:'按时作息')
 },
 log(i,value){
  if(this.n>today())return toast('请在当天再记录')
  let r=this.db.days[this.n]||(this.db.days[this.n]={})
  if(value)r[i]=value;else delete r[i]
  if(this.save()){this.close();toast(value?(count(r)===5?'今天的五颗星集齐了！':'已记录'):'已移除')}
 },
 edit(e){let slot=idx(e);this.setData({modal:'edit',slot,draft:this.data.r[slot]||(slot===5?'':this.data.meals[slot].name)})},
 field(e){this.setData({[e.currentTarget.dataset.k]:e.detail.value})},
 submit(){let t=this.data.draft.trim();if(!t)return toast('请填写实际吃的食物');this.log(this.data.slot,t)},
 buy(e){let b=this.db.buy,k=this.data.batch,f=e.currentTarget.dataset.f;if(!b[k])b[k]={};b[k][f]=!b[k][f];this.save()},
 people(e){this.db.people=+e.detail.value+1;this.save()},
 units(){this.db.unit=3-this.db.unit;this.save()},
 weigh(e){let k=idx(e)||today();this.setData({modal:'weight',wd:date(k),kg:this.db.weights[k]?String(+(this.db.weights[k]*this.db.unit).toFixed(2)):''})},
 wdate(e){this.weigh({currentTarget:{dataset:{i:dayOf(e.detail.value)}}})},
 record(){let k=dayOf(this.data.wd),v=Number(this.data.kg)/this.db.unit;if(!(v>=20&&v<=500&&k<=today()))return toast('请检查日期、体重和单位');this.db.weights[k]=+v.toFixed(2);if(this.save()){this.close();toast('体重已保存')}},
 remove(e){let k=idx(e);wx.showModal({title:'删除这次体重？',content:date(k),success:o=>{if(o.confirm){delete this.db.weights[k];if(!Object.keys(this.db.weights).length)delete this.db.goal;this.save()}}})},
 target(){if(!this.data.history.length)return toast('请先记录体重');this.setData({modal:'goal',cm:'',loss:'',adult:false,error:''})},
 adult(e){this.setData({adult:e.detail.value})},
 goalSave(){
  const {cm,loss,adult,history}=this.data,s=this.db,start=s.weights[history[0].k],delta=Number(loss)/s.unit,end=start-delta
  let error=''
  if(!adult)error='请先确认适用范围，其他人可使用习惯记录。'
  else if(!(cm>=120&&cm<=230&&delta>0))error='请检查身高和希望减少的体重。'
  else if(start*10000/cm/cm<24||end*10000/cm/cm<18.5)error='当前或目标 BMI 不适合在这里设减重目标。建议先保持规律饮食，有疑问请咨询专业人员。'
  else if(delta>start*0.05||delta<0.1)error='单阶段减少量须至少 0.1 kg，且不超过当前体重的 5%。'
  if(error)return this.setData({error})
  s.goal={start,end,cm:+cm};if(this.save())this.close()
 },
 habits(){delete this.db.goal;this.save();this.close()},
 reset(){wx.showModal({title:'清除全部本机记录？',content:'将删除饮食、体重、打卡和采购数据，无法恢复。',confirmColor:'#c34539',success:o=>{if(o.confirm){wx.removeStorageSync(key);wx.reLaunch({url:'/pages/home/home'})}}})},
 onShareAppMessage(){return {title:'青食记 · 用家里的厨具做三餐',path:'/pages/home/home'}}
})
