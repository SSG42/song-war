/* Art is local and named by roster key. The renderer consumes combat states;
   it never advances combat or applies damage. Distances use engine world units. */
(() => {
'use strict';
const units=Object.fromEntries(SONG_DATA.units.map(u=>[u.key,u]));
const images={};function image(src){if(!src)return null;if(!images[src]){const im=new Image();im.src=src;images[src]=im;}return images[src];}
for(const src of Object.values(window.SONG_SPRITES||{}))image(src);
for(const src of Object.values(window.ENEMY_SPRITES||{}))image(src);
const INK='#202a24',CREAM='#f4ecd5',TEAL='#3c7062',GOLD='#bd9957';
const clamp=x=>Math.max(0,Math.min(1,x));
function line(c,ps,color=INK,w=4){c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';ps.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
function disc(c,x,y,r,fill,stroke=INK,w=2){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}}
function box(c,x,y,w,h,col,stroke=INK){c.fillStyle=col;c.fillRect(x,y,w,h);if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.strokeRect(x,y,w,h);}}
function pose(e,t){const state=(e.hurt>0?'hurt':e.animState)||'idle',p=clamp((e.animTime||0)/Math.max(.001,e.animDuration||1)),cycle=(e.walkTime??e.age??t)*8,walk=state==='move',wind=state==='windup',strike=state==='strike',recover=state==='recover';const power=wind?-Math.sin(p*Math.PI/2)*.65:strike?Math.sin(Math.min(1,p*2+.35)*Math.PI/2):recover?(1-p)*.25:0;return{state,p,walk,wind,strike,recover,power,cycle,step:walk?Math.sin(cycle):0,bob:walk?Math.abs(Math.sin(cycle))*2:Math.sin(t*2+(e.id||0))*.65};}
function wheel(c,x,y,r,t,moving){c.save();c.translate(x,y);c.rotate(moving?t*7:0);disc(c,0,0,r,'#405148','#272e27',3);disc(c,0,0,r*.65,'#a29878');for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);line(c,[[0,0],[r*.65,0]],'#5f6655',2);}disc(c,0,0,r*.18,GOLD);c.restore();}
function feet(c,a,hipY=-30,metal=false){const s=a.step,lift=Math.max(0,s)*10,back=Math.max(0,-s)*10,col=metal?'#8b8d77':INK;line(c,[[0,hipY],[-9-s*8,-16-lift*.5],[-19-s*13,-2-lift],[-12-s*13,-2-lift]],col,metal?7:4.5);line(c,[[0,hipY],[10+s*8,-16-back*.5],[19+s*13,-2-back],[26+s*13,-2-back]],col,metal?7:4.5);}
const rigged=new Set(['normal','farmer','sword','shield','healer','bowling','slingshot','soldier','sniper','trooper','ninja','fisher','demolisher','smith','rabbit','bomb','paper','astronaut','spring','hive','mole','thief','builder','photographer','tuna','dancer']);
const vehicles=new Set(['tank','cavalry','delivery','cleaner','forklift','dinosaur','pirate','fortress','dragon','submarine','jet','station','mecha']);
const wheelUnits=new Set(['tank','delivery','cleaner','forklift','pirate','fortress']);
const newAtlas=new Set(['demolisher','forklift','jet','sniper','mole','surfer','bomb','submarine','hive','paper']);
function drawRig(c,e,a,t){const k=e.key,p=a.power,headX=p*5,lean=p*4,hy=-30;feet(c,a,hy);c.save();c.translate(lean,-a.bob);c.rotate(a.state==='hurt'?-.15:p*.035);line(c,[[0,-52],[0,hy]],INK,k==='builder'?13:5);const shoulder=[0,-49],backHand=[-15-p*5,-39-p*7];line(c,[shoulder,[-12,-42],backHand],INK,5);
let hand=[24+p*22,-44-p*8];if(['normal','builder'].includes(k)){hand=[15+p*31,-47-p*8];line(c,[shoulder,[11+p*9,-40-p*7],hand],INK,k==='builder'?9:5);disc(c,...hand,k==='builder'?9:7,CREAM);disc(c,...backHand,6,CREAM);}else if(k==='shield'){hand=[17,-39];line(c,[shoulder,[10,-36],hand]);}else if(k==='bowling'){hand=[19+p*15,-26-p*8];line(c,[shoulder,[13,-34],hand]);}else if(k==='healer'){hand=[21+p*18,-38];line(c,[shoulder,[12,-35],hand]);}else{line(c,[shoulder,[12+p*7,-36],hand],INK,5);disc(c,...hand,4,CREAM);}
disc(c,headX,-72,19,CREAM,INK,3);disc(c,headX+7,-73,2,INK,null);disc(c,headX+14,-73,2,INK,null);
if(k==='farmer'){c.fillStyle='#c9ac60';c.beginPath();c.moveTo(-25,-82);c.lineTo(0,-111);c.lineTo(30,-83);c.closePath();c.fill();c.strokeStyle=INK;c.lineWidth=2;c.stroke();}
if(['sword','shield','slingshot'].includes(k))line(c,[[-18,-81],[16,-81]],TEAL,5);
if(k==='ninja'){line(c,[[-17,-79],[17,-79]],'#343b38',10);line(c,[[-18,-79],[-33,-90],[-40,-86]],'#343b38',6);}
if(['soldier','trooper','sniper'].includes(k)){const co=k==='trooper'?'#476878':TEAL;box(c,-19,-93,38,11,co);box(c,-24,-84,47,5,GOLD);if(k==='trooper'){box(c,-12,-53,24,22,co);disc(c,21,-43,8,co);}}
if(k==='sniper'||k==='mole'){c.fillStyle='#7f8a58';c.beginPath();c.ellipse(0,-91,26,9,0,Math.PI,0);c.fill();line(c,[[-25,-87],[25,-87]],'#596e48',5);}
if(k==='healer'){line(c,[[-18,-83],[18,-83]],'#fff8e3',7);line(c,[[0,-89],[0,-78]],'#b5684f',3);line(c,[[-5,-84],[5,-84]],'#b5684f',3);box(c,-27,-38,16,17,'#c09051');if(!a.strike){box(c,hand[0]-1,hand[1]-5,19,10,CREAM);line(c,[[hand[0]+4,hand[1]-4],[hand[0]+4,hand[1]+4]],'#bdae86',1);}}
if(k==='shield'){const shift=e.hurt>0?-3:a.wind?-2:0;c.save();c.translate(shift,0);box(c,10,-78,e.evolved?43:31,78,TEAL);box(c,11,-77,e.evolved?41:29,5,GOLD);box(c,11,-7,e.evolved?41:29,5,GOLD);disc(c,e.evolved?31:25,-40,8,GOLD);for(const yy of[-69,-13])disc(c,16,yy,2,GOLD,null);c.restore();}
if(k==='farmer'){const xx=p*28,yy=a.wind?-13:0;line(c,[[-14+xx,-27+yy],[81+xx,-63+yy]],GOLD,4);line(c,[[74+xx,-61+yy],[90+xx,-73+yy],[87+xx,-59+yy],[74+xx,-61+yy]],'#d4d9bd',4);}
if(k==='sword'||k==='ninja'){c.save();c.translate(...hand);c.rotate(a.wind?-1.3:a.strike?1.3*a.p:-.6);line(c,[[0,4],[0,-9]],GOLD,5);line(c,[[-8,-7],[8,-7]],GOLD,4);line(c,[[0,-10],[0,-48]],'#c4ccc0',7);line(c,[[-2,-12],[-2,-45]],'#f5ebcf',2);c.restore();if(a.strike){c.strokeStyle='#e4d6b766';c.lineWidth=6;c.beginPath();c.arc(18,-47,46,-1.6,.4);c.stroke();}}
if(['soldier','sniper','trooper'].includes(k)){const gx=hand[0]-5,gy=hand[1]-8;box(c,gx-5,gy,24,8,'#917653');box(c,gx+12,gy-3,k==='sniper'?52:35,6,k==='trooper'?'#749d99':'#4f584b');if(k==='sniper'){box(c,gx+16,gy-12,23,5,'#4a554a');line(c,[[gx+16,gy-7],[gx+16,gy-3]],INK,2);}if(a.strike){disc(c,gx+51,gy,5,'#f0d49a',null);}}
if(k==='bowling'&&!a.strike&&!a.recover){disc(c,hand[0]+10,hand[1]+3,17,'#855588',INK,2);for(let i=0;i<3;i++)disc(c,hand[0]+9+(i%2)*6,hand[1]-3+Math.floor(i/2)*7,2,INK,null);}
if(k==='slingshot'){line(c,[[hand[0],hand[1]+7],[hand[0]+4,hand[1]-12],[hand[0]-5,hand[1]-25],[hand[0]+4,hand[1]-12],[hand[0]+14,hand[1]-24]],GOLD,4);line(c,[[hand[0]-5,hand[1]-25],[hand[0]-p*17,hand[1]-14],[hand[0]+14,hand[1]-24]],'#8e7051',1);}
if(k==='fisher'){c.strokeStyle='#997c47';c.lineWidth=3;c.beginPath();c.moveTo(...hand);c.quadraticCurveTo(40+p*14,-129,75+p*20,-88);c.stroke();line(c,[[75+p*20,-88],[80+p*20,-25]],'#786c4c',1);}
if(k==='demolisher'){const angle=a.wind?-1.7:a.strike?.7:Math.sin(t*2)*.2;const xx=hand[0]+Math.cos(angle)*41,yy=hand[1]+Math.sin(angle)*41;line(c,[hand,[xx,yy]],'#6e705e',4);for(let i=0;i<4;i++)disc(c,hand[0]+(xx-hand[0])*i/4,hand[1]+(yy-hand[1])*i/4,3,'#89917d',INK,1);disc(c,xx,yy,20,'#777d71',INK,3);disc(c,xx-6,yy-7,5,'#bdc0a8',null);}
if(k==='rabbit'||k==='smith'){c.save();c.translate(...hand);c.rotate(a.wind?-1.3:a.strike?.9:0);line(c,[[0,12],[15,-37]],GOLD,5);box(c,0,-53,38,24,k==='rabbit'?'#c49851':'#7a8275');c.restore();if(k==='rabbit'){line(c,[[-9,-90],[-17,-114]],'#d9bac7',9);line(c,[[7,-90],[14,-117]],'#d9bac7',9);}}
if(k==='astronaut'){disc(c,headX,-72,25,'#a3c8bc33','#c2d8cb',4);box(c,-32,-60,14,29,GOLD);if(a.walk||a.strike)line(c,[[-29,-31],[-37,-13],[-25,-22]],'#d4a365',5);}
if(k==='hive'){const xx=hand[0]+6;for(let j=0;j<4;j++)line(c,[[xx-13-j*2,-51+j*10],[xx+15+j*2,-51+j*10]],GOLD,9);disc(c,xx,-32,6,INK);for(let i=0;i<2;i++){const bx=xx+Math.sin(t*4+i*3)*34,by=-65+Math.cos(t*4+i*3)*12;disc(c,bx,by,4,'#dbc66c');line(c,[[bx-2,by-4],[bx,by+4]],INK,1);}}
if(k==='paper'&&!a.strike){for(let i=0;i<3;i++)paper(c,hand[0]+i*11,hand[1]-i*12,.6);}
if(k==='bomb'){disc(c,hand[0]+7,hand[1]+8,22,'#464c42');line(c,[[hand[0]+9,hand[1]-12],[hand[0]+16,hand[1]-30],[hand[0]+25,hand[1]-27]],GOLD,3);disc(c,hand[0]+25,hand[1]-27,3,'#e9bd6e',null);}
if(k==='tuna'){c.save();c.translate(hand[0]+8,hand[1]-2);c.rotate(-.3+p*.3);c.fillStyle='#68979a';c.beginPath();c.ellipse(0,0,27,10,0,0,7);c.fill();line(c,[[-24,0],[-33,-12],[-33,12],[-24,0]],'#497981',3);disc(c,17,-2,2,INK,null);c.restore();}
if(k==='photographer'){box(c,hand[0],hand[1]-14,25,19,'#4b5546');disc(c,hand[0]+16,hand[1]-5,7,'#8da89c');if(a.strike)disc(c,hand[0]+16,hand[1]-20,12,'#fff0bcbb',null);}
if(k==='spring'){for(let i=0;i<3;i++){line(c,[[-24,-7+i*4],[-9,-4+i*4]],GOLD,3);line(c,[[14,-7+i*4],[29,-4+i*4]],GOLD,3);}}
if(k==='dancer'){box(c,-18,-99,35,15,'#7d6086');box(c,-25,-87,49,5,'#7d6086');}
if(k==='thief'){line(c,[[-16,-52],[17,-46]],'#d9cda5',7);disc(c,hand[0]+6,hand[1]+10,13,'#98784b');}
if(k==='mole'){c.fillStyle='#8a7751';for(let i=0;i<5;i++)disc(c,-25+i*12,-3,9,'#9d8359','#645c3d',1);}
if(e.hook){line(c,[hand,[hand[0]+10,hand[1]-15],[hand[0]+19,hand[1]-10],[hand[0]+15,hand[1]-4]],'#a7b2a0',4);}
if(e.gloves)disc(c,...hand,8,GOLD);c.restore();}
function paper(c,x,y,s=1,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.beginPath();c.moveTo(-12,-7);c.lineTo(16,-2);c.lineTo(-5,10);c.lineTo(-3,0);c.closePath();c.fillStyle='#eee4c8';c.fill();c.lineWidth=1.5;c.strokeStyle=INK;c.stroke();line(c,[[-3,0],[16,-2]],'#8c8e77',1);c.restore();}
function sliced(c,im,w,h,a,t,opts={}){const iw=im.naturalWidth,ih=im.naturalHeight,top=-h,bob=a.bob;const lean=a.state==='hurt'?-5:a.power*7;c.save();c.translate(lean,-bob);if(opts.fly)c.translate(0,Math.sin(t*3)*5);if(opts.spring){const sy=a.wind?1-a.p*.35:a.strike?1.25:a.walk?1+Math.sin(a.cycle)*.11:1;c.scale(1+(1-sy)*.35,sy);}
if(opts.vehicle){c.rotate(a.strike?-.025:a.wind?.018:0);c.drawImage(im,-w/2,top,w,h);}else{const split=.73,cut=Math.floor(ih*split);for(let j=0;j<10;j++){const sy=cut*j/10,hh=Math.min(cut-sy,cut/10+.7),frac=sy/ih;const dx=frac>.22&&frac<.65?a.power*(frac>.4?12:4):0;c.drawImage(im,0,sy,iw,hh,-w/2+dx,top+sy/ih*h,w,hh/ih*h+.5);}for(let leg=0;leg<2;leg++){const half=iw/2;c.save();c.translate((leg===0?-1:1)*w*.12,top+h*split);if(a.walk)c.rotate(Math.sin(a.cycle+leg*Math.PI)*.2);c.drawImage(im,leg*half,cut,half,ih-cut,-w/2+leg*w/2-(leg===0?-1:1)*w*.12,0,w/2,h*(1-split));c.restore();}}
if(opts.vehicle&&opts.wheels){for(const wx of[-w*.26,w*.26])wheel(c,wx,-h*.09,Math.min(12,w*.09),t,a.walk);if(opts.tracks){line(c,[[-w*.32,-2],[w*.32,-2]],'#2e4134',5);if(a.walk)for(let i=0;i<6;i++){const x=-w*.31+((i/6+(t*.45)%1)%1)*w*.62;line(c,[[x,-4],[x+5,0]],'#a9a482',2);}}}
if(opts.rotor){c.save();c.translate(0,-h*.88);c.scale(1,Math.cos(t*35)*.8);line(c,[[-w*.45,0],[w*.45,0]],'#566858',5);c.restore();}
if(a.state==='hurt'){c.globalAlpha=.22;c.fillStyle='#d99c78';c.globalCompositeOperation='source-atop';c.fillRect(-w/2,top,w,h);}c.restore();}
function ally(c,e,x,y,scale,t){const a=pose(e,t);c.save();c.translate(x,y);c.scale(scale,scale);if(e.hidden>0)c.globalAlpha=.3;if(e.submerged)c.globalAlpha=.45;if(a.state==='hurt')c.translate(-5,0);const k=e.key,im=window.SONG_ART?.get(k,'battle');
if(e.hook){drawRig(c,e,a,t);}else if(im?.complete&&im.naturalWidth){const vehicle=vehicles.has(k),w=(vehicle?155:k==='sushi'?132:128)*(e.evolved?1.12:1),h=w*im.naturalHeight/im.naturalWidth;const fly=e.air||['jet','station','bird'].includes(k);sliced(c,im,w,h,a,t,{vehicle,wheels:wheelUnits.has(k),tracks:['tank','fortress','cleaner'].includes(k),fly,rotor:k==='drone'});if(k==='archer'&&(a.wind||a.strike||a.recover)){const pull=a.wind?a.p:a.recover?1-a.p:0;line(c,[[w*.27,-h*.94],[w*.12-pull*24,-h*.59],[w*.28,-h*.22]],'#403d2d',1.5);disc(c,w*.12-pull*24,-h*.59,4,CREAM);if(a.wind)line(c,[[w*.1-pull*24,-h*.59],[w*.45,-h*.59]],'#d5bd82',2);}if(k==='marksman'&&a.wind){line(c,[[w*.4,-h*.62],[w*.55,-h*.62]],'#dacb9555',1);}if(k==='marksman'&&a.strike){line(c,[[w*.43,-h*.62],[w*.53,-h*.64],[w*.48,-h*.59]],'#f0ce85',3);}if(k==='surfer'){c.strokeStyle='#94c7bb';c.lineWidth=2;c.beginPath();c.moveTo(-35,-4);c.quadraticCurveTo(0,-12-Math.sin(t*5)*3,42,-4);c.stroke();}if(k==='hive'){const xx=30+Math.sin(t*5)*18,yy=-h*.55+Math.cos(t*5)*7;disc(c,xx,yy,4,'#d5c163');line(c,[[xx,yy-3],[xx,yy+3]],INK,1);}if(e.gloves)disc(c,28,-h*.4,7,GOLD);}
else if(k==='interceptor'){c.translate(0,Math.sin(t*8)*3);paper(c,0,-30,1.5);disc(c,-15,-28,3,'#d6b461',null);}else{c.fillStyle='#f1dfb4';c.font='12px sans-serif';c.textAlign='center';c.fillText(im?.complete?'그림 파일 확인 필요':'그림 불러오는 중',0,-35);}if(a.state==='windup'){c.strokeStyle='#dcc99588';c.lineWidth=2;c.beginPath();c.arc(0,-100,5+5*a.p,-1.8,1);c.stroke();}c.restore();return true;}
function enemy(c,e,x,y,scale,t){const spriteKey=e.key==='commander'?'redking':e.key==='trinity'?'cloudking':e.key;const im=image(window.ENEMY_SPRITES?.[spriteKey]);if(!im?.complete||!im.naturalWidth)return false;const a=pose(e,t),large=['clockking','redking','metalboss','cloudking','commander','trinity'].includes(e.key),w=large?153:['gatekeeper','transport','popcorn','turtle'].includes(e.key)?125:100,h=w*im.naturalHeight/im.naturalWidth;c.save();c.translate(x,y);c.scale(scale,scale);if(e.hidden>0)c.globalAlpha=.3;const air=e.air&&!(e.grounded>0);if(e.key==='tomato'){c.translate(0,-h*.38);c.rotate(a.walk?-e.age*5:a.strike?-a.p*3:0);c.drawImage(im,-w/2,-h*.62,w,h);}
else{sliced(c,im,w,h,a,t,{vehicle:['transport','popcorn'].includes(e.key),wheels:['transport','popcorn'].includes(e.key),fly:air,rotor:e.key==='watcher',spring:e.key==='springfoot'});if(a.walk&&!air&&!['springfoot','transport','popcorn','snail'].includes(e.key)){const color=['ember','redking'].includes(e.key)?'#81583e':'#837b5f';for(let i=0;i<2;i++){const st=Math.sin(a.cycle+i*Math.PI);line(c,[[-w*.18+i*w*.36,-h*.19],[-w*.18+i*w*.36+st*9,-5-Math.max(0,st)*7]],color,6);}}
if(e.key==='springfoot'&&a.strike)c.translate(-a.p*15,0);if(e.key==='kettle'&&a.wind){for(let i=0;i<3;i++)disc(c,-w*.32-i*5,-h*.7-i*10,5,'#e1d6b188',null);}if(['clockking','redking'].includes(e.key)&&a.wind){c.strokeStyle='#dba968';c.setLineDash([4,5]);c.lineWidth=2;c.beginPath();c.moveTo(-w*.7,-h*.3);c.lineTo(-w*1.4,-h*.3);c.stroke();c.setLineDash([]);}}
if(e.key==='commander'){line(c,[[-w*.25,-h*.95],[0,-h*1.12],[w*.25,-h*.95]],'#bdc7bc',5);disc(c,0,-h*1.07,5,GOLD);}if(e.key==='trinity'){c.globalAlpha=a.wind?.35+.25*Math.sin(t*18):.22;disc(c,0,-h*.55,w*.64,a.wind?'#e96047':'#a1a6c2',null);c.globalAlpha=1;line(c,[[-w*.35,-h*.55],[w*.35,-h*.55]],'#b2a479',9);for(let i=0;i<3;i++)disc(c,(-.2+i*.2)*w,-h*.82,7,['#bd6a51','#b5b59d','#9db5cb'][i]);}if(e.shield>0){c.strokeStyle='#e5d6a2';c.lineWidth=3;c.beginPath();c.ellipse(-15,-h*.43,w*.5,h*.5,0,-2.1,2.1);c.stroke();}c.restore();return true;}
function projectile(c,p,sx,ground,scale,t){const x=p.x*sx,y=ground-(p.y||0)*scale,style=p.style||p.type,dir=(p.targetX??p.x)>=(p.fromX??p.x)?1:-1;c.save();c.translate(x,y);if(dir<0)c.scale(-1,1);c.scale(scale,scale);if(style==='bowling'){disc(c,0,0,16,'#875487',INK,2);c.save();c.rotate((p.elapsed||t)*9);for(let i=0;i<3;i++)disc(c,2+i%2*5,-7+Math.floor(i/2)*7,2,'#302831',null);c.restore();}
else if(style==='arrow'){line(c,[[-22,0],[15,0]],'#a78248',3);line(c,[[8,-5],[16,0],[8,5]],'#d2d3b6',2);line(c,[[-18,-5],[-13,0],[-18,5]],'#ded2ac',2);}
else if(style==='laser'){c.shadowColor='#85d6d7';c.shadowBlur=7;line(c,[[-25,0],[16,0]],'#84d3d1',4);line(c,[[-25,0],[16,0]],'#dfefcd',1);}
else if(style==='popcorn'){for(const [xx,yy,r]of [[-5,0,5],[2,-5,6],[6,2,5],[0,5,5]])disc(c,xx,yy,r,'#efdfaf','#9f8052',1);}
else if(['cannon','cannonball','shell','ironball'].includes(style)){disc(c,0,0,9,'#5b6354',INK,2);line(c,[[-18,-2],[-11,-1]],'#d2c6a0aa',3);}
else if(style==='paper'){paper(c,0,0,1.1,-.15);}
else if(style==='bandage'||style==='heal'){box(c,-9,-5,20,10,CREAM);for(let i=0;i<3;i++)line(c,[[-5+i*5,-4],[-5+i*5,4]],'#b8b18c',1);}
else if(style==='bow'||style==='stone'||style==='slingshot'){disc(c,0,0,5,'#aaa088',INK,1);}
else if((style==='tuna'||style==='fish')){c.rotate((p.elapsed||0)*6);c.fillStyle='#799a9b';c.beginPath();c.ellipse(0,0,18,7,0,0,7);c.fill();line(c,[[-16,0],[-24,-7],[-24,7],[-16,0]],'#5d8284',3);}
else if(style==='water'||style==='wave'){c.strokeStyle='#82bbb6';c.lineWidth=7;c.beginPath();c.moveTo(-18,6);c.quadraticCurveTo(0,-15,18,3);c.stroke();}
else if(style==='hook'){line(c,[[-25,0],[0,0],[5,-8],[11,-3],[7,3]],'#b2b89d',3);}
else if(style==='axe'){c.rotate((p.elapsed||0)*12);line(c,[[0,12],[0,-12]],GOLD,3);box(c,-10,-14,20,10,'#a0a897');}
else if(style==='shuriken'){c.rotate((p.elapsed||0)*16);line(c,[[-9,0],[9,0]],'#c0c3ab',4);line(c,[[0,-9],[0,9]],'#c0c3ab',4);}
else if((style==='missile'||style==='torpedo')){box(c,-7,-3,19,6,'#b8c1ad');disc(c,-12,0,3,'#d8b374',null);}
else if(style==='lightning'){line(c,[[4,-35],[-8,-10],[5,-12],[-7,14]],'#e5ce82',4);}
else if(style==='parcel'){box(c,-8,-7,17,14,'#ad8a57');line(c,[[-8,-7],[9,7]],'#d9c99e',1);}
else if(style==='steam'){for(let i=0;i<4;i++)disc(c,-i*7,Math.sin(t*8+i)*6,8,'#e5d9b478',null);}
else if(style==='jelly'){disc(c,0,0,7,'#ab83b3bb','#796484',1);}
else if((style==='sound'||style==='note')){c.strokeStyle='#baa4bc';c.lineWidth=3;c.beginPath();c.arc(-10,0,13,-1,1);c.stroke();}
else if(style==='fire'){for(let i=0;i<3;i++)disc(c,-i*7,Math.sin(t*20+i)*4,7-i,'#dba46d',null);}
else if(style==='bee'){disc(c,0,0,5,'#d7bf64');line(c,[[0,-4],[0,4]],INK,2);disc(c,-3,-6,3,'#e2e4ceaa',null);}
else{line(c,[[-7,0],[3,0]],'#dac797',3);disc(c,4,0,2,'#f4e4b6',null);}c.restore();}
window.BattleArt={ally,enemy,projectile,pose,image};
})();
