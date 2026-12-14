import {createBattle,COLORS} from './engine.js?v=0.53.15';
export const PRACTICE_PHASES=['match3','special','match4','activate4','match5','activate5'];
export function practiceBoard(state,size){const next=structuredClone(state);next.rng=1;next.board=Array.from({length:35},(_,i)=>({id:next.nextTile++,color:COLORS[(i%7+Math.floor(i/7)*2)%5],special:null}));if(size){for(let c=0;c<7;c++)next.board[c].color=c<size?'green':c===5?'yellow':'purple';next.board[2].color='red';next.board[9].color='green';next.board[16].color='blue';}return next;}
export function createCombatPractice(roster,team,seed=1701){let state=createBattle(roster,team,'ashen-gate',seed,{progression:true,sandbox:true});for(const e of state.enemies){e.hp=e.maxHp=100000000;e.countdown=e.baseCountdown=1000000;e.atk=0;e.passive=null;}const actor=state.heroes.find(h=>h.role==='attack')||state.heroes[0];for(const h of state.heroes)h.mana=0;state=practiceBoard(state,3);return {state,actor:actor.uid};}
export function practicePhaseDone(result,phase,previous){
 if(phase==='special')return result.frames.some(f=>f.kind==='skill');
 if(phase==='match3')return result.frames.some(f=>f.kind==='swap')&&result.frames.some(f=>f.kind==='match'&&f.cleared.length===3&&!f.created.length);
 if(phase==='activate4'||phase==='activate5'){const kind=phase==='activate4'?'blast':'prism';return !result.frames.some(f=>f.kind==='swap')&&previous?.board.some((t,i)=>t.special===kind&&result.frames.some(f=>f.kind==='match'&&f.cleared.includes(i)));}
 return result.frames.some(f=>f.kind==='match'&&f.created?.some(t=>t.special===(phase==='match4'?'blast':'prism')));
}
export function practiceHints(phase,state){return ['match3','match4','match5'].includes(phase)?[2,9]:phase==='activate4'||phase==='activate5'?state.board.flatMap((t,i)=>t.special===(phase==='activate4'?'blast':'prism')?[i]:[]):[];}
export function practicePrompt(phase,actor){return {match3:'Practice · Swap the highlighted tiles.',special:`Practice · Tap ${actor} to cast a Special.`,match4:'Practice · Match 4 to create a Blast Rune.',activate4:'Practice · Tap the Blast Rune twice to activate it.',match5:'Practice · Match 5 to create a Prismatic Rune.',activate5:'Practice · Tap the Prismatic Rune twice to activate it.'}[phase]||'';}
