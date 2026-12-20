(() => {
'use strict';
const items=[
 ['preheat','대포 예열',35,'성 대포가 완충된 상태로 시작합니다.','시작 적용'],
 ['allowance','초반 용돈',45,'지갑 1단계에서 500송으로 시작합니다.','시작 적용'],
 ['plating','성 보강판',50,'아군 성 최대 체력의 20% 보호막. 보호막부터 피해를 받습니다.','시작 적용'],
 ['first_discount','첫 출격 할인권',55,'첫 성공 출격 가격 30% 할인. 할인액 최대 500송.','자동 적용'],
 ['emergency','비상 보급',60,'성 체력이 처음 절반 이하가 되면 500송 보급. 지갑 한도 적용.','자동 적용'],
 ['flag','철벽 깃발',65,'직접 발동하면 5초 동안 아군 유닛의 받는 피해 30% 감소.','수동 1회'],
 ['whistle','재출격 호루라기',70,'대기 중인 카드 한 장의 재출격 시간을 0으로. 출격 비용은 별도.','카드 선택 1회'],
 ['flare','구조 신호탄',75,'부상 아군 중 체력 비율이 가장 낮은 최대 3명을 최대 체력의 25%씩 회복.','수동 1회'],
 ['upgrade_discount','강화 할인권',80,'처음 성공한 지갑 강화 세 번의 비용을 절반으로 줄입니다.','자동 3회'],
 ['full_wallet','풀지갑',150,'지갑 8단계·4,500송으로 시작합니다.','시작 적용'],
 ['stage_pass','스테이지 패스',200,'현재 열린 미통과 본편1~44판을 통과합니다. 캐릭터 보상은 즉시 지급하며 첫 승리 코인·경험치는 직접 승리할 때 받습니다. 본편45판·신의 스테이지에서는 사용할 수 없습니다.','선택 화면 사용']
].map(([key,name,price,description,mode])=>({key,name,price,description,mode,useAt:key==='stage_pass'?'stage':'battle'}));
const rows=[
 ['송방패를 먼저 세우고 송농민을 뒤에 출격시켜 나사쫄병을 안전하게 찔러 보세요.',['shield','farmer']],
 ['송방패로 앞을 막고, 나사쫄병 셋이 줄을 서면 송볼링을 출격시켜 보세요.',['shield','bowling']],
 ['송새총을 데려가 깡통문지기 뒤에 숨은 팝콘포병을 먼저 맞혀 보세요.',['slingshot','shield']],
 ['스프링발이 앞줄을 밀어내면 송방패를 보충하고 송붕대로 남은 아군을 치료해 보세요.',['shield','healer']],
 ['톱니수송차가 나사를 내보낼 때 송볼링으로 줄을 정리하고 송군사로 수송차를 노려 보세요.',['bowling','soldier']],
 ['송방패로 리벳거북을 막고, 뒤에서 송양궁이나 송저격으로 크리티컬을 노려 보세요.',['shield','archer','marksman']],
 ['태엽왕의 돌진 예고에 송방패를 보충하고, 돌진 뒤에는 송드론과 송붕대로 전선을 유지해 보세요.',['shield','drone','healer']],
 ['깡통문지기가 앞을 막으면 송새총으로 포병을 노리고, 스프링발 무리는 송볼링으로 맞혀 보세요.',['slingshot','bowling']],
 ['송방패로 태엽왕의 돌진을 받고 송탱크로 수송차와 뒤따르는 나사쫄병을 함께 공격해 보세요.',['shield','tank']],
 ['고추불씨가 모일 때 송탱크를 후방에 세우고 송기병으로 빠르게 전선을 밀어 보세요.',['tank','cavalry']],
 ['질주토마토가 굴러오기 전에 송방패를 세우고, 돌진 뒤 송기병으로 반격해 보세요.',['shield','cavalry']],
 ['주전자 뚜껑이 흔들리면 앞줄을 송방패로 지키고 송탱크의 사거리로 포격해 보세요.',['shield','tank']],
 ['송디빌더로 토마토 돌진을 버티고, 고추불씨가 모이면 송볼링을 출격시켜 보세요.',['builder','bowling']],
 ['송디빌더가 주전자를 붙잡는 동안 송새총으로 뒤쪽 적을 먼저 맞혀 보세요.',['builder','slingshot']],
 ['연속 돌진 전에 송샌드백을 세워 반격하고, 돌진병이 접근할 때 송도미노를 설치해 보세요.',['sandbag','domino']],
 ['주전자 두 차례 공세에 송방패를 나눠 출격시키고 송붕대를 후방에서 유지해 보세요.',['shield','healer']],
 ['송대장장이를 송디빌더 가까이에 두고, 빨간 적이 모이면 송참치를 던져 보세요.',['smith','builder','tuna']],
 ['홍뿔이 발을 구르면 송초밥으로 앞줄을 보강하고 송탱크의 후방 포격을 이어가 보세요.',['sushi','tank']],
 ['동전게가 접근하기 전에 지갑을 키우고 송드론의 크리티컬 사격을 준비해 보세요.',['drone','shield']],
 ['철판두더지가 나타나면 송방패로 붙잡고, 다친 아군은 송지게차로 빼서 치료해 보세요.',['shield','forklift','healer']],
 ['송방패로 동전게를 막으면서 송드론을 지키고, 두더지가 나타나는 위치에 방어를 보충해 보세요.',['shield','drone']],
 ['금고달팽이가 문을 펴면 송철거반으로 보호막을 깨고 송저격으로 남은 장갑을 뚫어 보세요.',['demolisher','marksman']],
 ['함정 구간에 송방패를 먼저 보내고 송드론의 크리티컬로 메탈 적을 정리해 보세요.',['shield','drone']],
 ['공장 통로에 송청소차를 먼저 보내 함정을 치우고 송드론을 뒤따르게 해보세요.',['cleaner','drone']],
 ['동전게 무리를 버틴 뒤 송철거반으로 달팽이 보호막을 깨고 송저격으로 사격해 보세요.',['shield','demolisher','marksman']],
 ['두더지 공세 뒤 부상 아군을 송지게차로 구하고, 다음 보호막에는 송철거반을 준비해 보세요.',['forklift','healer','demolisher']],
 ['금고봇의 쇠구슬에 송초밥으로 앞을 지키고 송드론과 송스나이퍼의 크리티컬을 유지해 보세요.',['sushi','drone','sniper']],
 ['젤리풍선이 날아오면 송새를 출격시키고 송우주인으로 떨어뜨려 지상 공격을 이어 보세요.',['bird','astronaut','bowling']],
 ['박쥐가 후방을 노리면 송새와 메카송을 준비해 공중 적을 먼저 요격해 보세요.',['bird','mecha']],
 ['소포 공격을 준비하는 우체부에 송사진사 플래시를 쓰고 송종이비행단으로 뒤쪽까지 노려 보세요.',['photographer','paper']],
 ['송우주인으로 공중 적을 떨어뜨린 뒤 송볼링을 출격시켜 지상 타격을 연결해 보세요.',['astronaut','bowling']],
 ['풍선과 박쥐가 함께 오면 송종이비행단과 송투기로 여러 공중 표적을 나눠 공격해 보세요.',['paper','jet']],
 ['후방을 노리는 박쥐에 송벌집을 두고, 송새로 우체부의 소포 공세를 줄여 보세요.',['hive','bird']],
 ['여러 고도의 적이 교대하면 송서퍼의 전장 파동과 송종이비행단의 공중 공격을 이어 보세요.',['surfer','paper']],
 ['박쥐가 앞을 흔들 때 송사진사로 소포 공격을 방해하고 메카송의 미사일로 공중을 지켜 보세요.',['photographer','mecha']],
 ['먹구름왕에 송우주정거장을 준비하고, 송우주인의 추락 뒤 지상 공격을 집중해 보세요.',['station','astronaut','fortress']],
 ['무속성 포병은 송탱크로 견제하고 빨간 돌진병은 송방패와 송볼링으로 받아 보세요.',['tank','shield','bowling']],
 ['메탈 앞줄은 송드론으로 뚫고 닌자송씨를 보내 빨간 적의 후방을 흔들어 보세요.',['drone','ninja']],
 ['메탈 방어에는 송스나이퍼를 준비하고 우체부가 공격하기 전 송사진사 플래시를 써보세요.',['sniper','photographer']],
 ['수송차의 병력을 송라노사우르스로 압박하면서 송새로 공중 병력도 놓치지 말아 보세요.',['dinosaur','bird']],
 ['금고달팽이의 보호막을 송철거반으로 깨고 주전자가 모이면 송도자기를 굴려 보세요.',['demolisher','pottery']],
 ['박쥐가 뒤로 넘어오면 송벌집으로 대응하고 메탈 앞줄에는 송드론을 지켜 보세요.',['hive','drone']],
 ['태엽왕의 돌진 예고에 송방패를 보충하고 송서퍼로 빨간 적까지 함께 공격해 보세요.',['shield','surfer']],
 ['네 속성의 공세가 겹치면 포세이송의 대홍수로 전선을 밀고 송달토끼로 모인 적을 묶어 보세요.',['poseidon','rabbit']],
 ['연합지휘관 등장 전에 앞줄을 세우고, 등장 안내가 뜨면 모아둔 송으로 주력 공격수를 출격시켜 보세요.',['shield','mecha','poseidon']]
];
const hints=Object.fromEntries(rows.map(([text,keys],i)=>[i+1,{text,keys}]));
const byKey=Object.fromEntries(items.map(i=>[i.key,i]));
function normalize(save){save.coins=Number.isFinite(save.coins)?Math.max(0,Math.floor(save.coins)):0;const old=save.inventory||{};save.inventory=Object.fromEntries(items.map(i=>[i.key,Number.isFinite(old[i.key])?Math.max(0,Math.floor(old[i.key])):0]));return save;}
function reward(id,first){return first?([9,18,27,36,45].includes(id)?60:30):8;}
function purchase(save,key){const i=byKey[key];if(!i||save.coins<i.price)return false;save.coins-=i.price;save.inventory[key]++;return true;}
function consume(save,key){if(!byKey[key]||!(save.inventory[key]>0))return false;save.inventory[key]--;return true;}
window.SONG_SHOP={items,byKey,hints,normalize,reward,purchase,consume};
})();
