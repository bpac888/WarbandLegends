import {createBattle} from './engine.js?v=0.53.15';
import {championshipSnapshot,replayChampionship} from './championship-battle.js?v=0.53.15';
import {heroForId} from './hero-copies.js?v=0.53.15';
import {EVENT_BOSSES,SPECIAL_EVENT_STAGES,validSpecialEventKey} from './special-events.js?v=0.53.15';
export function createSpecialEventBattle(roster,profile,event,seed,id){
 const index=EVENT_BOSSES.findIndex(b=>b.eventId===event.event_id);if(index<0||!validSpecialEventKey(event.event_key)||!event.event_key.startsWith(event.event_id+':')||!Number.isSafeInteger(event.hp)||event.hp<=0||event.hp>event.max_hp)throw Error('This Special Event is unavailable.');
 const snap=championshipSnapshot(profile,profile.team,roster),copies=profile.team.filter(id=>!roster.some(c=>c.id===id)).map(id=>heroForId(roster,id));
 const state=createBattle([...roster,...copies],profile.team,SPECIAL_EVENT_STAGES[index].id,seed,{...snap,progression:true,matchId:id,titanMonth:event.event_key,titanHp:event.hp,titanMaxHp:event.max_hp});state.id=id;return state;
}
export function verifySpecialEventDamage(initial,actions,{retreat=false}={}){
 if(!initial.specialEvent||initial.enemies.length!==1)throw Error('Unknown event attack.');const result=replayChampionship(initial,actions);if(result.phase==='playing'&&!retreat)throw Error('Finish the attack or retreat first.');return {damage:Math.max(0,Math.min(initial.enemies[0].hp,Math.floor(initial.enemies[0].hp-result.enemies[0].hp))),state:result};
}
