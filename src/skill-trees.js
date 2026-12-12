export const SKILL_TREES = [
 {id:'atk', role:'attack', label:'ATK', icon:'attack', nodes:[
  {id:'striking', name:'Striking Force', bonus:{atk:2}},
  {id:'precision', name:'Precision', requires:'striking', bonus:{atk:2}},
  {id:'momentum', name:'Momentum', requires:'striking', bonus:{atk:1,hp:2}},
  {id:'execution', name:'Execution', requires:'precision', bonus:{atk:3}},
  {id:'relentless', name:'Relentless', requires:'momentum', bonus:{atk:2,hp:2}}
 ]},
 {id:'def', role:'defense', label:'DEF', icon:'defense', nodes:[
  {id:'ironhide', name:'Ironhide', bonus:{def:2}},
  {id:'bulwark', name:'Bulwark', requires:'ironhide', bonus:{def:2}},
  {id:'resolve', name:'Resolve', requires:'ironhide', bonus:{hp:3}},
  {id:'fortress', name:'Fortress', requires:'bulwark', bonus:{def:3}},
  {id:'endurance', name:'Endurance', requires:'resolve', bonus:{hp:4}}
 ]},
 {id:'sup', role:'support', label:'SUP', icon:'health', nodes:[
  {id:'focus', name:'Focus', bonus:{mana:1}},
  {id:'channel', name:'Channel', requires:'focus', bonus:{mana:1}},
  {id:'vitality', name:'Vitality', requires:'focus', bonus:{hp:2,def:1}},
  {id:'attunement', name:'Attunement', requires:'channel', bonus:{mana:1.5}},
  {id:'sustain', name:'Sustain', requires:'vitality', bonus:{mana:1,hp:2}}
 ]}
];
export const skillTreeFor=role=>SKILL_TREES.find(tree=>tree.role===role);
export const MAX_SKILL_POINTS=4;
export const skillBudget=level=>Math.max(0,Math.min(MAX_SKILL_POINTS,Math.floor(level/5)||0));

export function learnedSkills(value,level,role){
 const selected=Array.isArray(value)?new Set(value):new Set();
 const learned=[];
 for(const node of skillTreeFor(role)?.nodes||[]){
  if(learned.length===skillBudget(level))break;
  if(selected.has(node.id)&&(!node.requires||learned.includes(node.requires)))learned.push(node.id);
 }
 return learned;
}

export function skillBonuses(value,level,role){
 const learned=new Set(learnedSkills(value,level,role)),total={atk:0,def:0,hp:0,mana:0};
 for(const node of skillTreeFor(role)?.nodes||[])if(learned.has(node.id)){
  for(const [stat,amount] of Object.entries(node.bonus))total[stat]+=amount;
 }
 return total;
}

export function skillStats(stats,skills,level,role){
 const bonus=skillBonuses(skills,level,role);
 return Object.fromEntries(['atk','def','hp'].map(stat=>[stat,Math.round(stats[stat]*(1+bonus[stat]/100))]));
}

export function changeSkills(profile,champion,level,nodeId){
 const {id,role}=champion;
 if(!Object.hasOwn(profile.collection,id)||profile.openRoster)return profile;
 const current=learnedSkills(profile.heroSkills?.[id],level,role),next={...profile.heroSkills};
 if(nodeId===null){
  if(!current.length)return profile;
  delete next[id];
 }else{
  const node=skillTreeFor(role)?.nodes.find(n=>n.id===nodeId);
  if(!node||current.length>=skillBudget(level)||current.includes(nodeId)||(node.requires&&!current.includes(node.requires)))return profile;
  next[id]=[...current,nodeId];
 }
 return {...profile,heroSkills:next};
}
