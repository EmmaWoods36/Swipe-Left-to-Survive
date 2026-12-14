import {state,advanceGameMinutes,TIME_COSTS,saveGame,formatClockTime} from '../state.js';
import {tx} from '../localization.js';
import {clearStage,button,renderHud,screenLayer} from '../screens.js';
import {setBackground,imageWithFallback} from '../assets.js';
import {CLOSET_CATEGORIES,CLOSET_ITEMS} from '../../data/closetManifest.js';
import {renderPaperDoll} from './paperDoll.js';
import {renderDoll3d} from './doll3d.js';
import {initializeWardrobe,ownsItem,equipItem,unequipItem,canRemove,purchaseItem,outfitItems} from './outfit.js';
import {wardrobeVisible} from '../../data/closet3d.js';
import {AudioManager} from '../audioManager.js';

let category = 'hair', page = 0, routes = {}, preview = null;
const PAGE_SIZE = 6;
export function configureCloset(handlers){ routes = handlers || {}; }
export function showCloset(){ openWardrobe('closet'); }
export function showBoutique(){ preview = null; openWardrobe('boutique'); }
export function showFittingRoom(item){
  initializeWardrobe(state);
  preview ||= structuredClone(state.outfit);
  if(item) preview = equipItem(preview,item);
  openWardrobe('fittingRoom');
}

