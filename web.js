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
 app=o
 app.setData=patch=>{Object.assign(o.data,patch);if(!queued){queued=true;queueMicrotask(()=>{queued=false;paint()})}}
 app.onLoad()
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
function welcome(d){
 return `<div class="welcome">${bean}<h1>家里有哪些厨具？</h1><p>选择一套组合，小青帮你安排 30 天无米饭三餐</p>
 <div class="choices">${d.kitchens.map(([name,tools,tip],i)=>btn('choose',`<div class="tool t${i}"></div><div><h3>${name}</h3><strong>${tools}</strong><small>${tip}</small></div><i class="tick">${d.pick===i?'✓':''}</i>`,i,d.pick===i?'picked':'')).join('')}</div>
 ${btn('start','生成菜单和采购清单　→','','primary')}
 ${d.p>=0?btn('back','取消切换'): '<small>可随时更换厨具 · 记录仅保存在当前浏览器</small>'}</div>`
}
function dateNav(d){
 const cart=d.tab===1,prev=cart?d.first-3:d.n-1
 return `<div class="row split">${btn('settings',d.plan+' ⇄')}<button class="pill" data-a="open" data-m="calendar">第 ${d.day} / 30 天 ▾</button></div>
 <div class="row split date"><button data-a="go" data-i="${prev}" ${prev<app.db.start?'disabled':''} aria-label="上一组">‹</button><button data-a="open" data-m="calendar">${cart?d.range:d.date+(d.future?' · 预览':d.n===d.now?' · 今天':' · 回顾')}</button>${btn('go','›',cart?d.first+3:d.n+1)}</div>`
}
function mealsView(d){
 const check=i=>d.future?'':btn('toggle',d.r[i]?'✓ 已打卡':'打卡',i,d.r[i]?'pill':'chip')
 return dateNav(d)+`<div class="banner row">${bean}<div class="grow"><h3>${d.future?'提前看看吃什么':d.total===5?'五颗星集齐啦！':'好好吃饭，慢慢来'}</h3>${bar(d.total*20)}<small>⭐ 已完成 ${d.total} / 5 项</small></div></div>`
 +head('一日三餐',btn('tab','采购清单 ›',1))
 +d.meals.map((m,i)=>card(btn('recipe',pic(m)+`<div><b>${m.label}　${m.time}</b><h3>${m.name}</h3><small>${m.tool} · 看做法 ›</small></div>`,i,'row meal')+(d.future?'':`<div class="row split line">${btn('edit',m.log?'已吃 · '+esc(m.log):'＋ 记实际饮食',i,'left')}${check(i)}</div>`))).join('')
 +(d.future?'':btn('edit',d.r[5]?'加餐 · '+esc(d.r[5]):'＋ 记录加餐或饮品',5,'left'))
 +'<h2>居家运动与作息</h2>'+card(head('👟 '+d.activity,check(3))+
 (d.strength?'<p>每轮做 6 次稳椅坐站、6 次靠墙俯卧撑和 8 次扶墙提踵。动作慢一点，组间休息 1 分钟。</p>':'')+
 '<p>可原地踏步或分段走，以能说话为宜。不适就停，休息日也可以打卡。</p><hr>'+head('🌙 规律作息',check(4))+'<p>07:00 起床 · 工作间隙起身走走 · 22:30 放下手机 · 23:00 入睡。按自己的日程调整。</p>')
}
function cartView(d){
 return dateNav(d)+head('三天采购清单',`<select aria-label="用餐人数" data-change="people">${[1,2,3,4,5,6].map(n=>`<option value="${n-1}" ${d.people===n?'selected':''}>${n} 人份</option>`).join('')}</select>`)+
 '<p>9 餐合并估算，按库存和食量调整。</p>'+bar(d.bought*100/d.num)+
 `<div class="row split"><b>已备齐 ${d.bought} / ${d.num} 种</b>${btn('tab','看三餐和做法 ›',0)}</div>`+
 d.lists.map(g=>card('<h3>'+g.name+'</h3>'+g.items.map(f=>`<button data-a="buy" data-f="${f.name}" class="row line food ${f.done?'done':''}"><i class="tick">${f.done?'✓':''}</i><span class="grow">${f.name}</span>${f.amount}</button>`).join(''))).join('')+
 '<p>另备油、盐、生抽、醋、葱姜蒜、芝麻油和黑胡椒。生鲜分批购买，注意过敏原。</p>'+btn('tab','查看每日三餐',0,'primary')
}
function weightView(d){
 return head('体重记录',btn('units',d.unit+' ⇄','','pill'))+
 card(`<small>最近一次 ${d.history[0]?.date||''}</small><div class="value">${d.latest} <b>${d.unit}</b></div>`+
 head(d.goal,btn('target','设目标'))+(d.hasGoal?bar(d.progress):'')+btn('weigh','＋ 记录体重','','primary'))+
 '<h2>最近 7 次趋势 · '+d.unit+'</h2>'+card(d.chart.length?`<div class="chart">${d.chart.map(c=>`<div>${c.v}<i style="height:${c.h}px"></i>${c.label}</div>`).join('')}</div><small>柱高按近期范围缩放，尽量在相似条件下称重。</small>`:bean+'<p class="center">记下第一笔，就能在这里看变化。</p>')+
 d.history.map(h=>`<div class="row split line">${h.date}${btn('weigh',h.value+' '+d.unit+' · 修改',h.k)}${btn('remove','删除',h.k,'red')}</div>`).join('')
}
function profile(d){
 return bean+head('集齐 '+d.stars+' 天','<small>开始于 '+d.from+'</small>')+
 card(head('我的厨房',btn('settings',d.plan+' ›'))+head('体重管理',btn('tab','查看 ›',2))+
 `<label>回看饮食和打卡<input type="date" data-change="review" min="${d.from}" max="${d.today}" value="${d.today}"></label>`)+
 card('<h3>吃得合适，比打满分重要</h3><p>菜单供一般成年人参考，每 30 天循环。采购量不是摄入上限。按饥饱和活动量增减主食、蔬菜、蛋白质和加餐。未成年人、孕哺期、慢性病或有进食障碍史者请先咨询专业人员。</p>')+
 card('<h3>记录只保存在当前浏览器</h3><p>分享链接不会携带你的记录。换浏览器、换设备或清除网站数据后可能无法找回，请注意共用设备隐私。</p>'+btn('reset','清除全部记录','','red'))
}
function popup(d){
 const input=(k,label)=>`<label>${label}<input inputmode="decimal" data-k="${k}" value="${esc(d[k])}"></label>`
 const ok=(a,t)=>btn(a,t,'','primary')
 switch(d.modal){
 case 'calendar':return '<h2>30 天计划</h2><div class="grid">'+d.days.map(x=>btn('go',x.d,x.n,x.n===d.n?'chip':x.full?'pill':'')).join('')+'</div><p>浅绿表示集齐 5 项 · 未来日期仅供预览</p>'+btn('go','回到今天',d.now,'primary')
 case 'recipe':{const m=d.meal;return pic(m)+'<h2>'+m.name+'</h2><b>'+m.tool+'</b><p>一人份参考 · '+d.ingredients+'</p><h4>1　'+m.a+'</h4><h4>2　'+m.b+'</h4><small>插画仅示意。遵循设备说明和容量限制，生熟分开，肉蛋鱼虾彻底熟透。</small>'+(d.future?'':btn('edit','记下这一餐',d.slot,'primary'))}
 case 'edit':return '<h2>记录'+d.labels[d.slot]+'</h2><textarea data-k="draft" maxlength="160" placeholder="食物、份量和感受">'+esc(d.draft)+'</textarea>'+ok('submit','保存记录')+(d.r[d.slot]?btn('toggle','删除记录',d.slot,'red'):'')
 case 'weight':return `<h2>记录体重</h2><label>日期<input type="date" value="${d.wd}" max="${d.today}" data-change="wdate"></label>`+input('kg','体重（'+d.unit+'）')+'<small>同日再次保存会更新原记录。</small>'+ok('record','保存体重')
 case 'goal':return '<h2>设置阶段目标</h2><p>最近体重 '+d.latest+' '+d.unit+' · 目标不设期限。仅向 BMI ≥ 24 的适用成人开放，单阶段最多 5%。BMI 仅供筛查。</p>'+input('cm','身高（厘米）')+input('loss','希望减少多少（'+d.unit+'）')+`<label class="row"><input type="checkbox" data-k="adult" ${d.adult?'checked':''}>我在 18 至 64 岁，非孕哺期，无进食障碍史或需医疗指导的情况。</label><p class="red">${d.error}</p>`+ok('goalSave','保存阶段目标')+btn('habits','仅记录习惯，取消减重目标')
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
 if(e.target===sheet&&!sheet.matches(':hover'))app.close()
})
sheet.oncancel=e=>{e.preventDefault();app.close()}
document.addEventListener('input',e=>{
 let k=e.target.dataset.k
 if(k)app.data[k]=e.target.type==='checkbox'?e.target.checked:e.target.value
})
document.addEventListener('change',e=>{
 let a=e.target.dataset.change,v=e.target.value
 if(a&&v&&e.target.validity.valid)app[a]({detail:{value:v}})
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&app)app.onShow()})
window.addEventListener('storage',e=>{if(e.key==='kitchen:greens_v1')location.reload()})
