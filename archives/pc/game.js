(function(){
"use strict";
const edition={"id":"03-archives","name":"60 秒档案","en":"60 Second Files","bg":"#000000","accent":"#da291c","ink":"#ffffff","cta":"进入调查"};
// 《60 秒档案》· 搜证、时间线、质证。每案的证物按物理位置编号。
function createApp(host) {
  'use strict'
  const files = [
    {
      title: '雨夜空柜', place: '市立博物馆', question: '谁取走了展厅里的月牙石？',
      rule: '三人中有一人独自在展厅取走月牙石。', order: [0,3,2,1],
      clues: [
        [118,220,'监控照片','19:52','三人一起验货，月牙石还在。','camera'],
        [562,331,'门禁记录','20:07','20:01 至 20:07 仅林芮在厅内。','door'],
        [340,409,'柜底感应','20:04','月牙石在这一刻被人取走。','gem'],
        [155,542,'交接簿','19:58','罗松与白宁一同交班，走出展厅。','book']
      ],
      people: [['罗松','交班时，我和白宁一起离开。'],['林芮','石头被取走时，我不在展厅。'],['白宁','我们三人验货时，石头还在。']],
      answer: 1, proof: [2,1],
      hint: '先确定取走的时刻，再核对谁在展厅。', explain: '20:04 柜底感应记录了取石动作。门禁显示 20:01 至 20:07 展厅里只有林芮，她的证词与两份记录矛盾。'
    },
    {
      title: '雾港邮袋', place: '北港码头', question: '谁带走了错投的蓝色邮袋？',
      rule: '三人各领一袋，三袋重量不同，封后不变。', order: [3,1,0,2],
      clues: [
        [137,345,'提货联','17:16','唐橙 6 公斤，宋晴 12 公斤，柯远 9 公斤。','book'],
        [356,492,'封袋秤','17:08','蓝袋封好后称重，连袋重 9 公斤。','scale'],
        [558,234,'塔台记录','17:22','宋晴最后一个登船。','light'],
        [545,532,'船运清单','17:02','三袋到港，只有蓝袋被错投。','note']
      ],
      people: [['宋晴','我是最后一个登船的人。'],['唐橙','我提走的那袋只有六公斤。'],['柯远','我提走的袋子不是蓝色。']],
      answer: 2, proof: [0,1],
      hint: '不同的重量代表不同的袋子。', explain: '封袋秤显示蓝袋重 9 公斤。三袋重量各不相同，提货联上只有柯远领取了 9 公斤的邮袋。'
    },
    {
      title: '零点停播', place: '南城广播台', question: '谁按下了停播键？',
      rule: '只有当班者能按停播键，交班表采用标准时间。', order: [1,2,0,3],
      clues: [
        [345,492,'停播键','00:02','台钟时间。有人手动中断直播。','power'],
        [148,453,'交班表','23:45','23:55 前陆秋，之后许川，零点起杜青。','book'],
        [527,196,'校时条','23:50','台钟始终比标准时间快 4 分钟。','clock'],
        [537,420,'备份带','00:01','标准时间。备用节目开始播放。','tape']
      ],
      people: [['许川','停播时，还没轮到我值班。'],['陆秋','我在零点前已经交班。'],['杜青','我接班后才开始播备用节目。']],
      answer: 0, proof: [0,2,1],
      hint: '把台钟拨回四分钟，再查谁在当班。', explain: '台钟 00:02 对应标准时间 23:58。陆秋已经交班，杜青要到零点才接班。只有许川当班，停播键只能由他按下。'
    }
  ]

  const TAU = Math.PI * 2
  const black = '#000000', white = '#ffffff', red = '#da291c', orange = '#ff603e'
  const thin = '#303236', grey = '#b7bdc7', font = 'sans-serif'
  let c = host.ctx
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
  const pad = n => String(n).padStart(2,'0')
  const rect = (x,y,w,h,color) => { c.fillStyle = color; c.fillRect(x,y,w,h) }
  function shape(points,fill,stroke,width=1) {
    c.beginPath()
    c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
    if(fill) { c.closePath(); c.fillStyle=fill; c.fill() }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke() }
  }
  const line = (points,color,width) => shape(points,null,color,width)
  function circle(x,y,r,fill,stroke,width=1,from=0,to=TAU) {
    c.beginPath()
    c.arc(x,y,r,from,to)
    if(fill) { c.fillStyle=fill; c.fill() }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke() }
  }
  function oval(x,y,a,b,col) {
    c.save(); c.translate(x,y); c.scale(1,b/a); circle(0,0,a,col); c.restore()
  }
  function grad(x,y,xx,yy,...colors) {
    const g=c.createLinearGradient(x,y,xx,yy)
    colors.forEach((co,i)=>g.addColorStop(i/(colors.length-1),co))
    return g
  }
  function halo(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function label(text,x,y,size,color,weight=500,align='left',max=0,face=font) {
    c.font=weight+' '+size+'px '+face
    c.fillStyle=color
    c.textAlign=align
    c.textBaseline='middle'
    if (max && c.measureText(text).width > max) {
      c.save(); c.translate(x,y); c.scale(max/c.measureText(text).width,1)
      c.fillText(text,0,0); c.restore()
    } else c.fillText(text,x,y)
  }
  let seed
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  function skyline(horizon,base,ink,windows) {
    for (let x=-50; x<730;) {
      const w=24+rand()*69, y=horizon-base*(.33+.67*rand())
      rect(x,y,w,horizon-y,ink)
      if(rand()<.47) {
        rect(x+w*.2,y-10,w*.45,12,ink)
        rect(x+w*.35,y-54,2,52,ink)
      }
      for(let j=0;j<9;j++) {
        const xx=x+5+Math.floor(rand()*(w-10)/11)*11, yy=y+6+Math.floor(rand()*(horizon-y-10)/15)*15
        rect(xx,yy,4,6,windows)
      }
      x+=w-1
    }
  }
  function rain(t,amount,offset) {
    for(let i=0;i<amount;i++) {
      const y=(rand()*680+t*(230+rand()*245))%680
      const x=(rand()*900-y*.24)%750
      line([x,y,x-4,y+16+rand()*13],'rgba(205,255,245,'+(rand()*.15+offset)+')',1.2)
    }
  }
  // 雨夜展厅。深窗外是两层城市剪影，展柜亮面独立于背光。
  function museum(t) {
    const deep='#081f27', brass='#efaa5d', metal='#5e4935'
    rect(0,0,700,700,grad(0,0,0,485,'#092d3c','#227887','#b4e5cb'))
    circle(407,190,83,'#daecd2')
    halo(407,190,200,'rgba(192,255,237,.48)')
    skyline(409,175,'#468899','#85cbba')
    skyline(409,120,'#275a66','#f6be7a')
    rain(t,170,.05)
    for(let i=0;i<3;i++) {
      const x=108+242*i, top=i===1 ? 51:91
      for(let j=-1;j<=1;j++) rect(x+j*58-3,top+33,6,400,deep)
      rect(x-119,top+101,234,7,deep)
      rect(x-119,top+214,234,7,deep)
      for(let j=0;j<9;j++) {
        const a=Math.PI+j*Math.PI/8
        line([x,top+105,x+102*Math.cos(a),top+105+102*Math.sin(a)],deep,3)
      }
      circle(x,top+105,40,null,deep,6,Math.PI,TAU)
      circle(x,top+105,102,null,deep,16,Math.PI,TAU)
      rect(x-121,0,242,top-3,deep)
      for(const d of [-1,1]) {
        shape([x+d*119,top-6,x+d*119,top+122,x+d*90,top+57,x+d*46,top+13,x,top-6],deep)
      }
    }
    rect(0,381,700,56,deep)
    rect(0,398,700,3,'#c9d7a8')
    for(const x of [-6,227,471,700]) {
      rect(x-18,0,36,436,deep)
      rect(x-24,123,48,19,deep)
      rect(x-20,147,40,5,metal)
      rect(x-27,379,54,60,deep)
      rect(x-21,159,2,209,'#427478')
      rect(x+13,159,3,209,'#37646a')
      rect(x-27,390,54,2,'#98815b')
    }
    rect(0,426,700,274,grad(0,426,0,700,'#1b444a','#102836','#08161a'))
    shape([297,427,438,427,697,690,53,690],grad(0,427,0,700,'rgba(171,240,215,.59)','rgba(23,81,85,.04)'))
    for(let x=-570;x<=1300;x+=170) line([350+(x-350)*.2,428,x,700],deep,4)
    for(const y of [434,455,487,540,619]) {
      rect(0,y,700,4,deep); rect(0,y+4,700,2,'#316466')
    }
    for(let i=0;i<115;i++) rect(rand()*690,rand()*220+427,rand()*70,1.5,'rgba(201,251,241,.16)')
    // 壁挂相机
    shape([0,114,55,151,55,434,0,474],deep)
    rect(35,211,90,13,'#14232b')
    rect(93,175,23,46,deep)
    c.save(); c.translate(113,192); c.rotate(.32)
    rect(-48,-30,93,56,deep); rect(-46,-25,83,29,'#4d7679')
    rect(-53,-32,103,9,'#b8cbba')
    rect(-30,-21,44,6,'#699695')
    oval(42,2,18,26,'#102733'); oval(44,2,12,17,'#679799'); oval(45,2,9,13,deep)
    circle(49,-3,3,white); circle(16,13,4,orange)
    c.restore()
    // 门禁和入口
    shape([525,143,700,68,700,480,525,426],deep)
    shape([585,168,700,119,700,466,585,429],'#304851')
    shape([597,180,700,137,700,454,597,421],'#132833')
    line([644,160,644,438],'#42626a',4)
    shape([592,127,675,91,675,116,592,151],'#56ad93')
    line([609,133,656,111,645,109,656,111,650,122],white,4)
    rect(536,276,47,80,'#0c131a')
    rect(538,279,42,72,'#728b82')
    rect(541,282,36,23,deep)
    rect(545,289,24,5,'#72eac9')
    for(let i=0;i<9;i++) rect(544+10*(i%3),311+11*Math.floor(i/3),7,6,deep)
    // 聚光灯、空柜及天鹅绒凹槽
    shape([331,104,373,104,480,458,209,458],grad(0,105,0,458,'rgba(255,214,124,.5)','rgba(255,213,119,.1)'))
    rect(347,0,7,80,deep)
    shape([331,65,370,65,388,101,312,101],deep)
    oval(350,102,35,8,'#ffda86')
    halo(350,100,121,'rgba(255,224,125,.67)')
    oval(333,541,175,32,'rgba(4,14,21,.7)')
    shape([223,421,472,421,472,538,352,568,223,532],deep)
    shape([221,433,352,458,352,553,221,524],'#204852')
    line([226,444,346,466,346,540,226,517,226,444],'#688782',2)
    line([361,466,462,445,462,519,361,542,361,466],metal,2)
    shape([277,469,332,479,332,504,277,493],brass)
    line([285,479,324,486,286,485,312,491],metal,3)
    const deck=[209,405,326,381,484,406,354,443]
    shape([209,405,484,405,484,432,354,464,209,434],metal)
    line([209,423,354,454,484,424],brass,3)
    shape(deck,'#f6cf8f',brass,6)
    shape([232,405,329,388,456,406,353,431],'#712826')
    shape([210,250,325,232,484,252,484,406,354,441,210,406],'rgba(178,243,232,.22)','#daefcf',3)
    line([210,250,354,273,484,252],'#e0ffef',3)
    line([354,273,354,439],'rgba(255,255,245,.7)',2)
    shape([261,390,291,337,395,336,433,395,354,417],'#401927')
    shape([274,387,298,337,395,336,422,390,354,406],'#b64630')
    circle(345,368,30,'#441922','#f49655',2)
    circle(358,358,25,'#b64630')
    shape([227,255,267,261,212,365,212,288],'rgba(255,255,230,.32)')
    shape([408,268,449,262,358,433,358,356],'rgba(255,255,230,.2)')
    shape([467,257,481,254,419,396,404,401],'rgba(255,255,230,.18)')
    // 绒绳与护栏
    for(const side of [0,1]) {
      c.save()
      if(side) { c.translate(700,0); c.scale(-1,1) }
      c.beginPath(); c.moveTo(-30,380); c.quadraticCurveTo(7,558,85,442)
      c.quadraticCurveTo(126,633,214,524)
      c.strokeStyle='#321826'; c.lineWidth=17; c.stroke()
      c.strokeStyle='#b1302a'; c.lineWidth=11; c.stroke()
      for(const [x,y,h] of [[85,425,92],[214,507,110]]) {
        oval(x,y+h,33,8,deep); oval(x,y+h-4,27,6,metal)
        rect(x-7,y,14,h,metal); rect(x-4,y,3,h,brass)
        circle(x,y,14,metal); circle(x-4,y-5,7,brass); circle(x-6,y-7,3,white)
        rect(x-10,y+13,20,6,brass)
      }
      c.restore()
    }
    shape([0,522,140,481,232,578,0,675],'#462d27')
    shape([0,522,140,481,232,563,0,635],'#976047')
    shape([42,527,144,502,194,546,93,581],'#10202b')
    shape([46,524,143,500,190,542,94,576],'#ffdb94')
    line([96,511,138,558],metal,3)
    for(let j=0;j<5;j++) line([108+j*7,511+j*8,139+j*7,505+j*8],metal,2)
    halo(349,397,133,'rgba(255,190,78,.28)')
  }
  // 海面上方的雾带由灯塔扫过，下方是贴有提货联的货箱与封袋秤。
  function harbor(t) {
    const deep='#0f1b34', bright='#f7cf88', steel='#355366'
    rect(0,0,700,700,grad(0,0,0,367,'#182348','#817398','#ffad81','#ffedb5'))
    circle(395,244,75,'#fff2bb'); halo(395,244,165,'rgba(255,214,136,.45)')
    for(let i=0;i<38;i++) {
      const x=rand()*900-160,y=75+rand()*230
      shape([x,y,x+57,y-6,x+rand()*180+67,y+3,x-45,y+1],'rgba(255,237,194,.29)')
    }
    skyline(367,97,'#a47881','#f8c69e')
    shape([0,343,90,332,139,345,274,345,315,367,0,367],deep)
    // 悬臂吊车
    for (const [x,y,s] of [[100,160,1],[205,220,.66]]) {
      c.save(); c.translate(x,y); c.scale(s,s)
      line([-25,207,0,-27,27,208],deep,13)
      line([0,107,8,2,174,-71,184,-65,8,18,-52,48],deep,8)
      line([-52,45,0,-35,173,-69],deep,3)
      line([162,-53,162,66,177,66,177,-63],deep,2)
      rect(160,63,18,10,deep)
      circle(169,82,6,null,deep,4,-1.57,3.9)
      rect(-42,-7,86,33,deep); rect(-43,-6,84,3,bright)
      for(let j=0;j<5;j++) line([j*29+14,-6-j*11,j*29+26,6-j*11],deep,4)
      c.restore()
    }
    // 灯塔
    shape([460,376,515,337,602,341,700,292,700,381],deep)
    shape([533,349,546,221,582,221,598,350],bright)
    shape([558,350,557,221,582,221,598,349],steel)
    for(let j=0;j<2;j++) shape([541-5*j,244+52*j,585+6*j,246+52*j,589+6*j,270+52*j,538-5*j,266+52*j],'#b84642')
    rect(538,184,52,39,deep); rect(545,190,34,24,'#ffdb77')
    rect(528,216,71,8,deep); rect(530,183,67,6,deep)
    shape([529,186,563,158,597,186],deep); rect(562,130,3,36,deep)
    circle(563,132,4,orange); halo(563,200,124,'rgba(255,207,82,.76)')
    rect(0,366,700,151,grad(0,366,0,499,'#49668a','#182b49'))
    for(let i=0;i<152;i++) {
      const x=rand()*721+Math.sin(t+i)*9-26,y=rand()*137
      rect(x,366+y,rand()*65+7,rand()*2+.5,Math.abs(x-370)<34+y*.64?'#ffbe82':'#7997aa')
    }
    for(let j=0;j<6;j++) {
      const x=300+rand()*212,y=104+rand()*112
      line([x-12,y-4,x-4,y-3,x,y,x+5,y-6,x+13,y-10],deep,2)
    }
    // 近景斜向木栈道
    shape([0,412,700,486,700,700,0,700],deep)
    for(let j=0;j<7;j++) {
      const y=416+j*50
      shape([0,y,700,y+77,700,y+123,0,y+44],j%2?'#38475a':'#344051')
      line([0,y,700,y+77],'#bf8762',2)
      for(let k=0;k<10;k++) {
        const x=rand()*700,yy=y+x*.11+rand()*38
        line([x,yy,x+61,yy+7],'#4b5465',2)
      }
    }
    // 提货联
    shape([0,243,161,261,233,300,234,486,156,524,0,505],deep)
    shape([0,247,153,265,152,516,0,495],'#b74935')
    shape([163,267,227,301,227,482,162,512],'#652e37')
    for(let j=0;j<7;j++) {
      rect(j*22+8,259+j*3,8,222,'#7f3432')
      rect(j*22+8,259+j*3,2,222,'#e37745')
    }
    shape([0,264,154,285,225,318,225,329,154,299,0,277],deep)
    shape([80,314,152,321,152,388,80,379],bright)
    for(let j=0;j<4;j++) line([89,344+j*8,142-j%2*14,349+j*8],deep,3)
    rect(89,323,23,9,deep)
    // 秤
    oval(340,569,156,28,deep)
    shape([253,470,444,470,459,561,409,584,212,559,221,496],deep)
    shape([247,476,429,476,449,552,403,572,217,550,237,490],steel)
    shape([227,494,405,515,403,570,219,550],'#e2b069')
    shape([237,507,391,524,391,556,237,540],deep)
    line([282,525,367,535],'#71d3b5',6)
    shape([192,448,421,446,484,474,402,509,192,486],'#13202e')
    shape([192,448,299,427,484,454,402,491,192,467],'#8ca1a1')
    shape([192,448,299,427,484,454,402,485,192,462],'#d6cac0')
    // 麻绳与清单
    for(let i=0;i<9;i++) {
      oval(611+i*3,515+i*7,95,31,'#744431')
      oval(609+i*3,515+i*7,90,28,'#d0955a')
      oval(619+i*3,516+i*7,70,21,deep)
    }
    shape([543,475,685,518,605,612,465,544],deep)
    shape([537,468,681,513,598,602,459,539],'#bd7840')
    shape([537,473,664,516,593,590,470,536],'#fff0c4')
    for(let i=0;i<6;i++) line([558-i*10,492+i*8,639-i*11,525+i*8],steel,3)
    circle(552,553,13,null,'#b72f26',4)
    shape([590,480,632,494,620,512,574,498],deep)
    rain(t,85,.02)
  }
  // 直播室。窗外的霓虹、话筒和磁带机均由路径生成。
  function studio(t) {
    const ink='#151732', brass='#e49456'
    rect(0,0,700,700,grad(0,0,0,450,'#190f31','#673066','#e16e68'))
    skyline(383,239,'#58345d','#ef906c'); skyline(398,140,'#382648','#f5a979')
    rain(t,158,.02)
    rect(0,0,700,65,ink)
    for(const x of [81,256,446,638]) {
      rect(x,0,13,400,ink); rect(x+11,0,2,400,'#f09376')
    }
    rect(0,318,700,98,ink)
    rect(0,318,700,5,brass)
    // 隔音海绵
    for(const x of [-55,653]) for(let j=0;j<9;j++) {
      rect(x,j*48,104,46,'#37243d')
      for(let i=0;i<4;i++) {
        const y=j*48+10*i
        line([x,y+7,x+104,y-2],ink,5)
      }
    }
    // 播出灯
    halo(186,178,170,'rgba(255,43,27,.55)')
    rect(84,141,216,81,ink); rect(90,147,204,69,'#e74433')
    rect(95,152,194,59,'#6b1b29')
    label('ON AIR',192,185,43,'#ffdc9f',800,'center',178)
    // 校时钟
    circle(545,209,73,ink); circle(545,209,65,'#cc7764')
    circle(545,209,60,'#fff0c8')
    for(let i=0;i<12;i++) {
      const a=i*TAU/12
      line([545+Math.sin(a)*44,209-Math.cos(a)*44,545+Math.sin(a)*56,209-Math.cos(a)*56],ink,i%3===0?4:2)
    }
    line([545,176,545,209,557,162],ink,5)
    circle(545,209,5,orange)
    // 桌面、备用磁带机
    shape([0,343,700,343,700,700,0,700],'#632e36')
    for(let i=0;i<16;i++) rect(0,346+i*24,700,4,'#432333')
    rect(444,285,225,190,ink); rect(451,292,210,170,'#95554b')
    rect(451,292,210,4,brass); rect(461,301,189,103,'#282039')
    for(const x of [509,599]) {
      circle(x,351,45,'#b96753'); circle(x,351,41,'#df9e70'); circle(x,351,17,ink)
      circle(x,351,10,brass)
    }
    rect(467,415,94,32,ink)
    for(let i=0;i<4;i++) rect(471+i*22,420,17,21,i===2?orange:brass)
    for (const x of [585,625]) { circle(x,433,17,ink); circle(x,431,11,'#524459') }
    // 笔记本
    shape([30,352,179,350,215,502,10,521],ink)
    shape([40,359,168,357,198,491,27,504],'#efc596')
    for(let i=0;i<9;i++) line([55,380+i*13,146+i*3,377+i*13],ink,i%3===0?5:2)
    for(let j=0;j<6;j++) rect(55+j*17,351,5,15,ink)
    // 调音台
    shape([285,440,475,440,700,548,700,700,134,700],ink)
    shape([290,446,475,446,700,565,700,691,157,691],'#4b394e')
    line([161,690,291,446,476,446,700,565],'#e29765',6)
    for(let j=0;j<7;j++) {
      const x=284+j*39,y=544+j*10
      line([x,y,x+j*12-37,y+93],ink,10)
      line([x,y,x+j*12-37,y+93],'#dc7755',1.5)
      const p=(j*3%7)*.13+.1
      const xx=x+p*(j*12-37),yy=y+p*93
      rect(xx-15,yy-9,30,21,ink)
      rect(xx-15,yy-13,30,15,j===4?orange:'#ecae7c')
      rect(xx-15,yy-6,30,3,ink)
    }
    for(let j=0;j<4;j++) {
      circle(413+j*38,486+j*10,14,ink)
      circle(413+j*38,482+j*10,11,'#ae6255')
      rect(411+j*38,472+j*10,3,8,white)
    }
    circle(347,490,34,ink); circle(347,487,25,'#a52a2b'); circle(347,481,24,orange)
    rect(339,473,16,16,'#ffe1ad'); halo(347,487,92,'rgba(255,43,27,.48)')
    // 悬臂麦克风
    line([0,221,170,258,285,312],ink,21)
    line([0,217,170,254,285,308],brass,3)
    line([2,247,164,285,285,332],ink,7)
    circle(169,259,18,ink); circle(169,259,8,brass)
    c.save(); c.translate(328,305); c.rotate(-.28)
    circle(0,0,80,null,ink,9,0,Math.PI)
    rect(-51,-45,102,101,ink)
    circle(0,-44,51,ink); circle(0,46,51,ink)
    const mic=grad(-43,0,42,0,'#c66b45','#f5c580','#954947','#654351')
    rect(-44,-43,88,92,mic); circle(0,-43,44,mic); circle(0,43,44,mic)
    for(let i=0;i<11;i++) {
      const y=-68+i*12
      rect(-36+(i<2?8:0),y,68-(i<2?16:0),6,ink)
    }
    rect(-6,-80,10,146,'#ffe19e'); rect(-42,17,87,17,ink)
    circle(0,64,11,ink); circle(0,64,6,orange)
    c.restore()
    // 耳机
    circle(95,625,91,null,ink,32,Math.PI,TAU)
    circle(95,625,99,null,brass,5,Math.PI,TAU)
    for(const x of [12,169]) {
      oval(x,630,32,53,ink); oval(x+3,629,21,41,'#6b3b46')
      oval(x+4,629,12,31,ink)
    }
  }
  // 案件状态。倒计时只在首次搜证后启动，失焦暂停。
  let W,H,scale,wide,head,fieldW,fieldH,px,py,pw,ph
  let stage,caseId,file,found,active,order,selected,proof,notice,elapsed
  let mode='challenge',previous='scene',resume='scene',visible=true,anchor=null,hits=[],pointer=null
  let now=0,lastAction=0,spot=-1
  const stored = host.get('closed', {})
  const solved = [0,1,2].map(i=>stored && Number.isFinite(stored[i]) && stored[i]>0 ? stored[i] : null)
  function reset(id) {
    caseId=id; file=files[id]; stage='scene'; previous='scene'; resume='scene'
    found=[]; active=-1; order=[]; selected=-1; proof=[]; notice=''
    elapsed=0; anchor=null; spot=-1
  }
  reset(0)
  function resize(w,h) {
    wide=w/h>1.08
    scale=wide ? Math.min(w/(w<820 ? 812:1030),h/(h<500?465:680)) : Math.min(w/390,h/598)
    W=w/scale; H=h/scale
    head=clamp(H*.09,53,76)
    pointer=null
  }
  function advance(t) {
    if(anchor===null || !visible) return
    elapsed+=Math.max(0,t-anchor)
    anchor=Math.max(t,anchor)
    if(mode==='challenge' && elapsed>=60000) {
      elapsed=60000; anchor=null
      resume=stage==='cases'?previous:stage
      stage='timeout'; pointer=null
    }
  }
  function visibility(activeNow) {
    const t=host.now()
    if(visible) advance(t)
    visible=activeNow
    if(anchor!==null) anchor=t
    pointer=null
  }
  function handle(id,t) {
    const before=stage
    advance(t)
    if(before!==stage) return
    lastAction=t; notice=''; spot=-1
    const [key,index] = id.split('-')
    const i=Number(index)
    switch(key) {
      case 'cases':
        if(stage==='cases') stage=previous
        else { previous=stage; stage='cases' }
        break
      case 'case':
        if(i===caseId && previous!=='closed' && previous!=='timeout') stage=previous
        else reset(i)
        break
      case 'mode':
        if(mode==='free' && found.length && stage!=='cases') {
          previous=stage; stage='cases'; notice='重开挑战将清空本案进度。'
          break
        }
        if(mode==='free' && found.length && stage==='cases') {
          notice='重开挑战将清空本案进度，请点下方「重开挑战」。'
          break
        }
        // 单击自由模式不丢失进度。由自由模式转回限时须明确选择重开。
      case 'switchmode':
        if(mode==='challenge') {
          mode='free'
          if(stage==='cases') stage=previous
          if(stage==='timeout') { stage=resume; anchor=t }
        } else {
          mode='challenge'; reset(caseId)
        }
        break
      case 'restart': reset(caseId); break
      case 'next': reset((caseId+1)%3); break
      case 'locate': spot=i; break
      case 'clue':
        if(!found.includes(i)) {
          if(!found.length) anchor=t
          found.push(i)
        }
        active=i
        break
      case 'timeline': stage='timeline'; break
      case 'scene': stage='scene'; break
      case 'sort':
        if(order.includes(i)) order=order.slice(0,order.indexOf(i))
        else order.push(i)
        if(order.length===4 && order.some((v,k)=>file.order[k]!==v)) {
          notice=caseId===2?'台钟快四分钟，按标准时间重排。':'顺序有误，再比对四个时间。'
          order=[]
        }
        break
      case 'clear': order=[]; break
      case 'link': if(order.length===4) stage='link'; break
      case 'person': selected=selected===i?-1:i; break
      case 'proof':
        if(proof.includes(i)) proof=proof.filter(n=>n!==i)
        else if(proof.length<file.proof.length) proof.push(i)
        else notice='先点已选证物，撤掉一条连线。'
        break
      case 'submit':
        if(selected<0) notice='先选一句有矛盾的证词。'
        else if(proof.length!==file.proof.length) notice='还需选择 '+(file.proof.length-proof.length)+' 件证物。'
        else if(selected!==file.answer || proof.some(n=>!file.proof.includes(n))) notice=file.hint
        else {
          stage='closed'; anchor=null
          const rank=mode==='challenge' ? Math.max(1,Math.ceil(elapsed)) : 60001
          if(!solved[caseId] || solved[caseId]>rank) {
            solved[caseId]=rank
            host.set('closed',solved)
          }
        }
        break
    }
  }
  function hit(id,x,y,w,h) {
    hits.push({id,x:(x+w*.5)*scale,y:(y+h*.5)*scale,w:w*scale,h:h*scale})
  }
  function target(x,y) {
    for(let j=hits.length-1; j>=0;j--) {
      const h=hits[j]
      if(Math.abs(h.x-x)<=h.w/2 && Math.abs(h.y-y)<=h.h/2) return h.id
    }
    return ''
  }
  function down(x,y,id) {
    if(pointer===null) pointer={id,key:target(x,y),x,y}
  }
  function move(x,y,id) {
    if(pointer && id===pointer.id && Math.hypot(pointer.x-x,pointer.y-y)>20) pointer=null
  }
  function up(x,y,id,t) {
    if(!pointer || pointer.id!==id) return
    const key=pointer.key
    pointer=null
    if(key && key===target(x,y)) {
      handle(key,t)
      hits=[]
      host.invalidate()
    }
  }
  function cancel() { pointer=null }
  function arrow(x,y,dir,col,w=7) {
    line([x-w*dir,y-w,x,y,x-w*dir,y+w],col,2)
  }
  function tick(x,y,r,col) { line([x-r,y,x-r*.26,y+r*.68,x+r,y-r*.63],col,2.3) }
  function icon(name,x,y,size,col) {
    c.save(); c.translate(x,y); c.scale(size/24,size/24)
    if(name==='clock') {
      circle(0,0,9.5,null,col,1.7)
      line([0,-6,0,0,4,3],col,1.8)
    } else if(name==='camera') {
      line([-10,-6,-5,-6,-3,-9,3,-9,5,-6,10,-6,10,8,-10,8,-10,-6],col,1.8)
      circle(0,1,4,null,col,1.6)
    } else if(name==='gem') {
      line([-10,-4,-6,-9,6,-9,10,-4,0,9,-10,-4,10,-4],col,1.7)
      line([-5,-8,-3,-4,0,8,3,-4,5,-8],col,1.2)
    } else if(name==='door') {
      line([-10,-8,10,-8,10,8,-10,8,-10,-8],col,1.7)
      rect(-10,-4,20,3,col); rect(-7,3,6,1.5,col)
    } else if(name==='search') {
      circle(-2,-2,7,null,col,2.3)
      line([3,3,10,10],col,2.4)
    } else if(name==='book' || name==='note') {
      line([-8,-10,8,-10,8,10,-8,10,-8,-10],col,1.7)
      for(let i=0;i<3;i++) rect(-4,-6+i*4,8,1.3,col)
    } else if (name==='folder') {
      line([-10,-7,-3,-7,0,-4,10,-4,10,8,-10,8,-10,-7],col,1.8)
      rect(-9,-1,18,1.5,col)
    } else if(name==='scale') {
      line([-10,9,-7,-4,7,-4,10,9,-10,9],col,1.8)
      rect(-10,-9,20,2,col); rect(-4,1,8,3,col)
    } else if(name==='light') {
      line([-4,10,-2,-5,2,-5,4,10,-4,10,-2,-5,0,-9,2,-5],col,1.7)
      line([-6,-3,-10,0,-10,-6,-6,-3],col,1.3); line([6,-3,10,0,10,-6,6,-3],col,1.3)
    } else if(name==='power') {
      circle(0,0,10,null,col,1.6); rect(-4,-4,8,8,col)
    } else if(name==='tape') {
      line([-10,-8,10,-8,10,8,-10,8,-10,-8],col,1.8)
      for(const n of [-5,5]) circle(n,-1,2,null,col,1.6)
    } else if(name==='free') {
      for(const n of [-1,1]) circle(n*5,0,5,null,col,2)
    }
    c.restore()
  }
  function primary(id,text,x,y,w,h,enabled=true) {
    rect(x,y,w,h,enabled ? (pointer && pointer.key===id?'#a7190f':red) : '#1b1c1f')
    label(text,x+w/2,y+h/2,16,enabled ? white:grey,700,'center',w-36)
    if(enabled) arrow(x+w-18,y+h/2,1,white,5)
    hit(id,x,y,w,h)
  }
  function header() {
    const x=wide?32:19, y=head*.5
    rect(0,0,W,head,black)
    c.save(); c.translate(x,y); c.transform(1,0,-.085,1,0,0)
    label('60',0,-1,33,red,900)
    label('秒档案',45,0,21,white,800)
    c.restore()
    const remaining=Math.ceil((60000-elapsed)/1000)
    const free=mode==='free'
    const tone=free || remaining>10 ? white : '#ff5145'
    const modeX=W-x-(host.feed?10:96)
    icon(free?'free':'clock',modeX-68,y,18,tone)
    const caption=free ? '自由调查' : pad(remaining)+'s 挑战'
    label(caption,modeX-53,y,14,tone,700)
    if(!host.feed) {
      line([modeX+10,y-2,modeX+14,y+2,modeX+18,y-2],tone,1.5)
      hit('mode',modeX-83,y-21,106,42)
      rect(W-x-70,y-9,1,18,thin)
      icon('folder',W-x-46,y,22,white)
      label(stage==='cases'?'收起':'案卷',W-x,y,14,white,600,'right')
      hit('cases',W-x-64,y-21,75,42)
    }
    if(!free && found.length) rect(0,head-2,W*Math.max(0,1-elapsed/60000),2,red)
  }
  function paragraph(text,x,y,w,size,color,lineH,weight=500) {
    let row=''
    c.font=weight+' '+size+'px '+font
    // 时间段、数字和计量单位保持完整，句末标点跟随前一个词。
    const words=text.match(/\s*(?:\d{1,2}:\d{2}(?:\s*至\s*\d{1,2}:\d{2})?|\d+(?:\.\d+)?(?:\s*公斤)?|\S)[。，、；：！？,.;:!?）】」”]*/g)
    for(const word of words || []) {
      if(row && c.measureText(row+word).width>w) {
        label(row,x,y,size,color,weight)
        row=''; y+=lineH
      }
      row+=row ? word : word.trimStart()
    }
    label(row,x,y,size,color,weight)
    return y
  }
  // 只缓存当前案件的静态原画。小站与浏览器均用源矩形取景。
  let plate=null, plateCase=-1
  function paintField(sx,sy,ox,oy,expanded) {
    const side=clamp(Math.round(Math.max(fieldW,sx,sy)*scale*host.dpr/64)*64,704,1408)
    if(!plate || plate.width!==side) {
      plate=host.canvas(side,side)
      plateCase=-1
    }
    if(plateCase!==caseId) {
      const screen=c
      c=plate.getContext('2d')
      c.save()
      try {
        c.scale(side/700,side/700)
        c.lineJoin='round'; c.lineCap='round'
        seed=7133
        ;[museum,harbor,studio][caseId](0)
        plateCase=caseId
      } finally {
        c.restore()
        c=screen
      }
    }
    const srcW=side*fieldW/sx, srcH=side*fieldH/sy
    c.drawImage(plate,(side-srcW)/2,(side-srcH)/2,srcW,srcH,0,head,fieldW,fieldH)
    if(!expanded) return
    c.save(); c.translate(ox,oy); c.scale(sx/700,sy/700)
    const time=now/1000
    if(caseId===0) {
      // 展柜外侧两片窗上的雨丝
      seed=829
      for(let i=0;i<54;i++) {
        const y=127+(rand()*213+time*(165+rand()*82))%213
        const x=74+rand()*117
        const length=rand()*16+10
        if(y<224 && x<174) continue
        line([x,y,x-4,y+length],'rgba(214,245,242,.23)',1.4)
      }
      circle(124,209,3.7,Math.sin(time*3)>0?'#ff532f':'#932916')
    } else if(caseId===1) {
      const beam=209+Math.sin(time*1.05)*82
      shape([560,194,64,beam-83,64,beam+67,560,213],grad(562,208,64,212,'rgba(255,243,181,.8)','rgba(255,242,194,0)'))
      for(let i=0;i<17;i++) {
        const x=274+i*12+Math.sin(time*2+i)*17
        rect(x,369+i*3,9+5*Math.cos(i+time),1.5,'#ffd898')
      }
    } else {
      for(const x of [509,599]) for(let i=0;i<5;i++) {
        const a=i*TAU/5+time*.8
        circle(x+Math.cos(a)*28,351+Math.sin(a)*28,9,'#392135')
      }
    }
    c.restore()
  }
  function field() {
    c.save()
    const mid=head+fieldH*.5
    const expanded=wide || stage==='scene' || host.feed
    const sx=expanded ? clamp(fieldH,fieldW,fieldW*1.21) : fieldW
    const sy=expanded ? clamp(fieldW,fieldH,fieldH*1.12) : fieldW
    const ox=(fieldW-sx)/2, oy=mid-sy/2
    paintField(sx,sy,ox,oy,expanded)
    const shade=expanded ? Math.min(fieldH*.36,156) : 0
    if(expanded) {
      rect(0,head,fieldW,shade,grad(0,head,0,head+shade,'rgba(0,0,0,.91)','rgba(0,0,0,0)'))
      rect(0,head+fieldH-shade*.54,fieldW,shade*.54,grad(0,head+fieldH-shade*.54,0,head+fieldH,'rgba(0,0,0,0)',black))
    } else rect(0,head,fieldW,fieldH,'rgba(0,0,0,.76)')
    const x=wide?32:21, y=expanded?head+clamp(shade*.27,21,33):mid-24
    rect(x,y-5,3,10,red)
    label('CASE  '+pad(caseId+1)+'   /   '+file.place,x+10,y,12,white,700)
    label(file.title,x,y+(expanded?34:24),expanded?31:23,white,800)
    if(stage!=='scene' && !host.feed) {
      const yy=y+(expanded?67:49)
      if(wide) rect(x-7,yy-13,Math.min(fieldW-2*x+12,355),26,'rgba(0,0,0,.7)')
      label(file.rule,x,yy,14,white,600,'left',fieldW-2*x)
    }
    if(stage==='scene' || (host.feed && stage!=='timeout')) {
      file.clues.forEach(([cx,cy],i)=>{
        const x=ox+cx*sx/700,y=oy+cy*sy/700
        const r=clamp(fieldW*.035,13,19)
        const p=(now/1900+i*.27)%1
        if(found.includes(i)) {
          circle(x,y,r-1,active===i?red:black,white,1.5)
          tick(x,y,6,white)
          if(active===i && now-lastAction<500) circle(x,y,r+(now-lastAction)/21,null,'rgba(255,255,255,'+(1-(now-lastAction)/500)+')',2)
        } else {
          const focus=spot===i && now-lastAction<1700
          if(focus) circle(x,y,r+6+3*Math.sin(now/95),null,red,4)
          circle(x,y,r+12*p,null,'rgba(255,255,255,'+(.95-p*.95)+')',2)
          circle(x,y,r,focus?red:'rgba(0,0,0,.63)',white,1.7)
          icon('search',x,y,r*1.26,white)
        }
        const d=clamp(fieldW*.16,57,91)
        hit('clue-'+i,x-d/2,y-d/2,d,d)
      })
    }
    c.restore()
  }
  // 所有触点均在同一坐标系中创建，缩放后再交由宿主命中。
  function scene() {
    const tall=ph>=316, full=found.length===4, y=py+24,x=px
    const intro=active<0
    label(file.question,x,y,wide?23:21,white,700,'left',pw-65)
    label(found.length+' / 4',x+pw,y,16,grey,700,'right')
    if(tall || intro) label(file.rule,x,y+34,15,grey,500,'left',pw)
    const bottom=py+ph-6
    const clueY=py+ph*(tall?.61:.57)
    if(tall && intro) {
      for(let i=0;i<3;i++) {
        const xx=x+pw*i/3,yy=py+ph*.355
        portrait(i,xx,yy-18,36)
        label(file.people[i][0],xx+43,yy,15,white,600)
      }
    }
    if(!intro) {
      const clue=file.clues[active],yy=y+(tall?ph*.20:35)
      label(clue[3]+'   '+clue[2],x,yy,16,white,700)
      label(clue[4],x,yy+(tall?29:23),15,grey,500,'left',pw)
    }
    for(let i=0;i<4;i++) {
      const xx=x+pw*(i+.5)/4,got=found.includes(i)
      icon(file.clues[i][5],xx,clueY,tall?32:24,got?white:grey)
      label(got?file.clues[i][2]:'线索 '+pad(i+1),xx,clueY+(tall?31:22),13,got?white:grey,got?700:500,'center')
      if(active===i) rect(xx-22,clueY+(tall?46:33),44,2,red)
      if(!host.feed || stage!=='timeout') hit((got?'clue-':'locate-')+i,xx-pw/8,clueY-17,pw/4,tall?64:52)
    }
    if(host.feed && (full||stage==='timeout')) {
      label(stage==='timeout'?'时间到，进入调查可继续自由查案。':'证物已收齐，点击「进入调查」继续推理。',x,bottom-20,15,white,600,'left',pw)
    }
    else if(full) primary('timeline','重建时间线',x,bottom-44,pw,44)
    else {
      const hint=intro?(mode==='free'?'点击现场的放大镜，查找四件证物':'点击放大镜搜证，首次取证开始计时'):'继续搜证，还差 '+(4-found.length)+' 件'
      icon('search',x+10,bottom-20,19,white)
      label(hint,x+29,bottom-20,14,white,500,'left',pw-30)
    }
  }
  function subhead(title,caption,id,button) {
    label(title,px,py+20,22,white,700)
    label(button,px+pw,py+21,14,grey,600,'right')
    hit(id,px+pw-85,py,90,40)
    label(notice||caption,px,py+51,15,notice?'#ff837c':grey,500,'left',pw)
  }
  function timeline() {
    const done=order.length===4
    subhead('重建时间线',caseId===2?'跨过零点，按标准时间从早到晚点选。':'按先后点选记录，点已选记录可撤回。','scene','返回现场')
    const rhythm=(ph-136)/4
    const indices=[[1,3,0,2],[0,3,2,1],[3,0,2,1]][caseId]
    indices.forEach((i,k)=>{
      const clue=file.clues[i],rowY=py+70+k*rhythm
      const n=order.indexOf(i),y=rowY+rhythm*.48
      rect(px,rowY,pw,1,thin)
      if(n>-1) {
        circle(px+15,y,13,white)
        label(n+1,px+15,y,16,black,800,'center')
      } else circle(px+15,y,12,null,'#757b83',1.6)
      label(done && caseId===2 && i===0 ? '23:58':clue[3],px+43,y-12,17,white,700)
      label(clue[2],px+111,y-12,14,grey,500)
      const note=(done && caseId===2 && i===0)?'已换算为标准时间，有人手动中断直播。':clue[4]
      label(note,px+43,y+12,15,n>-1?white:grey,500,'left',pw-43)
      hit('sort-'+i,px,rowY,pw,rhythm)
    })
    const yy=py+ph-53
    label('重排',px+18,yy+22,15,grey,600,'center')
    hit('clear',px-7,yy,56,44)
    if(done) primary('link','核对证词',px+68,yy,pw-68,45)
    else label('已排序  '+order.length+' / 4',px+pw,yy+22,15,white,600,'right')
  }
  // 证件照。不同人使用不同发型和面部轮廓。
  function portrait(i,x,y,size) {
    const who=(caseId*3+i),hair='#16181e',light='#ebe9e5'
    c.save(); c.translate(x,y); c.scale(size/40,size/40)
    rect(0,0,40,40,'#767e87')
    const long=[1,3,4,7].includes(who)
    if(long) rect(8,12,24,22,hair)
    shape([2,40,4,34,16,29,25,29,37,34,39,40],hair)
    shape([14,25,26,25,26,30,21,38,14,31],'#a7a6a6')
    shape([10,12,14,7,25,7,30,15,27,24,21,30,16,27,12,21],light)
    shape([21,11,30,14,27,24,21,30,17,26,23,25,25,16],'#bbb9b8')
    if(long) shape([8,27,7,11,13,4,25,3,32,10,31,27,25,13,22,10,13,18],hair)
    else if(who===2 || who===8) shape([11,20,7,13,10,5,26,3,32,9,29,20,25,12,13,14],hair)
    else shape([10,20,9,13,5,8,15,6,21,2,29,5,31,12,29,20,25,11,12,12],hair)
    if(who===4) circle(30,7,6,hair)
    line([14,18,18,18],hair,1.5); line([23,18,26,17],hair,1.5)
    line([19,24,23,24],hair,1)
    if(who%3===0) {
      circle(16,19,3,null,hair,1); circle(24,19,3,null,hair,1)
      line([19,19,21,19],hair,1)
    }
    c.restore()
  }
  function link() {
    const need=file.proof.length
    subhead('找出矛盾','点选一句谎言，再连接 '+need+' 件证物。','timeline','查时间线')
    const top=py+70, rhythm=(ph-132)/7
    const rx=px+pw-19
    for(let i=0;i<3;i++) {
      const y=top+rhythm*(i+.5)
      const size=Math.min(42,rhythm*.8)
      portrait(i,px,y-size/2,size)
      label(file.people[i][0],px+size+7,y,15,white,700)
      label(file.people[i][1],px+size+46,y,15,selected===i?white:grey,500,'left',pw-size-85)
      circle(rx,y,7,selected===i?red:black,selected===i?'#ef4236':'#717983',1.8)
      if(selected===i) circle(rx,y,2,white)
      hit('person-'+i,px,top+rhythm*i,pw,rhythm)
    }
    for(let k=0;k<4;k++) {
      const i=file.order[k],y=top+rhythm*(k+3.5),clue=file.clues[i],has=proof.includes(i)
      rect(px,y-rhythm*.5,pw-36,1,thin)
      const timeMatters=caseId===0 && i===2 || caseId===2 && (i===0 || i===3)
      label(clue[2],px,y,14,white,700)
      const fact=timeMatters ? clue[3]+'  '+clue[4] : clue[4]
      label(fact,px+64,y,14,has?white:grey,500,'left',pw-103)
      if(has && selected!==-1) {
        const dy=top+rhythm*(selected+.5)
        line([rx+5,dy,rx+16,dy+10,rx+16,y-10,rx+5,y],red,2.5)
      }
      circle(rx,y,7,has?red:black,has?'#ef4236':'#717983',1.8)
      if(has) tick(rx,y,4,white)
      hit('proof-'+i,px,y-rhythm*.5,pw,rhythm)
    }
    const ready=selected!==-1 && proof.length===need
    primary('submit',ready?'提交推理':'提交推理   '+proof.length+' / '+need,px,py+ph-53,pw,46,ready)
  }
  function archive() {
    const y=py+22
    label('选择案卷',px,y,23,white,700)
    label('已结案  '+solved.filter(Boolean).length+' / 3',px+pw,y,14,grey,500,'right')
    const rhythm=(ph-136)/3
    files.forEach((f,i)=>{
      const yy=y+35+rhythm*i
      rect(px,yy,pw,1,thin)
      label(pad(i+1),px,yy+rhythm*.5,19,caseId===i?red:grey,700)
      label(f.title,px+41,yy+rhythm*.5-13,20,white,700)
      label(f.question,px+41,yy+rhythm*.5+15,14,grey,500,'left',pw-78)
      const state=solved[i] ? solved[i]===60001 ? '已结案':'最佳 '+(solved[i]/1000).toFixed(1)+'s' : caseId===i?'当前':''
      label(state,px+pw-22,yy+rhythm*.5-12,14,grey,500,'right')
      arrow(px+pw-3,yy+rhythm*.5,1,white)
      hit('case-'+i,px,yy,pw,rhythm)
    })
    const bottom=py+ph-40
    if(notice) label(notice,px,bottom-30,13,grey,500,'left',pw)
    label('重查本案',px,bottom,15,white,700)
    hit('restart',px-5,bottom-23,85,46)
    label(mode==='free'?'重开挑战 · 60 秒':'切换自由调查',px+pw,bottom,15,white,700,'right')
    hit('switchmode',px+pw-161,bottom-23,168,46)
  }
  function end() {
    const timeout=stage==='timeout',x=px, y=py+36
    label(timeout?'时间到':'结案报告',x,y,26,white,800)
    label(mode==='free'?'自由调查':(elapsed/1000).toFixed(1)+' 秒',x+pw,y,17,grey,600,'right')
    rect(x,y+29,pw,1,thin)
    if(timeout) {
      label('已找到 '+found.length+' 件证物',x,y+74,19,white,700)
      paragraph('调查进度已保留。切到自由调查，接着查完这宗案子。',x,y+115,pw,16,grey,28)
    } else {
      portrait(file.answer,x,y+54,55)
      label(file.people[file.answer][0],x+73,y+71,21,white,800)
      label(file.people[file.answer][1],x+73,y+98,15,grey,500,'left',pw-75)
      const endY=paragraph(file.explain,x,y+151,pw,16,white,27)
      if(py+ph-endY>142) {
        const sy=(py+ph+endY-72)/2
        label('关键证物',x,sy-24,14,grey,600)
        file.proof.forEach((i,k)=>{
          const xx=x+k*pw/file.proof.length
          icon(file.clues[i][5],xx+12,sy+11,21,white)
          label(file.clues[i][2],xx+30,sy+11,14,white,600)
        })
      }
    }
    const bottom=py+ph-56
    label(timeout?'重新挑战':'再查一次',px,bottom+24,15,white,700)
    hit('restart',px-6,bottom,88,48)
    primary(timeout?'mode':'next',timeout?'继续自由调查':caseId===2?'重回首案':'下一案',px+92,bottom,pw-92,48)
  }
  function draw(t) {
    now=t; advance(t); hits=[]
    c.scale(scale,scale)
    c.lineJoin='round'; c.lineCap='round'
    rect(0,0,W,H,black)
    const main=stage==='scene'||host.feed
    if(wide) {
      const panel=clamp(W*.44,390,542)
      fieldW=W-panel; fieldH=H-head
      pw=panel-54; px=fieldW+27
      ph=Math.min(H-head-8,main?421:617)
      py=head+(H-head-ph)/2
    } else {
      ph=main?clamp(H*.31,222,295):Math.min(H-head-85,637)
      fieldW=W; fieldH=H-head-ph-8
      pw=Math.min(W-42,496); px=(W-pw)/2; py=head+fieldH
    }
    field()
    if(main) scene()
    else if(stage==='timeline') timeline()
    else if(stage==='link') link()
    else if(stage==='cases') archive()
    else if(stage==='timeout'||stage==='closed') end()
    header()
  }
  function debug() {
    return {stage,caseId,mode,found,order,selected,proof,seconds:mode==='free'?null:(60000-elapsed)/1000,hits,notice}
  }
  return {resize,draw,down,move,up,cancel,visibility,debug}
}


// Shared simulation instance. Layout and pointer coordinates use the exact same transform.
function createSurface(target, edition, adapter) {
  const ctx=target.getContext('2d');
  const pointers=new Map();
  let width=1, height=1, density=1, bounds=null, mode=null, raf=null;
  let paused=true, last=null, ready=false, dirty=false, idle=true;
  let lastBuzz=-500;
  const now=()=>performance.now();
  const host={
    ctx, platform:adapter.platform, dpr:1, feed:adapter.platform==='mobile',
    get font(){return adapter.font||'sans-serif'},
    now, invalidate, detail:()=>adapter.open(),
    canvas(w=1,h=1) {
      const layer=adapter.canvas();
      layer.width=Math.max(1,Math.round(w));layer.height=Math.max(1,Math.round(h));
      return layer;
    },
    get(key,fallback=null) {
      try {
        const raw=adapter.read(edition.id+'.'+key);
        return raw ? JSON.parse(raw) : fallback;
      } catch(e){console.warn('未能恢复本机记录',String(e));return fallback;}
    },
    set(key,value) {
      try {adapter.write(edition.id+'.'+key,JSON.stringify(value));return true;}
      catch(e){console.warn('未能写入本机记录',String(e));return false;}
    },
    saveImage(){return false;},
    share(text){return adapter.share(text);},
    vibrate(){const t=now();if(t-lastBuzz>75){lastBuzz=t;adapter.vibrate();}}
  };
  const app=createApp(host);
  function cancelAll(){
    for (const [id,p] of pointers) app.cancel?.(p.x,p.y,id,now());
    pointers.clear();
    if(mode)mode.cancel();
  }
  function layout(w,h,dpr,rectangle,view) {
    if (!view||!rectangle||w<=0||h<=0)return;
    cancelAll();
    mode=view;host.feed=mode.feed;
    width=w;height=h;
    density=Math.min(dpr||1,2.5,Math.sqrt(6400000/(w*h)));
    const bw=Math.round(w*density),bh=Math.round(h*density);
    if(target.width!==bw)target.width=bw;
    if(target.height!==bh)target.height=bh;
    const box=mode.place(rectangle,edition);
    const a=box.right-box.left,b=box.bottom-box.top;
    if(a<=0||b<=0){bounds=null;return;}
    const scale=Math.min(1,a/(a>b?556:308),b/(a>b?298:480));
    bounds={x:box.left,y:box.top,w:a,h:b,scale};
    host.bleed={left:Math.max(0,box.left/scale),top:Math.max(0,box.top/scale),
      right:Math.max(0,(w-box.right)/scale),bottom:Math.max(0,(h-box.bottom)/scale)};
    host.dpr=density*scale;
    app.resize(a/scale,b/scale,host.dpr);
    last=null;invalidate();
  }
  function visible(on) {
    if(paused===!on)return;
    paused=!on;
    if(paused) {
      cancelAll();
      if(raf!==null)cancelAnimationFrame(raf);
      raf=null;last=null;
    }
    app.visibility?.(on);
    if(on)invalidate();
  }
  function invalidate() {
    dirty=true;
    if(!paused&&bounds&&raf===null)raf=requestAnimationFrame(draw);
  }
  function draw(){
    raf=null;
    if(paused||!mode||!bounds)return;
    const t=now(),dt=last===null||idle?0:Math.min(.1,Math.max(0,(t-last)/1000));
    last=t;dirty=false;
    const {x,y,w,h,scale}=bounds;
    ctx.setTransform(density,0,0,density,0,0);
    ctx.globalAlpha=1;
    ctx.fillStyle=edition.bg;
    ctx.fillRect(0,0,width+1,height+1);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const more=app.draw(t,dt)!==false;
    ctx.restore();
    mode.overlay(ctx,host.font);
    if(!ready){ ready=true;adapter.ready(); }
    idle=!more;
    if(more||dirty)invalidate();
  }
  function pointer(kind,x,y,id,stamp) {
    if(!bounds||paused||!mode)return;
    const t=Number.isFinite(stamp)&&stamp>0?stamp:now();
    const p={x:(x-bounds.x)/bounds.scale,y:(y-bounds.y)/bounds.scale};
    if(kind==='down'){
      if(x<bounds.x||x>bounds.x+bounds.w||y<bounds.y||y>bounds.y+bounds.h)return;
      pointers.set(id,p);
    }else if(!pointers.has(id)){
      if(!(kind==='move'&&host.platform==='pc'))return;
    }else if(kind==='move')pointers.set(id,p);
    else pointers.delete(id);
    app[kind]?.(p.x,p.y,id,t);
    invalidate();
  }
  function wheel(x,y,amount){
    if(paused||!bounds)return;
    app.wheel?.((x-bounds.x)/bounds.scale,(y-bounds.y)/bounds.scale,amount,now());
    invalidate();
  }
  function key(name){
    if(paused)return;
    app.key?.(name,now());invalidate();
  }
  return {layout,pointer,wheel,key,visible,cancelAll,invalidate,now};
}

// The detail scene continues play without recreating the simulation.
function createDetail(player){
  return {
    feed:false, place:rect=>rect, overlay(){}, cancel(){},
    input(kind,x,y,id,t){player.pointer(kind,x,y,id,t);}
  };
}

// Desktop OffscreenCanvas entry point. The host injects dy and owns immersion.
const firstFrame=dy.deferFeedReady();
const screenCanvas=dy.createCanvas();
const getView=()=>typeof dy.getWindowInfo==='function'?dy.getWindowInfo():dy.getSystemInfoSync();
const system=getView();
let width=system.windowWidth||1280,height=system.windowHeight||720;
let density=system.pixelRatio||1,shown=true,passive=false,pressed=false;
let snap=dy.getSafeArea?.()||dy.getHostSafeArea?.()||null;
const desktop={
  platform:'pc',font:'sans-serif',ready:firstFrame,
  canvas(){return dy.createCanvas();},
  read(key){return dy.getStorageSync(key);},
  write(key,data){dy.setStorageSync(key,data);},
  open(){},vibrate(){},
  async share(text){
    if(!dy.setClipboardData)return false;
    try{await dy.setClipboardData({data:text});return true;}
    catch(e){console.warn('复制不可用',String(e));return false;}
  }
};
const player=createSurface(screenCanvas,edition,desktop);
const detail=createDetail(player);
function resize(){
  const v={left:0,top:0,right:width,bottom:height};
  const outer=snap?.safeArea||snap;
  const have=outer&&[outer.top,outer.left,outer.right,outer.bottom].every(Number.isFinite);
  const base=have?outer:v;
  const avoids=(snap?.avoidAreas||[]).filter(r=>r.bottom-r.top<height*.5);
  let top=base.top,left=base.left,right=base.right,bottom=base.bottom;
  // Some PC feed versions leave the player overlay out of the safe rectangle.
  // Reserve room for the host search box, action rail and playback controls.
  top=Math.max(top,Math.min(passive?96:84,height*.138));
  left=Math.max(left,Math.min(width*.057,70));
  right=Math.min(right,width-Math.min(width*.057,70));
  bottom=Math.min(bottom,height-Math.min(height*.095,86));
  for(const r of avoids) {
    if(r.top<height*.28&&r.bottom>top)top=Math.max(top,r.bottom);
    if(r.bottom>height*.8&&r.top<bottom)bottom=Math.min(bottom,r.top);
  }
  const box={left:Math.max(0,left),top:Math.max(0,top),right:Math.min(width,right),bottom:Math.min(height,bottom)};
  player.layout(width,height,density,box,detail);
}
function changeSafe(value){snap=value;resize();}
function allow(){return shown&&!passive;}
dy.onMouseDown?.(e=>{
  if(!allow()||(e.button!=null&&e.button!==0))return;
  pressed=true;player.pointer('down',e.x,e.y,1,player.now());
});
dy.onMouseMove?.(e=>{
  if(!allow())return;
  if(pressed&&e.buttons===0){pressed=false;player.cancelAll();player.invalidate();return;}
  player.pointer('move',e.x,e.y,1,player.now());
});
dy.onMouseUp?.(e=>{
  if(!pressed||(e.button!=null&&e.button!==0))return;
  pressed=false;player.pointer('up',e.x,e.y,1,player.now());
});
dy.onKeyDown?.(e=>{if(allow()&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)player.key(e.key);});
dy.onWheel?.(e=>{if(allow())player.wheel(e.x,e.y,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1));});
dy.onWindowResize?.(e=>{
  if(!(e.windowWidth>0&&e.windowHeight>0))return;
  width=e.windowWidth;height=e.windowHeight;density=getView().pixelRatio||density;
  pressed=false;resize();
});
dy.onSafeAreaChange?.(changeSafe);
dy.onHostSafeAreaChange?.(changeSafe);
dy.onLifecycleChange?.(state=>{
  shown=state.visible!==false&&state.type!=='hide';
  passive=state.scene==='feed';
  if(!allow()){pressed=false;player.cancelAll();}
  if(shown)resize();
  player.visible(shown);
});
resize();
player.visible(shown);

})();