function openWardrobe(mode){
  clearStage(); state.screen = mode;
  initializeWardrobe(state);
  setBackground(mode); AudioManager.playSceneMusic('mall'); renderHud();
  const shop = mode === 'boutique', fitting = mode === 'fittingRoom';
  const title = shop ? 'Heart & Hem' : fitting ? tx('Heart & Hem · Fitting Room','Heart & Hem · 試着室') : tx("Amy’s Closet",'エイミーのクローゼット');
  screenLayer().innerHTML = `<div class="wardrobe-screen ${shop?'shop-screen':''}">
    <section class="panel wardrobe-panel ${shop?'shop-panel':''}">
      <header class="wardrobe-heading"><h2>${title}</h2><p>${shop ? tx('Sabrina: Amy! Take a look around. The fitting room is ready whenever you are.','サブリナ：エイミー！ゆっくり見てね。試着室も空いてるよ。') : fitting ? tx('Try a new look. Your outfit stays the same until you choose to wear it.','新しいコーデを試そう。「着る」を選ぶまで今の服はそのまま。') : tx('Your clothes, your style.','自分の服で、自分らしく。')}</p></header>
      <div class="wardrobe-layout ${shop?'store-layout':''}">
        ${shop?'':'<div id="paperDollStage" class="paper-doll-stage"></div>'}
        <div class="wardrobe-catalog"><div id="wardrobeCats" class="mode-tabs wardrobe-tabs"></div>
          <div id="wardrobeItems" class="wardrobe-grid"></div><div id="wardrobePager" class="pager closet-pager"></div></div>
      </div>
      <p class="wardrobe-rules">${shop || fitting
        ? tx(`Try-ons are free. Buying a piece takes ${TIME_COSTS.shopping/60} hr of shopping. Bought pieces go to your closet; choose “Wear” to put them on.`,`試着は無料。購入は1点につき${TIME_COSTS.shopping/60}時間。買った服はクローゼットへ。「着る」を選ぶと着替える。`)
        : ''} ${tx('A new collection is arriving piece by piece. Everything here is 3D: 3D Amy wears it in the Date Fit Studio, and in fights once she fights in 3D.','新しいコレクションが少しずつ入荷中。ここの服はすべて3D。3Dのエイミーがデートコーデスタジオで着て、3Dで戦うようになったらバトルでも着る。')}</p>
      <p id="wardrobeStatus" class="wardrobe-status" role="status" aria-live="polite"></p>
      <footer id="wardrobeActions" class="wardrobe-actions"></footer>
    </section></div>`;
  renderCategories(); renderItems(); renderDoll(); renderActions();
  // Sabrina works Heart & Hem: talk to her here, in her shop (the shop text stays as her greeting)
  if(shop){
    const talk = document.createElement('button'); talk.className = 'btn talk-sabrina'; talk.textContent = tx('Talk to Sabrina','サブリナと話す');
    talk.onclick = () => import('../scenes/safeAreas.js').then(m => m.visitSafeArea('boutique', () => showBoutique(), {characterId: 'sabrina'}));
    document.querySelector('.wardrobe-heading')?.append(talk);
  }
}
// 3D Amy, same as the Date Fit Studio (falls back to the 2D paper doll only if 3D can't run)
function renderDoll(){ renderDoll3d(document.getElementById('paperDollStage'),state.screen==='fittingRoom'?preview:state.outfit); }
function status(message){ document.getElementById('wardrobeStatus').textContent=message; }
function renderCategories(){
  const box=document.getElementById('wardrobeCats'); box.replaceChildren();
  // only categories with something to show (the 2D-only pieces are hidden while the 3D collection arrives)
  const cats=CLOSET_CATEGORIES.filter(c=>CLOSET_ITEMS.some(i=>i.category===c.id&&wardrobeVisible(i)));
  if(cats.length&&!cats.some(c=>c.id===category))category=cats[0].id;
  for(const c of cats){
    const b=button(state.lang==='ja'?c.ja:c.label,()=>{category=c.id;page=0;renderCategories();renderItems();},category===c.id?'selected':'');
    b.setAttribute('aria-pressed',String(category===c.id)); box.append(b);
  }
}
function renderItems(){
  const grid=document.getElementById('wardrobeItems'), pager=document.getElementById('wardrobePager');
  grid.replaceChildren(); pager.replaceChildren();
  const mode=state.screen;
  const items=CLOSET_ITEMS.filter(i=>i.category===category && wardrobeVisible(i) && (mode==='closet'?ownsItem(state,i):i.shopVisible!==false));
  if(mode!=='closet') items.sort((a,b)=>(b.starter?1:0)-(a.starter?1:0));   // affordable starter pieces first in the shop
  const pages=Math.max(1,Math.ceil(items.length/PAGE_SIZE)); page=Math.min(page,pages-1);
  if(!items.length){const p=document.createElement('p');p.textContent=mode==='closet'?tx('Nothing here yet. Visit Heart & Hem at the mall.','まだ何もないよ。モールのHeart & Hemに行こう。'):tx('Sabrina: The new collection is still being unpacked. Check back soon!','サブリナ：新作はまだ荷ほどき中。また見に来てね！');grid.append(p);}
  const equipped=new Set(outfitItems(mode==='fittingRoom'?preview:state.outfit).map(i=>i.id));
  for(const item of items.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
    const owned=ownsItem(state,item), card=document.createElement('article');card.className='wardrobe-card';
    card.dataset.item=item.id;
    const img=imageWithFallback([item.thumb,item.overlay],state.lang==='ja'?item.ja:item.name);card.append(img);
    const title=document.createElement('b');title.textContent=state.lang==='ja'?item.ja:item.name;card.append(title);
    const cost=document.createElement('small');cost.textContent=owned?tx('Owned','所有済み'):`${item.starter?tx('Starter · ','スターター · '):''}${item.price.toLocaleString()} SLF`;card.append(cost);
    if(mode==='closet'){
      // On = "Wearing · Remove" (one click takes it off); off = "Wear". Accessories already toggled; slot pieces now
      // come off too (hair stays: there's always a hairstyle).
      const on=equipped.has(item.id), isAcc=state.outfit.accessories?.some(i=>i.id===item.id), removable=on&&(isAcc||canRemove(item));
      const wear=button(removable?tx('✓ Wearing · Remove','✓ 着用中・外す'):on?tx('✓ Wearing','✓ 着用中'):tx('Wear','着る'),()=>{
        state.outfit=(on&&!isAcc&&canRemove(item))?unequipItem(state.outfit,item):equipItem(state.outfit,item);saveGame();renderDoll();renderItems();
        status(on&&removable?tx(`Took off: ${item.name}`,`外した：${item.ja}`):'');
      });
      if(removable) wear.title=tx('Click to take it off','クリックで外す');
      wear.setAttribute('aria-pressed',String(on));card.append(wear);
    }else{
      card.append(button(mode==='fittingRoom'?tx('Try on','試着'):tx('Fitting room','試着室'),()=>{if(mode==='boutique')showFittingRoom(item);else{preview=equipItem(preview,item);renderDoll();renderItems();renderActions();}}));
      if(!owned){const buy=button(tx(`Buy · ${TIME_COSTS.shopping/60} hr`,`買う · ${TIME_COSTS.shopping/60}時間`),()=>buyItem(item),'primary');buy.disabled=state.funds<item.price;buy.title=tx(`Costs ${item.price} SLF and ${TIME_COSTS.shopping/60} hours`,`${item.price} SLFと${TIME_COSTS.shopping/60}時間かかる`);card.append(buy);}
    }
    grid.append(card);
  }
  if(pages>1){
    const prev=button('‹',()=>{page--;renderItems();});prev.disabled=page===0;prev.setAttribute('aria-label',tx('Previous page','前のページ'));
    const next=button('›',()=>{page++;renderItems();});next.disabled=page===pages-1;next.setAttribute('aria-label',tx('Next page','次のページ'));
    const label=document.createElement('span');label.textContent=`${page+1} / ${pages}`;pager.append(prev,label,next);
  }
}
function buyItem(item){
  const result=purchaseItem(state,item);
  if(result==='purchased'){
    advanceGameMinutes(TIME_COSTS.shopping);saveGame();renderHud();renderItems();renderActions();
    status(tx(`Sabrina: Lovely choice! It’s in your closet — choose “Wear” to put it on. (−${item.price} SLF · now ${formatClockTime()})`,`サブリナ：素敵なチョイス！クローゼットに入れておいたよ。「着る」で着替えてね。（−${item.price} SLF・現在${formatClockTime()}）`));
  }else if(result==='insufficient')status(tx('Not enough SLF yet.','SLFが足りないよ。'));
}
function renderActions(){
  const actions=document.getElementById('wardrobeActions');actions.replaceChildren();
  if(state.screen==='boutique'){
    actions.append(button(tx('Enter fitting room','試着室へ'),()=>showFittingRoom(),'primary'),button(tx('Back to Mall','モールへ戻る'),routes.showMall || (()=>{})));
  }else if(state.screen==='fittingRoom'){
    const unowned=outfitItems(preview).filter(i=>!ownsItem(state,i));
    const wear=button(tx('Wear this look','このコーデを着る'),()=>{state.outfit=structuredClone(preview);saveGame();status(tx('Your new look is on.','新しいコーデに着替えたよ。'));},'primary');wear.disabled=unowned.length>0;
    if(unowned.length)wear.title=tx('Buy the pieces in this look before wearing it out.','着て帰る前に、このコーデのアイテムを購入してね。');
    actions.append(wear,button(tx('Reset try-on','試着をリセット'),()=>{preview=structuredClone(state.outfit);renderDoll();renderItems();renderActions();status('');}),button(tx('Back to Boutique','ブティックへ戻る'),showBoutique));
  }else{
    actions.append(button(tx('Date Fit Studio','デートコーデスタジオ'),routes.showPhoto || (()=>{})),button(tx('Back to Apartment','部屋へ戻る'),routes.showApartment || (()=>{})));
  }
}
