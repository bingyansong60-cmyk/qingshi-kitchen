// Offline A4 export. Render one canvas at a time to keep mobile memory bounded.
const planPDF=(()=>{
 const W=900,H=1273,scale=1.6,ink='#18382e',mid='#4c685e',green='#28753b'
 const range=(d,len)=>{const start=len===30?d.base:d.n;return {start,end:start+len-1}}
 function snapshot(db,d,len,shopping){
  const {start,end}=range(d,len),pref=db.pref||defaultPref(db.plan),days=[],batches=[]
  for(let n=start;n<=end;n++){
   const t=smartPlan(db,n),day=(n-db.start)%30+1
   days.push({n,day,...t})
   if(shopping){
    if(n===start||day%3===1)batches.push({start:n,items:{}})
    const b=batches[batches.length-1];b.end=n
    for(const meal of t.menus)for(const f of meal.food)b.items[f]=(b.items[f]||0)+db.people
   }
  }
  return {start,end,people:db.people,days,batches,mode:pref.rice?'米饭版':'无米饭版',gear:pref.gear.map(k=>gearNames[k]).join('、')||'免开火',level:levels[pref.level]}
 }
 function painter(ctx){
  const box=(x,y,w,h,fill,r=0)=>{
   ctx.fillStyle=fill;ctx.beginPath()
   if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)
   ctx.fill()
  }
  const font=(size,bold)=>{ctx.font=(bold?'bold ':'')+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'}
  const line=(str,x,y,size,color=ink,bold=false,align='left',width=W-50-x)=>{
   font(size,bold);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='top'
   ctx.fillText(String(str),x,y,width)
  }
  const right=(str,x,y,size,color=mid)=>line(str,x,y,size,color,false,'right',x-50)
  function wrap(str,x,y,width,maxH,size,color=ink,bold=false){
   let lines=[],step
   do{
    font(size,bold);step=Math.ceil(size*1.43);lines=['']
    for(const ch of String(str).match(/\d+ *(?:毫升|克|个|根|分钟|片|次)?|[\s\S]/gu)||[]){
     const i=lines.length-1
     if(ctx.measureText(lines[i]+ch).width>width)lines.push(ch)
     else lines[i]+=ch
    }
    if(step*lines.length<=maxH)break
    size--
   }while(size>7)
   lines.forEach((t,i)=>line(t,x,y+i*step,size,color,bold,'left',width))
  }
  const check=(x,y)=>{box(x,y,18,18,'#91af9b',4);box(x+2,y+2,14,14,'white',3)}
  function frame(p,page,pages,title,sub){
   box(0,0,W,H,'#ffffff');box(0,0,W,10,'#79cc43')
   line('青食记   /   30 天饮食与运动',50,37,22,green,true)
   right(p.mode+'    ·    '+p.level,850,38,19)
   line(title,50,80,37,ink,true)
   right(sub,850,94,20,green)
   line('厨具    '+p.gear,50,139,18,mid)
   box(50,1199,800,2,'#d7e6dc')
   line('青食记     /     '+date(p.start)+'   —   '+date(p.end),50,1221,17,mid)
   right(page+'   /   '+pages,850,1221,17)
  }
  function daily(p,t,page,pages,images){
   frame(p,page,pages,'第 '+String(t.day).padStart(2,'0')+' 天   ·   '+date(t.n),'阶段 '+t.week+'   /   一人份参考')
   t.menus.forEach((m,i)=>{
    const y=184+244*i
    box(48,y,804,232,'#ddebe1',22);box(50,y+2,800,228,'#ffffff',20)
    box(68,y+18,140,36,'#ecf8e6',12)
    line(labels[i]+'  '+['07:30','12:30','18:30'][i],81,y+25,18,green,true)
    const img=images[m.src]
    if(img){
     const w=img.width/3,h=img.height/5
     ctx.drawImage(img,-m.x/100*w,-m.y/100*h,w,h,66,y+63,146,146)
    }
    line(m.name,232,y+16,25,ink,true,'left',555);check(807,y+23)
    line(m.tool+'    ·    约 '+m.mins+' 分钟',232,y+55,18,green)
    wrap(m.food.map(f=>f+' '+amount(f,1)).join('、'),232,y+86,593,49,17,mid)
    wrap('① '+m.a+'   ② '+m.b,232,y+138,593,85,19)
   })
   box(48,922,804,180,'#edf7eb',22)
   line('今日运动',72,942,22,green,true)
   right((t.custom?'已自定义':'建议')+'   ·   '+t.minutes+' 分钟',794,945,18,green);check(807,947)
   wrap(t.activity,72,981,746,69,23,ink,true)
   const tip=t.strength?'每轮稳椅坐站 6 次、靠墙俯卧撑 6 次、扶墙提踵 8 次。组间休息 1 分钟。':t.rest?'按需轻柔舒展，或充分休息。':'可按体力分段完成，运动前先热身，感觉不适就停下。'
   line(tip,72,1060,17,mid,false,'left',752)
   check(53,1126);line('作息参考    07:00 起床    ·    工作间隙起身活动    ·    22:30 放下手机    ·    23:00 入睡',85,1124,18,ink)
   line('插画仅示意，按食量调整份量。注意过敏原、生熟分开，肉蛋鱼虾彻底熟透。',52,1163,16,mid)
  }
  function grocery(p,slice,page,pages){
   frame(p,page,pages,'采购清单',p.people+' 人份   ·   按日期合并')
   slice.forEach((b,index)=>{
    const y=184+469*index
    box(50,y,800,54,'#edf7eb',15)
    line(date(b.start)+(b.end===b.start?'':'  —  '+date(b.end)),68,y+13,21,green,true)
    const foods=Object.keys(b.items).sort((a,c)=>category(a)-category(c))
    right(foods.length+' 种食材',827,y+16,18,green)
    const rows=Math.ceil(foods.length/2),step=Math.min(42,382/rows)
    foods.forEach((f,i)=>{
     const x=i<rows?60:468,top=y+67+(i%rows)*step
     check(x,top+2);line(f,x+29,top,Math.min(19,step*.74),ink,false,'left',201)
     right(amount(f,b.items[f]),x+365,top,Math.min(18,step*.72))
    })
   })
   line('常备调味    油、盐、生抽、醋、葱姜蒜、芝麻油、孜然和黑胡椒',52,1123,18,ink,true)
   line('按菜单全部用量估算，采购前请扣除库存。生鲜分批购买，调味料按需准备。',52,1161,17,mid)
  }
  return {daily,grocery}
 }
 // Each page is an independent JPEG XObject with its own drawing stream.
 function writer(width,height){
  const chunks=[],offsets=[0],enc=new TextEncoder(),kids=[]
  let size=0
  function put(value){const bytes=typeof value==='string'?enc.encode(value):value;chunks.push(bytes);size+=bytes.length}
  const obj=id=>{offsets[id]=size;put(id+' 0 obj\n')}
  put('%PDF-1.4\n%âãÏÓ\n')
  obj(1);put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  return {
   add(bytes){
    const id=3+kids.length*3;kids.push(id+' 0 R')
    obj(id);put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>\nendobj\n')
    obj(id+1);put('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n')
    put(bytes);put('\nendstream\nendobj\n')
    const ops='q 595.28 0 0 841.89 0 0 cm /Im Do Q\n'
    obj(id+2);put('<< /Length '+ops.length+' >>\nstream\n'+ops+'endstream\nendobj\n')
   },
   finish(){
    obj(2);put('<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>\nendobj\n')
    const pos=size
    put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
    for(let i=1;i<offsets.length;i++)put(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
    put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n')
    return new Blob(chunks,{type:'application/pdf'})
   }
  }
 }
 async function generate(p,progress,canvas,images,encode){
  const pages=p.days.length+Math.ceil(p.batches.length/2)
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.scale(scale,scale)
  const draw=painter(ctx),pdf=writer(canvas.width,canvas.height)
  try{
   for(let i=0;i<pages;i++){
    progress(i+1,pages)
    if(i<p.days.length)draw.daily(p,p.days[i],i+1,pages,images)
    else{const k=(i-p.days.length)*2;draw.grocery(p,p.batches.slice(k,k+2),i+1,pages)}
    pdf.add(await encode(canvas))
   }
   return pdf.finish()
  }finally{canvas.width=canvas.height=1}
 }
 return {snapshot,range,generate}
})()
let pdfUrl='',pdfFile=null,pdfRun=0
function pdfDialog(d){
 if(d.pdfState==='ready'){
  let share=false;try{share=!!navigator.canShare?.({files:[pdfFile]})}catch{}
  return '<h2>计划已生成</h2><p>'+esc(pdfFile.name)+' · '+(pdfFile.size/1048576).toFixed(1)+' MB</p>'+
   '<a class="primary pdfSave" href="'+pdfUrl+'" download="'+esc(pdfFile.name)+'">下载 PDF</a>'+
   '<div class="row split"><a class="pdfLink" href="'+pdfUrl+'" target="_blank" rel="noopener">预览 PDF ↗</a>'+
   (share?btn('sharePdf','分享 / 存储到文件'):'')+'</div><small>在 iPhone 上也可以打开预览，点分享后选择「存储到文件」。</small>'+btn('openPdf','重新选择范围')
 }
 if(d.pdfState==='busy')return '<h2>正在生成 PDF</h2><p id="pdfStatus" role="status">正在准备餐食插画…</p><small>请保持页面打开。点击右上角可取消。</small>'
 const option=(n,title)=>{
  const {start,end}=planPDF.range(d,n)
  return '<button class="pdfChoice" data-a="pdfLength" data-i="'+n+'" aria-pressed="'+(d.pdfDays===n)+'">'+title+'<small>'+date(start)+(start===end?'':' 至 '+date(end))+'</small></button>'
 }
 return '<h2>导出计划 PDF</h2><p>每天一页，含三餐、食材份量、做法、运动和作息。</p>'+
  option(30,'当前完整 30 天')+option(7,'从选中日期起 7 天')+option(1,'仅选中当天')+
  '<label class="row"><input type="checkbox" data-k="pdfCart" '+(d.pdfCart?'checked':'')+'>附采购清单（'+d.people+' 人份）</label>'+
  '<small>在本机生成。保留换菜和自定义运动，不附个人体重、实际打卡和备注。采购清单按计划总量计算。</small>'+btn('makePdf','生成 PDF','','primary')
}
const pdfActions={
 openPdf(){this.setData({modal:'pdf',pdfState:'pick',pdfCart:true,pdfDays:30})},
 pdfLength(e){this.setData({pdfDays:idx(e)})},
 async makePdf(){
  if(this.data.pdfState==='busy')return
  const run=++pdfRun
  this.setData({pdfState:'busy'})
  try{
   const p=planPDF.snapshot(this.db,this.data,this.data.pdfDays,this.data.pdfCart)
   const images={}
   await Promise.all([...new Set(p.days.flatMap(d=>d.menus.map(m=>m.src)))].map(async src=>{
    const image=new Image()
    try{image.src='.'+src;await image.decode();images[src]=image}catch{}
   }))
   const encode=canvas=>new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b.arrayBuffer().then(a=>new Uint8Array(a))):fail(Error('JPEG')),'image/jpeg',.90))
   const result=await planPDF.generate(p,(i,n)=>{
    if(run!==pdfRun||this.data.modal!=='pdf')throw Error('cancel')
    sheet.querySelector('#pdfStatus').textContent='正在排版第 '+i+' / '+n+' 页'
   },document.createElement('canvas'),images,encode)
   if(run!==pdfRun||this.data.modal!=='pdf')return
   if(pdfUrl)URL.revokeObjectURL(pdfUrl)
   pdfFile=new File([result],'青食记-'+p.mode+'-'+date(p.start)+'-'+p.days.length+'天.pdf',{type:'application/pdf'})
   pdfUrl=URL.createObjectURL(pdfFile)
   this.setData({pdfState:'ready'})
  }catch(e){
   if(run===pdfRun&&this.data.modal==='pdf'){this.setData({pdfState:'pick'});toast('生成未完成，请尝试较短的日期范围或换用系统浏览器')}
  }
 },
 async sharePdf(){
  try{await navigator.share({files:[pdfFile]})}
  catch(e){if(e.name!=='AbortError')toast('请点下载 PDF 或预览后保存')}
 }
}
