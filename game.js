(()=>{'use strict';
const cv=document.querySelector('#game'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height,worldW=5760,ground=464,keys={};let cam=0,time=0,hearts=JSON.parse(localStorage.getItem('rocio-hearts')||'[]'),checkpoint=80,deaths=0,ending=false,room=null,muted=false;
const player={x:80,y:ground-30,vx:0,vy:0,w:22,h:30,on:false,inv:0};
const platforms=[ [0,464,680,100],[720,464,470,100],[1240,464,610,100],[1900,464,560,100],[2520,464,520,100],[3100,464,600,100],[3760,464,560,100],[4380,464,560,100],[5000,464,760,100],
[180,390,100,16],[360,330,100,16],[580,390,90,16],[800,365,100,16],[1020,310,115,16],[1270,390,90,16],[1450,335,120,16],[1660,375,100,16],[1930,380,100,16],[2110,315,110,16],[2310,355,90,16],[2550,385,110,16],[2750,325,105,16],[2940,365,110,16],[3150,380,100,16],[3350,320,105,16],[3550,365,110,16],[3800,390,100,16],[4000,330,110,16],[4210,370,90,16],[4420,380,110,16],[4640,315,105,16],[4850,365,100,16],[5080,380,110,16],[5310,320,110,16],
// hidden upper shelves and optional routes
[1020,230,100,16],[1120,180,100,16],[1760,290,100,16],[1820,230,100,16],[2890,305,75,14],[2980,260,100,16],[3050,205,90,16],[4110,255,100,16],[4200,200,100,16],[5300,245,110,16]];
const zones=[[0,780,'the lantern path'],[780,1480,'mushroom woods'],[1480,2300,'little roofs'],[2300,3100,'the moonlit cave'],[3100,3900,'quiet pines'],[3900,4750,'the cloud steps'],[4750,5760,'the old observatory']];
// Secret rooms are entered by touching the concealed doorway at ground level; each has a safe return.
 const secrets=[
 {x:600,y:390,label:'a hollow inside the old roots',room:0,threshold:15},
 {x:1800,y:290,label:'a seam behind the roof beams',room:1,threshold:14},
 {x:4145,y:255,label:'a passage behind the cloud crystal',room:2,threshold:14}
 ];
const secretRooms=[
 {name:'the root cellar',floor:[[0,440,190],[280,440,115],[485,440,115],[790,440,170]],ledges:[[125,365,92],[240,310,88],[350,350,86],[455,292,88],[565,340,86],[665,272,96],[750,235,100]],heart:[805,204],spikes:[[190,428,90],[395,428,90],[600,428,80]],kind:'roots'},
 {name:'the upside-down rooftops',floor:[[0,440,145],[260,440,130],[505,440,130],[790,440,170]],ledges:[[105,365,90],[225,305,90],[345,350,92],[470,280,92],[590,325,92],[700,265,100],[795,225,95]],heart:[850,190],spikes:[[145,428,115],[390,428,115],[635,428,155]],kind:'roofs'},
 {name:'the blueglass grotto',floor:[[0,440,175],[290,440,120],[520,440,120],[835,440,125]],ledges:[[125,365,92],[250,305,92],[365,250,92],[485,310,92],[605,265,92],[720,220,92],[810,190,95]],heart:[865,155],spikes:[[175,428,115],[410,428,110],[640,428,195]],kind:'crystal'}
];
const pickups=[{x:450,y:292},{x:1080,y:272},{x:1570,y:297},{x:2170,y:277},{x:2810,y:287},{x:3430,y:282},{x:4050,y:287},{x:4700,y:267},{x:5380,y:197}];
const enemies=[{x:850,y:437,min:810,max:1120,v:1.1},{x:2010,y:437,min:1950,max:2420,v:1.3},{x:3280,y:437,min:3150,max:3650,v:1.2},{x:4500,y:437,min:4430,max:4900,v:1.4}];
function save(){localStorage.setItem('rocio-hearts',JSON.stringify(hearts));document.querySelector('#count').textContent=hearts.length}
function zone(){return zones.find(z=>player.x>=z[0]&&player.x<z[1])?.[2]||'the last little hill'}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-cam),Math.round(y),w,h)}
const palettes=[
 {top:'#101d30',mid:'#283e4c',far:'#415b64',ground:'#30423d',moss:'#c4ddd9',accent:'#f7d38e',leaf:'#275642'},
 {top:'#102638',mid:'#19443e',far:'#326251',ground:'#283d38',moss:'#c8e2d7',accent:'#e9a4b4',leaf:'#32664a'},
 {top:'#242036',mid:'#493044',far:'#69485a',ground:'#4c3738',moss:'#e2dcd6',accent:'#ffd28d',leaf:'#825066'},
 {top:'#142037',mid:'#30304c',far:'#4c4767',ground:'#36394e',moss:'#a9cdd7',accent:'#a9e7df',leaf:'#536179'},
 {top:'#102437',mid:'#20443e',far:'#396357',ground:'#2d413b',moss:'#c2ded5',accent:'#f1c68b',leaf:'#32624b'},
 {top:'#1b213c',mid:'#354560',far:'#576681',ground:'#3c455d',moss:'#d0e3ed',accent:'#d6dbff',leaf:'#7786a0'},
 {top:'#141c32',mid:'#302e4b',far:'#4c4765',ground:'#373a4d',moss:'#d5e5e5',accent:'#f6d899',leaf:'#54677a'}
];
function regionAt(x){return Math.max(0,zones.findIndex(z=>x>=z[0]&&x<z[1]))}
function screenX(x,depth=1){return x-cam*depth}
function px(x,y,w,h,c,depth=1){ctx.fillStyle=c;ctx.fillRect(Math.round(screenX(x,depth)),Math.round(y),w,h)}
function sky(){let zi=regionAt(player.x),p=palettes[zi],g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,p.top);g.addColorStop(.72,p.mid);g.addColorStop(1,p.far);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // fine grain in the night sky
 for(let i=0;i<130;i++){let x=(i*173+41-cam*.13)%(W+12);if(x<0)x+=W+12;let y=(i*83+17)%310,b=Math.sin(time*.025+i*1.8),col=i%11===0?'#ffeab9':'#d9d6ff';ctx.globalAlpha=.23+Math.max(0,b)*.65;ctx.fillStyle=col;let s=i%13===0?3:2;ctx.fillRect(x,y,s,s)}
 ctx.globalAlpha=1;
 // crescent moon with tiny pixel craters
 let mx=760-cam*.08,my=95;ctx.fillStyle='#ffe7b2';ctx.fillRect(mx-25,my-25,50,50);ctx.fillRect(mx-33,my-16,66,32);ctx.fillStyle=p.top;ctx.fillRect(mx-8,my-32,34,14);ctx.fillRect(mx+1,my-18,31,15);ctx.fillRect(mx+10,my-3,24,16);ctx.fillRect(mx+4,my+13,21,14);ctx.fillStyle='#e4bd96';ctx.fillRect(mx-15,my-5,5,4);ctx.fillRect(mx+1,my+9,4,4);
 // distant layered hills and wandering cloud banks
 for(let i=-1;i<8;i++){let x=i*185-(cam*.22%185);ctx.fillStyle=i%2?p.far:'#292943';ctx.beginPath();ctx.moveTo(x,ground-10);ctx.lineTo(x+90,250+(i%3)*25);ctx.lineTo(x+185,ground-10);ctx.fill()}
 for(let i=0;i<5;i++){let x=(i*260-cam*.38)%(W+260);if(x<-100)x+=W+260;ctx.fillStyle='#ffffff0b';ctx.fillRect(x,185+i%2*35,72,8);ctx.fillRect(x+12,177+i%2*35,46,8)}
 // Distant strings of warm Christmas lights, kept above the playable route.
 if(zi===0||zi===2||zi===6){
   const offset=-(cam*.32%260);
   for(let base=offset-260;base<W;base+=260){
     ctx.strokeStyle='#a9b89d55';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(base,74);ctx.quadraticCurveTo(base+130,120,base+260,74);ctx.stroke();
     for(let j=1;j<10;j++){let t=j/10,x=base+260*t,y=74+92*t*(1-t),c=['#f2c477','#e68b87','#a2d4ad'][j%3];ctx.fillStyle=c;ctx.globalAlpha=.2;ctx.fillRect(x-5,y-1,10,10);ctx.globalAlpha=.85;ctx.fillRect(x-2,y+1,4,6)}
   }ctx.globalAlpha=1;
 }
}
function snowfall(front=false){
 // Deterministic drifting flakes; sparse foreground flakes never mask collision edges.
 const count=front?23:85;
 ctx.fillStyle=front?'#edf6e8':'#d5e6f1';
 for(let i=0;i<count;i++){
   let speed=front?.52:.22,x=((i*137+time*(front?.21:.09)-cam*(front?.72:.2))%(W+20)+W+20)%(W+20)-10;
   let y=(i*79+time*speed)%(H+12)-6,s=front&&i%5===0?3:2;
   ctx.globalAlpha=front?.35:.27+(i%4)*.08;ctx.fillRect(Math.round(x),Math.round(y),s,s);
 }ctx.globalAlpha=1;
}
function tree(x,y,scale=1,kind=0,depth=1){
 const s=scale,r=(dx,dy,w,h,c)=>px(x+dx*s,y+dy*s,w*s,h*s,c,depth);
 r(19,-31,9,31,'#65483c');r(21,-28,3,25,'#95674e');
 // Staggered boughs and snow caps give each fir a stepped silhouette.
 for(let tier=0;tier<4;tier++){
   const w=60-tier*12,top=-55-tier*20,left=(46-w)/2;
   for(let row=0;row<4;row++){let inset=(3-row)*Math.max(2,Math.floor(w/10));r(left+inset,top+row*5,w-inset*2,5,row===3?'#214c3b':'#32684c')}
   r(left+5,top+9,w-10,4,'#548260');
   r(left+Math.max(2,w*.18),top+2,w*.55,4,'#d5e8df');
   r(left+w*.27,top-1,w*.38,4,'#edf4e6');
   if(tier<3){r(left+w*.3,top+15,4,4,tier%2?'#f5c879':'#c85f69');r(left+w*.67,top+13,4,4,tier%2?'#dc777f':'#f4c679')}
 }
 r(21,-125,4,5,'#f4d58b');r(19,-122,8,3,'#f6d78c');
}
function house(x,y,scale=1){
 const s=scale,r=(dx,dy,w,h,c)=>px(x+dx*s,y+dy*s,w*s,h*s,c);
 r(0,-57,74,57,'#794d42');r(4,-53,66,51,'#935e49');
 for(let i=0;i<4;i++)r(5,-46+i*12,64,2,'#754739');
 for(let i=0;i<5;i++){let inset=i*7;r(-9+inset,-64-i*5,92-inset*2,6,'#813f43');r(-9+inset,-66-i*5,92-inset*2,3,'#d6e5dc')}
 r(50,-92,12,22,'#68423c');r(48,-94,16,5,'#dbe8df');
 for(const dx of [10,47]){r(dx,-46,16,18,'#4b342d');r(dx+2,-44,12,14,'#f3bf73');r(dx+7,-44,2,14,'#a26d45');r(dx+2,-38,12,2,'#a26d45')}
 r(31,-29,14,29,'#50362f');r(33,-27,10,26,'#714936');r(39,-15,3,3,'#f5cf86');
 for(let i=0;i<7;i++){r(i*11,-60+(i%2)*2,3,3,['#e69b7b','#f6d482','#89c6a1'][i%3])}
 // A tiny evergreen wreath on the door, below the lit windows.
 r(34,-24,8,2,'#649267');r(33,-22,2,6,'#497d53');r(41,-22,2,6,'#497d53');r(35,-17,6,2,'#649267');r(36,-16,4,2,'#d56762');
}
function scenery(){// layered district silhouettes
 for(let x=0;x<worldW;x+=170){let z=regionAt(x),y=ground; if(z===0){if(x%340===0)tree(x,y,.9,0,.68);else{px(x+22,y-22,5,5,'#e9ba91',.7);px(x+31,y-32,3,3,'#b6e8d2',.7)}}else if(z===1){tree(x+25,y,1.15,1,.72)}else if(z===2){house(x+5,y,.65);house(x+92,y,.46)}else if(z===3){px(x,y-125,170,12,'#483857',.65);px(x+20,y-113,8,40,'#352d4a',.65);px(x+126,y-122,9,33,'#352d4a',.65)}else if(z===4){tree(x+30,y,1.1,0,.72)}else if(z===5){px(x,y-115,170,4,'#7b7893',.65);px(x+30,y-129,52,15,'#73728c',.65);px(x+98,y-115,58,10,'#8d88a5',.65)}else{px(x+37,y-95,88,95,'#36324f',.78);px(x+48,y-109,66,17,'#827393',.78);px(x+57,y-126,48,18,'#a890a6',.78)}}
 for(let x=80;x<worldW;x+=218){let z=regionAt(x);if(z===0||z===1||z===4){tree(x,ground,(x%3?1:.75),z===1?1:0,1)}else if(z===2){house(x,ground,.85)}else if(z===3){px(x,ground-130,8,44,'#584765');px(x+22,ground-90,15,7,'#876d9c');px(x+46,ground-145,7,58,'#564564')}else if(z===5){px(x,ground-80,62,8,'#aaa5c4');px(x+11,ground-89,42,8,'#777a99')}else{px(x+22,ground-115,34,115,'#393754');px(x+10,ground-124,58,12,'#a78eaa');px(x+26,ground-148,28,24,'#817b9b')}}
 // grass flowers, little mushrooms and warm windows
 for(let x=32;x<worldW;x+=47){let z=regionAt(x),q=Math.floor(x/47);if(z===0||z===1||z===4){px(x,ground-8,3,8,z===1?'#84ac88':'#729b88');if(q%3===0){px(x-4,ground-14,4,4,'#f4bdd2');px(x+3,ground-16,4,4,'#fff0ba');px(x-1,ground-18,4,4,'#fff0ba')}}else if(z===2&&q%2===0){px(x,ground-30,6,8,'#ffd79b')}else if(z===3&&q%4===0){px(x,ground-12,4,4,'#a9e7df')}else if(z===5&&q%3===0){px(x,ground-12,9,3,'#d4d3ed')}}
}
function drawPlatforms(){for(const p of platforms){
 let [x,y,w,h]=p,base=y>=ground,z=regionAt(x),stone=base?'#34433f':z===3?'#4b4560':'#58434a';
 px(x,y,w,h,stone);
 // Snow is drawn inside the collision surface, so its top matches the physics.
 px(x,y,w,5,'#e6f0e6');px(x,y+5,w,4,'#a7c9c4');
 for(let k=x+3;k<x+w-4;k+=16){let n=Math.floor(k/16);px(k,y+8,8+(n%3)*2,3,n%2?'#91b7b1':'#b9d7cf');
   if(!base&&n%3===0){px(k+3,y+11,3,8,'#a9c9d2');px(k+4,y+19,2,4,'#91aebc')}
 }
 for(let k=x+8;k<x+w-4;k+=25){let n=Math.floor(k/25);px(k,y+15+(n%2)*5,10,3,base?'#49544a':'#705360')}
 if(base)for(let k=x+16;k<x+w;k+=55){px(k,y+30,3,13,'#415048');px(k+3,y+39,5,3,'#25382f')}
}}
function caveAndLandmarks(){// cave mouth, plus three entrances disguised as ordinary scenery
 px(2355,ground-96,170,96,'#282138');px(2368,ground-91,144,91,'#15172a');px(2380,ground-83,120,83,'#201b31');px(2390,ground-80,105,80,'#101526');px(2402,ground-7,8,7,'#8e77b5');px(2444,ground-18,7,14,'#9ce2d6');px(2493,ground-10,6,8,'#f5c68f');px(2370,ground-99,10,8,'#a388ae');px(2509,ground-86,10,7,'#766587');
 // Root cellar: a fallen trunk and layered fern cover the actual opening.
 px(535,320,115,16,'#493b49');px(548,331,89,20,'#66505b');px(558,347,65,20,'#493b49');px(565,366,52,24,'#342d3e');px(540,302,24,23,'#426c5a');px(555,287,27,24,'#527e65');px(588,302,24,22,'#426c5a');px(611,315,22,24,'#315b50');px(570,350,6,4,'#f2c594');
 // Rooftop entrance: ordinary roof beams and a shadow under the taller gable.
 px(1645,ground-214,210,39,'#57405a');px(1634,ground-224,232,11,'#aa7488');px(1650,ground-242,198,18,'#7a536f');px(1767,ground-264,29,50,'#69506d');px(1773,ground-271,17,8,'#bd8d9f');px(1780,ground-225,54,36,'#342d42');px(1786,ground-222,16,31,'#514052');px(1807,ground-222,17,29,'#271f36');px(1680,ground-205,14,18,'#f1c187');px(1684,ground-201,5,8,'#fff0b7');
 // Cloud ledge entrance: crystal cluster sits in front of a narrow, dark fissure.
 px(4090,ground-213,106,16,'#66718c');px(4110,ground-230,14,42,'#5ca8ae');px(4120,ground-243,18,55,'#8bd8d0');px(4140,ground-253,13,65,'#cae5dc');px(4150,ground-235,18,48,'#79b5c0');px(4167,ground-217,17,35,'#557b9d');px(4133,ground-208,6,6,'#e4e0ff');px(4164,ground-224,4,4,'#fff0c1');
 // Small environmental hints only glow when she is close enough to notice.
 secrets.forEach((s,i)=>{if(Math.abs(player.x+11-s.x)<68&&Math.abs(player.y+player.h-s.y)<55){let c=['#f7c78c','#9ce2d6','#deb0ff'][i];ctx.globalAlpha=.35+Math.sin(time*.11)*.16;px(s.x-3,s.y-21,3,3,c);px(s.x+5,s.y-32,2,2,c);ctx.globalAlpha=1}})}
