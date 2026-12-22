(() => {
const el=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const button=(label,fn)=>{let b=el('button','mini-btn',label);b.type='button';b.onclick=fn;return b};
const style=el('style');style.textContent=`
.mini-btn{background:#6847e8;color:white;border-radius:10px;padding:10px 15px;font-weight:750}.mini-btn:disabled{opacity:.5;cursor:default}.mini-msg{text-align:center;color:#625c79;font-weight:650;margin:12px 0;min-height:24px}.mini-center{text-align:center}.nboard,.slideboard{display:grid;gap:7px;background:#dcd7ed;padding:8px;border-radius:14px;max-width:390px;margin:auto;touch-action:none;user-select:none}.nboard{grid-template-columns:repeat(4,1fr);aspect-ratio:1}.ntile{display:grid;place-items:center;border-radius:9px;background:#c8c0db;color:#473568;font-size:clamp(21px,6vw,38px);font-weight:850}.ntile[data-v="2"]{background:#f4e7dc}.ntile[data-v="4"]{background:#ebd8bd}.ntile[data-v="8"]{background:#f1a86e;color:white}.ntile[data-v="16"]{background:#eb885f;color:white}.ntile[data-v="32"]{background:#e76d55;color:white}.ntile[data-v="64"]{background:#df4f41;color:white}.ntile[data-v="128"],.ntile[data-v="256"],.ntile[data-v="512"],.ntile[data-v="1024"],.ntile[data-v="2048"]{background:#dcac32;color:white}.ntile.large{font-size:clamp(17px,4vw,27px)}.mini-pad{display:flex;justify-content:center;gap:6px;margin-top:12px}.mini-pad button{min-width:44px}.simon-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:310px;margin:0 auto 14px}.simon-key{aspect-ratio:1;border-radius:20px;opacity:.65;border:4px solid transparent}.simon-key.lit{opacity:1;border-color:#fff;box-shadow:0 0 0 3px #312658;transform:scale(.97)}.reaction-zone,.click-zone{width:100%;min-height:190px;border-radius:16px;font-size:24px;font-weight:800;background:#ede8ff;color:#5034bc;margin-bottom:12px}.guess-form{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.guess-form input{border:2px solid #dcd7ed;border-radius:9px;padding:10px;width:100px}.slideboard{grid-template-columns:repeat(3,1fr);aspect-ratio:1}.slideboard button{border-radius:10px;background:#7654e5;color:white;font-size:clamp(22px,7vw,38px);font-weight:850}.slideboard button.blank{background:#c8c0db}
`;document.head.append(style);
const dirs={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
function merge(line){let a=line.filter(Boolean),out=[],gain=0;for(let i=0;i<a.length;i++){if(a[i]===a[i+1]){out.push(a[i]*2);gain+=a[i]*2;i++}else out.push(a[i])}while(out.length<4)out.push(0);return [out,gain]}
function mount2048(root,api){
 let grid=Array(16).fill(0),score=0,history=[],won=false,continued=false,rewarded=false;
 const board=el('div','nboard'),msg=el('div','mini-msg'),pad=el('div','mini-pad'),undo=button('↶ Geri al',()=>{let h=history.pop();if(h){({grid,score,won,continued}=h);render()}});root.append(board,msg,pad);
 function spawn(){let free=grid.map((v,i)=>v?null:i).filter(v=>v!==null);if(free.length)grid[free[Math.floor(Math.random()*free.length)]]=Math.random()<.9?2:4}
 function can(){return grid.some((v,i)=>!v||(i%4<3&&v===grid[i+1])||(i<12&&v===grid[i+4]))}
 function render(){board.replaceChildren(...grid.map(v=>{let t=el('div','ntile'+(v>=1024?' large':''),v||'');t.dataset.v=v;return t}));api.score(score);undo.disabled=!history.length;msg.replaceChildren();if(won&&!continued){msg.append(el('span','','2048! Kazandın 🎉 '),button('Devam et',()=>{continued=true;render()}))}else if(!can()){msg.textContent='Oyun bitti! Yeniden başla düğmesini kullan.'}else msg.textContent='Sayıları birleştir.'}
 function move(dir){if(won&&!continued||!can())return;let next=grid.slice(),gain=0;for(let l=0;l<4;l++){let ids=Array.from({length:4},(_,p)=>dir==='left'?l*4+p:dir==='right'?l*4+3-p:dir==='up'?p*4+l:(3-p)*4+l);let [line,g]=merge(ids.map(i=>grid[i]));gain+=g;ids.forEach((id,p)=>next[id]=line[p])}if(next.every((v,i)=>v===grid[i]))return;history.push({grid:grid.slice(),score,won,continued});if(history.length>100)history.shift();grid=next;score+=gain;spawn();won=won||grid.some(v=>v>=2048);if(won&&!rewarded){rewarded=true;api.win?.()}render()}
 for(let [label,d] of [['←','left'],['↑','up'],['↓','down'],['→','right']])pad.append(button(label,()=>move(d)));pad.append(undo);
 function key(e){if(dirs[e.key]){e.preventDefault();move(dirs[e.key])}}document.addEventListener('keydown',key);
 let touch;function ts(e){touch=[e.touches[0].clientX,e.touches[0].clientY]}function te(e){if(!touch)return;let dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.max(Math.abs(dx),Math.abs(dy))>24)move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')}
 board.addEventListener('touchstart',ts,{passive:true});board.addEventListener('touchend',te);spawn();spawn();render();return ()=>document.removeEventListener('keydown',key)
}
function mountSimon(root,api){
 let seq=[],pos=0,locked=false,timers=[],dead=false;const grid=el('div','simon-grid'),msg=el('div','mini-msg','Başlamak için düğmeye bas.'),keys=[];root.append(grid,msg);
 const later=(fn,t)=>{let id=setTimeout(()=>{if(!dead)fn()},t);timers.push(id)};
 ['#e65264','#f2b33e','#35ae83','#5579eb'].forEach((c,i)=>{let b=el('button','simon-key');b.style.background=c;b.setAttribute('aria-label',['Kırmızı','Sarı','Yeşil','Mavi'][i]);b.onclick=()=>press(i);grid.append(b);keys.push(b)});
 function flash(i){keys[i].classList.add('lit');later(()=>keys[i].classList.remove('lit'),280)}
 function show(){locked=true;pos=0;msg.textContent='Diziyi izle…';seq.forEach((v,i)=>later(()=>flash(v),450+i*550));later(()=>{locked=false;msg.textContent='Şimdi sen tekrar et.'},450+seq.length*550)}
 function next(){seq.push(Math.floor(Math.random()*4));show()}
 function press(i){if(locked||!seq.length)return;flash(i);if(i!==seq[pos]){locked=true;msg.textContent='Yanlış sıra! Skor: '+(seq.length-1);startBtn.hidden=false;seq=[];return}pos++;if(pos===seq.length){api.score(seq.length);if(seq.length===5)api.win?.();locked=true;msg.textContent=seq.length===5?'5 renkli diziyi tamamladın!':'Doğru!';later(next,650)}}
 const startBtn=button('Başlat',()=>{startBtn.hidden=true;seq=[];api.score(0);next()});root.append(startBtn);return ()=>{dead=true;timers.forEach(clearTimeout)}
}
function mountReaction(root,api){
 let state='idle',timer,readyAt;const zone=el('button','reaction-zone','Başlat'),msg=el('div','mini-msg','Yeşil olunca hemen dokun.');root.append(zone,msg);
 zone.onclick=()=>{if(state==='idle'){state='wait';zone.textContent='Bekle…';zone.style.background='#f8d7df';timer=setTimeout(()=>{state='go';readyAt=performance.now();zone.textContent='DOKUN!';zone.style.background='#9de4bc'},1500+Math.random()*3500)}else if(state==='wait'){clearTimeout(timer);state='idle';zone.textContent='Tekrar dene';zone.style.background='#ede8ff';msg.textContent='Erken bastın.'}else{let ms=Math.round(performance.now()-readyAt);api.score(Math.max(0,1000-ms));if(ms<=400)api.win?.();state='idle';zone.textContent='Tekrar dene';zone.style.background='#ede8ff';msg.textContent=ms+' ms · Puan: '+Math.max(0,1000-ms)+(ms<=400?' · Hedefi tutturdun!':'')}};return ()=>clearTimeout(timer)
}
function mountClick(root,api){
 let count=0,deadline=0,timer;const zone=el('button','click-zone','Başlat'),msg=el('div','mini-msg','10 saniyede olabildiğince çok dokun.');root.append(zone,msg);
 zone.onclick=()=>{if(!deadline){count=0;deadline=performance.now()+10000;api.score(0);zone.textContent='DOKUN!';timer=setInterval(()=>{let left=Math.max(0,deadline-performance.now());msg.textContent=(left/1000).toFixed(1)+' sn · '+count+' dokunuş';if(!left){clearInterval(timer);deadline=0;zone.textContent='Tekrar başla';msg.textContent='Bitti! '+count+' dokunuş.';if(count>=35)api.win?.()}},80)}else if(performance.now()<deadline){count++;api.score(count)}};return ()=>clearInterval(timer)
}
function mountGuess(root,api){
 let target=1+Math.floor(Math.random()*100),tries=0,done=false;let msg=el('div','mini-msg','1 ile 100 arasında bir sayı tutuyorum.'),form=el('form','guess-form'),input=el('input');input.type='number';input.min=1;input.max=100;input.required=true;input.placeholder='Tahmin';input.setAttribute('aria-label','Tahmin');let submit=el('button','mini-btn','Tahmin et');form.append(input,submit);root.append(msg,form);
 const reset=button('Yeni sayı',()=>{target=1+Math.floor(Math.random()*100);tries=0;done=false;submit.disabled=false;input.disabled=false;input.value='';api.score(0);msg.textContent='Yeni sayı hazır.'});root.append(reset);
 form.onsubmit=e=>{e.preventDefault();if(done)return;let n=Number(input.value);if(!Number.isInteger(n)||n<1||n>100)return;tries++;if(n===target){done=true;api.score(Math.max(1,101-tries));api.win?.();msg.textContent='Bildin! '+tries+' tahmin.';submit.disabled=true;input.disabled=true}else{msg.textContent=(n<target?'Daha büyük!':'Daha küçük!')+' · '+tries+' tahmin';input.select()}};
}
function mountSlide(root,api){
 let a=[1,2,3,4,5,6,7,8,0],moves=0;const board=el('div','slideboard'),msg=el('div','mini-msg');root.append(board,msg);
 const adj=(i,j)=>Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))===1;
 function render(){board.replaceChildren(...a.map((v,i)=>{let b=el('button',v?'':'blank',v||'');b.disabled=!v||(moves>0&&a.every((value,j)=>value===(j+1)%9));b.onclick=()=>{let z=a.indexOf(0);if(adj(i,z)){[a[i],a[z]]=[a[z],a[i]];moves++;let solved=a.every((v,j)=>v===(j+1)%9);api.score(solved?Math.max(1,1000-moves):0);if(solved)api.win?.();render()}};return b}));msg.textContent=a.every((v,j)=>v===(j+1)%9)?'Tamamladın! '+moves+' hamle.':moves+' hamle'}
 let prev=-1;for(let k=0;k<80;k++){let z=a.indexOf(0),opts=a.map((_,i)=>i).filter(i=>adj(i,z)&&i!==prev),j=opts[Math.floor(Math.random()*opts.length)];[a[z],a[j]]=[a[j],a[z]];prev=z}if(a.every((v,j)=>v===(j+1)%9)){[a[7],a[8]]=[a[8],a[7]]}render();return ()=>{}
}
window.ExtraGames=[
{id:'2048',name:'2048',description:'Aynı sayıları birleştir, 2048’e ulaş.',category:'Bulmaca',controls:'Ok tuşları, kaydırma veya yön düğmelerini kullan.',mount:mount2048},
{id:'simon',name:'Renk Hafızası',description:'Renklerin sırasını aklında tut ve tekrarla.',category:'Zihin',controls:'Yanan renkleri aynı sırayla seç. Hedefin 5 renkli diziyi tamamlamak.',mount:mountSimon},
{id:'reaction',name:'Refleks Testi',description:'Yeşili görür görmez dokun.',category:'Refleks',controls:'Yeşil olunca düğmeye dokun. Hedefin 400 ms içinde tepki vermek.',mount:mountReaction},
{id:'click',name:'Tıklama Yarışı',description:'10 saniyede kaç kez tıklayabilirsin?',category:'Refleks',controls:'Başlat ve 10 saniyede en az 35 kez düğmeye dokun.',mount:mountClick},
{id:'guess',name:'Sayı Tahmini',description:'Gizli sayıyı ipuçlarıyla bul.',category:'Zihin',controls:'1–100 arasında tahminlerini yaz.',mount:mountGuess},
{id:'slide',name:'Kayan Kareler',description:'Sekiz taşı doğru sıraya diz.',category:'Bulmaca',controls:'Boşluğun yanındaki taşlara dokun.',mount:mountSlide}
];
})();
