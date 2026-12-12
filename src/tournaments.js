import {pacificMidnight} from './competition-calendar.js?v=0.53.13';
export {pacificMidnight} from './competition-calendar.js?v=0.53.13';
import {heroForId} from './hero-copies.js?v=0.53.13';
import {championshipTeamError} from './championship-battle.js?v=0.53.13';
export const FIRST_TOURNAMENT_MONTH='2027-02-01';
export const TOURNAMENT_RULES=[
 {id:'rares',name:'Only Rares',rarities:['rare']},
 {id:'red',name:'Only Red',colors:['red']},
 {id:'blue',name:'Only Blue',colors:['blue']},
 {id:'green',name:'Only Green',colors:['green']},
 {id:'purple-yellow',name:'Only Purple & Yellow',colors:['purple','yellow']},
 {id:'no-green',name:'Every Color but Green',bannedColors:['green']},
 {id:'no-mythical-blue',name:'No Mythicals or Blue',bannedRarities:['mythical'],bannedColors:['blue']},
 {id:'no-mythical-red',name:'No Mythicals or Red',bannedRarities:['mythical'],bannedColors:['red']},
 {id:'no-mythical-purple-yellow',name:'No Mythicals, Purple or Yellow',bannedRarities:['mythical'],bannedColors:['purple','yellow']},
 {id:'rares-no-yellow',name:'Only Rares · No Yellow',rarities:['rare'],bannedColors:['yellow']},
 {id:'rares-no-blue-purple',name:'Only Rares · No Blue or Purple',rarities:['rare'],bannedColors:['blue','purple']}
];
// Legacy API/database field "month" now identifies a tournament's start date.
export const TOURNAMENT_DAYS=7,TOURNAMENT_CYCLE_DAYS=14;
const dayMs=86400000,firstDay=Date.parse(FIRST_TOURNAMENT_MONTH+'T00:00:00Z');
export const addTournamentDays=(date,days)=>new Date(Date.parse(date+'T00:00:00Z')+days*dayMs).toISOString().slice(0,10);
export const validTournamentMonth=m=>typeof m==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m)&&Number.isFinite(Date.parse(m+'T00:00:00Z'))&&new Date(m+'T00:00:00Z').toISOString().slice(0,10)===m&&Date.parse(m+'T00:00:00Z')>=firstDay&&(Date.parse(m+'T00:00:00Z')-firstDay)%(14*dayMs)===0;
export function tournamentRule(start){if(!validTournamentMonth(start))throw Error('Unknown tournament.');return TOURNAMENT_RULES[((Date.parse(start+'T00:00:00Z')-firstDay)/dayMs/14)%TOURNAMENT_RULES.length];}
export function tournamentCalendar(now=new Date(),requested){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value])),day=Date.parse(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`),elapsed=Math.max(0,Math.floor((day-firstDay)/dayMs));
 const cycle=Math.floor(elapsed/14)+(elapsed%14>=7?1:0),month=requested||addTournamentDays(FIRST_TOURNAMENT_MONTH,cycle*14);if(!validTournamentMonth(month))throw Error('Unknown tournament.');
 const nextMonth=addTournamentDays(month,14),start=pacificMidnight(month),end=pacificMidnight(addTournamentDays(month,7)),opens=pacificMidnight(addTournamentDays(month,-2)),phase=now<opens?'upcoming':now<start?'signup':now<end?'active':'closed';
 return {month,nextMonth,rule:tournamentRule(month),startsAt:start.toISOString(),signupOpensAt:opens.toISOString(),closesAt:end.toISOString(),phase};
}
export function tournamentTeamError(ids,profile,roster,month){
 const error=championshipTeamError(ids,profile,roster);if(error)return error;const rule=tournamentRule(month),heroes=ids.map(id=>heroForId(roster,id));
 if(heroes.some(h=>rule.rarities&&!rule.rarities.includes(h.rarity)||rule.bannedRarities?.includes(h.rarity)||rule.colors&&!rule.colors.includes(h.color)||rule.bannedColors?.includes(h.color)))return 'This team does not follow the rules: '+rule.name+'.';
 return null;
}
