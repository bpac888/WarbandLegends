import {createSpecialEventBattle,verifySpecialEventDamage} from '../src/special-event-battle.js';
import {SPECIAL_EVENTS} from '../src/modes.js';
import {validSpecialEventKey} from '../src/special-events.js';
const fail=(status,message)=>{const e=Error(message);e.status=status;throw e;};
export async function runSpecialEventRequest({action,input,user,upstream,configured,roster,randomUUID,randomInt}){
 if(!configured)fail(503,'Special Events are being prepared.');if(!['special-event-dashboard','special-event-notices'].includes(action)&&input.userId!==user.id)fail(409,'The signed-in account changed. Reload before continuing.');
 const query=async path=>{const r=await upstream(path,{admin:true});if(!r.ok)fail(503,'Special Events are being prepared.');return r.data;},rpc=async(name,body)=>{const r=await upstream('/rest/v1/rpc/'+name,{admin:true,method:'POST',body});if(!r.ok)fail(r.data?.code==='P0001'?409:503,r.data?.code==='P0001'?r.data.message:'Special Events are being prepared.');return r.data;};
 if(action==='special-event-notices')return rpc('special_event_notices',{player:user.id});
 if(action==='special-event-notice-ack'){if(typeof input.key!=='string'||input.key.length>100)fail(400,'Unknown notification.');return rpc('special_event_notice_ack',{player:user.id,notice:input.key});}
 if(['special-event-dashboard','special-event-start'].includes(action)&&!SPECIAL_EVENTS.some(e=>e.id===input.eventId))fail(400,'Unknown Special Event.');
 if(action==='special-event-dashboard')return rpc('special_event_dashboard',{player:user.id,chosen_event:input.eventId});
 if(action==='special-event-start'){
  const event=await rpc('special_event_context',{chosen_event:input.eventId}),rows=await query(`/rest/v1/player_saves?user_id=eq.${user.id}&select=profile,revision`);if(!rows[0])fail(409,'Save your progress before attacking.');const p=rows[0].profile,id=randomUUID();let state;try{state=createSpecialEventBattle(roster,p,event,randomInt(1,0x100000000),id);}catch(e){fail(400,e.message);}return rpc('special_event_start',{player:user.id,player_name:p.name,battle_id:id,m:event.event_key,state});
 }
 if(action==='special-event-finish'){
  if(!/^[0-9a-f-]{36}$/i.test(input.id||''))fail(400,'Unknown event attack.');const rows=await query(`/rest/v1/special_event_attacks?id=eq.${input.id}&user_id=eq.${user.id}&select=initial_state,status,damage`),attack=rows[0];if(!attack)fail(404,'This attack does not belong to your account.');let damage=0;if(attack.status==='open'){try{damage=verifySpecialEventDamage(attack.initial_state,input.actions,{retreat:input.surrender===true}).damage;}catch(e){fail(400,e.message);}}return rpc('special_event_complete',{player:user.id,battle_id:input.id,amount:damage});
 }
 if(['special-event-claim','special-event-collect'].includes(action)){if(!validSpecialEventKey(input.key)||!Number.isSafeInteger(input.revision)||input.revision<0)fail(400,'Invalid event reward.');return rpc(action==='special-event-claim'?'special_event_claim':'special_event_collect',{player:user.id,...(action==='special-event-claim'?{reward_event_key:input.key}:{m:input.key}),expected_revision:input.revision});}
 fail(404,'Unknown Special Event action.');
}
