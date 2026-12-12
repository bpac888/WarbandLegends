export const COURTYARD_NPCS=[
 {id:'guard',name:'Courtyard Guard',art:'courtyard-guard.webp',x:1.55,z:-5.2},
 {id:'villager',name:'Villager',art:'villager-woman.webp',x:-1.2,z:-2.2}
];

const lines={
 guard:'I used to be a traveler like you, but then I took an arrow to the knee.',
 villager:'Good to see a new face! If you’re heading out, follow the stone path to Adventure.'
};

export function courtyardDialogue(id){
 const npc=COURTYARD_NPCS.find(person=>person.id===id);
 if(!npc)return null;
 return {
  title:npc.name,
  body:`<div class="courtyard-dialogue"><span class="courtyard-npc-art npc-${id}" aria-hidden="true"></span><p>${lines[id]}</p></div><div class="modal-actions"><button class="button gold" data-action="close">Goodbye</button></div>`
 };
}
