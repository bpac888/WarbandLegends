import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultProfile,normalizeProfile,validateProfile} from '../src/progression.js';
import {developedChampion,xpForLevel} from '../src/development.js';
import {changeSkills,learnedSkills} from '../src/skill-trees.js';
import {championshipSnapshot,createChampionshipBattle} from '../src/championship-battle.js';
import {createBattle} from '../src/engine.js';

const roster=JSON.parse(readFileSync(new URL('../data/champions.json',import.meta.url)));
const profile=defaultProfile();
const attack=roster.find(c=>c.id===profile.team[1]),support=roster.find(c=>c.id===profile.team[3]);
const id=attack.id;
for(const champion of [attack,support])profile.heroXp[champion.id]=xpForLevel(champion,20);

test('skill points enforce roles, prerequisites and budget and can be refunded',()=>{
 assert.equal(changeSkills(profile,attack,20,'execution'),profile);
 assert.equal(changeSkills(profile,attack,20,'focus'),profile);
 assert.equal(changeSkills(profile,attack,4,'striking'),profile);
 let p=profile;
 for(const node of ['striking','precision','momentum','execution'])p=changeSkills(p,attack,20,node);
 assert.equal(changeSkills(p,attack,20,'relentless'),p);
 assert.equal(changeSkills({...p,openRoster:true},attack,20,null).heroSkills,p.heroSkills);
 assert.equal(p.heroSkills[id].length,4);
 assert.deepEqual(changeSkills(p,attack,20,null).heroSkills,{});
 assert.deepEqual(learnedSkills(['execution','striking','bogus','striking'],20,'attack'),['striking']);
});

test('older saves load, and valid skills survive backup and battle snapshots',()=>{
 const {heroSkills,...old}=profile;
 assert.equal(validateProfile(old,roster),true);
 assert.deepEqual(normalizeProfile(old,roster).heroSkills,{});
 let p=changeSkills(profile,attack,20,'striking');
 p=changeSkills(p,support,20,'focus');
 assert.equal(validateProfile(p,roster),true);
 assert.deepEqual(normalizeProfile(p,roster).heroSkills,p.heroSkills);
 for(const node of ['execution','focus'])assert.equal(validateProfile({...p,heroSkills:{[id]:[node]}},roster),false);
 const snap=championshipSnapshot(p,p.team,roster),base=championshipSnapshot(profile,profile.team,roster);
 const unit=developedChampion(attack,p);
 assert.ok(unit.atk>developedChampion(attack,profile).atk);
 const campaign=createBattle(roster,p.team,'ashen-gate',123,{...snap,progression:true});
 assert.equal(campaign.heroes[1].atk,unit.atk);
 const match=createChampionshipBattle(roster,snap,snap,123,'skills-match');
 const initial=createChampionshipBattle(roster,base,base,123,'base-match');
 assert.equal(match.heroes[3].mana,initial.heroes[3].mana+1);
 assert.equal(match.enemies[1].atk,unit.atk);
});
