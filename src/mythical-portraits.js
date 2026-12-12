// Each light is positioned over a feature in the original portrait.
const portraitEffects={
 pale_matriarch:{hue:'219 90 120',x:78,y:55,motion:'embers'},
 frost_sage:{hue:'108 218 255',x:26,y:18,motion:'snow'},
 dragon_empress:{hue:'255 209 124',x:75,y:16,motion:'arc'},
 oakenhart_first_warden:{hue:'199 224 103',x:81,y:46,motion:'motes'},
 aurelia_last_foundry:{hue:'255 191 91',x:52,y:33,motion:'embers'},
 vorrek_walking_siege:{hue:'255 125 48',x:65,y:22,motion:'embers'},
 nayara_deep_well:{hue:'98 221 255',x:20,y:38,motion:'arc'},
 aerie_hybrid:{hue:'202 140 255',x:50,y:42,motion:'motes'},
 magic_eldravon:{hue:'194 113 255',x:50,y:18,motion:'arc'}
};

export function mythicalPortraitMotion(champion){
 const effect=portraitEffects[champion.baseId||champion.id.split('~')[0]];
 if(champion.rarity!=='mythical'||!effect)return '';
 return `<div class="mythical-portrait-effects" data-portrait-motion="${effect.motion}" aria-hidden="true"
  style="--portrait-light:${effect.hue};--light-x:${effect.x}%;--light-y:${effect.y}%">
  <i class="mythical-portrait-light"></i>
  ${[0,1,2,3,4,5].map(i=>`<i class="mythical-portrait-mote" style="--mote:${i};--row:${i%3}"></i>`).join('')}
 </div>`;
}
