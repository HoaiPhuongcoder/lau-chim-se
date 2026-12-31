const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.setContent('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One"><p style="font-family:Dela Gothic One">WILD');await p.addScriptTag({path:__dirname+'/glyphs.js'});await p.addScriptTag({path:__dirname+'/helpers.js'});await p.evaluate(()=>document.fonts.load('30px "Dela Gothic One"'));await p.waitForTimeout(500);
const o=await p.evaluate(()=>{const r={};const mk=(n,fn)=>{const c=document.createElement('canvas');c.width=1000;c.height=1200;const g=c.getContext('2d');g.scale(10,10);g.translate(0,-4);fn(g);r[n]=c.toDataURL()};
const ring=(g,x,y,R,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,R,0,TAU);g.stroke()};
// "văn": vòng khắc, cánh hoa và nhuỵ, chừa ngà ở giữa như quân thật
const cut=(g,fn)=>{g.save();g.globalCompositeOperation='destination-out';g.fillStyle=g.strokeStyle='#000';fn();g.restore()};
const wen=(g,x,y,R,a,b)=>{disc(g,x,y,R,a);cut(g,()=>{g.lineWidth=R*.09;g.beginPath();g.arc(x,y,R*.8,0,TAU);g.stroke();g.beginPath();g.arc(x,y,R*.6,0,TAU);g.fill()});g.strokeStyle=a;g.lineWidth=R*.17;g.beginPath();g.moveTo(x-R*.62,y);g.lineTo(x+R*.62,y);g.moveTo(x,y-R*.62);g.lineTo(x,y+R*.62);g.stroke();disc(g,x,y,R*.21,b)};
const cap=(g,x,y,h,w)=>{const k=h/2-w/2,p=[];for(let i=0;i<=60;i++){const u=i/60*2-1;p.push([w/2*(.9-.16*Math.cos(u*Math.PI*3)),u*k])}g.beginPath();g.arc(x,y-k,w*.53,Math.PI,0);p.forEach(q=>g.lineTo(x+q[0],y+q[1]));g.arc(x,y+k,w*.53,0,Math.PI);[...p].reverse().forEach(q=>g.lineTo(x-q[0],y+q[1]));g.closePath()};
const sq=(g,x,y,h,c)=>{const w=h*.3;g.fillStyle=c;cap(g,x,y,h,w);g.fill();cut(g,()=>{g.beginPath();g.roundRect(x-w*.17,y-h/2+w*.36,w*.34,h-w*.72,w*.17);g.fill()});};
const R='#cc1c22',G='#128a45',B='#4b38c8',K='#14161f';
mk('fa',g=>glyph(g,'fa',50,64,96,G));mk('zhong',g=>glyph(g,'zhong',50,64,104,R));mk('dong',g=>glyph(g,'dong',50,64,98,K));mk('tay',g=>glyph(g,'tay',50,64,94,B));
mk('wan',g=>{glyph(g,'ba',50,28,54,K);glyph(g,'wan',50,83,64,R)});
mk('bai',g=>{g.strokeStyle=B;g.lineWidth=6.5;g.beginPath();g.roundRect(15,13,70,102,5);g.stroke();g.lineWidth=3.6;g.beginPath();g.rect(25.5,23.500,49,81);g.stroke();g.lineWidth=2.8;for(const[a,b,s]of[[25.5,23.500,0],[74.5,23.500,1],[74.5,104.500,2],[25.5,104.500,3]])for(const r of[8,14]){g.beginPath();g.arc(a,b,r,s*Math.PI/2,(s+1)*Math.PI/2);g.stroke()}});
mk('tong1',g=>{ring(g,50,64,43,4.6,G);for(let i=0;i<16;i++){const t=i*TAU/16;oval(g,50+Math.cos(t)*33,64+Math.sin(t)*33,6,3.6,t,i%2?G:R)}ring(g,50,64,22.5,3.4,B);for(let i=0;i<8;i++){const t=i*TAU/8;oval(g,50+Math.cos(t)*13,64+Math.sin(t)*13,5.4,3,t,R)}disc(g,50,64,4.4,G)});
mk('tong2',g=>{wen(g,50,35,25,G,R,10);wen(g,50,93,25,B,R,10)});
mk('tong5',g=>{for(const[x,y,a,b]of[[26,31,B,R],[74,31,G,R],[50,64,R,G],[26,97,G,R],[74,97,B,R]])wen(g,x,y,18.5,a,b)});
mk('suo3',g=>{sq(g,50,36,47,G);sq(g,28,92,47,G);sq(g,72,92,47,G)});
mk('suo5',g=>{sq(g,23,36,47,G);sq(g,77,36,47,G);sq(g,50,64,47,R);sq(g,23,92,47,G);sq(g,77,92,47,G)});
mk('scatter',g=>glyph(g,'hu',50,64,108,'#fff'));
mk('wild',g=>{g.font='30px "Dela Gothic One"';g.textAlign='center';g.fillStyle='#fff';g.fillText('WILD',50,118)});
mk('scatterbg',g=>{const q=g.createRadialGradient(50,64,4,50,64,78);[[0,'#fffbd0'],[.4,'#ffd94a'],[.75,'#ff9d1c'],[1,'#e8480c']].forEach(c=>q.addColorStop(...c));g.fillStyle=q;g.fillRect(-20,-20,140,170);for(let i=0;i<20;i++){const a=i*TAU/20+.08;g.fillStyle='rgba(255,250,190,.6)';g.beginPath();g.moveTo(50,64);g.lineTo(50+Math.cos(a-.07)*110,64+Math.sin(a-.07)*110);g.lineTo(50+Math.cos(a+.07)*110,64+Math.sin(a+.07)*110);g.fill()}g.save();g.translate(50,64);g.scale(1.08,1.08);g.lineJoin='round';g.shadowColor='#fff6a8';g.shadowBlur=50;g.strokeStyle='#ffef8a';g.lineWidth=9;g.stroke(PATHS.hu);g.restore();g.globalCompositeOperation='destination-in';g.shadowColor='#000';g.shadowBlur=90;g.shadowOffsetX=3000;g.beginPath();g.rect(-289,14,78,100);g.fill();g.shadowOffsetX=0});return r});
for(const k in o)fs.writeFileSync(__dirname+'/art/'+k+'.png',Buffer.from(o[k].split(',')[1],'base64'));await b.close();console.log(Object.keys(o).length)})()
