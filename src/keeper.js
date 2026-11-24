import {validCopyId} from './hero-copies.js?v=0.53.10';
import {normalizeTeams,validTeams,saveTeam,activateTeam,TEAM_SLOT_COUNT} from './teams.js?v=0.53.10';
// Adapted from Warband Legends backend/progression.py and its profile/team catalog.
import {addMaterials} from './ascension.js?v=0.53.10';
export const AVATARS=['frost-viking','masked-heavy-warrior','desert-warrior','dark-celestial','celestial-demon-prince','blood-priestess'];
export const ACCOUNT_MAX=100;
export const xpToNext=level=>level>=100?0:Math.floor(100*Math.max(1,level)**1.22);
export const accountThreshold=level=>Array.from({length:Math.max(0,Math.min(100,level)-1)},(_,i)=>xpToNext(i+1)).reduce((n,v)=>n+v,0);
export const ACCOUNT_XP_MAX=accountThreshold(100);
export function accountDevelopment(xp=0){xp=Math.min(ACCOUNT_XP_MAX,Math.max(0,Number.isSafeInteger(xp)?xp:0));let level=1;while(level<100&&xp>=accountThreshold(level+1))level++;const earned=xp-accountThreshold(level),needed=xpToNext(level);return {level,xp,earned,needed,ratio:needed?earned/needed:1};}
export const defaultKeeper=(team=null)=>({accountXp:0,energy:51,energyDate:playerDate(),avatar:'frost-viking',dailyClaims:0,dailyLastDate:null,pathDate:null,pathWins:0,pathGems:0,pathSummons:0,pathHeroLevels:{},pathClaimed:false,teamNames:['Team 1','Team 2','Team 3','Team 4'],favorites:[],lockedHeroes:[],teamsVersion:1,activeTeamSlot:0,teamSlots:Array.from({length:TEAM_SLOT_COUNT},(_,i)=>i===0&&team?[...team]:null)});
export function playerDate(now=new Date()){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const get=k=>parts.find(p=>p.type===k).value;return `${get('year')}-${get('month')}-${get('day')}`;}
const cap=n=>Math.min(999999999,n),safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
const date=v=>v===null||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const validPathHero=id=>typeof id==='string'&&id.length<=150&&/^[a-zA-Z0-9_]+(?:~[1-9][0-9]{0,8})?$/.test(id);
const pathHeroLevels=p=>p.pathHeroLevels&&typeof p.pathHeroLevels==='object'&&!Array.isArray(p.pathHeroLevels)?p.pathHeroLevels:{};
export function validKeeper(p,roster=[]){if(p.pathHeroLevels!==undefined&&(!p.pathHeroLevels||typeof p.pathHeroLevels!=='object'||Array.isArray(p.pathHeroLevels)||Object.entries(p.pathHeroLevels).some(([id,n])=>!validPathHero(id)||roster.length&&!validCopyId(id,roster)||!Number.isSafeInteger(n)||n<0||n>3)))return false;return Number.isSafeInteger(p.energy)&&p.energy>=0&&p.energy<=energyCap(p)&&typeof p.energyDate==='string'&&date(p.energyDate)&&safe(p.accountXp)&&p.accountXp<=ACCOUNT_XP_MAX&&AVATARS.includes(p.avatar)&&safe(p.dailyClaims)&&date(p.dailyLastDate)&&date(p.pathDate)&&[p.pathWins,p.pathGems,p.pathSummons].every(safe)&&typeof p.pathClaimed==='boolean'&&validTeams(p);}
export function normalizeKeeper(p,collection,roster=[]){const d=defaultKeeper();const energy=energyStatus(p);return {...d,energy:energy.current,energyDate:energy.date,accountXp:safe(p.accountXp)?Math.min(p.accountXp,ACCOUNT_XP_MAX):0,avatar:AVATARS.includes(p.avatar)?p.avatar:d.avatar,dailyClaims:safe(p.dailyClaims)?p.dailyClaims:0,dailyLastDate:date(p.dailyLastDate)?p.dailyLastDate:null,pathDate:date(p.pathDate)?p.pathDate:null,pathWins:safe(p.pathWins)?p.pathWins:0,pathGems:safe(p.pathGems)?p.pathGems:0,pathSummons:safe(p.pathSummons)?p.pathSummons:0,pathHeroLevels:Object.fromEntries(Object.entries(pathHeroLevels(p)).filter(([id,n])=>validPathHero(id)&&(!roster.length||validCopyId(id,roster))&&Number.isSafeInteger(n)&&n>=0&&n<=3)),pathClaimed:p.pathClaimed===true,...normalizeTeams(p,collection,roster)};}
export function addAccountXp(p,n){if(!Number.isSafeInteger(n)||n<=0)return p;const base=refreshEnergy(p),next={...base,accountXp:Math.min(ACCOUNT_XP_MAX,p.accountXp+n)};return accountDevelopment(next.accountXp).level>accountDevelopment(p.accountXp).level?{...next,energy:energyCap(next)}:next;}
export function accountBattleXp(e,won){if(!won)return 0;if(e.mode==='arena')return 70;if(e.mode==='event')return 100;if(e.mode==='dungeon')return {normal:100,hard:120,nightmare:150}[e.difficulty];const base=55+Math.min(35,e.number);return Math.floor(base*({normal:1,hard:1.45,nightmare:1.95}[e.difficulty]||1));}
export function pathStatus(p,now=new Date()){const today=playerDate(now),same=p.pathDate===today;return {date:today,wins:same?p.pathWins:0,gems:same?p.pathGems:0,summons:same?p.pathSummons:0,levels:same?Object.values(pathHeroLevels(p)).reduce((highest,n)=>Math.max(highest,n),0):0,claimed:p.pathDate>today||same&&p.pathClaimed};}
export function bumpPath(p,{wins=0,gems=0,summons=0,heroId=null,levels=0}={},now=new Date()){if([wins,gems,summons,levels].some(n=>!safe(n))||levels>0&&(!validPathHero(heroId)||!p.collection?.[heroId])||p.pathDate>playerDate(now))return p;const d=pathStatus(p,now),growth=p.pathDate===d.date?{...pathHeroLevels(p)}:{};if(levels>0)growth[heroId]=Math.min(3,(growth[heroId]||0)+levels);return {...p,pathHeroLevels:growth,pathDate:d.date,pathWins:cap(d.wins+wins),pathGems:cap(d.gems+gems),pathSummons:cap(d.summons+summons),pathClaimed:d.claimed};}
export function dailyReward(index){const loop=index>180,d=loop?(index-181)%30+1:index;let gold=loop?120+d*8:40+d*3+Math.floor(d/7)*15,gems=(loop?6+Math.floor(d/5):2+Math.floor(d/10))*5,tokens=loop?(d%5===0?1:0):d%14===0?1+Math.floor(d/60):0;
 if(loop&&[10,20,30].includes(d)){gold+=150;gems+=40;tokens+=2;}if(!loop&&d%30===0){gold+=100+d;gems+=25;}
 const items={};if(!loop&&[7,30,60,90,120,150,180].includes(d)||loop&&[15,30].includes(d))items[d>=90||loop?'awakened-ember':'aether-crystal']=d>=150?3:1;
 return {index,day:d,phase:loop?'loop':'main',gold,gems,arenaTokens:tokens,items};}
