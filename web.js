// Share the menu and daily log logic with the mini program.
const module={exports:{}},require=()=>module.exports
const root=document.getElementById('root'),sheet=document.getElementById('sheet'),note=document.getElementById('toast')
let app,timer,queued=false,blocked=false
function notify(t){
 const box=sheet.open?sheet.querySelector('output'):note
 box.textContent=t;clearTimeout(timer);timer=setTimeout(()=>box.textContent='',2500)
}
const wx={
 getStorageSync(k){try{return JSON.parse(localStorage.getItem('kitchen:'+k))}catch(e){blocked=true;return null}},
 setStorageSync(k,v){localStorage.setItem('kitchen:'+k,JSON.stringify(v))},
 removeStorageSync(k){localStorage.removeItem('kitchen:'+k)},
 showToast:({title})=>queueMicrotask(()=>notify(title)),
 showModal:({title,content,success})=>success({confirm:confirm(title+'\n'+content)}),
 pageScrollTo:()=>window.scrollTo(0,0),reLaunch:()=>location.reload()
}
function Page(o){
 app=Object.assign(o,smartActions,pdfActions)
 app.setData=patch=>{Object.assign(o.data,patch);if(!queued){queued=true;queueMicrotask(()=>{queued=false;paint()})}}
 const closeModal=app.close
 app.close=function(){if(this.data.modal==='pdf')pdfRun++;closeModal.call(this)}
 app.onLoad()
 if(!app.db.pref)app.data.choosing=true
 app.data.config=app.db.pref||defaultPref(app.db.plan)
 app.data.tabs=["计划","采购","体重","进度"]
}
function esc(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function btn(a,t,i='',cls=''){return `<button class="${cls}" data-a="${a}" data-i="${i}">${t}</button>`}
const bean='<img class="bean" src="assets/bean.jpg" alt="端着蔬菜碗的小青">'
const bar=v=>`<div class="track"><div style="width:${v}%"></div></div>`
const pic=m=>`<div class="pic" style="background-image:url(.${m.src});background-position:${-m.x/2}% ${-m.y/4}%"></div>`
const head=(a,b)=>`<div class="row split"><h2>${a}</h2>${b}</div>`
const card=t=>`<section>${t}</section>`
const symbols=[
 '<path d="M4 3v6q0 3 3 3t3-3V3M7 3v18M19 21V3q-5 3-5 11h5"/>',
 '<path d="M2 10h20l-3 10H5zM6 10l4-7m8 7-4-7M10 14v2m4-2v2"/>',
 '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 9q5-4 10 0M12 12l2-4"/>',
 '<circle cx="12" cy="8" r="5"/><path d="M3 21q0-6 9-6t9 6"/>'
]
const ico=i=>`<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${symbols[i]}</svg>`
function kitchenSample(c,d){
 const offset=d.p<0?0:(Math.max(today(),app.db.start)-app.db.start)%30
 const sample=[0,1,2].map(i=>mealFor(c,offset,i,app.db.swaps?.[token(c)+'_'+Math.max(today(),app.db.start)+'_'+i]||0))
 const eggBlocked=c.gear.includes(3)&&c.avoid.includes(3)
 const limited=!c.gear.some(g=>[0,1,2,4,6].includes(g))
 const msg=[eggBlocked?'已避开鸡蛋，蒸蛋锅暂停使用。':'',limited?'当前组合不适合烹制生肉，搭配即食蛋白和可生食蔬菜。':'',c.gear.includes(0)?'电饭锅需支持煮粥和煮汤。':''].filter(Boolean).join('')
 return '<div class="sample" aria-live="polite"><div class="row split"><strong>第 '+(offset+1)+' 天预览</strong><small>随选择更新</small></div>'+sample.map((m,i)=>'<div class="row"><b>'+labels[i]+'</b><div class="grow">'+m.name+'<small>'+m.tool+' · '+m.tech+'</small></div></div>').join('')+(msg?'<small>'+msg+'</small>':'')+'</div>'
}
function swapPicker(d){
 return '<h2>换一道'+labels[d.slot]+'</h2><p>综合比较厨具、主料、前后两天的菜单和现有采购清单。</p>'+
 btn('swap','换成推荐搭配',d.slot,'primary')+
 d.choices.map(c=>`<button class="alternative" data-a="swap" data-i="${d.slot}" data-off="${c.off}"><small>${c.m.tool} · 约 ${c.m.mins} 分钟</small><strong>${c.m.name}</strong><small>${c.m.food.join('、')}</small><b>${c.added?'清单新增 '+c.added+' 种食材':'沿用清单食材'}</b></button>`).join('')
}
function welcome(d){
 const c=d.config
 const opt=(key,i,title,yes)=>`<button class="opt" data-a="option" data-key="${key}" data-i="${i}" aria-pressed="${yes}">${title}</button>`
 const heating=c.gear.some(i=>[0,1,2].includes(i))
 return `<div class="setup">
 <div class="row hero">${bean}<div><b>30 天 · 饮食与运动</b><h1>定制我的计划</h1><small>按家里的厨具搭配三餐，随时可改。</small></div></div>
 <h3>01　家里有哪些厨具？ <small>可多选</small></h3>
 <div class="options quick">${['家常双锅','轻松蒸煮','全能小家电'].map((s,i)=>opt('preset',i,s,c.gear.join()===presets[i].join())).join('')}</div>
 <div class="machines">${gearNames.map((n,i)=>opt('gear',i,'<span class="appliance a'+i+'"></span>'+n,c.gear.includes(i))).join('')}</div>
 <small>${!c.gear.length?'未选厨具，将安排免开火餐。':'已选 '+c.gear.map(k=>gearNames[k]).join('、')}</small>
 <h3>02　主食偏好</h3><div class="options pair">${opt('rice',1,'🍚　米饭版',c.rice)}${opt('rice',0,'🍠　无米饭版',!c.rice)}</div>
 <small>${c.rice?(heating?'每天午餐有米饭，晚餐轮换米饭和其他主食。':c.gear.includes(6)?'请准备可微波加热的熟米饭。':'请另备新鲜米饭或可直接食用的熟米饭。'):'以面食、全谷物和薯类替代米饭，保留主食。'}</small>
 ${kitchenSample(c,d)}
 <h3>03　运动基础</h3><div class="options pair">${levels.map((t,i)=>opt('level',i,t,c.level===i)).join('')}</div>
 <small>第一周从每天 ${10+c.level*5} 分钟步行起步，每周安排力量练习和休息。</small>
 <h3>04　不想吃的食材 <small>选填</small></h3><div class="options">${exclusions.map((t,i)=>opt('avoid',i,t,c.avoid.includes(i))).join('')}</div>
 <small>仅筛选菜单主料。过敏者请自行核对调料和预包装食品的配料表。</small>
 <div class="confirm">${btn('start',d.p<0?'生成 30 天计划　→':'更新计划，保留记录','','primary')}${d.p>=0?btn('back','取消'):'<small>无需登录 · 记录仅存当前浏览器</small>'}</div></div>`
}
function numbers(parts){
 return '<div class="numbers">'+parts.map(([v,t])=>'<div><strong>'+esc(v??'—')+'</strong><small>'+t+'</small></div>').join('')+'</div>'
}
function daily(d){
 const r=d.r
 return card(head('每日记录',d.future?'':btn('metric','填写 / 修改 ›'))+
 numbers([[r.mins,'运动 · 分钟'],[r.steps,'步数'],[r.sleep,'睡眠 · 小时'],[r.water,'饮水 · 毫升'],[r.waist,'腰围 · 厘米'],[r.feel||'—','体感']])+
 (r.exercise||r.memo?'<p class="wrap">'+esc([r.exercise,r.memo].filter(Boolean).join(' · '))+'</p>':'')+
 (d.future?'':`<div class="row split line">${btn('drink','调整饮水量','','pill')}${btn('weigh',app.db.weights[d.n]?'修改当日体重':'＋ 记体重',d.n)}</div>`))
}
function waterView(d){
 return '<div class="drink row split">'+btn('waterMinus','−','','stepper')+btn('drink','💧 '+(d.r.water??0)+' ml <small>每次 '+(app.db.cup||250)+' ml · 调整</small>')+btn('waterPlus','＋','','stepper')+'</div>'
}
function trainingView(d){
 const t=smartPlan(app.db,d.n),r=d.r
 const done=!!r[3]
 return '<h2>运动与作息</h2>'+card(
 head('阶段 '+t.week+' · '+['适应','建立节奏','稳步增加','巩固'][t.week-1],btn('workout','修改计划 ›',0))+
 '<h3 class="wrap">👟 '+esc(t.activity)+'</h3><small>'+(t.custom?'自定义 · ':'建议 · 约 ')+t.minutes+' 分钟</small>'+
 (t.strength?'<p>每轮做 6 次稳椅坐站、6 次靠墙俯卧撑和 8 次扶墙提踵。慢起慢落，组间休息 1 分钟。</p>':'')+
 (t.rest?'<p>按需要轻柔伸展或充分休息。</p>':t.custom?'<p>按体力调整，如感疲劳可选择休息。</p>':'<p>从慢走热身开始，可分段原地踏步。保持能说话的强度，结束前放慢脚步，不适就停。</p>')+
 (d.future?'':'<div class="line row split"><div class="grow wrap">'+(done?'✓ 已打卡':'实际运动')+'<small>'+esc(r.exercise||r[3]||'')+' '+(r.mins!=null?r.mins+' 分钟':'未记录时长')+'</small></div>'+btn('workout',done||r.mins!=null?'修改记录':'记录并打卡',1,'chip')+'</div>')+
 '<hr>'+head('🌙 规律作息',d.future?'':btn('toggle',r[4]?'✓ 已打卡':'打卡',4,r[4]?'pill':'chip'))+'<p>07:00 起床 · 工作间隙起身走走 · 22:30 放下手机 · 23:00 入睡。按日程调整。</p>')+daily(d)
}
const sports=['散步','快走','原地踏步','居家力量','瑜伽','骑行','游泳','休息']
function workoutForm(d){
 return '<h2>'+(d.actual?'实际运动':'修改运动计划')+'</h2><small>'+d.date+' · '+(d.actual?'按当天总量填写，保存后更新周报。':'仅修改这一天，不影响已经记录的运动。')+'</small>'+
 '<div class="options">'+sports.map((s,i)=>btn('sportPick',s,i,'opt')).join('')+'</div>'+
 '<label>运动内容，可组合填写<input data-k="sport" maxlength="100" value="'+esc(d.sport)+'"></label><label>总分钟数<input data-k="duration" type="number" min="0" max="1440" value="'+esc(d.duration)+'" placeholder="休息填 0"></label>'+
 btn('saveSport',d.actual?'保存记录并打卡':'保存当天计划','','primary')+
 (d.actual?(d.r[3]||d.r.exercise||d.r.mins!=null?btn('clearSport','删除实际运动记录','','red'):''):btn('clearSport','恢复系统推荐'))
}
function report(d){
 const s=app.db,end=d.now,w=summary(s,end,7),month=summary(s,end,30)
 const prior=summary(s,end-7,7)
 let streak=0,k=end
 if(count(s.days[k])!==5)k--
 while(k>=s.start&&count(s.days[k])===5){streak++;k--}
 const dif=w.weigh>=3&&prior.weigh>=3?(w.kg-prior.kg).toFixed(1):null
 const advice=s.days[end]?.feel==='累'?'今天标记了疲劳，明天会优先安排恢复。':!w.logged?'完成运动后，补记实际分钟，周报就能汇总。':w.meals<7?'试试先记下一顿实际吃过的饭，没按菜单吃也能记录。':'已记录 '+w.meals+' 餐。下一周继续保持规律饮食和充足休息。'
 return head('我的进度',btn('exportLog','导出 CSV ↓'))+btn('openPdf','导出计划 PDF','','pill')+card('<h3>最近 7 天</h3>'+
 numbers([[w.meals,'已记餐次'],[w.move,'运动分钟'],[w.walk,'累计步数'],[w.sleep,'平均睡眠 h'],[w.kg,'平均体重 '+d.unit],[w.full,'集齐天数']])+
 '<small>按有记录的日期计算平均值，体重共 '+w.weigh+' 天。'+(dif===null?'连续两周各记录至少 3 天体重后显示周均变化。':'比前一周平均体重变化 '+(dif>0?'+':'')+dif+' '+d.unit+'。')+'</small><p>'+advice+'</p>')+
 card('<h3>最近 30 天</h3>'+numbers([[month.meals,'已记餐次'],[month.move,'运动分钟'],[month.full,'集齐天数']])+'<small>截至今天或昨天，连续集齐 '+streak+' 天。体重不参与打卡评分。</small>')
}
function metricForm(d){
 return '<h2>每日记录</h2><small>'+d.date+' · 选填，清空后保存可删除。</small><label>实际运动<input data-k="exercise" maxlength="50" value="'+esc(d.exercise)+'" placeholder="例如散步、靠墙俯卧撑"></label><div class="fields">'+measures.map(([k,label])=>'<label>'+label+'<input inputmode="decimal" data-k="'+k+'" value="'+esc(d[k])+'"></label>').join('')+
 '<label>体感<select data-k="feel">'+['','轻松','适中','累'].map(x=>'<option value="'+x+'" '+(x===d.feel?'selected':'')+'>'+(x||'未选')+'</option>').join('')+'</select></label></div><small>标记「累」会降低当天及次日的系统推荐强度，自定义计划不变。</small><label>饮食感受 / 备注<textarea maxlength="250" data-k="memo">'+esc(d.memo)+'</textarea></label>'+btn('saveMetric','保存记录','','primary')
}
function dateNav(d){
 const cart=d.tab===1,prev=cart?d.first-3:d.n-1
 return `<div class="row split">${btn('settings',d.plan+' ⚙')}${btn('openPdf','导出 PDF','','pdfBtn')}<button class="pill" data-a="open" data-m="calendar">第 ${d.day} / 30 天 ▾</button></div>
 <div class="row split date"><button data-a="go" data-i="${prev}" ${prev<app.db.start?'disabled':''} aria-label="上一组">‹</button><button data-a="open" data-m="calendar">${cart?d.range:d.date+(d.future?' · 预览':d.n===d.now?' · 今天':' · 回顾')}</button>${btn('go','›',cart?d.first+3:d.n+1)}</div>`
}
function mealsView(d){
 const check=i=>d.future?'':btn('toggle',d.r[i]?'✓ 已打卡':'打卡',i,d.r[i]?'pill':'chip')
 return dateNav(d)+`<div class="banner row">${bean}<div class="grow"><h3>${d.future?'提前看看吃什么':d.total===5?'五颗星集齐啦！':'第 ' +d.day+' 天 · 坚持好习惯'}</h3>${bar(d.total*20)}<small>⭐ 已完成 ${d.total} / 5 项</small></div></div>`
 +(d.future?'':'<div class="actions">'+btn('metric','＋ 每日记录')+btn('workout','记运动',1)+btn('weigh','＋ 体重',d.n)+'</div>'+waterView(d))
 +head('一日三餐',btn('tab','采购清单 ›',1))
 +d.meals.map((m,i)=>card(btn('recipe',pic(m)+`<div><b>${m.label}　${m.time}</b><h3>${m.name}</h3><small>${m.tool} · 约 ${m.mins} 分钟 · 做法 ›</small></div>`,i,'row meal')+`<div class="row split line">${d.future?'':btn('edit',m.log?'已吃 · '+esc(m.log):'＋ 记实际饮食',i,'left')}${m.log?'':'<button class="swap" data-a="swap" data-mode="pick" data-i="'+i+'">换一道</button>'}${check(i)}</div>`)).join('')
 +(d.future?'':btn('edit',d.r[5]?'加餐 · '+esc(d.r[5]):'＋ 记录加餐或饮品',5,'left'))
 +trainingView(d)
}
function cartView(d){
 return dateNav(d)+head('三天采购清单',`<select aria-label="用餐人数" data-change="people">${[1,2,3,4,5,6].map(n=>`<option value="${n-1}" ${d.people===n?'selected':''}>${n} 人份</option>`).join('')}</select>`)+
 '<p>9 餐合并估算，按库存和食量调整。</p>'+bar(d.bought*100/d.num)+
 `<div class="row split"><b>已备齐 ${d.bought} / ${d.num} 种</b>${btn('tab','看三餐和做法 ›',0)}</div>`+
 d.lists.map(g=>card('<h3>'+g.name+'</h3>'+g.items.map(f=>`<button data-a="buy" data-f="${f.name}" class="row line food ${f.done?'done':''}"><i class="tick">${f.done?'✓':''}</i><span class="grow">${f.name}</span>${f.amount}</button>`).join(''))).join('')+
 '<p>另备油、盐、生抽、醋、葱姜蒜、芝麻油、孜然和黑胡椒。生鲜分批购买，注意过敏原。</p>'+btn('tab','查看每日三餐',0,'primary')
}
function weightView(d){
 return head('体重记录',btn('units',d.unit+' ⇄','','pill'))+
 card(`<small>最近一次 ${d.history[0]?.date||''}</small><div class="value">${d.latest} <b>${d.unit}</b></div>`+
 head(d.goal,btn('target','设目标'))+(d.hasGoal?bar(d.progress):'')+btn('weigh','＋ 记录体重','','primary'))+
 '<h2>最近 7 次趋势 · '+d.unit+'</h2>'+card(d.chart.length?`<div class="chart">${d.chart.map(c=>`<div>${c.v}<i style="height:${c.h}px"></i>${c.label}</div>`).join('')}</div><small>柱高按近期范围缩放，尽量在相似条件下称重。</small>`:bean+'<p class="center">记下第一笔，就能在这里看变化。</p>')+
 d.history.map(h=>`<div class="row split line">${h.date}${btn('weigh',h.value+' '+d.unit+' · 修改',h.k)}${btn('remove','删除',h.k,'red')}</div>`).join('')
}
function profile(d){
 return report(d)+
 card(head('我的厨房',btn('settings',d.plan+' ›'))+head('体重管理',btn('tab','查看 ›',2))+
 `<label>回看饮食和打卡<input type="date" data-change="review" min="${d.from}" max="${d.today}" value="${d.today}"></label>`)+
 card('<h3>吃得合适，比打满分重要</h3><p>菜单供一般成年人参考，每 30 天循环。采购量不是摄入上限。按饥饱和活动量增减主食、蔬菜、蛋白质和加餐。未成年人、孕哺期、慢性病或有进食障碍史者请先咨询专业人员。</p>')+
 card('<h3>记录只保存在当前浏览器</h3><p>分享链接不会携带你的记录。换浏览器、换设备或清除网站数据后可能无法找回，请注意共用设备隐私。</p>'+btn('reset','清除全部记录','','red'))
}
function popup(d){
 const input=(k,label)=>`<label>${label}<input inputmode="decimal" data-k="${k}" value="${esc(d[k])}"></label>`
 const ok=(a,t)=>btn(a,t,'','primary')
 switch(d.modal){
 case 'alternatives':return swapPicker(d)
 case 'pdf':return pdfDialog(d)
 case 'drink':return '<h2>饮水记录</h2><small>'+d.date+' · 点加减按钮时使用下方杯量。</small>'+input('ml','当天总量（毫升）')+input('cup','每杯容量（毫升，之后沿用）')+ok('saveDrink','保存')
 case 'workout':return workoutForm(d)
 case 'metrics':return metricForm(d)
 case 'calendar':return '<h2>30 天计划</h2><div class="grid">'+d.days.map(x=>btn('go',x.d,x.n,x.n===d.n?'chip':x.full?'pill':'')).join('')+'</div><p>浅绿表示集齐 5 项 · 未来日期仅供预览</p>'+btn('go','回到今天',d.now,'primary')
 case 'recipe':{const m=d.meal;return pic(m)+'<h2>'+m.name+'</h2><b>'+m.tool+'</b><p>一人份参考 · '+d.ingredients+'</p><h4>1　'+m.a+'</h4><h4>2　'+m.b+'</h4><small>插画为相近菜品示意，请按上方文字备料。遵循设备说明和容量限制，生熟分开，肉蛋鱼虾彻底熟透。</small>'+(d.future?'':btn('edit','记下这一餐',d.slot,'primary'))}
 case 'edit':return '<h2>记录'+d.labels[d.slot]+'</h2><textarea data-k="draft" maxlength="160" placeholder="食物、份量和感受">'+esc(d.draft)+'</textarea>'+ok('submit','保存记录')+(d.r[d.slot]?btn('toggle','删除记录',d.slot,'red'):'')
 case 'weight':return `<h2>记录体重</h2><label>日期<input type="date" value="${d.wd}" max="${d.today}" data-change="wdate"></label>`+input('kg','体重（'+d.unit+'）')+'<small>同日再次保存会更新原记录。</small>'+ok('record','保存体重')
 case 'goal':return '<h2>设置阶段目标</h2><p>最近体重 '+d.latest+' '+d.unit+' · 目标不设期限。仅向 BMI ≥ 24 的适用成人开放，单阶段最多 5%，无需在 30 天内完成。BMI 仅供筛查。</p>'+input('cm','身高（厘米）')+input('loss','希望减少多少（'+d.unit+'）')+`<label class="row"><input type="checkbox" data-k="adult" ${d.adult?'checked':''}>我在 18 至 64 岁，非孕哺期，无进食障碍史或需医疗指导的情况。</label><p class="red">${d.error}</p>`+ok('goalSave','保存阶段目标')+btn('habits','仅记录习惯，取消减重目标')
 }
}
function paint(){
 const d=app.data
 root.innerHTML=(blocked?'<p class="red">当前浏览器禁止本地存储，请允许网站数据后刷新。</p>':'')+(d.choosing?welcome(d):
 '<article>'+[mealsView,cartView,weightView,profile][d.tab](d)+'</article><nav>'+d.tabs.map((t,i)=>btn('tab',ico(i)+t,i,i===d.tab?'active':'')).join('')+'</nav>')
 if(d.modal){
  sheet.innerHTML=btn('close','×','','close')+popup(d)+'<output></output>'
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
 }else if(sheet.open)sheet.close()
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-a]')
 if(el)app[el.dataset.a]({currentTarget:el})
 if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)app.close()}
})
sheet.oncancel=e=>{e.preventDefault();app.close()}
document.addEventListener('input',e=>{
 let k=e.target.dataset.k
 if(k)app.data[k]=e.target.type==='checkbox'?e.target.checked:e.target.value
})
document.addEventListener('change',e=>{
 if(e.target.dataset.k==='feel')app.data.feel=e.target.value
 let a=e.target.dataset.change,v=e.target.value
 if(a&&v&&e.target.validity.valid)app[a]({detail:{value:v}})
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&app)app.onShow()})
window.addEventListener('storage',e=>{if(e.key==='kitchen:greens_v1')location.reload()})
