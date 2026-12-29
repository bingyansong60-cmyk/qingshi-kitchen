// Recipe selection is deterministic and runs entirely in this browser.
const gearNames=['电饭锅','炒锅','汤锅','蒸蛋锅','空气炸锅','破壁机','微波炉']
const presets=[[1,2],[0,3],[0,3,4,5]]
const exclusions=['鱼虾','猪牛肉','禽肉','鸡蛋','乳制品','坚果']
const levels=['从零开始','已有基础']
const defaultPref=p=>({gear:(presets[p]||[0,1]).slice(),rice:true,avoid:[],level:0})
const token=p=>['v5',p.gear.join(''),+p.rice,p.avoid.join('')].join('-')
const avoidRE=[/鱼|虾/,/里脊|牛肉/,/鸡腿|鸡胸/,/鸡蛋/,/牛奶|酸奶/,/核桃/]
// Each row is a cooking technique with a set of compatible ingredients.
// The three rotations change the produce and protein, not just the seasoning.
const mains=[
 // Rice cooker, soup mode or rice mode
 [
 ['香菇焖','鸡腿肉 鸡胸肉 豆干','香菇','胡萝卜 彩椒 白菜','香菇和配菜切丁，主料切小块拌生抽。','铺在米上用煮饭档焖熟，开盖检查主料中心熟透，翻松拌匀。'],
 ['番茄烩','豆腐 鱼片 虾仁','番茄','娃娃菜 西葫芦 油菜','番茄切碎加少量水，用煮汤档煮出汁。','放主料和配菜，小火力煮至熟透，连汁浇在主食上。'],
 ['萝卜炖','牛肉片 豆皮 里脊肉','白萝卜','香菇 胡萝卜 小白菜','白萝卜切薄片，煮汤档加水和姜丝，先煮至半透明。','加入切片的主料和配菜炖透，少许盐调味。'],
 ['葱姜煲','鱼片 豆腐 虾仁','白菜','胡萝卜 香菇 番茄','白菜撕块垫底，放配菜、葱姜和适量水，煮汤档加热。','主料平铺在菜上煮透，撒葱花，连汤盛出。'],
 ['南瓜焖','豆干 鸡腿肉 牛肉片','南瓜','香菇 西兰花 彩椒','南瓜、配菜和主料切小丁，加少许油和生抽拌匀。','平铺米面，煮饭档焖熟，确认全部熟透，压散部分南瓜。'],
 ['菌菇豆汤','豆皮 虾仁 鸡胸肉','香菇','菠菜 小白菜 娃娃菜','香菇切片，煮汤档加水煮出菌香。','主料切细条下锅煮透，最后加入绿叶菜烫熟，滴少许芝麻油。'],
 ['茄汁炖','鸡胸肉 豆干 鱼片','番茄','包菜 彩椒 胡萝卜','番茄和配菜切块，加水用煮汤档煮软，压出浓汁。','加入主料炖至熟透，撒黑胡椒，盛在主食旁。'],
 ['玉米粒焖','虾仁 鸡腿肉 豆腐','甜玉米粒','胡萝卜 香菇 彩椒','主料切小块，与甜玉米粒、配菜丁拌少许油。','铺米面用煮饭档焖熟，确认主料中心熟透，撒葱花。'],
 ['蔬菜煨','里脊肉 豆干 牛肉片','娃娃菜','香菇 白萝卜 西葫芦','娃娃菜切段，菜帮先加水用煮汤档煮软。','放入切薄的主料、配菜和菜叶，煮熟后淋少许生抽。'],
 ['金汤煮','豆腐 鸡胸肉 虾仁','南瓜','油菜 白菜 菠菜','南瓜切小块，加水煮汤档煮软，盛出一部分压泥再回锅。','加入主料煮至熟透，放配菜煮熟，保留浓汤。']
 ],
 [
 ['青椒小炒','牛肉片 里脊肉 豆干','青椒','洋葱 胡萝卜 香菇','主料拌生抽，热锅少油滑炒至熟透，盛出。','青椒和配菜切丝炒熟，倒回主料，大火翻匀。'],
 ['鲜茄滑','鸡蛋 豆腐 虾仁','番茄','菠菜 油菜 西葫芦','主料下油锅炒熟后盛出，番茄切丁。','压炒番茄出汁，放配菜炒熟，倒入主料裹上茄汁。'],
 ['蒜香煎','豆腐 鸡胸肉 鱼片','西葫芦','彩椒 西兰花 胡萝卜','主料切片吸干表面水分，薄油煎至两面金黄且中心熟透。','另炒蒜末和蔬菜片，加少许水焖熟，与主料拼盘。'],
 ['彩椒快炒','虾仁 牛肉片 豆皮','彩椒','西兰花 玉米笋 香菇','配菜切小块，炒锅加少量水焖熟后盛出。','少油炒熟主料，加入彩椒丁和配菜翻炒至熟，淋生抽。'],
 ['醋香包菜','里脊肉 豆干 鸡腿肉','包菜','胡萝卜 青椒 洋葱','包菜手撕成片，主料切条，用蒜末和少油炒熟。','加配菜丝、包菜翻炒至熟，沿锅边淋醋收汁。'],
 ['葱烧','鱼片 豆腐 鸡腿肉','香菇','小白菜 油菜 白菜','葱白爆香，煎主料至表面定形，加入鲜香菇片。','加少量水和生抽焖透，加入配菜炒熟后收汁。'],
 ['西葫芦炒','鸡蛋 虾仁 豆干','西葫芦','番茄 彩椒 胡萝卜','主料先炒熟，移到盘中。西葫芦切薄片。','配菜切丁先下锅，再下瓜片翻炒至软熟，混入主料。'],
 ['黑椒双蔬','鸡胸肉 牛肉片 豆皮','洋葱','青椒 西兰花 彩椒','主料切条，撒黑胡椒，少油煎炒至熟。','洋葱和配菜切小块，加入锅中炒熟，点水翻匀锅底汁。'],
 ['蒜蓉焖','豆干 鸡腿肉 虾仁','西兰花','香菇 胡萝卜 番茄','西兰花掰小朵，与配菜一起加水焖熟，盛出。','蒜末炝锅，放主料炒熟，再加蔬菜翻匀。'],
 ['姜丝爆炒','牛肉片 豆腐 里脊肉','芹菜','彩椒 香菇 胡萝卜','芹菜洗净斜切，主料先用姜丝炒熟。','加配菜和芹菜，大火翻炒至断生，用少许生抽调味。']
 ],
 [
 ['番茄鲜汤','鱼片 豆腐 虾仁','番茄','娃娃菜 菠菜 油菜','番茄切块加水煮软，压碎出汁，先煮菜帮。','保持微沸，放主料煮透，最后烫熟菜叶。'],
 ['萝卜清炖','鸡腿肉 牛肉片 豆干','白萝卜','香菇 胡萝卜 芹菜','白萝卜切薄片，与姜片加水煮到半透明。','下配菜和主料煮熟，撇去浮沫，加盐调味。'],
 ['菌菇汤','豆皮 里脊肉 鸡胸肉','香菇','油菜 白菜 小白菜','香菇切片冷水入锅，水开再煮到汤色变深。','主料切细丝下锅煮透，最后放绿叶菜烫熟。'],
 ['冬瓜汤','虾仁 鸡腿肉 豆腐','冬瓜','番茄 香菇 胡萝卜','冬瓜去皮去瓤切片，加水和姜片煮到透明。','配菜切薄片，与主料煮熟，撒葱花。'],
 ['菠菜汆','牛肉片 鱼片 豆干','菠菜','香菇 西葫芦 番茄','菠菜洗净焯水捞出，换水煮配菜。','主料分散放入，煮熟透后放回菠菜，再煮开。'],
 ['紫菜汤','鸡蛋 虾仁 豆腐','紫菜','番茄 小白菜 白菜','配菜加水煮熟，撕入紫菜煮开。','加入主料，轻轻搅动，完全熟透后滴芝麻油。'],
 ['西蓝花温拌','鸡胸肉 豆干 虾仁','西兰花','胡萝卜 彩椒 芹菜','两种蔬菜切小块，分别焯熟，沥水装盘。','换水加姜把主料煮熟，捞出切小块，与菜拌醋和生抽。'],
 ['白菜炖','豆腐 鱼片 里脊肉','白菜','香菇 白萝卜 番茄','菜帮切条先煮，加入配菜和主料慢炖。','煮透后放白菜叶，再煮软，撒胡椒。'],
 ['南瓜浓汤','鸡腿肉 豆皮 牛肉片','南瓜','小白菜 菠菜 油菜','南瓜去皮切块，加水煮软后用勺背压成浓汤。','主料切小块，放入煮透，配菜煮熟后盛出。'],
 ['姜丝清汤','里脊肉 虾仁 豆腐','娃娃菜','西葫芦 胡萝卜 香菇','姜丝加水煮开，配菜切片下锅。','主料切小块煮熟，加入娃娃菜焖软，少量盐调味。']
 ],
 null,
 [
 ['黑椒烤','鸡腿肉 豆腐 鸡胸肉','彩椒','洋葱 西葫芦 香菇','主料切小块，拌黑胡椒和少量油，单层铺入炸篮。','按对应食材档烤至中心熟透，中途翻面。另烤蔬菜块至软熟。'],
 ['蒜香烤','虾仁 鱼片 豆干','西兰花','胡萝卜 南瓜 彩椒','西兰花分小朵，配菜切薄片，拌油先烤熟。','另将主料拌蒜末，按食材档摊开烤熟，不堆叠。'],
 ['脆皮烤','豆腐 里脊肉 鸡腿肉','南瓜','香菇 西葫芦 洋葱','主料切厚片吸干水，刷少量油和生抽。','分批烤两面至上色且熟透；南瓜切薄片与配菜另烤至软。'],
 ['姜葱烤','鱼片 鸡胸肉 虾仁','香菇','彩椒 西兰花 胡萝卜','姜葱和主料拌匀，铺在适配的浅烤盘中。','按食材档烤透，鲜香菇和配菜刷油分批烤熟。'],
 ['孜然烤','牛肉片 豆干 里脊肉','洋葱','彩椒 南瓜 西葫芦','主料拌孜然和薄油，洋葱切瓣，配菜切块。','蔬菜先烤熟，另将主料铺平翻面烤透，出锅混合。'],
 ['烤蔬菜拼','鸡胸肉 虾仁 豆腐','西葫芦','番茄 胡萝卜 西兰花','西葫芦切厚片，配菜切块，烤至边缘微黄且熟透。','主料另拌生抽，按对应档位翻面烤熟，摆在蔬菜上。']
 ],
 null,
 [
 ['南瓜泥碗','即食鸡胸肉 即食豆干 熟鹰嘴豆','南瓜','西兰花 胡萝卜 香菇','南瓜薄片加水微波至软，压泥，另将配菜加热至熟。'],
 ['番茄烩','熟鹰嘴豆 即食豆干 即食鸡胸肉','番茄','西葫芦 洋葱 彩椒','番茄切丁，配菜切薄片，放微波碗加少许水加热至软熟出汁。'],
 ['蒜香双蔬','即食豆干 即食鸡胸肉 熟鹰嘴豆','西兰花','香菇 胡萝卜 彩椒','西兰花掰小朵，加入配菜片和蒜末，淋水微波焖至熟。'],
 ['娃娃菜煲','即食鸡胸肉 熟鹰嘴豆 即食豆干','娃娃菜','胡萝卜 甜玉米粒 香菇','菜帮切丝，与配菜加水先微波焖软，再放菜叶加热至熟。'],
 ['芝麻温拌','即食豆干 熟鹰嘴豆 即食鸡胸肉','菠菜','西葫芦 彩椒 甜玉米粒','配菜切小块，加少量水微波至熟，再放菠菜加热至熟，沥水。']
 ]
]
const morning=[
 ['南瓜燕麦粥','玉米蔬菜粥','香菇豆腐燕麦粥'],
 ['香煎吐司','彩椒夹饼','脆边豆腐吐司'],
 ['番茄汤面','青菜荞麦面','玉米蔬菜汤'],
 ['鸡蛋三明治','鸡蛋全麦卷','鸡蛋蔬菜碗'],
 ['香蕉烤吐司','烤红薯酸奶碗','烤苹果燕麦盅'],
 ['香蕉奶昔碗','苹果燕麦饮','果香豆乳昔'],
 ['热牛奶燕麦杯','微波红薯碗','玉米南瓜杯'],
 ['水果燕麦碗','全麦三明治','豆浆麦片杯']
]
const photos=()=>plans[0].map((r,i)=>({id:i,food:r[4].split(' ')}))
let photoList
const photoCache=new Map()
function photoFor(food,i){
 const key=Number(!i)+'|'+food.join()
 if(!photoCache.has(key)){
  photoList=photoList||photos()
  const norm=f=>f.replace('即食鸡胸肉','鸡胸肉').replace('即食豆干','豆干').replace('熟玉米粒','玉米').replace('甜玉米粒','玉米')
  let best=0,max=-100
  for(const img of photoList){
   if((img.id%3===0)!==(!i))continue
   let score=-img.food.length*.1
   for(const f of food)if(img.food.includes(norm(f)))score+=protein[f]?5:qty[f]?4:2
   if(score>max){max=score;best=img.id}
  }
  if(photoCache.size>3000)photoCache.clear()
  photoCache.set(key,best)
 }
 const k=photoCache.get(key)
 return {src:'/assets/m'+Math.floor(k/15)+'.jpg',x:-100*(k%3),y:-100*Math.floor(k%15/3)}
}
const coldPairs=[['黄瓜','紫甘蓝'],['番茄','生菜'],['彩椒','黄瓜'],['生菜','胡萝卜'],['番茄','黄瓜'],['紫甘蓝','彩椒'],['生菜','黄瓜'],['胡萝卜','番茄']]
function mealFor(p,n,i,offset=0){
 const m=makeRecipe(p,n,i,offset)
 if(i!==2)return m
 const signature=x=>x.food.filter(f=>!qty[f]).sort().join()
 const lunch=signature(makeRecipe(p,n,1))
 if(signature(m)!==lunch)return m
 for(let j=1;j<30;j++){
  const alt=makeRecipe(p,n,i,(offset+j)%30)
  if(signature(alt)!==lunch)return alt
 }
 return m
}
function makeRecipe(p,n,i,offset=0){
 const day=(n+offset)%30,has=k=>p.gear.includes(k),denied=f=>p.avoid.some(k=>avoidRE[k].test(f))
 const rice=p.rice&&(i===1||i===2&&n%3===1)
 const allowed=p.gear.filter(k=>k!==3||!denied('鸡蛋'))
 const hot=allowed.filter(k=>[0,1,2,4,6].includes(k))
 // Rotate techniques by meal slot. Appliances for sides and breakfasts
 // complement the main cooker rather than replacing it at every meal.
 let pool=i===0?allowed.filter(k=>[3,4,5,6].includes(k)):hot.slice()
 if(!i&&pool.length)pool.sort((a,b)=>[5,3,4,6].indexOf(a)-[5,3,4,6].indexOf(b))
 if(!pool.length)pool=allowed.length?allowed:[7]
 if(i>0&&hot.length){
  if(i===2&&has(5))pool.push(5)
  if(i===2&&allowed.includes(3))pool.push(3)
  if(i===1&&has(0)&&hot.length>1)pool=pool.filter(k=>k!==0).concat(0)
 }
 // Use a separate occurrence counter for each appliance. Otherwise a
 // 3-day breakfast cycle and three appliances would always pair up.
 const chooseDevice=d=>{
  let device=pool[(d+(i===2?1:0))%pool.length]
  if(i===2&&pool.length>1){
   const lunch=hot.length?(has(0)&&hot.length>1?hot.filter(x=>x!==0).concat(0):hot):pool
   const earlier=lunch[d%lunch.length]
   if(device===earlier)device=pool[(pool.indexOf(device)+1)%pool.length]
  }
  // An egg cooker is not a full kitchen. Allow ready-to-eat alternatives.
  if(device===3&&pool.length===1&&(i===1?d%3!==0:i===2?d%3!==1:d%3!==2))device=7
  return device
 }
 let k=chooseDevice(day),occ=0
 for(let z=0;z<day;z++)if(chooseDevice(z)===k)occ++
 const tools=new Set(),use=v=>{if(v!==7)tools.add(gearNames[v])}
 use(k)
 const build=(name,food,a,b,mins,tech)=>{
  food=[...new Set(food)]
  return {...photoFor(food,i),food,a,b,mins,tech,name,tool:[...tools].join(' · ')||'免开火',device:k}
 }
 const pick=(arr,s)=>arr[s%arr.length]
 const ready=['即食鸡胸肉','即食豆干','熟鹰嘴豆','即食金枪鱼'].filter(f=>!denied(f))
 const fruit=pick(['苹果','香蕉','梨','橙子','猕猴桃','柑橘'],Math.floor(day/2)+k)
 const dairy=denied('牛奶')?'无糖豆浆':day%2?'原味酸奶':'牛奶'
 const seeds=denied('核桃')?'南瓜籽仁':'核桃'
 const milk=denied('牛奶')?'无糖豆浆':'牛奶'
 const v=pick(['番茄','黄瓜','生菜','彩椒','紫甘蓝'],Math.floor(day/3)+k)
 if(!i){
  const j=occ%3,veg=pick(['菠菜','小白菜','白菜','油菜'],Math.floor(day/3)+k)
  const name=morning[k][j]
  if(k===0){
   const side=['南瓜','甜玉米粒','香菇'][j]
   return build(side+'豆腐燕麦粥配'+fruit,[side,'豆腐','燕麦片',fruit],'将'+side+'切小块或剥粒，和燕麦片按设备要求加水，使用支持燕麦的煮粥档。','加入豆腐丁继续煮透，勿超过粥类水位线。另配洗净的'+fruit+'。',35,'煮粥')
  }
  if(k===1){
   const base=j===1?'全麦饼':'全麦吐司',f=!denied('鸡蛋')&&j===0?'鸡蛋':j===1?'豆干':'豆腐'
   return build('香煎'+f+v+(j===1?'卷饼':'吐司'),[base,f,v,fruit],'炒锅小火把'+base+'两面烘香，取出。'+(f==='鸡蛋'?'鸡蛋煎至蛋白和蛋黄完全凝固。':f+'切片薄油煎透。'),'把洗净的'+v+'切丝，与'+f+'夹入主食，搭配'+fruit+'。',12,'干烙与煎制')
  }
  if(k===2){
   const base=['挂面','荞麦面','甜玉米粒'][j],a=j===0?'番茄':veg
   return build(a+'豆皮'+['汤面','荞麦面','玉米汤'][j],[base,'豆皮',a,fruit],'汤锅烧开水，放入切丝的豆皮和'+base+'，按包装要求煮熟。','放入洗净切碎的'+a+'继续煮透，滴少量芝麻油，配'+fruit+'。',15,'滚汤')
  }
  if(k===3){
   const base=j===1?'全麦饼':'全麦吐司'
   return build(v+name,[base,'鸡蛋',v,dairy],'按量杯加水，用蒸蛋锅将整蛋蒸至蛋黄凝固，剥壳。',['鸡蛋切片，与洗净的'+v+'夹入吐司。','把蛋压碎，和洗净的'+v+'卷进即食饼。','蛋切块，和洗净的'+v+'、吐司丁拌成一碗。'][j]+'配'+dairy+'。',15,'蒸蛋')
  }
  if(k===4){
   const base=['全麦吐司','红薯','即食燕麦'][j],f=['香蕉',fruit,'苹果'][j]
   return build([f+'烤吐司','烤红薯配'+f,f+'烤燕麦'][j],[base,f,dairy,seeds],['香蕉压泥厚涂吐司，平放炸篮，按面包档烘至边缘金黄。','红薯切小块，单层放入炸篮，按薯类档烤至软熟，中途翻面。','苹果切丁，拌即食燕麦和少量水，装入适用浅烤盅，按设备说明烤软。'][j],(j===1?'另切'+f+'丁。':'')+'放凉后搭配'+dairy+'，撒'+seeds+'碎。',j===0?10:25,'热风烘烤')
  }
  if(k===5){
   const f=pick(['香蕉','苹果',fruit,'梨','猕猴桃'],occ),liquid=j===2?'无糖豆浆':dairy
   return build(f+[liquid+'燕麦碗','燕麦饮','豆乳果昔'][j],[f,liquid,'即食燕麦',seeds],f+'洗净去皮去核，留几片，剩余部分与'+liquid+'放入破壁杯。'+(j===1?'加入即食燕麦。':''),['短打成浓糊，再拌入即食燕麦。','按冷饮档打匀。','加即食燕麦，点动打成奶昔。'][j]+'配水果片和'+seeds+'碎。',6,'冷打')
  }
  if(k===6){
   const base=['即食燕麦','红薯','甜玉米粒'][j],f=j===2?'南瓜':fruit
   return build([f+'温燕麦杯','微波红薯配'+f,'玉米南瓜杯'][j],[base,f,milk,seeds],['即食燕麦加水装大号微波碗，分段加热，搅拌防溢。','红薯切丁加少量水，放微波专用碗中，松盖留气孔，分段加热至软熟。','南瓜丁与甜玉米粒加水入微波碗，盖子留缝，分段加热搅拌至熟透。'][j],(j===2?'压成粗泥。':'配洗净的'+f+'。')+'搭配'+milk+'和'+seeds+'。',12,'微波加热')
  }
  return build(fruit+name,[fruit,dairy,j===1?'全麦吐司':'即食燕麦',seeds],'水果洗净去皮去核，切片，'+seeds+'压碎。',j===1?'水果片夹入吐司，配'+seeds+'碎和'+dairy+'。':'将即食燕麦和'+dairy+'拌匀，加水果和'+seeds+'碎。',5,'免开火')
 }
 const t=occ*2+i-1
 let base='',baseStep='',time=0,onePot=false
 if(rice){
  if(has(0)){
   base='大米';use(0);time=35
   baseStep='大米淘洗，用电饭锅按刻度加水，煮熟盛出。'
  }else if(has(2)||has(1)){
   const pot=has(2)?2:1;use(pot);base='大米';time=30
   baseStep='用带盖'+gearNames[pot]+'煮饭，水开转小火煮透，关火焖 10 分钟盛出。'
  }else if(has(6)){
   base='微波米饭';use(6);time=4;baseStep='按包装说明把微波米饭加热透。'
  }else{base='即食熟米饭';baseStep='另备新鲜热饭或包装注明可直接吃的熟米饭。'}
 }else if([0,2].includes(k)){
  base=pick(k===0?['红薯','玉米','土豆','挂面','荞麦面']:['荞麦面','挂面','玉米','土豆','红薯'],t)
  baseStep=/面/.test(base)?base+'按包装时间煮熟，捞出备用。':base+'切块，先加水煮至软熟，盛出。'
  if(k===0)baseStep='用电饭锅煮汤档，'+baseStep
  time=/面/.test(base)?10:20
 }else if(k===4||k===6){
  base=pick(['土豆','玉米','红薯'],t)
  baseStep=base+'切小块，'+(k===4?'分批热风烤至软熟。':'微波碗内加水，松盖分段加热，翻动至软熟。');time=18
 }else{
  base=pick(['全麦饼','全麦吐司','即食全麦馒头'],t)
  baseStep=k===1?'炒锅小火干烙'+base+'两面，盛出。':'另配可直接吃的'+base+'。'
 }
 const suffix='配'+(rice?'米饭':base.replace('即食',''))
 if(k===3||k===5||k===7){
  const [x,y]=coldPairs[(t+k+Math.floor(t/8))%coldPairs.length]
  const f=k===3?'鸡蛋':pick(ready,t+Math.floor(t/ready.length))
  const food=[base,f,x,y]
  if(k===5){
   const z=pick(['番茄','黄瓜','橙子','苹果','彩椒'].filter(a=>a!==x&&a!==y),Math.floor(t/2))
   const thick=f!=='熟鹰嘴豆'&&(t+Math.floor(t/4))%2?'熟鹰嘴豆':'芝麻酱'
   food.push(z,thick)
   return build(z+(thick==='熟鹰嘴豆'?'鹰嘴豆泥':'芝麻酱')+'拌'+f.replace('即食','')+suffix,food,baseStep+z+'洗净去皮去核，与'+thick+'、少量凉开水和醋冷打成酱。','洗净可生食的'+x+'和'+y+'后切丝，加入可即食的'+f+'，淋酱拌匀。破壁杯不放生肉。',time+10,'冷打酱汁')
  }
  if(k===3)return build(x+'鸡蛋'+(t%2?'碎沙拉':'拼盘')+suffix,food,baseStep+'蒸蛋锅按说明加水，蒸至蛋黄全熟再剥壳。','洗净可生食的'+x+'和'+y+'，切丝。'+(t%2?'蛋压碎，加醋、少许油拌入蔬菜。':'鸡蛋切瓣码在菜上，淋少许醋和生抽。'),time+15,'整蛋蒸制')
  return build(x+f.replace('即食','')+'沙拉'+suffix,food,baseStep+'洗净可生食的'+x+'和'+y+'，切丝。','使用开袋即食的'+f+'，按包装取出，加醋与少量油拌入蔬菜。',time+7,'免开火')
 }
 const book=mains[k],index=(t+Math.floor(t/book.length)*3)%book.length
 const [style,options,x,ys,prep,finish]=book[index]
 const cycle=Math.floor(t/book.length)
 const opts=options.split(' ').filter(f=>!denied(f))
 const f=opts.length?pick(opts,cycle):k===6?'即食豆干':cycle%2?'豆干':'豆腐'
 const y=pick(ys.split(' '),cycle+Math.floor(cycle/3))
 let a=baseStep,b='',name=style+f,tech=style
 if(k===0&&style.endsWith('焖')){
  if(rice){
   onePot=true;a='大米洗净，按水位线加水。'+prep;b=finish
  }else{
   a+=prep;b='主料和蔬菜加少量水用煮汤档炖至熟透，搭配备好的主食。';name=style.replace('焖','炖')+f;tech='炖煮'
  }
 }else if(k===6){
  a+='仅用微波适用容器，松盖留气孔。'+prep
  b='加入开袋可食的'+f+'，分段加热，中途搅拌转向，静置后确认各处热透。'+(index===4?'拌入芝麻酱。':'')
 }else{
  a+=(f==='鸡蛋'?'鸡蛋打散。':'')+prep;b=finish
 }
 if([0,1,2,4].includes(k))b=b.replaceAll('主料',f)
 if(k===6)name=['南瓜泥拌','番茄烩','蒜香西兰花拌','娃娃菜煲','芝麻菠菜拌'][index]+f.replace('即食','')
 if(k===2)name=style.includes('温拌')?'温拌'+x+f:style.includes('清炖')?x+'炖'+f:x+f+'汤'
 if(k===1&&index===4)name='醋香包菜炒'+f
 if(k===0&&index===5)name='香菇'+f+'汤'
 if(k===4&&index===5)name='烤西葫芦拼'+f
 if(k===4&&/鸡腿肉|鸡胸肉/.test(f))b+='禽肉最厚处须达 74°C。'
 const foods=[base,f,x,y]
 if(k===6&&index===4)foods.push('芝麻酱')
 return build(name+suffix,foods,a,b,onePot?40:time+[22,13,18,0,24,0,10][k],tech)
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
  const sig=m=>m.food.filter(x=>!qty[x]).sort().join('|')
  const recent=new Set([-2,-1,1,2].filter(d=>this.n+d>=s.start).map(d=>smartPlan(s,this.n+d).menus[i].name))
  let candidates=[]
  for(let j=1;j<30;j++){
   const off=((s.swaps[id]||0)+j)%30
   const m=mealFor(p,(this.n-s.start)%30,i,off)
   if(seen.has(m.name)||m.name===old||before.menus.some(o=>sig(o)===sig(m)))continue
   const added=m.food.filter(f=>!available.has(f)).length
   const prev=before.menus[i],similar=m.food.some(f=>protein[f]&&prev.food.includes(f))
   const score=added*2+Number(similar)*3+Number(prev.device===m.device)*2+Number(recent.has(m.name))*12+Number(m.tech===prev.tech)*3
   candidates.push({off,added,score,m})
  }
  if(!candidates.length)return toast('当前偏好下暂无其他搭配')
  s.used=s.used||{}
  let used=s.used[id]||[0]
  if(!candidates.some(c=>!used.includes(c.off)))used=[]
  const ranked=candidates.filter(c=>!used.includes(c.off)).sort((a,b)=>a.score-b.score)
  if(e.currentTarget.dataset.mode==='pick'){
   const choices=[],names=new Set()
   for(const c of [...ranked,...candidates]){
    if(choices.some(x=>x.m.device===c.m.device)||names.has(c.m.name))continue
    choices.push(c);names.add(c.m.name)
   }
   for(const c of ranked){
    if(choices.length>=4)break
    if(!names.has(c.m.name)){choices.push(c);names.add(c.m.name)}
   }
   this.setData({modal:'alternatives',slot:i,choices})
   return
  }
  const best=candidates.find(c=>c.off===Number(e.currentTarget.dataset.off))||ranked[0]
  s.swaps[id]=best.off;s.used[id]=used.concat(best.off)
  const after=smartPlan(s,this.n),basket=s.buy[before.batch]
  if(basket)for(const f of Object.keys(basket)){
   if(!after.cart[f]||after.cart[f]>(before.cart[f]||0))delete basket[f]
  }
  if(this.save()){this.close();toast(best.added?'清单已更新，新增 '+best.added+' 种食材':'已换菜，沿用清单内食材')}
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
