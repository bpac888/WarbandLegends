import {SPECIAL_EVENTS,EVENT_ATTEMPTS,eventWindow} from './modes.js?v=0.53.13';
import {pacificMidnight} from './competition-calendar.js?v=0.53.13';
export const SPECIAL_EVENT_RULES={attacks:EVENT_ATTEMPTS,moves:30,percentHealthBase:50000};
const special=(name,damage,effects)=>({name,charging:false,levels:[{level:1,speed:'slow',tiles:12,target:'enemy',damage,healing:0,healScope:'allies',aoe:true,effects}]});
export const EVENT_BOSSES=[
 {eventId:'crimson_eclipse',name:'Crimson Praetor of the Eclipse',color:'red',source:'crimson_praetor',health:5000000,art:'assets/champions/crimson_praetor.webp',special:special('Blood Moon Cataclysm',2.1,[{id:'bleed',turns:3,scope:'enemies'}]),description:'A blood-moon strike that makes the whole warband Bleed.'},
 {eventId:'frostwake_siege',name:'Jarl of the Frostwake',color:'blue',source:'jarl_bjorn_ironhide',health:6000000,art:'assets/champions/jarl_bjorn_ironhide.webp',special:special('Frostwake Ruin',1.9,[{id:'frostbite',turns:3,scope:'enemies'},{id:'mana_slow',turns:2,scope:'enemies'}]),description:'Freezes the warband with Frostbite and slows mana.'},
 {eventId:'veil_of_umbra',name:'Shade Prince of the Veil',color:'purple',source:'shade_prince',health:5000000,art:'assets/champions/shade_prince.webp',special:special('Veilfall Eclipse',2,[{id:'dispel',turns:0,scope:'enemies'},{id:'mana_block',turns:2,scope:'enemies'}]),description:'Disperses buffs and seals the warband’s mana.'}
];
export const SPECIAL_EVENT_STAGES=EVENT_BOSSES.map((b,i)=>({id:'event-raid-'+b.eventId,mode:'special-event',eventId:b.eventId,raidIndex:i,difficulty:'event',number:i+1,name:SPECIAL_EVENTS[i].name,description:b.description,enemyIds:[b.source],hp:1,atk:1,countdown:3,stats:[b.health,520,400],boss:true,art:SPECIAL_EVENTS[i].art,rewards:{gold:0,xp:0}}));
export const SPECIAL_EVENT_REWARDS=[{from:1,to:1,label:'1st',gems:1000,gold:10000,lootTickets:25,tokens:40},{from:2,to:2,label:'2nd',gems:750,gold:7500,lootTickets:20,tokens:30},{from:3,to:3,label:'3rd',gems:500,gold:5000,lootTickets:15,tokens:20},{from:4,to:50,label:'4–50',gems:250,gold:2500,lootTickets:10,tokens:10}];
export const validSpecialEventKey=key=>typeof key==='string'&&SPECIAL_EVENTS.some(e=>key.startsWith(e.id+':'))&&/^\w+:\d{4}-(0[1-9]|1[0-2])$/.test(key);
export function specialEventSchedule(eventId,now=new Date()){
 const w=eventWindow(eventId,now);if(!w)throw Error('Unknown Special Event.');const {year,month,monthKey}=w.calendar,day=n=>`${year}-${String(month).padStart(2,'0')}-${String(n).padStart(2,'0')}`;
 return {...w,startsAt:pacificMidnight(day(w.event.start)).toISOString(),closesAt:pacificMidnight(day(w.event.end+1)).toISOString(),month:monthKey};
}
export function contributionTokens(damage){return damage>0?Math.min(8,Math.max(1,Math.floor(damage/5000))):0;}
