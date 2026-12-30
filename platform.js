(() => {
'use strict';
const games=[...window.ExtraGames,...window.ArcadeGames,...window.PuzzleGames,...window.MorePuzzles,...window.MoreArcade,...window.CardPhysicsGames];
const order=['2048','snake','memory','breakout','tic-tac-toe','minesweeper','pong','simon','slide','reaction','click','guess','mini-sudoku','word-scramble','lights-out','orbit','mole','balloons','twenty-one','ball-path'];
games.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}};
function savedGames(key){
 const ids=read(key,[]);
 return Array.isArray(ids)?ids.filter(id=>games.some(game=>game.id===id)):[];
}
const scores=read('oyun-kutusu-best',{});
let fav=new Set(savedGames('oyun-kutusu-favs')),best=scores&&typeof scores==='object'&&!Array.isArray(scores)?scores:{};
let category='Tümü',mode='all',active=null,cleanup=null,opener=null,session=0;
let recent=savedGames('oyun-kutusu-recent'),playMode=1;

function icon(name){return '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>'}
function cover(id){return window.GameCoverArt(id)}
const categories=['Tümü','Bulmaca','Atari','Zihin','Refleks'];
const categoryLabels={'Tümü':'Tümü','Bulmaca':'Bulmaca','Atari':'Arcade','Zihin':'Zihin','Refleks':'Refleks'};
const categoryIcons={'Bulmaca':'puzzle','Atari':'game','Zihin':'brain','Refleks':'bolt'};
function renderSidebar(){
 $('sideCategories').replaceChildren(...categories.slice(1).map(c=>{
  const button=document.createElement('button');button.innerHTML=icon(categoryIcons[c])+categoryLabels[c];
  button.className=mode==='all'&&category===c?'active':'';
  button.onclick=()=>{mode='all';category=c;$('search').value='';render();window.scrollTo({top:0,behavior:'smooth'})};
  return button;
 }));
}
const rewards=window.OyunRewards;
let toastTimer;
function updateBalance(){
 const balance=rewards.balance();$('balance').textContent=balance;$('shopBalance').textContent=balance;
}
function toast(message){
 const node=$('modal').open?$('gameNotice'):$('toast');node.textContent=message;node.hidden=false;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{node.hidden=true},3200);
}
function renderShop(){
 updateBalance();
 const grid=$('shopGrid'),owned=rewards.owned(),selected=rewards.selected(),balance=rewards.balance();
 grid.replaceChildren(...rewards.catalog.map(theme=>{
  const card=document.createElement('article');card.className='shop-card';
  const preview=document.createElement('div');preview.className='skin-preview';
  ['light','mid','deep'].forEach((key,i)=>preview.style.setProperty('--skin-'+key,theme.colors[i]));
  preview.innerHTML='<div class="preview-window"><div class="preview-bar"><i></i><i></i><i></i></div><div class="preview-hero"></div><div class="preview-tiles"><i></i><i></i><i></i></div></div>';
  const body=document.createElement('div');body.className='shop-card-body';
  const title=document.createElement('h3');title.textContent=theme.name;
  const desc=document.createElement('p');desc.textContent=theme.description;
  const action=document.createElement('button');action.className='shop-action';action.dataset.skinId=theme.id;
  const isOwned=owned.includes(theme.id);
  action.textContent=selected===theme.id?'✓ Kullanılıyor':isOwned?'Kullan':balance<theme.price?theme.price+' jeton gerekli':'Satın al · '+theme.price+' jeton';
  action.disabled=selected===theme.id||(!isOwned&&balance<theme.price);
  action.onclick=()=>{
   const ok=isOwned?rewards.equip(theme.id):rewards.buy(theme.id);
   $('shopFeedback').textContent=ok?theme.name+' görünümü açıldı.':'Bu görünüm için yeterli jetonun yok.';
   if(ok){renderShop();const next=grid.querySelector('[data-skin-id="'+theme.id+'"]');if(next&&!next.disabled)next.focus()}
  };
  body.append(title,desc,action);card.append(preview,body);return card;
 }));
}
rewards.subscribe(()=>{updateBalance();if(mode==='shop')renderShop()});
function render(){
 $('allNav').classList.toggle('active',mode==='all'&&category==='Tümü');$('favNav').classList.toggle('active',mode==='fav');$('recentNav').classList.toggle('active',mode==='recent');$('shopNav').classList.toggle('active',mode==='shop');
 $('favCount').textContent=fav.size;renderSidebar();
 $('crumb').textContent=mode==='shop'?'Görünüm dükkânı':mode==='fav'?'Favoriler':mode==='recent'?'Geçmiş':category==='Tümü'?'Oyunlar':categoryLabels[category];
 $('hero').hidden=mode!=='all'||category!=='Tümü'||!!$('search').value.trim();
 $('libraryView').hidden=mode==='shop';$('shopView').hidden=mode!=='shop';$('wallet').setAttribute('aria-pressed',String(mode==='shop'));
 if(mode==='shop'){renderShop();return}
 
 $('sectionTitle').textContent=mode==='fav'?'Favorilerim':mode==='recent'?'Son oynananlar':category==='Tümü'?'Oyunlar':categoryLabels[category];
 $('filters').replaceChildren(...categories.map(c=>{let b=document.createElement('button');b.textContent=categoryLabels[c];b.setAttribute('aria-pressed',String(c===category));b.className=c===category?'active':'';b.onclick=()=>{category=c;render()};return b}));
 const q=$('search').value.trim().toLocaleLowerCase('tr');
 let list=games.filter(g=>(mode!=='fav'||fav.has(g.id))&&(mode!=='recent'||recent.includes(g.id))&&(category==='Tümü'||g.category===category)&&(!q||(g.name+' '+g.description).toLocaleLowerCase('tr').includes(q)));
 if(mode==='recent')list.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
 if($('sort').value==='az')list.sort((a,b)=>a.name.localeCompare(b.name,'tr'));
 if($('sort').value==='best')list.sort((a,b)=>(best[b.id]||0)-(best[a.id]||0));
 $('count').textContent=list.length+' oyun';$('grid').replaceChildren();
 if(!list.length){let e=document.createElement('div');e.className='empty';e.textContent=mode==='recent'?'Henüz oyun oynamadın. Keşfet bölümünden bir oyun seçebilirsin.':mode==='fav'?'Henüz eşleşen favori yok. Oyun kartlarındaki kalbe dokunarak ekleyebilirsin.':'Aramana uygun oyun bulunamadı.';$('grid').append(e);return}
 list.forEach(g=>{
  let card=document.createElement('article');card.className='card';
  let top=document.createElement('div');top.className='cover';top.innerHTML=cover(g.id);
  let heart=document.createElement('button');heart.className='heart'+(fav.has(g.id)?' on':'');heart.innerHTML=icon('heart');heart.setAttribute('aria-label',g.name+' favori');heart.setAttribute('aria-pressed',String(fav.has(g.id)));heart.onclick=()=>{fav.has(g.id)?fav.delete(g.id):fav.add(g.id);write('oyun-kutusu-favs',[...fav]);render()};top.append(heart);
  let body=document.createElement('div');body.className='card-body';
  let tag=document.createElement('div');tag.className='tag';tag.textContent=categoryLabels[g.category];
  const local=window.LocalMultiplayer?.[g.id];
  if(local){let badge=document.createElement('span');badge.className='players-badge';badge.textContent=(local.counts.length>1?'2–'+Math.max(...local.counts):'2')+' kişi';tag.append(badge)}
  let title=document.createElement('h3');title.textContent=g.name;
  let desc=document.createElement('p');desc.textContent=g.description;
  let play=document.createElement('button');play.className='play';play.innerHTML=icon('play');play.setAttribute('aria-label',g.name+' oyna');play.onclick=()=>open(g,play);
  body.append(tag,title,desc,play);card.append(top,body);$('grid').append(card);
 });
}
function dispose(){session++;if(cleanup){try{cleanup()}catch(e){console.error(e)}cleanup=null}$('surface').replaceChildren()}
function showGameBar(picking=false){
 $('gameNotice').hidden=true;
 const multiplayer=playMode>1;
 $('gameScore').hidden=picking||multiplayer;
 $('gameBest').hidden=picking||multiplayer;
 $('restart').hidden=picking;
 $('chooseMode').hidden=picking||!window.LocalMultiplayer?.[active.id];
}
function mount(){
 dispose();let token=session,g=active;showGameBar();
 $('gameScore').textContent='Puan: 0';$('gameBest').textContent='En iyi: '+(best[g.id]||0);
 $('surface').dataset.game=g.id;
 const api={win(){if(token!==session)return;const amount=rewards.awardWin(g.id,Symbol('win'));if(amount)toast('+'+amount+' jeton kazandın!')},score(n){if(token!==session||!Number.isFinite(n)||playMode>1)return;n=Math.max(0,Math.floor(n));$('gameScore').textContent='Puan: '+n;if(n>(best[g.id]||0)){best[g.id]=n;write('oyun-kutusu-best',best)}$('gameBest').textContent='En iyi: '+(best[g.id]||0)},end(){}};
 try{cleanup=(playMode>1?window.LocalMultiplayer[g.id].mount($('surface'),api,playMode):g.mount($('surface'),api))||null}catch(e){console.error(e);$('surface').textContent='Oyun açılamadı. Baştan başla düğmesini deneyebilirsin.'}
 $('instructions').textContent=(playMode>1?'Aynı cihazda birlikte oynuyorsunuz.':g.controls||'Tahtadaki karelere dokunarak oyna.')+(g.id==='twenty-one'?'':' Hedefi tamamlayınca 12 jeton kazanırsın.');
}
function pickMode(){
 dispose();showGameBar(true);
 const picker=document.createElement('div');picker.className='mode-picker';
 const title=document.createElement('h3');title.textContent='Kaç kişi oynayacak?';
 const text=document.createElement('p');text.textContent='Birlikte oynamak için aynı cihazı paylaşın.';
 const options=document.createElement('div');options.className='mode-options';
 for(const count of [1,...window.LocalMultiplayer[active.id].counts]){
  const button=document.createElement('button');button.textContent=count===1?'Tek kişi':count+' kişi';
  button.onclick=()=>{playMode=count;mount();$('restart').focus()};options.append(button);
 }
 picker.append(title,text,options);$('surface').append(picker);$('instructions').textContent='';options.firstElementChild.focus();
}
function open(g,source){
 recent=[g.id,...recent.filter(id=>id!==g.id)].slice(0,games.length);write('oyun-kutusu-recent',recent);
 active=g;playMode=1;opener=source||document.activeElement;$('gameTitle').textContent=g.name;$('modal').showModal();
 if(window.LocalMultiplayer?.[g.id])pickMode();else {mount();$('close').focus()}
}
$('chooseMode').onclick=()=>{if(active&&window.LocalMultiplayer?.[active.id])pickMode()};
$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('close',()=>{$('gameNotice').hidden=true;dispose();active=null;if(opener&&opener.isConnected)opener.focus()});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){let r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close()}});
$('restart').onclick=()=>{if(active)mount()};
$('featured').onclick=()=>open(games.find(g=>g.id==='2048'),$('featured'));
function nav(m){mode=m;category='Tümü';$('search').value='';$('shopFeedback').textContent='';render();window.scrollTo({top:0,behavior:'smooth'})}
$('sort').onchange=render;
 $('shopNav').onclick=()=>nav('shop');$('wallet').onclick=()=>nav('shop');
 $('recentNav').onclick=()=>nav('recent');document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('modal').open&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();$('search').focus()}});$('allNav').onclick=()=>nav('all');$('favNav').onclick=()=>nav('fav');$('brand').onclick=()=>{nav('all');window.scrollTo({top:0,behavior:'smooth'})};$('search').addEventListener('input',()=>{if(mode!=='all'){mode='all';category='Tümü'}render()});
updateBalance();render();
})();
