(() => {
'use strict';const D=window.SONG_DATA;
function passedStage(save,id){return save.cleared.includes(id)||(save.passed||[]).includes(id);}
function unlockedStage(save,id){return id===1||passedStage(save,id-1)||passedStage(save,id);}
const unlockAttributes=new Set(['빨간 적','메탈 적','떠 있는 적']);
function counters(stage){const set=new Set();for(const key of stage.enemies){const e=D.enemies.find(e=>e.key===key);if(unlockAttributes.has(e?.attr))set.add(e.attr);if(e?.armor)set.add('메탈 적');if(e?.air)set.add('떠 있는 적');}return [...set];}
function prepare(save,id){if(!Number.isInteger(id)||id<1||id>45||!unlockedStage(save,id))return [];const stage=D.stages.find(s=>s.id===id);if(!stage)return [];const attrs=counters(stage);const added=D.units.filter(u=>u.target.some(t=>attrs.includes(t))&&!save.unlocked.includes(u.key)).map(u=>u.key);if(added.length){save.preUnlockedByStage??={};save.unlocked.push(...added);save.preUnlockedByStage[id]=[...new Set([...(save.preUnlockedByStage[id]||[]),...added])];}return added;}
function rewardXP(save,id){const rewards=D.rewards[id]||[],claimed=save.passRewardClaims?.[id]||[];return rewards.filter(k=>save.unlocked.includes(k)&&!claimed.includes(k)).length*120;}
function normalize(save){save.passed=[...new Set((Array.isArray(save.passed)?save.passed:[]).filter(id=>Number.isInteger(id)&&id>=1&&id<=44))];const old=save.passRewardClaims||{};save.passRewardClaims=Object.fromEntries(save.passed.map(id=>[id,(D.rewards[id]||[]).filter(k=>(old[id]||[]).includes(k))]));return save;}
function passEligible(save,id){return Number.isInteger(id)&&id>=1&&id<=44&&!!D.stages.find(s=>s.id===id)&&unlockedStage(save,id)&&!passedStage(save,id);}
function canUsePass(save,id){return passEligible(save,id)&&(save.inventory?.stage_pass||0)>0;}
function usePass(save,id){if(!canUsePass(save,id))return false;
  // Marking passage and consuming stock are synchronous; repeated calls fail eligibility.
  save.inventory.stage_pass--;save.passed??=[];save.passed.push(id);
  const rewards=D.rewards[id]||[],newUnits=rewards.filter(k=>!save.unlocked.includes(k));save.unlocked.push(...newUnits);
  save.passRewardClaims??={};save.passRewardClaims[id]=rewards.slice();
  const counters=prepare(save,id+1);return{id,newUnits,counters};
}
window.SONG_PROGRESSION={prepare,counters,unlockedStage,passedStage,rewardXP,normalize,passEligible,canUsePass,usePass,duplicateXP:120};
})();
