// ---------- Herohood for every family: onboarding, invites, family switching ----------
const HH=(()=>{
 const L=(ru,en)=>{if(!S){const lc=(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user&&tg.initDataUnsafe.user.language_code)||'ru';const l=LANGS.includes(lc)?lc:(lc==='en'?'en':'ru');if(l==='ru')return ru;if(l==='en')return en;return (L10N[l]&&L10N[l][ru])||(l==='ar'?en:ru)}return TT(ru,en)};
 const COLS=['#ff5a36','#6c4cf5','#14a36b','#f59e0b','#0ea5e9','#ec4899'];
 const D15=[1,2,3,4,5];
 const PACKS={
  school:{ru:'Школа',en:'School',mk:k=>[Object.assign(T('s','Был на всех уроках','Attended all classes',10,10),{dw:D15}),Object.assign(T('s','Сделал домашку','Did homework',15,10),{dw:D15}),Object.assign(T('s','Собрал рюкзак к школе','Packed the school bag',5,5),{dw:D15})]},
  study:{ru:'Учёба дома',en:'Study at home',mk:k=>[T('s','Читал книгу 20 минут','Read a book for 20 minutes',15,10),T('s','Английский: 20 минут','English: 20 minutes',15,10),T('s','Математика: 20 минут','Maths: 20 minutes',15,10)]},
  islam:{ru:'Намаз и Коран',en:'Prayer and Qur’an',mk:k=>[T('r','Фаджр (Бомдод)','Fajr prayer',5,3),T('r','Зухр (Пешин)','Dhuhr prayer',5,3),T('r','Аср','Asr prayer',5,3),T('r','Магриб (Шом)','Maghrib prayer',5,3),T('r','Иша (Хуфтон)','Isha prayer',5,3),T('r','Читал Коран','Read the Qur’an',15,10)]},
  home:{ru:'Дом и порядок',en:'Home and tidiness',mk:k=>[T('h','Убрал свою комнату','Tidied my room',10,5),T('h','Разложил одежду по местам','Put my clothes away',5,3),T('h','Помогал маме по дому 30 минут','Helped at home for 30 minutes',15,15)]},
  care:{ru:'Чистота и забота о себе',en:'Hygiene and self-care',mk:k=>[T('b','Почистил зубы утром и вечером','Brushed teeth morning and evening',5,3),T('b','Помылся / принял душ','Washed / showered',5,3),T('b','Съел полноценный ужин','Ate a proper dinner',10,10)]}};
 const REQ={school:1,islam:1,care:1};
 const newKid=(name,age,i,packs,strict)=>{const ts=[];packs.forEach(p=>PACKS[p].mk().forEach(t=>{if(strict&&REQ[p])t.m=1;ts.push(t)}));
  return {id:uid(),age:+age||0,name:String(name).trim().slice(0,30),cls:age?String(age).slice(0,3)+' '+L('лет','y.o.'):'',col:COLS[i%COLS.length],xp:0,coins:0,streak:0,last:'',st:{},tasks:ts}};
 const shell=html=>{$('#app').innerHTML='<div class="hhw">'+html+'</div>'};
 let fams=[];

 function openTg(){shell('<h2>Herohood</h2><p class="note">'+L('Откройте Herohood в Telegram — через бота или ссылку-приглашение от родителя.','Open Herohood in Telegram — from the bot or from an invite link a parent sent you.')+'</p>')}
 function fail(e){shell('<h2>⚠️</h2><p class="note">'+esc(String(e&&e.message||e))+'</p><button class="acc" data-a="hh-retry">'+L('Попробовать снова','Try again')+'</button>')}

 function wizard(){
  const row=i=>'<div class="hhk"><input name="kn'+i+'" maxlength="30" placeholder="'+L('Имя ребёнка','Child’s name')+'"><input name="ka'+i+'" type="number" min="3" max="18" placeholder="'+L('Возраст','Age')+'"></div>';
  shell('<h2>👋 '+L('Создадим вашу семью','Let’s set up your family')+'</h2><p class="note">'+L('Это займёт минуту. Всё можно поменять потом в панели родителя.','Takes a minute. You can change everything later in the parent panel.')+'</p>'+
   '<form data-hhf="wiz"><label>'+L('Название семьи','Family name')+'<input name="fn" maxlength="60" required placeholder="'+L('например: Семья Каримовых','e.g. The Karimov family')+'"></label>'+
   '<label>'+L('Язык','Language')+'<select name="lang">'+LANGS.map(l=>'<option value="'+l+'"'+(l===((tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user&&tg.initDataUnsafe.user.language_code)||'ru')?' selected':'')+'>'+LNAME[l]+'</option>').join('')+'</select></label>'+
   '<h3>'+L('Дети','Children')+'</h3><div class="hhks">'+[0,1,2].map(row).join('')+'</div><button type="button" class="ghost" data-a="hh-addrow">+ '+L('ещё ребёнок','another child')+'</button>'+
   '<h3>'+L('Какие дела нужны','Which tasks')+'</h3><div class="hhp">'+Object.entries(PACKS).map(([k,p])=>'<label class="kchk"><input type="checkbox" name="pk" value="'+k+'"'+(k==='islam'?'':' checked')+'><span>'+L(p.ru,p.en)+'</span></label>').join('')+'</div>'+
   '<h3>'+L('Правила','Rules')+'</h3><label class="kchk"><input type="radio" name="mode" value="strict" checked><span>'+L('Строго: за пропуск обязательных дел — штраф','Strict: missing required tasks costs coins')+'</span></label><label class="kchk"><input type="radio" name="mode" value="soft"><span>'+L('Мягко: без штрафов, только награды','Gentle: no fines, rewards only')+'</span></label>'+
   '<button class="acc" style="width:100%;margin-top:14px">'+L('Создать семью','Create family')+'</button></form>'+
   '<p class="note" style="margin-top:18px">'+L('Есть код приглашения?','Have an invite code?')+'</p><form data-hhf="join" class="hhrow"><input name="code" maxlength="20" placeholder="'+L('код','code')+'"><button class="ghost">'+L('Войти','Join')+'</button></form>')}

 async function createFrom(fm){
  const v=Object.fromEntries(new FormData(fm)),packs=new FormData(fm).getAll('pk'),kids=[];let i=0;
  for(let n=0;n<8;n++){const nm=String(v['kn'+n]||'').trim();if(nm)kids.push(newKid(nm,v['ka'+n],i++,packs,v.mode!=='soft'))}
  if(!kids.length){toast(L('Добавьте хотя бы одного ребёнка','Add at least one child'));return}
  const d={lang:LANGS.includes(v.lang)?v.lang:'ru',day:today(),who:{},parents:{},req:[],kids,log:[],soft:v.mode==='soft'?1:0,
   rewards:[[100,'30 минут игр или телефона','30 min of games or phone'],[150,'Сам выбираю ужин','I choose dinner'],[300,'Прогулка с друзьями','Outing with friends'],[600,'Поход в кафе','Trip to a café']].map(([c,ru,en])=>({id:uid(),c,t:{ru,en}}))};
  const data=fix(d);shell('<p class="note">⏳</p>');
  try{const f=await rpc('hh_create',{fname:String(v.fn||'').trim()||'Herohood',data});try{localStorage.setItem('hh-fam',f)}catch(e){}await boot()}catch(e){fail(e)}}

 async function join(code){if(!code)return;try{const f=await rpc('hh_join',{code:String(code).trim()});try{localStorage.setItem('hh-fam',f)}catch(e){}toast(L('Вы в семье!','You joined the family!'));await boot()}catch(e){toast(String(e.message||e))}}

 function noRole(){return '<div class="center hhw"><h2>'+L('Почти готово','Almost there')+'</h2><p class="note">'+L('Попросите родителя прислать вам ссылку-приглашение из панели родителя, или введите код.','Ask a parent to send you an invite link from the parent panel, or enter the code.')+'</p><form data-hhf="join" class="hhrow"><input name="code" maxlength="20" placeholder="'+L('код','code')+'"><button class="acc">'+L('Войти','Join')+'</button></form><button class="ghost" data-a="hh-new">'+L('Создать свою семью','Create my own family')+'</button></div>'}

 function trial(){const p=window.HHPLAN;if(!p)return '';if(p.paid_until&&new Date(p.paid_until)>new Date())return '<p class="note">⭐ '+L('Премиум до ','Premium until ')+new Date(p.paid_until).toLocaleDateString()+'</p>';const left=p.trial_until?Math.ceil((new Date(p.trial_until)-new Date())/864e5):0;return '<div class="row cheat"><p><b>'+(left>0?'🎁 '+L('Пробный период: осталось '+left+' дн.','Free trial: '+left+' day(s) left'):'⏳ '+L('Пробный период закончился','Free trial has ended'))+'</b><small>'+L('7 дней все функции бесплатно.','All features free for 7 days.')+'</small></p></div>'}
 function start(){const st=[[Object.keys(S.who||{}).length>0,L('Отправьте детям ссылки-приглашения (ниже)','Send the children their invite links (below)')],[S.kids.some(k=>(k.xp||0)>0),L('Подтвердите первое дело ребёнка','Approve a child’s first task')],[(S.rewards||[]).length>4,L('Добавьте свою награду в магазин (Правила → Награды)','Add your own reward to the shop')],[!!(S.prize&&S.prize.a),L('Включите приз месяца (ниже)','Turn on the prize of the month (below)')]];if(st.every(x=>x[0]))return '';return '<div class="row cheat" style="display:block"><p><b>🚀 '+L('С чего начать','Getting started')+' · '+st.filter(x=>x[0]).length+'/'+st.length+'</b></p>'+st.map(x=>'<p class="note" style="margin:4px 0">'+(x[0]?'✅ ':'⬜ ')+x[1]+'</p>').join('')+'</div>'}
 function panel(){const cur=fams.find(f=>f.fam===CFG.fam);
  return trial()+start()+'<h3>👨‍👩‍👧 '+L('Семья и приглашения','Family and invites')+'</h3><div class="hhfam"><b>'+esc(cur?cur.name:'')+'</b>'+(fams.length>1?'<select data-hh="sw">'+fams.map(f=>'<option value="'+f.fam+'"'+(f.fam===CFG.fam?' selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select>':'')+'</div>'+
   '<p class="note">'+L('Отправьте каждому ребёнку его личную ссылку. Он откроет её в Telegram и сразу попадёт в свой профиль.','Send each child their own link. They open it in Telegram and land in their profile.')+'</p><div class="fitk">'+
   S.kids.map(x=>'<button class="ghost" data-a="hh-inv" data-r="kid" data-k="'+x.id+'">🔗 '+esc(x.name)+'</button>').join('')+'<button class="ghost" data-a="hh-inv" data-r="parent">🔗 '+L('Второй родитель','Second parent')+'</button></div>'+
   '<form data-hhf="addkid" class="hhrow"><input name="n" maxlength="30" placeholder="'+L('Имя нового ребёнка','New child’s name')+'" required><input name="a" type="number" min="3" max="18" placeholder="'+L('Возраст','Age')+'" style="max-width:90px"><button class="ghost">+ '+L('Добавить','Add')+'</button></form>'+
   '<button class="ghost" data-a="hh-new" style="width:100%">+ '+L('Создать ещё одну семью','Create another family')+'</button>'}

 async function invite(role,kid){try{const c=await rpc('hh_invite_make',{fam:CFG.fam,role,kid:kid||null}),link='https://t.me/'+CFG.bot+'/'+CFG.app+'?startapp='+c,who=role==='kid'?(S.kids.find(x=>x.id===kid)||{}).name:L('второго родителя','the second parent');
  const o=document.createElement('div');o.className='zinfo';o.innerHTML='<div class="zbox"><b>🔗 '+L('Ссылка для ','Link for ')+esc(who||'')+'</b><p class="note">'+L('Ссылка одноразовая и работает 7 дней.','Single use, valid for 7 days.')+'</p><input readonly value="'+esc(link)+'" style="width:100%"><p class="note">'+L('Код: ','Code: ')+'<b>'+c+'</b></p><div class="fitok"><button class="acc" data-x="share">'+L('Отправить в Telegram','Send in Telegram')+'</button><button data-x="copy">'+L('Копировать','Copy')+'</button><button data-x="close">'+L('Закрыть','Close')+'</button></div></div>';
  o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x==='close')o.remove();else if(b.dataset.x==='copy'){try{navigator.clipboard.writeText(link);toast('✓')}catch(_){}}else if(b.dataset.x==='share'){const u='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(L('Твоя ссылка в Herohood 🦸','Your Herohood link 🦸'));try{tg.openTelegramLink(u)}catch(_){location.href=u}}});document.body.append(o)}catch(e){toast(String(e.message||e))}}

 async function boot(){
  if(LOCAL){load();return}
  if(!INIT){openTg();return}
  try{let me=await rpc('hh_me');fams=me.families||[];
   const sp=tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param;let used=null;try{used=localStorage.getItem('hh-used-'+sp)}catch(e){}
   if(sp&&!used){try{const f=await rpc('hh_join',{code:sp});try{localStorage.setItem('hh-used-'+sp,1);localStorage.setItem('hh-fam',f)}catch(e){}toast(L('Вы в семье!','You joined the family!'));me=await rpc('hh_me');fams=me.families||[]}catch(e){try{localStorage.setItem('hh-used-'+sp,1)}catch(_){}toast(String(e.message||e))}}
   if(!fams.length){wizard();return}
   let f=null;try{f=localStorage.getItem('hh-fam')}catch(e){}if(!fams.some(x=>x.fam===f))f=fams[0].fam;CFG.fam=f;S=null;await load()}catch(e){fail(e)}}

 document.addEventListener('submit',e=>{const fm=e.target.closest('form[data-hhf]');if(!fm)return;e.preventDefault();e.stopPropagation();const k=fm.dataset.hhf,v=Object.fromEntries(new FormData(fm));
  if(k==='wiz')createFrom(fm);else if(k==='join')join(v.code);
  else if(k==='addkid'){const nm=String(v.n||'').trim();if(!nm)return;act(d=>{if(!d.parents[myId])return false;d.kids.push(newKid(nm,v.a,d.kids.length,['school','study','home','care'].concat(d.kids.some(x=>x.tasks.some(t=>t.g==='r'))?['islam']:[]),!d.soft))},L('Ребёнок добавлен','Child added'))}},true);
 document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-hh=sw]')){try{localStorage.setItem('hh-fam',e.target.value)}catch(_){}CFG.fam=e.target.value;S=null;load()}});
 function click(a,b){if(a==='hh-retry')boot();else if(a==='hh-new')wizard();else if(a==='hh-inv')invite(b.dataset.r,b.dataset.k);
  else if(a==='hh-addrow'){const box=document.querySelector('.hhks'),n=box.children.length;if(n<8)box.insertAdjacentHTML('beforeend','<div class="hhk"><input name="kn'+n+'" maxlength="30" placeholder="'+L('Имя ребёнка','Child’s name')+'"><input name="ka'+n+'" type="number" min="3" max="18" placeholder="'+L('Возраст','Age')+'"></div>')}}
 const st=document.createElement('style');st.textContent='.hhw form[data-hhf=wiz]{display:block}.hhw h3{margin:18px 0 6px}.hhw .kchk{margin:4px 0}.hhw{padding:18px 4px}.hhw label{display:block;margin:10px 0}.hhw label input,.hhw label select{width:100%;margin-top:6px}.hhk,.hhrow{display:flex;gap:8px;margin:6px 0}.hhk input:first-child,.hhrow input{flex:1}.hhk input:last-child{max-width:90px}.hhp{display:flex;flex-wrap:wrap;gap:6px}.hhfam{display:flex;gap:10px;align-items:center;margin:6px 0}';document.head.append(st);
 return {boot,noRole,panel,click,wizard}})();
