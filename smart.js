// Recipe selection is deterministic and runs entirely in this browser.
const gearNames=['电饭锅','炒锅','汤锅','蒸蛋锅','空气炸锅','破壁机','微波炉']
const presets=[[1,2],[0,3],[0,3,4,5]]
const exclusions=['鱼虾','猪牛肉','禽肉','鸡蛋','乳制品','坚果']
const levels=['从零开始','已有基础']
const defaultPref=p=>({gear:(presets[p]||[0,1]).slice(),rice:true,avoid:[],level:0})
const token=p=>[p.gear.join(''),+p.rice,p.avoid.join('')].join('-')
const avoidRE=[/鱼|虾/,/里脊|牛肉/,/鸡腿|鸡胸/,/鸡蛋/,/牛奶|酸奶/,/核桃/]
function mealFor(p,n,i,offset=0){
 const day=(n+offset)%30,id=day*3+i,has=k=>p.gear.includes(k)
 const denied=f=>p.avoid.some(k=>avoidRE[k].test(f))
 const raw=dish(0,id),extra=plans[2].find(a=>a[5]===id)
 const build=(name,tool,food,a,b,mins)=>({...raw,name,tool,food:[...new Set(food)],a,b,mins})
 const pot=has(0)?0:has(2)?2:has(1)?1:-1
 const egg=has(3)?3:pot
 if(!i){
  if(has(5)&&extra[0].includes('破壁机')&&!extra[4].split(' ').some(denied)&&(!extra[0].includes('蒸蛋锅')||has(3)))
   return build(extra[1],extra[0],extra[4].split(' '),extra[2],extra[3],extra[0].includes('蒸')?15:5)
  if(has(3)&&extra[0]==='蒸蛋锅'&&!extra[4].split(' ').some(denied)&&!extra[4].includes('馒头'))
   return build(extra[1],extra[0],extra[4].split(' '),extra[2],extra[3],15)
  const fruit=raw.food.find(x=>/香蕉|苹果|梨|猕猴桃|柑橘|橙子/.test(x))||'苹果'
  const dairy=denied('牛奶')?'无糖豆浆':day%2?'原味酸奶':'牛奶'
  const topping=denied('核桃')?'南瓜籽仁':'核桃'
  if(day%3===1&&!denied('鸡蛋')&&egg>=0)
   return build('黄瓜鸡蛋三明治配'+fruit,gearNames[egg],['全麦吐司','黄瓜','鸡蛋',fruit,dairy],(egg===3?'按说明蒸蛋':'加水煮蛋')+'至蛋黄全熟，去壳切片。','洗净黄瓜切片，和蛋夹入吐司。配'+fruit+'和'+dairy+'。',15)
  const blend=has(5)&&day%2===0
  return build(fruit+dairy+'燕麦碗',blend?'破壁机':'免开火',[fruit,dairy,'即食燕麦',topping],fruit+'洗净去核或去皮，切小块。'+(blend?'取一半与'+dairy+'冷打均匀。':'把'+dairy+'倒入碗中。'),'加入可直接食用的即食燕麦，铺水果和'+topping+'碎。',5)
 }
 const rice=p.rice&&(i===1||n%3===1)
 // Keep the illustrated, hand-written tutorials when all utensils are available.
 if(!rice&&!raw.food.some(denied)){
  if(extra[0].split(' · ').every(x=>has(gearNames.indexOf(x)))&&!extra[4].split(' ').some(denied)&&!extra[0].includes('蒸蛋锅'))
   return build(extra[1],extra[0],extra[4].split(' '),extra[2],extra[3],extra[0].includes('炸')?30:25)
  if(has(1)&&has(2)&&!/[蒸烤]/.test(raw.a+raw.b+raw.name))return {...raw,mins:25}
 }
 const proteins=raw.food.filter(f=>protein[f]&&!denied(f))
 let main=proteins[0]||['豆腐','豆干','鸡胸肉','虾仁'].filter(f=>!denied(f))[day%2]
 let veg=raw.food.filter(f=>category(f)===2)
 if(!veg.length)veg=['西兰花']
 const dry=pot===-1&&!has(4)
 let method=dry?-1:has(4)&&(day%2===0||pot===-1||i===1)?4:has(1)&&(i===1||day%2===0)?1:has(2)&&i===2?2:pot
 if(method===4&&main==='鸡蛋')main='豆腐'
 if(dry){
  main=has(3)&&!denied('鸡蛋')&&day%2?'鸡蛋':day%3===0&&!denied('鸡胸肉')?'即食鸡胸肉':'即食豆干'
  veg=[['黄瓜','番茄'],['生菜','彩椒'],['黄瓜','紫甘蓝'],['番茄','生菜']][(day+i)%4]
 }else if(method===4){
  veg=veg.map(x=>/菠菜|白菜|油菜|包菜|生菜|紫甘蓝|黄瓜/.test(x)?'西兰花':x)
  veg=[...new Set(veg)]
 }
 const staple=rice?(pot>=0?'大米':has(6)?'微波米饭':'即食熟米饭'):
  pot>=0?(raw.food.find(x=>qty[x])||'挂面'):has(4)?['红薯','土豆','玉米'][day%3]:['全麦饼','全麦吐司'][day%2]
 const tools=new Set(),equip=k=>tools.add(gearNames[k])
 let baseStep='',baseName=rice?'米饭':staple
 if(staple==='大米'){
  equip(pot)
  baseStep=pot===0?'大米淘洗，按锅内水位线加水，用煮饭档煮熟盛出。':'大米洗净加约 1.3 倍水，带盖锅煮沸后小火焖至米粒熟透，关火再焖 10 分钟。'
 }else if(staple==='微波米饭'){
  equip(6);baseStep='选适合微波的熟米饭，按包装说明开封、加热至中心热透。'
 }else if(staple==='即食熟米饭')baseStep='另备新鲜热米饭，或选包装明确可直接吃的熟米饭。'
 else if(/挂面|荞麦面/.test(staple)){
  equip(pot);baseStep=staple+'按包装时间在沸水中煮熟，捞出备用。'
 }else if(/红薯|土豆|玉米/.test(staple)){
  if(method===4){equip(4);baseStep=staple+'切小块，先单独用空气炸锅烤至中心软熟。'}
  else{equip(pot);baseStep=staple+'洗净切块，加水煮至软熟，捞出备用。'}
 }else baseStep='选可直接食用的熟制'+staple+'，按包装说明准备。'
 let step='',flavor=['蒜香','葱香','黑椒','姜香'][(day+i-1)%4],spice={蒜香:'蒜末',葱香:'葱花',黑椒:'黑胡椒',姜香:'姜丝'}[flavor]
 if(dry){
  if(main==='鸡蛋'){equip(3);step='鸡蛋按说明蒸至全熟，去壳切块。'}
  else step=main+'按包装说明取出，切条。'
  step+='选适合生食的新鲜蔬菜，洗净切丝。与'+main+'、醋和'+spice+'拌匀。'
 }else{
  equip(method)
  const prep=main==='鸡蛋'?'鸡蛋打散。':main==='虾仁'?'虾仁去虾线，沥干。':main+'切成均匀小块。'
  const first=main==='鸡蛋'?'蔬菜先煮软，再淋入蛋液煮至完全凝固。':'先下'+main+'和耐煮蔬菜，最后加嫩叶菜，煮至全部熟透。'
  step='蔬菜洗净切小块，生熟分开。'+prep
  if(method===4)step+='拌少量油和'+spice+'，按设备对应食材档，将主菜和蔬菜分批平铺烤制，中途翻面，确认中心熟透。'
  else if(method===1)step+='少油炒香'+spice+'，'+(main==='鸡蛋'?'倒入蛋液炒至凝固，盛出，炒熟蔬菜后回锅炒透。':'下'+main+'炒至熟透，加入蔬菜和少量水焖熟。')
  else step+=(method===0?'电饭锅用煮汤档':'汤锅煮水')+'，加'+spice+'和适量水。'+first
 }
 const name=flavor+veg[0]+main.replace('即食','')+'配'+baseName
 return build(name,[...tools].join(' · ')||'免开火',[main,...veg,staple],baseStep,step+(veg.length>1?' 配菜含'+veg.slice(1).join('、')+'。':''),dry?(main==='鸡蛋'?15:8):rice?45:30)
}
function training(day,level,tired){
 const week=Math.min(3,Math.floor(day/7)),rest=day%7===6,force=[1,3].includes(day%7)&&!tired
 const walk=tired?5:[10,15,20,25][week]+level*5
 const rounds=1+Number(week>=2||level)
 return {activity:rest?'休息与舒展':tired?'恢复日 · 可休息或轻松走 5 分钟':(week?'舒适快走 ':'轻松走 ')+walk+' 分钟'+(force?' ＋ 力量 '+rounds+' 轮':''),strength:force,rest,minutes:rest?0:walk+(force?rounds*5:0),week:week+1}
}
function smartPlan(s,n){
 const pref=s.pref||defaultPref(s.plan),id=token(pref),first=n-(n-s.start)%3
 const get=(k,i)=>mealFor(pref,(k-s.start)%30,i,s.swaps?.[id+'_'+k+'_'+i]||0)
 const cart={}
 for(let k=first;k<first+3;k++)for(let i=0;i<3;i++)for(const f of get(k,i).food)cart[f]=(cart[f]||0)+1
 const custom=s.workouts?.[n]
 const movement=training((n-s.start)%30,pref.level,s.days[n-1]?.feel==='累'||s.days[n]?.feel==='累')
 if(custom)Object.assign(movement,{activity:custom.name,minutes:custom.mins,strength:false,rest:custom.mins===0,custom:true})
 return {menus:[0,1,2].map(i=>get(n,i)),cart,batch:first+'_'+id+'_'+s.people,plan:(pref.rice?'米饭版':'无米饭版')+' · '+pref.gear.length+' 件厨具',...movement}
}
const measures=[['mins','运动分钟',0,1440],['steps','步数',0,150000],['sleep','睡眠小时',0,24],['water','饮水毫升',0,20000],['waist','腰围厘米',25,300]]
const smartActions={
 buildPlan:smartPlan,
 settings(){this.setData({config:JSON.parse(JSON.stringify(this.db.pref||defaultPref(this.db.plan))),choosing:true,modal:''});this.top()},
 option(e){
  let c=this.data.config,k=e.currentTarget.dataset.key,v=idx(e)
  if(k==='preset')c.gear=presets[v].slice()
  else if(['gear','avoid'].includes(k))c[k]=c[k].includes(v)?c[k].filter(j=>j!==v):c[k].concat(v).sort()
  else c[k]=k==='rice'?!!v:v
  this.setData({config:c})
 },
 start(){
  const s=this.db,p=this.data.config
  if(s.plan<0)s.start=today()
  s.pref=JSON.parse(JSON.stringify(p))
  if(s.plan<0)s.plan=0
  this.n=Math.max(today(),s.start)
  if(this.save()){this.setData({choosing:false,tab:0,modal:''});this.top();toast('菜单和采购清单已更新')}
 },
 swap(e){
  const i=idx(e),s=this.db,p=s.pref||defaultPref(s.plan),id=token(p)+'_'+this.n+'_'+i
  if(this.data.r[i])return toast('已记录的餐次会保留')
  s.swaps=s.swaps||{}
  const before=smartPlan(s,this.n),old=before.menus[i].name,available=new Set(Object.keys(before.cart))
  const seen=new Set(before.menus.map(m=>m.name))
  let candidates=[]
  for(let j=1;j<30;j++){
   const off=((s.swaps[id]||0)+j)%30
   const m=mealFor(p,(this.n-s.start)%30,i,off)
   if(seen.has(m.name)||m.name===old)continue
   const added=m.food.filter(f=>!available.has(f)).length
   candidates.push({off,added})
  }
  if(!candidates.length)return toast('当前偏好下暂无其他搭配')
  s.used=s.used||{}
  let used=s.used[id]||[0]
  if(!candidates.some(c=>!used.includes(c.off)))used=[]
  const best=candidates.filter(c=>!used.includes(c.off)).sort((a,b)=>a.added-b.added)[0]
  s.swaps[id]=best.off;s.used[id]=used.concat(best.off)
  const after=smartPlan(s,this.n),basket=s.buy[before.batch]
  if(basket)for(const f of Object.keys(basket)){
   if(!after.cart[f]||after.cart[f]>(before.cart[f]||0))delete basket[f]
  }
  if(this.save())toast(best.added?'清单已更新，新增 '+best.added+' 种食材':'已换菜，沿用清单内食材')
 },
 metric(){
  if(this.n>today())return toast('当天再来记录')
  const r=this.data.r
  const patch={modal:'metrics',feel:r.feel||'',exercise:r.exercise||'',memo:r.memo||''}
  measures.forEach(([k])=>patch[k]=r[k]??'')
  this.setData(patch)
 },
 saveMetric(){
  if(this.n>today())return
  const d=this.data,next={...d.r}
  for(const [k,label,min,max] of measures){
   if(String(d[k]).trim()===''){delete next[k];continue}
   const v=Number(d[k])
   if(!Number.isFinite(v)||v<min||v>max||(['steps','mins','water'].includes(k)&&!Number.isInteger(v)))return toast('请检查'+label+'和单位')
   next[k]=v
  }
  for(const k of ['feel','exercise','memo'])next[k]=d[k].trim()
  if(next[3]&&next.exercise)next[3]=next.exercise
  this.db.days[this.n]=next
  if(this.save()){this.close();toast('记录已更新')}
 },
 waterPlus(){this.changeWater(1)},
 waterMinus(){this.changeWater(-1)},
 changeWater(sign){
  if(this.n>today())return
  let r=this.db.days[this.n]||(this.db.days[this.n]={})
  const before=r.water||0,total=Math.max(0,before+sign*(this.db.cup||250))
  if(before===total)return toast('当前已是 0 毫升')
  if(total>20000)return toast('请核对饮水量')
  r.water=total
  this.save()
 },
 drink(){if(this.n<=today())this.setData({modal:'drink',ml:this.data.r.water??0,cup:this.db.cup||250})},
 saveDrink(){
  if(this.n>today())return
  const cup=Number(this.data.cup),water=Number(this.data.ml)
  if(!Number.isInteger(cup)||cup<1||cup>2000)return toast('每杯请输入 1 至 2000 毫升')
  if(String(this.data.ml).trim()===''||!Number.isInteger(water)||water<0||water>20000)return toast('请核对当日总毫升数')
  this.db.cup=cup
  const r=this.db.days[this.n]||(this.db.days[this.n]={})
  r.water=water
  if(this.save()){this.close();toast('饮水记录已保存')}
 },
 workout(e){
  const actual=!!idx(e),r=this.data.r
  if(actual&&this.n>today())return
  const t=smartPlan(this.db,this.n)
  const suggested=t.custom?t.activity:t.rest?'休息':t.activity.includes('恢复')?'轻松走':t.activity.replace(/\s*\d+ 分钟/g,'')
  this.setData({modal:'workout',actual,sport:actual?(r.exercise||r[3]||suggested):suggested,duration:actual?(r.mins??''):t.minutes})
 },
 sportPick(e){
  const name=sports[idx(e)]
  this.setData({sport:name,duration:name==='休息'?0:this.data.duration})
 },
 saveSport(){
  const {actual,sport,duration}=this.data
  if(actual&&this.n>today())return
  const mins=Number(duration),name=sport.trim()
  if(!name)return toast('请填写运动内容')
  if(String(duration).trim()===''||!Number.isInteger(mins)||mins<0||mins>1440)return toast('请核对分钟数，休息填 0')
  if(actual){
   const r=this.db.days[this.n]||(this.db.days[this.n]={})
   r.exercise=name;r.mins=mins;r[3]=name
  }else{
   this.db.workouts=this.db.workouts||{}
   this.db.workouts[this.n]={name,mins}
  }
  if(this.save()){this.close();toast(actual?'运动已记录并打卡':'已更新当天计划')}
 },
 clearSport(){
  if(this.data.actual){
   if(!confirm('移除当天的运动记录和打卡？'))return
   const r=this.db.days[this.n]||{}
   delete r.exercise;delete r.mins;delete r[3]
  }else if(this.db.workouts)delete this.db.workouts[this.n]
  if(this.save())this.close()
 },
 exportLog(){
  const rows=[['日期','早餐','午餐','晚餐','加餐','运动打卡','作息打卡','运动类型','运动分钟','步数','饮水毫升','睡眠小时','腰围厘米','体重kg','感受','备注']]
  const s=this.db
  Object.keys({...s.days,...s.weights}).sort((a,b)=>a-b).forEach(n=>{
   const r=s.days[n]||{}
   rows.push([date(+n),r[0],r[1],r[2],r[5],r[3],r[4],r.exercise,r.mins,r.steps,r.water,r.sleep,r.waist,s.weights[n],r.feel,r.memo])
  })
  const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,x=>"'"+x).replaceAll('"','""')+'"'
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  link.download='青食记-'+date(today())+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 }
}
function summary(s,end,span){
 const rows=Array.from({length:span},(_,i)=>s.days[end-i]||{})
 const weights=Array.from({length:span},(_,i)=>s.weights[end-i]).filter(Boolean)
 const sum=k=>rows.reduce((v,r)=>v+(r[k]||0),0)
 const avg=list=>list.length?+(list.reduce((a,b)=>a+b,0)/list.length).toFixed(1):'—'
 return {meals:rows.reduce((a,r)=>a+[0,1,2].filter(i=>r[i]).length,0),full:rows.filter(r=>count(r)===5).length,move:sum('mins'),walk:sum('steps'),sleep:avg(rows.map(r=>r.sleep).filter(Number.isFinite)),kg:avg(weights.map(v=>v*s.unit)),weigh:weights.length,logged:rows.filter(r=>r.mins!=null).length}
}
