import {glyph} from './card-ui.js?v=0.53.15';
import {heroDevelopment} from './development.js?v=0.53.15';
import {MAX_SKILL_POINTS,skillTreeFor,learnedSkills,skillBudget} from './skill-trees.js?v=0.53.15';

const labels={atk:'ATK',def:'DEF',hp:'HP'};
export function skillTreePanel(champion,profile){
 if(!profile.collection[champion.id]||profile.openRoster)return '';
 const tree=skillTreeFor(champion.role);if(!tree)return '';
 const level=heroDevelopment(profile,champion).level;
 const learned=learnedSkills(profile.heroSkills?.[champion.id],level,champion.role);
 const budget=skillBudget(level),available=budget-learned.length;
 return `<details class="advancement-menu skill-trees" id="hero-skills"><summary><h2>${glyph(tree.icon)} ${tree.label} Skill Tree</h2><span aria-label="${available} skill points available">${available} SP</span></summary><div class="skill-trees-body">
 <div class="skill-tree-toolbar"><span>${budget<MAX_SKILL_POINTS?'1 SP every 5 total levels · Next at '+(budget+1)*5:learned.length+' / '+MAX_SKILL_POINTS+' SP spent'}</span>
 <button class="text-button" data-action="skill-reset-preview" data-id="${champion.id}" ${learned.length?'':'disabled'}>Reset skills</button></div>
 <section class="skill-tree skill-tree-${tree.id}" aria-label="${tree.label} skill tree">
 <div class="skill-tree-nodes">${tree.nodes.map((node,index)=>{
  const owned=learned.includes(node.id), prerequisite=tree.nodes.find(n=>n.id===node.requires);
  const locked=!!prerequisite&&!learned.includes(prerequisite.id);
  const bonus=Object.entries(node.bonus).map(([stat,amount])=>stat==='mana'? '+'+amount+' starting charge':'+'+amount+'% '+labels[stat]).join(' · ');
  return `<button class="skill-node ${owned?'is-learned':''}" type="button" data-position="${index}" data-action="learn-skill" data-id="${champion.id}" data-skill="${node.id}" ${owned||locked||!available?'disabled':''}>
   <b>${node.name}</b><span>${bonus}</span><small>${owned?'Learned':locked?'Needs '+prerequisite.name:'1 SP'}</small>
  </button>`;
 }).join('')}</div></section></div></details>`;
}
