// Shared developer-only card picker. UI identities distinguish both jokers;
// wire format retains the existing JK code understood by both engines.
const suits=[['S','♠','spade'],['H','♥','heart'],['D','♦','diamond'],['C','♣','club']];
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const cards=[...suits.flatMap(([key,symbol,color])=>ranks.map(rank=>({id:key+rank,code:key+rank,rank,symbol,color}))),...['1','2'].map(n=>({id:'JK'+n,code:'JK',rank:'JOKER',symbol:n,color:'joker'}))];
const byId=new Map(cards.map(c=>[c.id,c]));
function allocate(codes,used=new Set()){
 const ids=[];
 for(const code of codes||[]){
  const card=cards.find(c=>c.code===code&&!used.has(c.id));
  if(card){ids.push(card.id);used.add(card.id);}
 }
 return ids;
}
export function createCardPicker(host,{quick=false}={}){
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;margin:12px 0;color:inherit;font-family:inherit}
 *{box-sizing:border-box}button{font:inherit;cursor:pointer;touch-action:manipulation}
 button:focus-visible,select:focus-visible{outline:3px solid #ffda61;outline-offset:2px}
 .targets{display:grid;gap:6px;margin:8px 0}.target{border:1px solid #56636c;border-radius:9px;padding:7px;background:#17232b;color:#ecf0f2}
 .target.active{border:2px solid #ffda61;padding:6px}
 .target-head{display:flex;justify-content:space-between;align-items:center;gap:6px}
 .target-name,.clear{border:0;border-radius:6px;background:transparent;color:#fff;padding:6px 8px;font-size:14px;text-align:left}
 .target.active .target-name{color:#ffda61;font-weight:800}.clear{background:#36434b;font-size:12px}
 .chips{display:flex;flex-wrap:wrap;gap:4px;min-height:27px;align-items:center;margin:3px 0}
 .chip{border:1px solid #bfc6c9;background:#f8fbff;padding:4px 6px;border-radius:5px;font-size:13px;font-weight:700}
 .empty{font-size:12px;color:#abb8bf;padding-left:7px}
 .switcher{display:block;width:100%;background:#273844;color:#fff;border:1px solid #85939c;border-radius:7px;padding:9px;font:inherit;box-sizing:border-box}.current{font-weight:700;font-size:14px;margin:12px 0 5px;color:#ffda61}
 .hint,.message{font-size:12px;color:#c4cbd0;margin:5px 0;line-height:1.5}.message{color:#ffda61;min-height:1.4em}
 .suit-grid{display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:4px;margin:5px 0 8px}.jokers{grid-template-columns:repeat(2,minmax(0,1fr));max-width:220px}
 .tile{background:#f8fbff;border:2px solid #c2c8cc;border-radius:7px;padding:4px 1px;min-width:0;min-height:54px;display:flex;flex-direction:column;justify-content:center;align-items:center;line-height:1.1;box-shadow:0 1px 2px #0005}
 .rank{font-size:19px;font-weight:850}.symbol{font-size:17px}.joker .rank{font-size:12px}.joker .symbol{font-size:14px}
 .spade{color:#17202b}.heart{color:#c5263c}.diamond{color:#1c58bd}.club{color:#147c42}.joker{color:#713db0}
 .tile[aria-pressed="true"]{background:#ffda61;border-color:#d99300;box-shadow:0 0 0 1px #ffda61}
 .tile.assigned{opacity:.56;border-style:dashed;background:#d6dce0}.tile:disabled{opacity:.24;cursor:not-allowed}
 .owner{font-size:9px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;margin-top:3px}
 @media(max-width:640px){.suit-grid{grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.jokers{grid-template-columns:repeat(2,minmax(0,1fr))}.tile{min-height:53px}.target-name{font-size:13px}}
 </style><div class="targets"></div><div class="current"></div><select class="switcher" aria-label="カードの選択先"></select><div class="hint"></div><div class="palette"></div><div class="message" role="status" aria-live="polite"></div>`;
 const targets=root.querySelector('.targets'),palette=root.querySelector('.palette'),msg=root.querySelector('.message'),switcher=root.querySelector('.switcher');
 switcher.addEventListener('change',()=>{active=switcher.value;announce();render();});
 let groups=[],active=null,available=new Set(cards.map(c=>c.id)),buttons=new Map(),changed=()=>{};
 root.querySelector('.hint').textContent=quick?'山札にあるカードのみ選択できます。':'選択先をタップし、下のトランプから選択。選択済みの札を再タップで解除、他の欄で使用中の札を選ぶと移動します。';
 function button(text,cls,handler){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',handler);return b;}
 function group(id){return groups.find(g=>g.id===id);}
 function owner(id){return groups.find(g=>g.ids.includes(id));}
 function desc(c){return c.code==='JK'?'ジョーカー'+c.symbol:c.symbol+c.rank;}
 function display(c){return c.code==='JK'?'JK'+c.symbol:c.symbol+c.rank;}
 function announce(t=''){msg.textContent=t;}
 function choose(id){
  const g=group(active);if(!g||!available.has(id))return;
  const old=owner(id),c=byId.get(id);
  if(old===g){g.ids=g.ids.filter(x=>x!==id);announce(desc(c)+' を解除');}
  else{
   if(g.max!==1&&g.ids.length>=g.max){announce(g.label+' は最大'+g.max+'枚です。');return;}
   if(old)old.ids=old.ids.filter(x=>x!==id);
   if(g.max===1)g.ids=[id];else g.ids.push(id);
   announce(desc(c)+(old?' を '+old.label+' から移動':' を選択'));
  }
  render();changed();
 }
 for(const [key] of [...suits,['JK']]){
  const grid=document.createElement('div');grid.className='suit-grid'+(key==='JK'?' jokers':'');
  for(const c of cards.filter(x=>x.id.startsWith(key))){
   const b=button('','tile '+c.color,()=>choose(c.id));b.dataset.card=c.id;
   const rank=document.createElement('span');rank.className='rank';rank.textContent=c.rank;
   const symbol=document.createElement('span');symbol.className='symbol';symbol.textContent=c.code==='JK'?'🃏 '+c.symbol:c.symbol;
   const badge=document.createElement('span');badge.className='owner';
   b.append(rank,symbol,badge);grid.append(b);buttons.set(c.id,{b,badge});
  }palette.append(grid);
 }
 function render(){
  targets.replaceChildren();
  for(const g of groups){
   const div=document.createElement('div');div.className='target'+(active===g.id?' active':'');
   const head=document.createElement('div');head.className='target-head';
   const count=Number.isFinite(g.max)?' / '+g.max:'';
   const name=button(g.label+'　'+g.ids.length+count+'枚','target-name',()=>{active=g.id;announce();render();});name.setAttribute('aria-pressed',String(active===g.id));
   const clear=button('全解除','clear',()=>{g.ids=[];active=g.id;announce();render();changed();});clear.disabled=!g.ids.length;
   head.append(name,clear);div.append(head);
   const chips=document.createElement('div');chips.className='chips';
   if(!g.ids.length){const empty=document.createElement('span');empty.className='empty';empty.textContent='未選択';chips.append(empty);}
   g.ids.forEach((id,i)=>{const c=byId.get(id);const chip=button((g.ordered?(i+1)+'. ':'')+display(c)+' ×','chip '+c.color,()=>{g.ids=g.ids.filter(x=>x!==id);active=g.id;announce(desc(c)+' を解除');render();changed();});chip.title=desc(c)+' を解除';chips.append(chip);});
   div.append(chips);targets.append(div);
  }
  switcher.replaceChildren(...groups.map(g=>{const option=document.createElement('option');option.value=g.id;option.textContent=g.label+'（'+g.ids.length+'枚）';return option;}));switcher.value=active||'';
  const g=group(active);root.querySelector('.current').textContent=g?'選択先：'+g.label+(g.ordered?'（左から選んだ順）':''):'選択先を指定してください';
  for(const c of cards){const {b,badge}=buttons.get(c.id),o=owner(c.id);b.disabled=!g||!available.has(c.id)||g.max===0;
   b.classList.toggle('assigned',!!o&&o!==g);b.setAttribute('aria-pressed',String(!!o&&o===g));badge.textContent=o?(o.short||o.label):'';
   b.setAttribute('aria-label',desc(c)+(o?'、'+o.label+'に選択済み':'')+(!available.has(c.id)?'、選択不可':''));
  }
 }
 function setGroups(specs,{retain=false}={}){
  const old=groups,used=new Set();
  groups=specs.map(spec=>{
   const prev=retain?old.find(x=>x.id===spec.id):null;
   const ids=prev?prev.ids.filter(x=>!used.has(x)&&available.has(x)).slice(0,spec.max):allocate(spec.codes,used).slice(0,spec.max);
   ids.forEach(x=>used.add(x));return {...spec,ids};
  });
  if(!group(active))active=groups[0]?.id??null;
  announce();render();
 }
 function setAvailability(codes){
  const next=new Set(allocate(codes));
  if(next.size===available.size&&[...next].every(id=>available.has(id)))return;
  available=next;
  for(const g of groups)g.ids=g.ids.filter(id=>available.has(id));
  render();
 }
 return {setGroups,setAvailability,get:id=>(group(id)?.ids||[]).map(x=>byId.get(x).code),onChange:f=>{changed=f;},activate:id=>{if(group(id)){active=id;render();}}};
}
