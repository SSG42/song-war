/* Explicit ID -> supplied battlefield art and card portrait. No generic art. */
(() => {
'use strict';
const revision='art-20261216-3',byId={},byName={},images={},errors=[];
const url=p=>p?new URL(p+'?v='+revision,document.baseURI).href:null;
for(const u of SONG_DATA.units){
 const entry=Object.freeze({id:u.key,name:u.name,battle:url(SONG_SPRITES[u.name]),portrait:url(SONG_PORTRAITS[u.name])});
 byId[u.key]=entry;byName[u.name]=entry;
 if(!entry.battle||!entry.portrait)errors.push({id:u.key,error:'이미지 매핑 없음'});
}
const jobs=[];
for(const entry of Object.values(byId))for(const kind of ['battle','portrait']){
 const src=entry[kind];if(!src||images[src])continue;
 const im=new Image();images[src]=im;
 jobs.push(new Promise(resolve=>{im.onload=()=>resolve();im.onerror=()=>{errors.push({id:entry.id,kind,src,error:'이미지 파일 로드 실패'});console.error('[송씨 그림]',entry.id,kind,src);resolve();};im.src=src;}));
}
const ready=Promise.all(jobs);
window.SONG_ART={byId:Object.freeze(byId),byName:Object.freeze(byName),images,errors,ready,
 get(id,kind='battle'){const entry=byId[id];return entry?images[entry[kind]]:null;},
 status(){return{mapped:Object.keys(byId).length,loaded:Object.values(images).filter(im=>im.complete&&im.naturalWidth>0).length,expected:window.SONG_DATA.units.length*2,errors:errors.slice()};}
};
})();