function drawSecretRoom(){let data=secretRooms[room],kind=data.kind,pal=kind==='roots'?['#17172a','#493449','#75845a','#a3bd81']:kind==='roofs'?['#18162d','#54334d','#a66b89','#ffd28f']:['#101b32','#244758','#58a9b7','#b3edf0'];let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,pal[0]);g.addColorStop(1,pal[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(kind==='roots'){for(let i=0;i<8;i++){let x=i*133-20;px(x,40+(i%3)*15,13,310,'#352b3d',0);px(x-26,160+(i%2)*30,66,11,'#453747',0);px(x+12,220+(i%3)*10,50,8,'#57434b',0);px(x-10,78+i%3*12,6,6,'#90ac73',0)}for(let i=0;i<15;i++){let x=(i*71)%W,y=90+(i*39)%260;px(x,y,5,5,i%2?'#c2d58b':'#eac38f',0)}}
 else if(kind==='roofs'){for(let i=0;i<7;i++){let x=i*155-45,y=120+(i%3)*35;px(x,y,100,320,'#342942',0);px(x-12,y-10,125,18,'#a26d83',0);px(x+2,y-25,95,16,'#70465f',0);px(x+20,y+45,14,18,'#f3bf82',0);px(x+57,y+45,14,18,'#f3bf82',0);px(x+42,y+100,18,28,'#211d35',0)}for(let i=0;i<8;i++){let x=(i*137+time*.35)%W;px(x,90+(i%3)*19,23,3,'#eccab0',0)}}
 else{for(let i=0;i<10;i++){let x=i*105-15,h=48+(i%4)*18;px(x,0,10,h,'#48758a',0);px(x-8,h-8,26,10,'#6ca7b2',0);px(x+10,70+(i%3)*42,7,7,'#c4f4e7',0)}for(let i=0;i<14;i++){let x=(i*73)%W,y=80+(i*47)%260;px(x,y,5,5,i%2?'#9be2df':'#d8d7ff',0)}}
 // Holiday keepsakes stay in the background, behind the obstacle course.
 festiveRoomDecor(kind);
 // platforms are a bespoke little obstacle course in each room
 for(const f of data.floor){px(f[0],f[1],f[2],22,kind==='crystal'?'#315469':kind==='roofs'?'#573b56':'#3c4b3a',0);px(f[0],f[1],f[2],5,pal[2],0);for(let x=f[0]+12;x<f[0]+f[2];x+=27)px(x,f[1]+10,10,3,pal[3],0)}
 for(const l of data.ledges){px(l[0],l[1],l[2],12,kind==='crystal'?'#4d8194':kind==='roofs'?'#865872':'#4e684a',0);px(l[0],l[1],l[2],4,pal[2],0);px(l[0]+8,l[1]+6,14,3,pal[3],0)}
 for(const h of data.spikes){for(let x=h[0];x<h[0]+h[2];x+=18){px(x,h[1]+7,14,5,'#343047',0);px(x+5,h[1],4,8,kind==='crystal'?'#75c9d1':kind==='roofs'?'#c57e9a':'#9f9a6e',0);px(x+6,h[1]+2,2,4,'#f4d2c5',0)}}
 // a glow trail marks the route; the heart waits at the final high ledge
 for(let i=0;i<5;i++){let x=130+i*145,y=390-(i%2)*28;px(x,y,3,3,pal[3],0);px(x+13,y-12,2,2,pal[3],0)}
 if(!hearts.includes([1,3,6][room]))heart(data.heart[0],data.heart[1],1.3);
 ctx.fillStyle='#f5e1d2';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText(data.name,W/2,82);ctx.fillStyle='#c4b6d0';ctx.font='9px monospace';ctx.fillText('a little obstacle course · falling returns you to the entrance',W/2,99);ctx.textAlign='start';drawPlayer()}
function festiveRoomDecor(kind){
 if(kind==='roots'){
   for(let i=0;i<6;i++){let x=75+i*156,y=120+(i%2)*30;
     px(x,y,2,28,'#8b7459',0);px(x-5,y+26,12,13,i%2?'#b75e62':'#c79c62',0);
     px(x-3,y+26,5,4,'#f0d18d',0);px(x-2,y+39,6,3,'#77543d',0);
   }
 }else if(kind==='roofs'){
   for(let i=0;i<6;i++){let x=45+i*165,y=118+(i%2)*14;
     px(x,y,110,2,'#b89972',0);
     for(let j=0;j<5;j++){px(x+j*23,y+2,4,6,['#e9bb6e','#ce6e70','#9cb99a'][j%3],0)}
   }
 }else{
   for(let i=0;i<8;i++){let x=50+i*124,y=115+(i%3)*13;
     px(x,y,2,14,'#7daab6',0);px(x-5,y+14,12,12,'#87bccc',0);
     px(x-3,y+15,5,4,'#dcf3ed',0);px(x-2,y+26,6,3,'#d6b47c',0);
   }
 }
}
function draw(){if(ending){drawStarsEnd(time);return}if(room!==null){drawSecretRoom();return}sky();snowfall();scenery();caveAndLandmarks();drawPlatforms();
 pickups.forEach((p,i)=>{if(!hearts.includes(i)&&![1,3,6].includes(i)){if([0,4,7].includes(i)){px(p.x-10,p.y-24,22,8,'#253647');px(p.x-7,p.y-16,16,5,'#263d49')}heart(p.x,p.y,1+Math.sin(time*.07+i)*.08)}});
 enemies.forEach(e=>snowCritter(e.x));
 [80,1250,2520,3800,5050].forEach(x=>{let sx=screenX(x);ctx.fillStyle='#554460';ctx.fillRect(sx,ground-56,4,56);ctx.fillStyle='#3a2f48';ctx.fillRect(sx+4,ground-53,24,16);ctx.fillStyle=x<=checkpoint?'#8fd1b0':'#775a7b';ctx.fillRect(sx+6,ground-51,19,11);ctx.fillStyle='#f8d69b';ctx.fillRect(sx+10,ground-48,4,4);if(x===checkpoint){ctx.globalAlpha=.45+Math.sin(time*.1)*.2;ctx.fillStyle='#f5d7a1';ctx.beginPath();ctx.arc(sx+15,ground-46,17,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}});
 drawPlayer();snowfall(true)}
function snowCritter(worldX){
 let x=Math.round(screenX(worldX)),y=ground-27,b=Math.round(Math.sin(time*.1+worldX)*2);
 ctx.fillStyle='#152c2b77';ctx.fillRect(x-2,ground-3,31,5);
 const r=(dx,dy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+dx,y+dy+b,w,h)};
 r(3,11,22,13,'#799da4');r(5,8,18,14,'#c6dedb');r(8,5,12,15,'#e9f0e4');
 r(5,4,18,4,'#a84647');r(8,0,12,5,'#c95e58');r(18,-2,5,4,'#f6eddb');
 r(8,12,3,3,'#334752');r(17,12,3,3,'#334752');r(12,16,6,2,'#eaa16c');
 r(5,19,19,3,'#a94e4d');r(19,21,5,5,'#c96b5b');
}
function heart(x,y,s){let sx=screenX(x);ctx.save();ctx.translate(sx,y+Math.sin(time*.07+x)*2);ctx.scale(s,s);ctx.globalAlpha=.25;ctx.fillStyle='#ff9dbd';ctx.beginPath();ctx.arc(0,2,17,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#8d4d75';ctx.fillRect(-13,-8,9,8);ctx.fillRect(4,-8,9,8);ctx.fillStyle='#f187a9';ctx.fillRect(-16,-6,12,11);ctx.fillRect(4,-6,12,11);ctx.fillRect(-12,1,24,11);ctx.fillRect(-8,10,16,7);ctx.fillRect(-4,17,8,5);ctx.fillStyle='#ffd1d9';ctx.fillRect(-11,-4,4,4);ctx.fillRect(6,-4,4,4);ctx.fillStyle='#fff5d0';ctx.fillRect(16,-14,3,3);ctx.fillRect(-19,3,3,3);ctx.restore()}
function drawPlayer(){let x=Math.round(screenX(player.x))-5,y=Math.round(player.y)-6,bob=player.on?Math.sin(time*.16)*1.3:0;x=Math.round(x);y=Math.round(y+bob);const r=(dx,dy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+dx,y+dy,w,h)};if(player.on){ctx.fillStyle='#10132666';ctx.fillRect(x-1,Math.round(player.y+player.h)-3,32,5)}
 // hand-built little traveler: chestnut hair, berry hood, stitched cape and a lantern
 const blink=Math.sin(time*.045)>0.985,step=player.on&&Math.abs(player.vx)>.1?Math.sin(time*.36):0;
 let stride=player.on&&Math.abs(player.vx)>.1?Math.round(Math.sin(time*.36)*2):0;r(7+stride,31,7,7,'#44344e');r(19-stride,31,7,7,'#44344e');r(6+stride,35,9,3,'#c38d91');r(18-stride,35,9,3,'#c38d91');
 r(4,17,24,15,'#392b49');r(6,18,21,13,'#6d527d');r(2,23,6,8,'#513a60');r(25,21,6,10,'#513a60');r(9,30,16,3,'#c786a2');r(11,21,12,5,'#b6a0c9');r(15,22,4,4,'#e8c88d');
 // head, ears, face and soft fringe
 r(5,10,5,8,'#d39eae');r(25,10,5,8,'#d39eae');r(7,6,21,17,'#b97985');r(9,4,17,5,'#d396a1');r(7,8,21,4,'#935d79');r(6,10,5,8,'#8f5672');r(9,12,17,10,'#f0c9b0');r(9,11,7,5,'#75495d');r(15,10,8,4,'#805064');r(20,12,5,4,'#67465c');
 // expression and cheek pixels
 if(!blink){r(12,15,2,3,'#392b49');r(21,15,2,3,'#392b49')}else{r(12,16,3,1,'#392b49');r(21,16,3,1,'#392b49')}
 r(10,18,4,2,'#e7a1a5');r(22,18,4,2,'#e7a1a5');r(17,19,2,1,'#aa6b77');
 // hood brim, little lilac flower and a scarf catching the breeze
 r(6,5,5,9,'#783d45');r(24,5,5,8,'#783d45');r(9,1,17,5,'#ad4c50');r(12,-2,12,4,'#d66a61');r(8,4,19,4,'#f4ead8');r(5,8,4,5,'#713944');
 r(22,-3,5,5,'#f9efd9');r(25,-1,4,4,'#fff3df');r(7,7,3,3,'#d8bc77');
 r(18,23,11,3,'#b84d48');r(25,25,5,3,'#d87865');
 // lantern glow, tiny handle, glass and gold core
 const lx=x+31,ly=y+22,glow=ctx.createRadialGradient(lx,ly,1,lx,ly,28);glow.addColorStop(0,'#ffe6a288');glow.addColorStop(1,'#ffe6a200');ctx.fillStyle=glow;ctx.fillRect(lx-28,ly-28,56,56);r(28,19,5,2,'#e7c391');r(31,20,7,9,'#674963');r(32,21,5,7,'#f0c77f');r(33,22,3,5,'#fff0b1');r(33,23,2,3,'#fff9dc');
 if(player.inv>0&&Math.floor(time/4)%2){r(7,6,20,25,'#ffffff55')}}
function input(){return {l:keys.ArrowLeft||keys.a||keys.left,r:keys.ArrowRight||keys.d||keys.right,j:keys.ArrowUp||keys[' ']||keys.w||keys.jump}}
let wasJump=false;
function update(){time++;if(ending)return;let k=input(),speed=3.1;if(room!==null){let roomId=room,data=secretRooms[roomId],oldY=player.y;player.vx=(k.l?-speed:k.r?speed:0);if(k.j&&!wasJump&&player.on){player.vy=-9.2;player.on=false}wasJump=k.j;player.vy=Math.min(player.vy+.48,10);player.x+=player.vx;player.y+=player.vy;player.on=false;
 const roomFloors=data.floor.map(f=>[f[0],f[1],f[2],22]).concat(data.ledges.map(l=>[l[0],l[1],l[2],12]));
 for(const p of roomFloors){if(player.x+player.w>p[0]&&player.x<p[0]+p[2]&&oldY+player.h<=p[1]&&player.y+player.h>=p[1]&&player.vy>=0){player.y=p[1]-player.h;player.vy=0;player.on=true}}
 for(const h of data.spikes){if(player.x+player.w>h[0]&&player.x<h[0]+h[2]&&player.y+player.h>h[1]&&player.y+player.h<h[1]+20){player.x=52;player.y=410;player.vy=0;player.inv=55;break}}
 if(player.y>H+40){player.x=52;player.y=410;player.vy=0;player.inv=55}
 const heartId=[1,3,6][roomId],target=data.heart;if(!hearts.includes(heartId)&&Math.abs(player.x+player.w/2-target[0])<24&&Math.abs(player.y+player.h/2-target[1])<34){hearts.push(heartId);save();if(hearts.length===9)beginEnding()}
 if(player.x<-18){room=null;player.x=secrets[roomId].x-54;player.y=secrets[roomId].y-player.h;player.vy=0;cam=Math.max(0,Math.min(worldW-W,player.x-W*.38))}return}
 player.vx=k.l?-speed:k.r?speed:0;if(k.j&&!wasJump&&player.on){player.vy=-9.8;player.on=false}wasJump=k.j;player.vy=Math.min(player.vy+.48,10);let oldY=player.y;player.x=Math.max(0,Math.min(worldW-player.w,player.x+player.vx));player.y+=player.vy;player.on=false;
 for(const p of platforms){let [x,y,w,h]=p;if(player.x+player.w>x&&player.x<x+w&&oldY+player.h<=y&&player.y+player.h>=y&&player.vy>=0){player.y=y-player.h;player.vy=0;player.on=true}}
 if(player.y>H+100)hurt();if(player.inv>0)player.inv--;
 let msg='';for(const s of secrets){if(Math.abs(player.x+player.w/2-s.x)<76&&Math.abs(player.y+player.h-s.y)<48){msg=['the roots make a little hollow…','one roof tile looks just slightly loose…','the cloud crystal has a dark seam…'][s.room];if(Math.abs(player.x+player.w/2-s.x)<s.threshold&&Math.abs(player.y+player.h-s.y)<18){room=s.room;cam=0;player.x=52;player.y=410;player.vy=0;player.on=false;break}}}
 if(room===null){for(let i=0;i<pickups.length;i++){let p=pickups[i];if(![1,3,6].includes(i)&&!hearts.includes(i)&&Math.abs(player.x-p.x)<25&&Math.abs(player.y-p.y)<35){hearts.push(i);save();if(hearts.length===9)beginEnding()}}}
 enemies.forEach(e=>{e.x+=e.v;if(e.x<e.min||e.x>e.max)e.v*=-1;if(player.inv===0&&Math.abs(player.x+11-e.x-13)<19&&Math.abs(player.y+20-ground+18)<23)hurt()});
 [80,1250,2520,3800,5050].forEach(x=>{if(Math.abs(player.x-x)<22){checkpoint=x;localStorage.setItem('rocio-checkpoint',checkpoint)}});
 const near=pickups.find((p,i)=>!hearts.includes(i)&&Math.abs(player.x-p.x)<60&&Math.abs(player.y-p.y)<70);if(near)msg='something is glimmering nearby…';document.querySelector('#hint').textContent=msg;document.querySelector('#hint').classList.toggle('show',!!msg);
 cam=Math.max(0,Math.min(worldW-W,player.x-W*.38));document.querySelector('#zone').textContent=zone();if(room===null&&player.x>5600&&hearts.length<9)document.querySelector('#hint').textContent='the old observatory waits for all nine lights';}
function hurt(){deaths++;document.querySelector('#deaths').textContent=deaths;player.x=checkpoint+30;player.y=ground-player.h;player.vy=0;player.inv=100}
function beginEnding(){
 ending=true;localStorage.setItem('rocio-all-hearts','yes');
 const overlay=document.querySelector('#overlay');
 overlay.classList.remove('hidden');
 overlay.innerHTML='<div class="endcard"><p class="eyebrow">you found all the little pieces…</p><h1>and they were all leading you here.</h1><p>the night gets quiet. nine little lights come together, just for you.</p><button type="button" id="letterButton">there’s one last thing waiting ♡</button><div id="secretLetter" hidden></div></div>';
 const button=overlay.querySelector('#letterButton'),target=overlay.querySelector('#secretLetter');
 button.onclick=()=>{
   if(!target.hidden)return;
   const data=window.ENDING_LETTER;
   const voice=document.createElement('div');voice.className='ending-voice';
   const label=document.createElement('p');label.className='eyebrow';label.textContent='♡ a voice note for you';
   const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.setAttribute('aria-label','Voice recording of your final letter');
   const fallback=document.createElement('small');fallback.hidden=true;fallback.textContent="the voice note isn't here just yet. you can still read your letter below. ♡";
   audio.addEventListener('error',()=>{audio.hidden=true;fallback.hidden=false});
   voice.append(label,audio,fallback);audio.src=data.audio;
   const heading=document.createElement('h1');heading.textContent=data.title;heading.tabIndex=-1;
   const prose=document.createElement('div');prose.className='future';
   data.text.split(/\n\s*\n/).forEach(paragraph=>{const p=document.createElement('p');p.textContent=paragraph.trim();prose.append(p)});
   target.append(voice,heading,prose);target.hidden=false;button.hidden=true;heading.focus();
 };
}
function drawStarsEnd(c){ctx.fillStyle='#11251e';ctx.fillRect(0,0,W,H);for(let i=0;i<80;i++){ctx.fillStyle=i%3?'#b4d7c8':'#f3d18b';ctx.fillRect((i*137)%W,(i*79)%H,2,2)}}
let lastFrame=0,accumulator=0,endingDecorated=false;
function decorateEnding(){
 const card=document.querySelector('#overlay .endcard');if(!card)return;
 const ornament=document.createElement('div');ornament.className='heart-ornament';ornament.setAttribute('aria-hidden','true');
 for(let i=0;i<9;i++){
   const t=i*Math.PI*2/9,dx=16*Math.pow(Math.sin(t),3),dy=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
   const light=document.createElement('i');light.style.setProperty('--x',dx*3+'px');light.style.setProperty('--y',-dy*3+'px');
   light.style.setProperty('--sx',Math.round(Math.cos(t)*100)+'px');light.style.setProperty('--sy',Math.round(Math.sin(t)*42)+'px');
   ornament.append(light);
 }
 card.prepend(ornament);endingDecorated=true;
}
function loop(stamp=0){
 if(!lastFrame)lastFrame=stamp;
 accumulator+=Math.min(100,Math.max(0,stamp-lastFrame));lastFrame=stamp;
 while(accumulator>=1000/60){update();accumulator-=1000/60}
 if(ending&&!endingDecorated)decorateEnding();
 draw();requestAnimationFrame(loop);
}
function clearKeys(){for(const k of Object.keys(keys))keys[k]=false}
window.addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{clearKeys();lastFrame=0;accumulator=0});
window.addEventListener('keydown',e=>{
 if(ending)return;
 const key=e.key.length===1?e.key.toLowerCase():e.key;
 if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(key))e.preventDefault();
 keys[key]=true;if(key==='ArrowLeft')keys.left=true;if(key==='ArrowRight')keys.right=true;if(key==='ArrowUp')keys.jump=true;
});
window.addEventListener('keyup',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;keys[key]=false;if(key==='ArrowLeft')keys.left=false;if(key==='ArrowRight')keys.right=false;if(key==='ArrowUp')keys.jump=false});
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys[k]=false))});
const shell=document.querySelector('#shell'),full=document.querySelector('#fullscreen');
function syncFullscreen(){const active=!!document.fullscreenElement||shell.classList.contains('immersive');full.textContent=active?'⛶ exit fullscreen':'⛶ fullscreen';full.setAttribute('aria-pressed',String(active))}
full.onclick=async()=>{
 try{
   if(document.fullscreenElement){await document.exitFullscreen()}
   else if(shell.classList.contains('immersive')){shell.classList.remove('immersive')}
   else if(shell.requestFullscreen){await shell.requestFullscreen()}
   else{shell.classList.add('immersive')}
 }catch{shell.classList.add('immersive')}
 syncFullscreen();full.blur();
};
document.addEventListener('fullscreenchange',()=>{clearKeys();syncFullscreen()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('immersive')){shell.classList.remove('immersive');syncFullscreen()}});
checkpoint=Number(localStorage.getItem('rocio-checkpoint'))||80;
if(![80,1250,2520,3800,5050].includes(checkpoint))checkpoint=80;
player.x=checkpoint+30;save();if(hearts.length===9)beginEnding();loop();
})();
