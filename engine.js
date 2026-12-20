/* Offline battle rules. All times are seconds; the logical battlefield is 1200 units wide. */
(function () {
  'use strict';
  const AIR_ATTACK = new Set(['bird','drone','sniper','astronaut','surfer','hive','paper','jet','mecha','station','photographer','admiral','interceptor']);
  const NO_ATTACK = new Set(['shield','sushi','healer','post','smith','photographer','sandbag','hive']);
  const MOUNTS = {drone:'normal',dinosaur:'normal',pirate:'normal',dragon:'builder'};
  const WALLET = window.SONG_DATA.wallet;
  const BALANCE = window.SONG_DATA.balance;
  const CAP = WALLET.caps;
  const COST = WALLET.costs;
  const INCOME = WALLET.income;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const ATTACK_STYLE={archer:'arrow',marksman:'bullet',soldier:'bullet',cavalry:'bullet',bird:'axe',slingshot:'stone',fisher:'hook',healer:'bandage',ninja:'shuriken',tuna:'fish',pottery:'pottery',tank:'cannonball',trooper:'laser',drone:'bullet',sniper:'bullet',submarine:'torpedo',hive:'bee',paper:'paper',pirate:'cannonball',pianist:'note',admiral:'laser',poseidon:'water',mecha:'laser',dragon:'fire',fortress:'cannonball',station:'laser',jet:'missile',interceptor:'missile',popcorn:'popcorn',watcher:'bullet',kettle:'steam',metalboss:'ironball',balloon:'jelly',postbird:'parcel',cloudking:'lightning',bowling:'bowling',surfer:'water'};
  const ANIMATION={commander:{windup:1.5,strike:.36,recover:.55},trinity:{windup:2,strike:.4,recover:.6},springfoot:{windup:.65,strike:.2,recover:.3},tomato:{windup:.85,strike:.25,recover:.35},archer:{windup:.55,strike:.18,recover:.3},marksman:{windup:.85,strike:.14,recover:.45},default:{windup:.26,strike:.16,recover:.24,hurt:.16},normal:{windup:.2,strike:.18,recover:.22},farmer:{windup:.34,strike:.18,recover:.3},sword:{windup:.32,strike:.18,recover:.25},bowling:{windup:.6,strike:.22,recover:.38},soldier:{windup:.3,strike:.13,recover:.3},slingshot:{windup:.4,strike:.16,recover:.32},fisher:{windup:.55,strike:.2,recover:.38},healer:{windup:.36,strike:.2,recover:.32},tank:{windup:.64,strike:.2,recover:.45},pirate:{windup:.58,strike:.2,recover:.42},sniper:{windup:.65,strike:.14,recover:.4},popcorn:{windup:.6,strike:.2,recover:.38},clockking:{windup:1.25,strike:.36,recover:.5},redking:{windup:1.25,strike:.36,recover:.5},kettle:{windup:1.25,strike:.3,recover:.45},demolisher:{windup:.9,strike:.26,recover:.6},pianist:{windup:.42,strike:.2,recover:.35}};
  class Battle {
    constructor({stage,deck,levels={},evolved=false,free=false,itemKey=null,training=false,experiment=false,onCombatEvent=null,onEnd=()=>{},onUpdate=()=>{}}) {
      this.stage=stage; this.deck=Array.from({length:10},(_,i)=>deck[i]||null);
      this.levels=levels; this.evolved=evolved; this.onEnd=onEnd; this.onUpdate=onUpdate;
      this.experiment=experiment;this.combatLog=[];this.logSequence=0;this.onCombatEvent=onCombatEvent;
      const data=window.SONG_DATA;
      this.unitData=Object.fromEntries((Array.isArray(data.units)?data.units:Object.values(data.units)).map(u=>[u.key,u]));
      this.unitData.interceptor={key:'interceptor',name:'소형 요격기',hp:180,damage:95,speed:100,reach:150,interval:1.1,air:true,range:'원거리',lifetime:8};
      this.enemyData=Object.fromEntries([...(Array.isArray(data.enemies)?data.enemies:Object.values(data.enemies)),...(data.divineEnemies||[])].map(e=>[e.key,e]));
      this.money=free?4500:WALLET.initial;this.wallet=free?8:1;this.cannon=.35;
      this.cooldowns=Array(10).fill(0);this.allies=[];this.enemies=[];this.effects=[];this.projectiles=[];
      this.time=0;this.baseMax=10000;this.baseHP=this.baseMax;
      this.itemKey=training?null:(window.SONG_SHOP?.byKey[itemKey]&&window.SONG_SHOP.byKey[itemKey].useAt!=='stage'?itemKey:null);this.itemUsed=false;this.itemActivations=0;this.flagUntil=0;this.walletUpgrades=0;this.baseShield=0;
      if(this.itemKey==='preheat'){this.cannon=1;this.itemUsed=true;}
      if(this.itemKey==='allowance'){this.wallet=1;this.money=500;this.itemUsed=true;}
      if(this.itemKey==='plating'){this.baseShield=this.baseMax*.2;this.itemUsed=true;}
      if(this.itemKey==='full_wallet'){this.wallet=8;this.money=4500;this.itemUsed=true;}
      this.enemyMax=stage.baseHp||1400;this.enemyHP=this.enemyMax;
      this.done=false;this.nextId=1;this.mailbox=null;this.deploymentCount=0;this.kills=0;
      this.events=[];this.eventIndex=0;this.traps=[];this.metrics={damage:0,healing:0,critical:0,shieldBreak:0,grounded:0,transforms:0,deploys:0,cannonHits:0};
      (stage.waves||[]).forEach(w=>{for(let i=0;i<(w.count||1);i++)this.events.push({time:w.time+i*(w.gap||1),key:w.key,x:w.x,ambush:w.ambush});});
      this.events.sort((a,b)=>a.time-b.time);this.tells=(stage.tells||(!experiment?(stage.waves||[]).map(w=>({time:Math.max(0,w.time-3),duration:3,text:(this.enemyData[w.key]?.name||w.key)+(w.count>1?' '+w.count+'마리':'')+' 접근 — 출격을 준비하세요.',gate:true})):[])).map(t=>({...t,shown:false}));this.gateOpenUntil=0;this.activeTell=null;this.divineChain={started:false,spawned:0,defeated:0,activeId:null,trinitySpawned:false,trinityDefeated:false,history:[]};
      this.finalBossKeys=new Set(['redking','metalboss','cloudking']);
      this.commander={key:stage.boss||'redking',spawned:false,count:0,announcedAt:null,spawnedAt:null,castleHPAtSpawn:null,reason:null};
      // The opening alliance commander uses one shared time/HP trigger, not a second wave timer.
      if(stage.id===45)this.events=this.events.filter(e=>e.key!==this.commander.key);
      if(stage.trap) for(let i=0;i<Number(stage.trap);i++)this.traps.push({x:370+i*610/Math.max(1,Number(stage.trap)-1),hp:1,cd:0});
    }
    victoryReady(){return this.enemyHP<=0&&(this.stage.id!==105||this.divineChain.trinityDefeated);}
    get objective(){if(this.stage.id!==105)return '';const c=this.divineChain;if(c.defeated<3)return '연합지휘관 격파 '+c.defeated+'/3'+(this.enemyHP<=0?' · 적 성 파괴 완료':'');if(!c.trinityDefeated)return '최종 목표 — 삼위왕 격파'+(this.enemyHP<=0?' · 적 성 파괴 완료':'');return this.enemyHP>0?'남은 목표 — 적 성 파괴':'모든 목표 달성';}
    spawnDivineCommander(){const c=this.divineChain;if(this.stage.id!==105||c.activeId!==null||c.spawned>=3)return false;c.started=true;c.spawned++;const e=this.make('commander','enemy',1105);e.divineCommander=c.spawned;c.activeId=e.id;c.history.push({type:'commander-spawn',ordinal:c.spawned,id:e.id,time:this.time});this.notice={text:'연합지휘관 '+c.spawned+'/3 등장!',until:this.time+3};return e;}
    spawnTrinity(){const c=this.divineChain;if(this.stage.id!==105||c.trinitySpawned||c.defeated!==3)return false;c.trinitySpawned=true;const e=this.make('trinity','enemy',1105);c.history.push({type:'trinity-spawn',id:e.id,time:this.time});this.notice={text:'최종 목표 — 삼위왕 등장!',until:this.time+4};return e;}
    get cap(){return CAP[this.wallet-1];}
    get income(){return INCOME[this.wallet-1];}
    get upgradeCost(){const raw=COST[this.wallet-1]||0;return this.itemKey==='upgrade_discount'&&this.walletUpgrades<3?raw*.5:raw;}
    get walletLevel(){return this.wallet;}
    record(type,source,target,amount=0,extra={}){const describe=u=>u?{id:u.id,key:u.key,name:u.name||(u.side==='ally'?this.unitData:this.enemyData)[u.key]?.name||u.key,side:u.side}:null;const event={seq:++this.logSequence,time:this.time,type,source:describe(source),target:describe(target),amount,...extra};this.combatLog.push(event);if(this.combatLog.length>2000)this.combatLog.shift();this.onCombatEvent?.(event);return event;}
    spawnCommander(reason){
      if(this.stage.id!==45||this.commander.spawned)return false;
      const c=this.commander;c.spawned=true;c.count++;c.reason=reason;c.announcedAt=this.time;
      this.notice={text:'연합지휘관 등장!',until:this.time+3};
      this.fx(1050,'연합지휘관 등장!','#f4d391',{type:'banner',ttl:3,maxTtl:3});
      // Announce before creating the entity; a lethal crossing cannot skip this entrance.
      if(this.enemyHP<=0)this.enemyHP=1;
      c.castleHPAtSpawn=this.enemyHP;c.spawnedAt=this.time;
      const boss=this.make(c.key,'enemy',1105);boss.commander=true;boss.entranceUntil=this.time+.55;
      return boss;
    }
    damageEnemyCastle(amount){
      const next=Math.max(0,this.enemyHP-amount);
      if(this.stage.id===45){
        if(!this.commander.spawned&&next<=this.enemyMax*.5)this.spawnCommander('castle-half');
        const guard=!this.commander.spawned||this.enemies.some(e=>e.hp>0&&this.finalBossKeys.has(e.key))||this.events.slice(this.eventIndex).some(e=>this.finalBossKeys.has(e.key));
        this.enemyHP=Math.max(guard?1:0,next);
      }else this.enemyHP=next;
    }
    upgrade(){if(this.done||this.wallet>=8||this.money<this.upgradeCost)return false;this.money-=this.upgradeCost;this.wallet++;this.walletUpgrades++;if(this.itemKey==='upgrade_discount'&&this.walletUpgrades>=3)this.itemUsed=true;this.fx(120,'지갑 '+this.wallet+'단계','#e8be69');this.onUpdate(this);return true;}
    deployCost(slot){const u=this.unitData[this.deck[slot]];if(!u)return 0;return this.itemKey==='first_discount'&&!this.itemUsed?u.cost-Math.min(u.cost*.3,500):u.cost;}
    damageAllyCastle(amount){const blocked=Math.min(this.baseShield,amount);this.baseShield-=blocked;this.baseHP=Math.max(0,this.baseHP-Math.max(0,amount-blocked));if(this.itemKey==='emergency'&&!this.itemUsed&&this.baseHP<=this.baseMax*.5){this.itemUsed=true;this.itemActivations++;const before=this.money;this.money=Math.min(this.cap,this.money+500);this.fx(110,'비상 보급 +'+Math.floor(this.money-before)+'송','#e5cd85');}}
    canUseItem(){if(this.done||this.itemUsed)return false;if(this.itemKey==='flag')return true;if(this.itemKey==='whistle')return this.cooldowns.some((cd,i)=>this.deck[i]&&cd>0);if(this.itemKey==='flare')return this.allies.some(a=>a.hp>0&&a.hp<a.maxHP);return false;}
    useItem(slot){if(!this.canUseItem())return false;
      if(this.itemKey==='flag'){this.flagUntil=this.time+5;this.fx(150,'철벽 깃발 · 5초','#b6dfbb');}
      else if(this.itemKey==='whistle'){if(!Number.isInteger(slot)||!this.deck[slot]||!(this.cooldowns[slot]>0))return false;this.cooldowns[slot]=0;this.fx(150,'재출격 준비 완료','#e7d3a0');}
      else if(this.itemKey==='flare'){const targets=this.allies.filter(a=>a.hp>0&&a.hp<a.maxHP).sort((a,b)=>a.hp/a.maxHP-b.hp/b.maxHP||a.id-b.id).slice(0,3);if(!targets.length)return false;for(const a of targets)this.heal(null,a,a.maxHP*.25);}
      else return false;this.itemUsed=true;this.itemActivations++;this.onUpdate(this);return true;}
    fx(x,text,color='#f5deb0',extra={}){this.effects.push({x,y:0,text,color,ttl:1.15,maxTtl:1.15,type:'text',...extra});}
    timing(a){return {...ANIMATION.default,...ANIMATION[a.key]};}
    setAnim(a,state,duration=1,force=false){if(a.animState!==state||force){a.animState=state;a.animTime=0;a.animDuration=duration;}return a;}
    beginAction(a,targets=[],action='attack'){
      if(['windup','strike','recover','hurt'].includes(a.animState))return false;
      const timing=this.timing(a);a.attackTargetId=targets[0]?.id||null;a.attackTargetIds=targets.map(t=>t.id);a.pendingAction=action;
      this.setAnim(a,'windup',timing.windup,true);
      if(a.side==='enemy'&&['clockking','redking','springfoot','tomato','commander','trinity','kettle'].includes(a.key)){a.warning=timing.windup;a.winding=timing.windup;this.fx(a.x,a.key==='kettle'?'김 분출 예고':a.key==='trinity'?'붉은 빛 — 삼위왕 돌진 예고':'태엽 감기 · 돌진 예고','#f0aa7b',{type:'warning',ttl:timing.windup,maxTtl:timing.windup});}
      return true;
    }
    releaseAction(a){
      const entities=[...this.allies,...this.enemies],targets=(a.attackTargetIds||[]).map(id=>entities.find(t=>t.id===id&&t.hp>0)).filter(Boolean);
      const action=a.pendingAction;a.pendingAction=null;a.attackCD=a.interval;a.warning=0;a.winding=0;
      this.setAnim(a,'strike',this.timing(a).strike,true);a.attackFlash=this.timing(a).strike;
      if(action==='base')return this.attackBase(a);
      if(action==='heal'){const t=targets[0];if(t)this.launch(a,t,{style:'bandage',healing:BALANCE.healAmount,homing:true});return;}
      if(action==='smith'){const t=targets[0];if(t){t.buffHits=3;t.gloves=['normal','builder','mole'].includes(t.key);a.specialCD=5;this.fx(t.x,t.gloves?'장갑 · 다음 3회 강화':'다음 3회 강화','#f3cb70');}return;}
      if(action==='rescue'){const t=targets[0];if(t){t.x=Math.max(100,a.x-95);a.specialCD=5;this.fx(t.x,'후방으로 구조','#a8d5cf',{type:'rescue'});}return;}
      if(action==='post'){a.used=true;this.mailbox={x:a.x};this.fx(a.x,'우편함 설치','#a6d4ce');return;}
      if(action==='summon'){a.specialCD=9;for(let i=0;i<2;i++){const craft=this.make('interceptor','ally',a.x+i*22);craft.parentId=a.id;craft.lifetime=8;}this.fx(a.x,'소형 비행체 2대 출격','#a5e0e5',{type:'missile',from:a.x});return;}
      // Melee contact is checked at the strike frame, not when the windup began.
      const reach=a.key==='surfer'?1200:a.key==='paper'?1200:a.key==='pianist'?900:a.reach;
      const valid=targets.filter(t=>this.canHit(a,t)&&Math.abs(t.x-a.x)<=reach+12);
      if(valid.length){if(a.side==='ally')this.attackAlly(a,valid);else this.attackEnemy(a,valid);}
    }
    advanceAnimation(a,dt){
      a.animTime+=dt;
      if(a.animState==='hurt'){
        if(a.animTime>=a.animDuration){const resume=a.animResume;a.animResume=null;if(resume){a.animState=resume.state;a.animTime=resume.time;a.animDuration=resume.duration;}else this.setAnim(a,'idle',1,true);}
        return true;
      }
      if(a.animState==='windup'){if(a.animTime>=a.animDuration)this.releaseAction(a);return true;}
      if(a.animState==='strike'){if(a.animTime>=a.animDuration)this.setAnim(a,'recover',this.timing(a).recover,true);return true;}
      if(a.animState==='recover'){if(a.animTime>=a.animDuration)this.setAnim(a,'idle',1,true);return true;}
      return false;
    }
    launch(source,target,options={}){
      const style=options.style||ATTACK_STYLE[source?.key]||'bullet';
      const flight=options.flight||(['cannonball','popcorn','stone','fish','axe','parcel','ironball','jelly'].includes(style)?'arc':['bowling','pottery'].includes(style)?'roll':['laser','lightning','steam'].includes(style)?'beam':'linear');
      const fromX=options.fromX??source?.x??88,fromY=options.fromY??(source?.air?125:['bowling','pottery'].includes(style)?13:50);
      const targetX=options.targetX??target?.x??1100,targetY=options.targetY??(target?.air?120:['bowling','pottery'].includes(style)?13:38);
      const speed=options.speed??(flight==='beam'?2400:style==='bullet'?800:flight==='arc'?330:style==='bowling'?270:430);
      const distance=Math.hypot(targetX-fromX,targetY-fromY);const duration=options.duration??Math.max(flight==='beam'?.11:.16,distance/speed);
      const p={id:this.nextId++,sourceKey:source?.key||'castle',sourceSide:source?.side||'ally',fromX,fromY,x:fromX,y:fromY,targetX,targetY,targetId:target?.id??null,speed,flight,duration,elapsed:0,progress:0,style,arcHeight:flight==='arc'?Math.min(125,35+distance*.15):0,radius:options.radius||0,damage:options.damage??source?.damage??0,critical:!!options.critical,healing:options.healing||0,hitIds:[],...options,_source:source,_target:target};
      if(source?.side==='enemy'&&source.miss&&source.reach>100){p.missed=true;source.miss=false;}
      this.projectiles.push(p);return p;
    }
    deal(source,target,amount,critical=false,options={}){
      const style=options.style||ATTACK_STYLE[source?.key];
      if(style)return this.launch(source,target,{damage:amount,critical,style,...options});
      const damage=this.hit(source,target,amount,critical);if(options.onImpact)options.onImpact(target);return damage;
    }
    projectileImpact(p){
      const source=p._source,target=p._target;
      if(p.missed){this.fx(p.targetX,'빗나감','#bbb');return;}
      if(p.healing){if(target&&target.hp>0&&Math.abs(target.x-p.targetX)<65)this.heal(source,target,p.healing);return;}
      if(p.base){if(p.sourceSide==='ally')this.damageEnemyCastle(p.damage);else this.damageAllyCastle(p.damage);this.fx(p.targetX,'성 -'+Math.round(p.damage),'#efc98e');return;}
      const pool=p.sourceSide==='ally'?this.enemies:this.allies;
      const attackSource=source?{...source,key:p.sourceKey,side:p.sourceSide}:null;
      const valid=t=>t.hp>0&&!t.hidden&&(!attackSource||this.canHit(attackSource,t))&&(!p.groundOnly||!t.air);
      const victims=p.radius>0?pool.filter(t=>valid(t)&&Math.abs(t.x-p.targetX)<=p.radius):target&&valid(target)&&Math.abs(target.x-p.targetX)<(p.collisionRadius||55)?[target]:[];
      for(const t of victims){if(t.key==='submarine'&&t.submerged)continue;let critical=p.critical;if(p.criticalEvery&&source){source.confirmedHits=(source.confirmedHits||0)+1;critical=source.confirmedHits%p.criticalEvery===0;}this.hit(source,t,p.damage,critical,{ignoreMiss:true});if(p.onImpact)p.onImpact(t);if(p.cannon)this.metrics.cannonHits++;}
      if(p.radius>0)this.fx(p.targetX,'','#e7be82',{type:'explosion',radius:p.radius,ttl:.4,maxTtl:.4,y:p.targetY});
      if(p.cannon&&p.targetX>1000)this.damageEnemyCastle(180);
    }
    advanceProjectiles(dt){
      for(const p of this.projectiles){
        const oldX=p.x;p.elapsed+=dt;p.progress=clamp(p.elapsed/p.duration,0,1);
        if(p.homing&&p._target?.hp>0){p.targetX=p._target.x;p.targetY=p._target.air?120:38;}
        p.x=p.fromX+(p.targetX-p.fromX)*p.progress;p.y=p.fromY+(p.targetY-p.fromY)*p.progress+Math.sin(p.progress*Math.PI)*p.arcHeight;
        if(p.style==='bowling'){
          const candidates=(p.sourceSide==='ally'?this.enemies:this.allies).filter(t=>t.hp>0&&!t.hidden&&!t.air&&!p.hitIds.includes(t.id)&&t.x>=Math.min(oldX,p.x)-17&&t.x<=Math.max(oldX,p.x)+17).sort((a,b)=>p.targetX>=p.fromX?a.x-b.x:b.x-a.x);
          for(const t of candidates){if(p.hitIds.length>=3)break;this.hit(p._source,t,p.damage*Math.pow(.72,p.hitIds.length),false,{projectileId:p.id});p.hitIds.push(t.id);}
          if(p.hitIds.length>=3)p.finished=true;
        }
        if(p.progress>=1&&!p.finished){if(p.style!=='bowling')this.projectileImpact(p);p.finished=true;}
      }
      this.projectiles=this.projectiles.filter(p=>!p.finished);
    }
    attackBase(a){
      if(this.experiment)return;
      const x=a.side==='ally'?1130:70,damage=a.damage*(a.buffHits>0?1.8:1);if(a.buffHits>0)a.buffHits--;
      const style=ATTACK_STYLE[a.key];
      if(style)this.launch(a,null,{style,targetX:x,targetY:60,damage,base:true});
      else {if(a.side==='ally')this.damageEnemyCastle(damage);else this.damageAllyCastle(damage);this.fx(x,'성 -'+Math.round(damage),'#efc98e');}
    }
    make(key,side,x){
      const original=(side==='ally'?this.unitData:this.enemyData)[key];if(!original)return null;const d={...original,...(side==='enemy'?this.stage.enemyOverrides?.[key]:null)};
      const level=side==='ally'?(Number(this.levels[key])||1):1;
      const mult=side==='ally'?1+(level-1)*.12:1;
      const u={...d,id:this.nextId++,key,side,x,hp:d.hp*mult,maxHP:d.hp*mult,damage:d.damage*mult*(side==='enemy'?(this.stage.enemyAttackMultiplier||1):1),enemyDamageMultiplier:side==='enemy'?(this.stage.enemyAttackMultiplier||1):1,speed:d.speed||24,reach:d.reach||45,interval:d.interval||1.4,attackCD:.2,age:0,hits:0,air:!!d.air,originalAir:!!d.air,grounded:0,stun:0,slow:0,buffHits:0,shield:0,used:false,phase:0,specialCD:0,attackFlash:0,knockResist:false,animState:'idle',animTime:0,animDuration:1,attackTargetId:null};
      if(side==='ally'){
        if(['bird','jet','station'].includes(key))u.air=u.originalAir=true;
        if(key==='shield'&&(this.evolved===true||this.evolved==='shield'||this.evolved?.shield)){u.maxHP*=1.4;u.hp=u.maxHP;u.evolved=true;u.knockResist=true;}
        if(key==='mole'){u.x=1010;u.hidden=2;this.fx(u.x,'땅굴 출현','#d4b070');}
        if(key==='sniper')u.reach=1100;
        if(key==='pirate')u.mount='ship';
        if(key==='submarine')u.submerged=true;
      } else {
        if(key==='snail')u.shield=d.hp*.6;
        if(['watcher','balloon','bat','postbird','cloudking'].includes(key))u.air=u.originalAir=true;
        if(key==='metalmole'){u.hidden=2;const front=this.allies.filter(a=>!a.air).sort((a,b)=>b.x-a.x)[0];u.x=front?Math.min(1080,front.x+50):780;}
      }
      (side==='ally'?this.allies:this.enemies).push(u);return u;
    }
    deploy(slot){
      const key=this.deck[slot],d=this.unitData[key];
      const price=this.deployCost(slot);
      if(this.done||!d||this.cooldowns[slot]>0||this.money<price||this.allies.length>=100)return false;
      this.money-=price;this.cooldowns[slot]=d.cooldown||4;if(this.itemKey==='first_discount'&&!this.itemUsed){this.itemUsed=true;this.itemActivations++;}
      let x=92;if(d.rarity==='노멀'&&this.mailbox){x=this.mailbox.x;this.fx(x,'우편 출격','#a3dbd3');this.mailbox=null;}
      const u=this.make(key,'ally',x);this.deploymentCount++;this.metrics.deploys++;
      this.activateDeployment(u);
      this.onUpdate(this);return u;
    }
    activateDeployment(u){if(u?.key==='admiral'&&!u.used){for(let i=0;i<3;i++)this.make('trooper','ally',u.x-15*i);u.used=true;this.fx(u.x,'트루퍼 3명 소환','#a3dbd3');}}
    fire(){
      if(this.done||this.cannon<1)return false;this.cannon=0;
      const target=this.enemies.filter(e=>e.hp>0&&!e.hidden).sort((a,b)=>a.x-b.x)[0];
      const x=target?target.x:1060;this.fx(92,'성 대포 발사','#ffe1a0',{type:'muzzle',ttl:.4,maxTtl:.4});
      this.launch(null,target,{style:'cannonball',fromX:92,fromY:90,targetX:x,targetY:target?.air?120:30,damage:BALANCE.cannonDamage,radius:160,cannon:true,speed:550});
      this.onUpdate(this);return true;
    }
    canHit(a,t){return !t.hidden&&t.hp>0&&(a.key!=='interceptor'||t.air)&&(!t.air||a.side==='enemy'||AIR_ATTACK.has(a.key)||a.air);}
    nearby(a,reach=a.reach){return (a.side==='ally'?this.enemies:this.allies).filter(t=>this.canHit(a,t)&&Math.abs(t.x-a.x)<=reach).sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x));}
    knock(t,amount,source){
      if(t.knockResist){t.knockResist=false;this.fx(t.x,'넉백 저항','#b6e2d3');return;}
      t.x=clamp(t.x+(t.side==='ally'?-amount:amount),90,1110);t.stun=Math.max(t.stun,.3);
      if(t.key==='spring'&&source&&source.hp>0){t.x=clamp(source.x-35,90,1100);this.hit(t,source,t.damage*2,false);this.fx(t.x,'용수철 반격','#f5d991');}
    }
    hit(source,target,amount,critical=false,options={}){
      if(!target||target.hp<=0||target.hidden)return 0;
      if(target.key==='submarine'&&target.submerged)return 0;
      if(!options.ignoreMiss&&source?.side==='enemy'&&source.miss&&source.reach>100){source.miss=false;this.fx(target.x,'빗나감','#bbb');return 0;}
      if(target.shield>0){
        if(source?.key==='demolisher'){this.record('shield-break',source,target,target.shield);target.shield=0;this.metrics.shieldBreak++;this.fx(target.x,'보호막 파괴','#f2bb77',{type:'break'});}
        else {const blocked=Math.min(target.shield,amount);target.shield-=blocked;amount-=blocked;this.record('shield',source,target,blocked,{critical});if(target.shield===0){this.record('shield-break',source,target,blocked,{critical});this.metrics.shieldBreak++;}this.fx(target.x,'보호막','#b6d9e9');if(amount<=0)return 0;}
      }
      const armored=target.armor||target.attr==='메탈 적';
      let dealt=armored&&!critical?Math.max(1,amount*BALANCE.armorMultiplier):amount;
      if(target.key==='trooper')dealt*=.5;
      if(target.side==='ally'&&this.time<this.flagUntil)dealt*=.7;
      const actual=Math.min(target.hp,dealt);target.hp-=dealt;target.hits++;target.hurt=.25;this.record('damage',source,target,actual,{critical,raw:dealt,projectileId:options.projectileId});
      if(dealt>0&&target.hp>0&&target.animState!=='hurt'){
        target.animResume={state:target.animState||'idle',time:target.animTime||0,duration:target.animDuration||1};
        this.setAnim(target,'hurt',this.timing(target).hurt,true);
      }
      if(source?.side==='ally')this.metrics.damage+=dealt;
      if(critical){this.metrics.critical++;this.fx(target.x,'크리티컬 '+Math.round(dealt),'#ffe19a',{type:'critical'});}
      else this.fx(target.x,String(Math.round(dealt)),target.side==='enemy'?'#ffe1a0':'#ef9c88',{ttl:.7,maxTtl:.7});
      if(target.key==='sandbag'&&target.hits%3===0&&source&&source.hp>0){this.hit(target,source,target.damage*2,false);this.fx(target.x,'샌드백 반격','#dcc4ef');}
      if(target.key==='hive'&&source&&source.hp>0){this.launch(target,source,{style:'bee',damage:target.damage,homing:true});this.fx(target.x,'벌 떼 출격','#f2d67a',{type:'bees'});}
      if(target.key==='jet'&&target.hp>0&&target.hp/target.maxHP<=.03&&!target.used){target.used=true;const foes=this.enemies.filter(e=>e.air);foes.forEach(e=>this.hit(target,e,target.damage*5,false));this.fx(target.x,'마지막 돌진','#ffd283');target.hp=0;}
      if(target.hp<=0&&target.side==='ally'&&MOUNTS[target.key]&&!target.transformed){
        const old=target.key;const next=MOUNTS[old],d=this.unitData[next];target.transformed=true;
        Object.assign(target,{key:next,transformedFrom:old,hook:old==='pirate',name:old==='pirate'?'송해적 (갈고리)':d.name,hp:d.hp,maxHP:d.hp,damage:old==='pirate'?90:d.damage,reach:old==='pirate'?65:d.reach,interval:d.interval,speed:d.speed,air:false,originalAir:false,mount:null});
        this.metrics.transforms++;this.fx(target.x,'탈것 파괴 · '+target.name,'#e7c4a3',{type:'transform'});
      }
      return dealt;
    }
    heal(a,t,amount){const n=Math.min(amount,t.maxHP-t.hp);if(n<=0||t.hp<=0)return;t.hp+=n;this.record('heal',a,t,n);this.metrics.healing+=n;this.fx(t.x,'+'+Math.round(n),'#9be1b8',{type:'heal'});}
    allySpecial(a,dt){
      if(a.key==='submarine')a.submerged=a.age>=(a.exposedUntil||0)&&a.age%6<4;
      if(a.key==='thief'&&a.used){this.setAnim(a,'move');a.x-=a.speed*dt;if(a.x<=100){this.money=Math.min(this.cap,this.money+600);this.fx(a.x,'+600송 귀환','#e9c879');a.hp=0;}return true;}
      if(a.key==='healer'){
        const t=this.allies.filter(t=>t!==a&&t.hp>0&&t.hp<t.maxHP&&Math.abs(t.x-a.x)<180).sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x))[0];
        if(t){if(a.attackCD<=0)this.beginAction(a,[t],'heal');else this.setAnim(a,'idle');return true;}
      }
      if(a.key==='smith'&&a.specialCD<=0){const t=this.allies.filter(t=>t!==a&&t.hp>0&&t.reach<170&&t.damage>0&&t.buffHits<=0&&Math.abs(t.x-a.x)<210).sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x))[0];if(t){this.beginAction(a,[t],'smith');return true;}}
      if(a.key==='forklift'&&a.specialCD<=0){const t=this.allies.filter(t=>t!==a&&t.hp>0&&t.hp/t.maxHP<.65&&t.x>a.x&&t.x-a.x<190).sort((x,y)=>x.hp/x.maxHP-y.hp/y.maxHP)[0];if(t){this.beginAction(a,[t],'rescue');return true;}}
      if(a.key==='post'&&!a.used&&a.x>350){this.beginAction(a,[],'post');return true;}
      if(a.key==='fortress'){const occupied=this.allies.filter(t=>t.hp>0&&t.carriedBy===a.id).length;const riders=this.allies.filter(t=>t!==a&&t.hp>0&&t.range==='원거리'&&Math.abs(t.x-a.x)<160&&!t.carriedBy).slice(0,Math.max(0,2-occupied));for(const t of riders)t.carriedBy=a.id;}
      if(a.key==='station'&&a.specialCD<=0){this.beginAction(a,[],'summon');return true;}
      if(a.key==='cleaner'){for(const t of this.traps)if(t.hp>0&&Math.abs(t.x-a.x)<100){t.hp=0;this.fx(t.x,'함정 흡입','#b4dbd4');}}
      if(a.key==='jet'&&a.hp/a.maxHP<=.03&&!a.used&&a.hp>0){a.used=true;this.enemies.forEach(e=>this.hit(a,e,a.damage*4,false));a.hp=0;this.fx(a.x,'마지막 돌진','#ffe093');}
      return false;
    }
    attackAlly(a,targets){
      let t=targets[0];if(!t)return;
      const originalDamage=a.damage;
      if(a.buffHits>0){a.damage*=1.8;a.buffHits--;this.fx(a.x,'강화 공격','#f0d27c');}
      try {
      a.attackCD=a.interval;a.attackFlash=.28;
      const key=a.key;
      if(key==='submarine'){a.submerged=false;a.exposedUntil=a.age+1.2;this.fx(a.x,'잠망경 · 어뢰 발사','#a5d6d8');}
      if(key==='demolisher')for(const trap of this.traps)if(trap.hp>0&&Math.abs(trap.x-a.x)<=a.reach){trap.hp=0;this.fx(trap.x,'설치물 파괴','#f2bb77');}
      if(key==='healer'||key==='smith'||key==='post'||key==='shield'||key==='sushi'||key==='sandbag'||key==='hive')return;
      if(key==='photographer'){targets.slice(0,5).forEach(e=>{e.miss=true;});this.fx(t.x,'플래시 · 다음 원거리 빗나감','#fff6dc',{type:'flash',radius:200});return;}
      if(key==='slingshot')t=targets[1]||t;
      if(key==='fisher'){t=targets[1]||t;this.launch(a,t,{style:'hook',damage:a.damage,onImpact:e=>{e.x=Math.max(a.x+50,Math.min(...this.enemies.filter(v=>!v.air&&v.hp>0).map(v=>v.x),e.x)-15);this.fx(e.x,'낚아채기','#c3dfd8',{type:'hook',from:a.x});}});return;}
      if(key==='astronaut'){
        t=targets.find(e=>e.originalAir)||t;
        if(t.originalAir){t.grounded=6;t.air=false;t.stun=.7;this.metrics.grounded++;this.record('ground',a,t,6);this.fx(t.x,'추락 · 6초','#a8e5ef',{type:'ground'});}
        a.x=Math.min(t.x-35,a.x+65);
      }
      if(key==='ninja'&&!a.used){a.used=true;a.x=Math.min(1090,t.x+25);this.fx(a.x,'전열 침투','#c8bee5');}
      if(key==='thief'){a.used=true;this.fx(t.x,'주머니 털기','#e1c37b');return;}
      if(key==='domino'&&!a.used){a.used=true;a.dominoAt=a.x+55;this.fx(a.dominoAt,'도미노 설치','#e2d4ad',{type:'domino'});return;}
      if(key==='domino'&&a.used){const victim=this.enemies.find(e=>e.hp>0&&!e.air&&Math.abs(e.x-a.dominoAt)<100);if(victim){this.enemies.filter(e=>!e.air&&Math.abs(e.x-(a.dominoAt+110))<130).forEach(e=>this.hit(a,e,a.damage*3,false));this.fx(a.dominoAt,'도미노 연쇄','#e6c995',{type:'explosion',radius:120});a.hp=0;}return;}
      if(key==='poseidon'&&!a.used){a.used=true;this.enemies.forEach(e=>{this.deal(a,e,a.damage*2,false,{style:'water',speed:650,homing:true,onImpact:t=>this.knock(t,1100-t.x,a)});});this.fx(a.x,'대홍수','#92dbdf',{type:'wave',radius:600});}
      if(key==='paper'){
        const all=this.enemies.filter(e=>e.hp>0&&!e.hidden);const ground=all.filter(e=>!e.air).sort((x,y)=>x.x-y.x);const air=all.find(e=>e.air);
        [ground[0],ground[ground.length-1],air].filter(Boolean).forEach(e=>this.deal(a,e,a.damage,false,{style:'paper',homing:true}));return;
      }
      if(key==='surfer'){this.enemies.filter(e=>!e.hidden&&e.hp>0).forEach(e=>this.deal(a,e,a.damage,false,{style:'water',speed:500}));this.fx(a.x,'전장 파동','#8fdad8',{type:'wave',radius:600});return;}
      if(key==='pianist'){const bands=[150,340,900];a.phase=(a.phase||0)%3;const band=bands[a.phase];const amount=a.damage*(a.phase===2?2:1);this.enemies.filter(e=>!e.air&&Math.abs(e.x-a.x)<=band).forEach(e=>this.deal(a,e,amount,false,{style:'note',speed:500}));this.fx(a.x,['근거리 음파','중거리 음파','저음 · 원거리'][a.phase],'#d5b8df',{type:'sound',radius:band});a.phase++;return;}
      if(key==='bowling'){this.launch(a,null,{style:'bowling',fromX:a.x+14,fromY:13,targetX:Math.min(1160,a.x+a.reach+220),targetY:13,groundOnly:true,damage:a.damage,speed:270});return;}
      if(key==='delivery'||key==='bomb'){this.enemies.filter(e=>!e.air&&Math.abs(e.x-t.x)<(key==='bomb'?180:100)).forEach(e=>this.hit(a,e,a.damage*(key==='bomb'?4:3),false));this.fx(t.x,'자폭','#ffd3a4',{type:'explosion',radius:160});a.hp=0;return;}
      if(key==='dancer'){targets.filter(e=>!e.air).slice(0,4).forEach(e=>this.hit(a,e,a.damage,false));a.x=Math.max(90,a.x-65);this.fx(a.x,'윈드밀 · 문워크','#d6b9df');return;}
      const splash=['tank','tuna','pirate','dragon','mecha','rabbit','poseidon','demolisher','fortress'];
      if(splash.includes(key)){
        const radius={tank:100,tuna:55,pirate:120,dragon:160,mecha:70,rabbit:100,poseidon:170,demolisher:60,fortress:110}[key];
        const onImpact=e=>{if(key==='rabbit'){e.stun=1.4;this.fx(e.x,'찰떡 속박','#e6d0e5');}if(key==='poseidon')e.slow=2;};
        const style=key==='mecha'&&t.air?'missile':ATTACK_STYLE[key];
        if(style)this.launch(a,t,{style,damage:a.damage,radius,onImpact,homing:['missile','water','fire'].includes(style)});
        else this.enemies.filter(e=>this.canHit(a,e)&&Math.abs(e.x-t.x)<radius).forEach(e=>{this.hit(a,e,a.damage,false);onImpact(e);});
        if(!style)this.fx(t.x,'범위 공격','#ead0a4',{type:'explosion',radius});
      }else {
        const critical=key==='drone'||key==='sniper';this.deal(a,t,a.damage,critical,{criticalEvery:key==='archer'?3:key==='marksman'?2:0});
      }
      } finally {a.damage=originalDamage;}
    }
    attackEnemy(a,targets){
      let t=targets[0];if(!t)return;
      if(a.key==='watcher')t=targets.find(e=>e.key==='drone')||t;
      if(a.key==='bat')t=targets.filter(e=>NO_ATTACK.has(e.key)).sort((x,y)=>x.x-y.x)[0]||targets.sort((x,y)=>x.x-y.x)[0];
      a.winding=0;a.warning=0;a.attackCD=a.interval;a.attackFlash=.35;
      if(['clockking','redking','springfoot','tomato','commander','trinity'].includes(a.key)){
        a.x=Math.max(100,Math.min(a.x,t.x+40));this.knock(t,['redking','commander','trinity'].includes(a.key)?150:80,a);this.fx(t.x,'돌진','#f1ad8d',{type:'charge'});
      }
      const splash=['popcorn','kettle','metalboss','postbird','cloudking','redking','commander','trinity'].includes(a.key);
      const style=ATTACK_STYLE[a.key];
      if(style)this.launch(a,t,{style,damage:a.damage,radius:splash?(a.key==='metalboss'?170:110):0});
      else {const victims=splash?targets.filter(u=>Math.abs(u.x-t.x)<110):[t];for(const victim of victims)this.hit(a,victim,a.damage,false);}
      if(a.key==='ember')this.hit(a,t,a.damage*.55,false);
    }
    stepEntity(a,dt){
      if(a.hp<=0)return;a.age+=dt;a.attackCD-=dt;a.attackFlash=Math.max(0,(a.attackFlash||0)-dt);a.hurt=Math.max(0,(a.hurt||0)-dt);a.warning=Math.max(0,(a.warning||0)-dt);if(a.animState==='move')a.walkTime=(a.walkTime||0)+dt;
      if(a.lifetime&&a.age>=a.lifetime){a.hp=0;return;}
      if(a.hidden){a.hidden-=dt;if(a.hidden<=0){a.hidden=0;this.fx(a.x,'땅굴 출현','#d7bb8a');}return;}
      if(a.grounded>0){a.grounded-=dt;if(a.grounded<=0)a.air=a.originalAir;}
      a.slow=Math.max(0,a.slow-dt);a.stun=Math.max(0,a.stun-dt);a.specialCD-=dt;
      if(a.side==='enemy'){
        if(a.key==='transport'&&a.specialCD<=0){a.specialCD=7;this.make('screw','enemy',a.x-25);this.fx(a.x,'나사쫄병 하차','#d8c59a');}
        if(a.key==='clockking'&&a.hp<a.maxHP*.5&&!a.used){a.used=true;for(let i=0;i<3;i++)this.make('springfoot','enemy',a.x+i*20);this.fx(a.x,'스프링발 소환','#e9b985');}
      }
      if(a.stun>0){if(a.animState!=='hurt'){a.animResume={state:'idle',time:0,duration:1};this.setAnim(a,'hurt',this.timing(a).hurt,true);}return;}
      if(this.advanceAnimation(a,dt))return;
      if(a.side==='ally'&&this.allySpecial(a,dt))return;
      if(a.carriedBy){const f=this.allies.find(u=>u.id===a.carriedBy&&u.hp>0);if(f)a.x=f.x-20;else a.carriedBy=null;}
      const canAir=a.side==='enemy'||AIR_ATTACK.has(a.key)||a.air;
      let reach=a.reach;
      if(a.key==='surfer')reach=1200;
      if(a.key==='paper')reach=800;
      if(a.key==='pianist')reach=900;
      if(a.key==='bat')reach=180;
      if(a.key==='hive')reach=45;
      let targets=this.nearby(a,reach);
      if(a.key==='bat'){
        const rear=this.allies.filter(t=>t.hp>0&&!t.hidden).sort((x,y)=>(NO_ATTACK.has(x.key)?0:1)-(NO_ATTACK.has(y.key)?0:1)||x.x-y.x)[0];
        if(rear)targets=targets.filter(t=>t.id===rear.id);
      }
      if(a.key==='watcher'){
        const drone=this.allies.filter(t=>t.hp>0&&t.key==='drone').sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x))[0];
        if(drone)targets=targets.filter(t=>t.id===drone.id);
      }
      if(targets.length){
        if(a.side==='ally'&&NO_ATTACK.has(a.key)&&a.key!=='photographer'){this.setAnim(a,'idle');return;}
        if(a.attackCD<=0)this.beginAction(a,targets);else this.setAnim(a,'idle');
        return;
      }
      const dir=a.side==='ally'?1:-1;
      const baseDistance=a.side==='ally'?1130-a.x:a.x-70;
      const dontAttack=NO_ATTACK.has(a.key)||a.key==='mole'||a.key==='domino'||a.key==='hive'||a.key==='interceptor';
      if(!this.experiment&&baseDistance<=Math.max(60,a.reach)&&!dontAttack){
        if(a.attackCD<=0)this.beginAction(a,[],'base');else this.setAnim(a,'idle');
        return;
      }
      if(a.key==='sniper'||(a.key==='post'&&a.used)||a.carriedBy){this.setAnim(a,'idle');return;}
      if(a.key==='domino'&&a.used){this.setAnim(a,'idle');return;}
      if(a.key==='mole'&&a.x>=1045){this.setAnim(a,'idle');return;}
      // Frontline blockers hold even when they have no direct attack.
      const collision=(a.side==='ally'?this.enemies:this.allies).find(t=>t.hp>0&&!t.hidden&&!t.air&&!a.air&&Math.abs(t.x-a.x)<24);
      if(collision){this.setAnim(a,'idle');return;}
      const backLimit=a.side==='ally'?1080:115;
      this.setAnim(a,'move');
      a.x=clamp(a.x+dir*a.speed*dt*(a.slow>0?.7:1),90,1110);
      if(dontAttack&&((dir>0&&a.x>backLimit)||(dir<0&&a.x<backLimit))){a.x=backLimit;this.setAnim(a,'idle');}
    }
    cleanDead(){
      for(const a of this.allies.filter(a=>a.hp<=0&&!a.deathHandled)){
        a.deathHandled=true;
        if(a.key==='pottery'){
          const targets=this.enemies.filter(e=>e.hp>0&&!e.air&&Math.abs(e.x-a.x)<200).sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x));
          for(let i=0;i<2;i++){const t=targets[i%Math.max(1,targets.length)];if(t)this.launch(a,t,{style:'pottery',small:true,fromX:a.x+i*16,fromY:12,targetY:12,damage:a.damage*1.25,speed:330});this.fx(a.x+i*30,'작은 항아리 돌진','#dfbd99',{type:'pottery'});}
        }
      }
      for(const e of this.enemies.filter(e=>e.hp<=0&&!e.deathHandled)){e.deathHandled=true;if(this.stage.id===105){if(e.divineCommander){this.divineChain.defeated++;this.divineChain.activeId=null;this.divineChain.history.push({type:'commander-defeated',id:e.id,time:this.time});if(this.divineChain.defeated<3)this.spawnDivineCommander();else this.spawnTrinity();}if(e.key==='trinity'){this.divineChain.trinityDefeated=true;this.divineChain.history.push({type:'trinity-defeated',time:this.time});}} this.money=Math.min(this.cap,this.money+(e.reward||35));this.kills++;this.fx(e.x,'+'+(e.reward||35)+'송','#ddc477');}
      this.allies=this.allies.filter(a=>a.hp>0);this.enemies=this.enemies.filter(e=>e.hp>0);
    }
    update(dt){
      if(this.done)return;dt=clamp(dt,0,.1);this.time+=dt;this.money=Math.min(this.cap,this.money+this.income*dt);this.cannon=Math.min(1,this.cannon+dt/BALANCE.cannonCharge);
      this.cooldowns=this.cooldowns.map(c=>Math.max(0,c-dt));
      this.effects.forEach(e=>e.ttl-=dt);this.effects=this.effects.filter(e=>e.ttl>0).slice(-100);
      for(const tell of this.tells)if(!tell.shown&&tell.time<=this.time){tell.shown=true;this.activeTell={...tell,until:this.time+tell.duration};this.notice={text:tell.text,until:this.time+tell.duration};if(tell.gate)this.gateOpenUntil=this.time+tell.duration;this.record('warning',null,null,0,{text:tell.text,x:tell.x});}
      while(this.eventIndex<this.events.length&&this.events[this.eventIndex].time<=this.time){const ev=this.events[this.eventIndex++];if(this.stage.id===105&&ev.key==='commander'){this.spawnDivineCommander();continue;}const e=this.make(ev.key,'enemy',ev.x??1105);if(ev.ambush){e.x=ev.x;e.hidden=0;this.fx(e.x,'매복 출현!','#eac27b');this.record('ambush',e,null,0,{x:e.x});}}
      if(this.stage.id===45&&!this.commander.spawned){
        if(this.enemyHP<=this.enemyMax*.5)this.spawnCommander('castle-half');
        else if(this.time>=15-1e-8)this.spawnCommander('time');
      }
      for(const t of this.traps){t.cd-=dt;if(t.hp<=0||t.cd>0)continue;const victim=this.allies.find(a=>!a.air&&a.hp>0&&Math.abs(a.x-t.x)<30);if(victim){t.cd=2;this.hit(null,victim,BALANCE.trapDamage,false);this.fx(t.x,'바닥 함정','#ddb07d');}}
      // Copies prevent summons from taking an extra action on the frame in which they appear.
      for(const a of [...this.allies])this.stepEntity(a,dt);
      for(const e of [...this.enemies])this.stepEntity(e,dt);
      this.advanceProjectiles(dt);
      this.cleanDead();
      // The alliance's later waves are released by battlefield progress as well as by time.
      // Its castle cannot end the final battle while an announced boss is still alive.
      if(this.stage.id===45){
        const pending=this.events.slice(this.eventIndex);
        const nextBoss=pending.find(e=>this.finalBossKeys.has(e.key));
        const livingBoss=this.enemies.some(e=>this.finalBossKeys.has(e.key));
        const threshold=nextBoss?.key==='cloudking' ? .35 : .7;
        if(nextBoss&&this.commander.spawned&&(this.enemyHP<this.enemyMax*threshold||(!livingBoss&&this.time>25))){
          const offset=Math.max(0,nextBoss.time-this.time-1);
          for(let i=this.eventIndex;i<this.events.length;i++)this.events[i].time=Math.max(this.time+.1,this.events[i].time-offset);
        }
        if(this.enemyHP<=0&&(nextBoss||livingBoss)){
          this.enemyHP=1;
          if(!this.castleGuardShown||this.time-this.castleGuardShown>5){this.castleGuardShown=this.time;this.fx(1090,'연합 지휘관을 먼저 격파','#eec188');}
        }
      }
      if(this.stage.boss&&this.stage.id!==45&&this.stage.id!==105){
        const pendingBoss=this.events.slice(this.eventIndex).find(e=>e.key===this.stage.boss);
        const aliveBoss=this.enemies.some(e=>e.key===this.stage.boss);
        if(pendingBoss&&this.enemyHP<this.enemyMax*.6){
          const offset=Math.max(0,pendingBoss.time-this.time-1);
          for(let i=this.eventIndex;i<this.events.length;i++)this.events[i].time=Math.max(this.time+.1,this.events[i].time-offset);
        }
        if(this.enemyHP<=0&&(pendingBoss||aliveBoss))this.enemyHP=1;
      }
      if(!this.experiment&&(this.victoryReady()||this.baseHP<=0)){this.done=true;this.onEnd(this.baseHP>0&&this.victoryReady());}
      this.onUpdate(this);
    }
  }
  window.Battle=Battle;
  window.BATTLE_ANIMATION=ANIMATION;
  window.BATTLE_BALANCE={walletCaps:CAP,upgradeCosts:COST,incomePerSecond:INCOME,initialMoney:WALLET.initial,cannonDamage:BALANCE.cannonDamage,cannonChargeSeconds:BALANCE.cannonCharge,armorMultiplier:BALANCE.armorMultiplier,healAmount:BALANCE.healAmount,trapDamage:BALANCE.trapDamage,levelGrowth:.12};
})();