export function claimDaily(p,now=new Date()){const today=playerDate(now);if(p.dailyLastDate&&p.dailyLastDate>=today)return {profile:p,error:'Your next daily gift is available after midnight PST.'};if(p.dailyClaims>=999999999)return {profile:p,error:'Calendar claim limit reached.'};const r=dailyReward(p.dailyClaims+1);const next=addMaterials({...p,dailyClaims:p.dailyClaims+1,dailyLastDate:today,gold:cap(p.gold+r.gold),gems:cap(p.gems+r.gems),arenaTokens:cap(p.arenaTokens+r.arenaTokens)},r.items);return {profile:bumpPath(next,{gems:r.gems},now),reward:r};}
export function claimPath(p,now=new Date()){const d=pathStatus(p,now);if(d.claimed||d.wins<2||d.gems<150||d.summons<1||d.levels<3)return {profile:p,error:'Complete all four daily objectives before claiming the chest.'};return {profile:{...addAccountXp(addMaterials({...p,gold:cap(p.gold+400),gems:cap(p.gems+125)},{'star-thread':2}),50),pathDate:d.date,pathWins:d.wins,pathGems:d.gems,pathSummons:d.summons,pathClaimed:true}};}
export function teamSlot(p,slot,action){return action==='save'?saveTeam(p,slot,p.team):action==='load'?activateTeam(p,slot):{profile:p,error:'Unknown team action.'};}

// Energy resets as one full daily refill; clock rollback never grants another refill.
export const energyCap=p=>50+accountDevelopment(p.accountXp).level;
export function energyStatus(p,now=new Date()){
 const today=playerDate(now),max=energyCap(p),validDate=typeof p.energyDate==='string'&&date(p.energyDate),stored=validDate?p.energyDate:today;
 const current=stored<today||!Number.isSafeInteger(p.energy)||p.energy<0?max:Math.min(max,p.energy);
 return {current,max,date:stored<today?today:stored};
}
export function refreshEnergy(p,now=new Date()){const e=energyStatus(p,now);return p.energy===e.current&&p.energyDate===e.date?p:{...p,energy:e.current,energyDate:e.date};}
export const energyCost=e=>!e||['event','weekly'].includes(e.mode)?0:e.mode==='arena'?1:({normal:1,hard:2,nightmare:3}[e.difficulty]||1);
export function spendEnergy(p,e,now=new Date()){
 const profile=refreshEnergy(p,now),cost=energyCost(e);
 if(profile.energy<cost)return {profile,cost,error:`Need ${cost} Energy. Your energy refills at midnight PST.`};
 return {profile:cost?{...profile,energy:profile.energy-cost}:profile,cost};
}
