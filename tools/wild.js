// Wild vẽ tay kiểu minh hoạ phẳng: thỏi vàng và chữ WILD
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage();
const o=await p.evaluate(async f=>{
const F=new FontFace('B',`url(data:font/ttf;base64,${f})`);await F.load();document.fonts.add(F);
const mk=()=>{const c=document.createElement('canvas');c.width=1248;c.height=1440;const g=c.getContext('2d');g.scale(3,3);g.lineJoin=g.lineCap='round';return[c,g]};
const lin=(g,x0,y0,x1,y1,s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([a,c])=>q.addColorStop(a,c));return q};
const ingot=g=>{
  const body=new Path2D('M50 226 Q112 268 208 268 Q304 268 366 226 C362 304 330 384 268 398 Q208 408 148 398 C86 384 54 304 50 226Z');
  const hole=new Path2D('M50 226 Q112 268 208 268 Q304 268 366 226 Q300 240 208 238 Q116 240 50 226Z');
  const dome=new Path2D('M112 247 C124 196 292 196 304 247 Q256 266 208 266 Q160 266 112 247Z');
  const O='#8f4a06';
  g.fillStyle=lin(g,0,226,0,268,[[0,'#b4650a'],[1,'#e8951a']]);g.fill(hole);g.strokeStyle=O;g.lineWidth=5;g.stroke(hole);
  g.fillStyle=lin(g,0,205,0,268,[[0,'#fff7b4'],[.45,'#ffd93a'],[1,'#ee9a14']]);g.fill(dome);g.lineWidth=3.5;g.stroke(dome);
  g.fillStyle=lin(g,0,232,0,402,[[0,'#ffe44a'],[.45,'#fdc424'],[.8,'#ee9812'],[1,'#d67a0a']]);g.fill(body);
  g.save();g.clip(body);
  const soft=(d,c,bl)=>{g.save();g.filter=`blur(${bl}px)`;g.fillStyle=c;g.fill(new Path2D(d));g.restore()};
  soft('M40 220 L78 262 C92 330 122 378 160 404 L80 410Z','#c96a06bb',14);soft('M376 220 L338 262 C324 330 294 378 256 404 L336 410Z','#c05f04cc',14);
  soft('M92 270 Q150 292 250 288 Q240 312 178 322 Q138 330 120 340 Q98 306 92 270Z','#fffac0',8);
  soft('M262 288 Q300 284 324 272 Q318 290 312 304 Q286 304 262 288Z','#fff2a0bb',6);
  g.restore();
  g.strokeStyle=O;g.lineWidth=5;g.stroke(body);
  g.strokeStyle='#fffbd0';g.lineWidth=4.5;g.stroke(new Path2D('M62 240 Q118 274 208 274 Q298 274 354 240'));
};
const [c1,g1]=mk();ingot(g1);
const [c2,g]=mk();ingot(g);
const L=[['W',112,-.16,164],['I',189,-.05,150],['L',238,.05,151],['D',306,.15,164]];
const each=fn=>L.forEach(([t,x,r,y])=>{g.save();g.translate(x,y);g.rotate(r);g.scale(1.08,1);fn(t);g.restore()});
g.font='138px B';g.textAlign='center';g.textBaseline='middle';
each(t=>{g.strokeStyle='#7c3604';g.lineWidth=17;g.strokeText(t,0,0);g.strokeText(t,2,6)});
each(t=>{g.strokeStyle='#e88a10';g.lineWidth=8;g.strokeText(t,0,1)});
each(t=>{g.fillStyle=lin(g,0,-52,0,50,[[0,'#fffbc4'],[.4,'#ffe545'],[.55,'#ffd021'],[1,'#ffae12']]);g.fillText(t,0,0)});
const star=(x,y,r)=>{g.fillStyle='#fff';g.shadowColor='#fff3a0';g.shadowBlur=24;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.16:r;g.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}g.fill();g.shadowBlur=0};
star(134,300,20);star(336,238,14);
return{wild:c2.toDataURL(),ingot:c1.toDataURL()}},fs.readFileSync('font_b.ttf').toString('base64'));
for(const k in o)fs.writeFileSync(`out/${k}.png`,Buffer.from(o[k].split(',')[1],'base64'));await b.close()})()
