'use strict';

const app = document.getElementById('app');
const HAND_ICONS = new Set(['compass','users','leaf','message-circle','send','sprout','pen-line','home','heart','bookmark','calendar']);
const ICON_PATHS = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/><path d="M8 21v-6h8v6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.9 8.1-2.7 5.1-5.1 2.7 2.7-5.1z"/><path d="M12 3v2M21 12h-2M12 21v-2M3 12h2"/>',
  users: '<path d="M16.5 20.1c.4-2.7 2.1-4.5 4.5-5.1"/><path d="M2.9 20.1c.5-3.6 3.1-5.7 6.7-5.7s6.2 2.1 6.7 5.7"/><path d="M9.6 11.8a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Z"/><path d="M16.1 4.7a3.5 3.5 0 0 1 0 6.8"/>',
  inbox: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 13h5l2 3h4l2-3h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.1 3.4-6.3 8-6.3s7.4 2.2 8 6.3"/>',
  settings: '<path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.4 13.5 1.2.9-1.6 2.8-1.5-.5a7.7 7.7 0 0 1-1.8 1l-.3 1.6h-3.2l-.3-1.6a7.7 7.7 0 0 1-1.8-1l-1.5.5L7 14.4l1.2-.9a7.6 7.6 0 0 1 0-2.1L7 10.5l1.6-2.8 1.5.5a7.7 7.7 0 0 1 1.8-1l.3-1.6h3.2l.3 1.6a7.7 7.7 0 0 1 1.8 1l1.5-.5 1.6 2.8-1.2.9a7.6 7.6 0 0 1 0 2.1Z"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
  leaf: '<path d="M20.5 3.5c-7.8-.4-13.7 2.2-15.7 7.1-1.5 3.8.3 7.8 3.9 8.3 4.8.7 8.7-3.3 10.2-8.4.6-2.2 1-4.6 1.6-7Z"/><path d="M4 21c3.2-4.1 7.1-7.5 12.5-11.1"/><path d="M10 15c-.4-2-1.4-3.5-3-4.7"/>',
  heart: '<path d="M20.8 8.8c0 4.2-8.8 10.2-8.8 10.2S3.2 13 3.2 8.8A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.5Z"/>',
  'message-circle': '<path d="M20.5 11.5a8.3 8.3 0 0 1-8.5 8.1 9.5 9.5 0 0 1-4-.9L3 20l1.4-4.1a7.8 7.8 0 0 1-1.1-4.4A8.3 8.3 0 0 1 12 3.4a8.3 8.3 0 0 1 8.5 8.1Z"/><path d="M8 11.5h.1M12 11.5h.1M16 11.5h.1"/>',
  bookmark: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/>',
  'arrow-up-right': '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  send: '<path d="m21 3-7.2 18-3.1-7.7L3 10.2z"/><path d="M10.7 13.3 21 3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  shield: '<path d="M12 3 20 6v5.4c0 4.8-3.2 8.1-8 9.6-4.8-1.5-8-4.8-8-9.6V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  sprout: '<path d="M12 21V11"/><path d="M12 13c-6 0-8-3.4-8-8 5.8 0 8 2.5 8 8Z"/><path d="M12 10c0-4.7 2.5-7 8-7 0 4.7-2.3 7-8 7Z"/><path d="M7 21h10"/>',
  'pen-line': '<path d="m13 6 5 5"/><path d="m4 20 4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16z"/><path d="M4 20h16"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m15 18-6-6 6-6"/><path d="M9 12h12"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  eye: '<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 4.5v17M8 6h8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};
function icon(name, cls = '') {
  const doodle = HAND_ICONS.has(name);
  return `<svg class="icon ${cls} ${doodle ? 'hand-icon' : ''}" data-doodle="${doodle}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${doodle ? '1.65' : '1.8'}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.leaf}</svg>`;
}
const escapeHTML = (value='') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = (name='Aitdin') => name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
const avatarPalette = [['#e7eee7','#365d4d'],['#eee7d9','#765d35'],['#e3e9ec','#496371'],['#eee2df','#81584d'],['#e9e6ef','#60566f']];
function avatar(person, size='') {
  const name=person?.displayName || person?.name || 'Aitdin';
  const key=String(person?.handle||name).split('').reduce((a,c)=>a+c.charCodeAt(0),0)%avatarPalette.length;
  const [bg,fg]=avatarPalette[key];
  return `<span class="avatar ${size}" style="--avatar-bg:${bg};--avatar-ink:${fg}" aria-label="${escapeHTML(name)}">${escapeHTML(initials(name))}</span>`;
}
const state = {
  user:null, data:null, demoEnabled:true, route:'#/home', authMode:'login', settingsTab:'appearance',
  exploreCategory:'Все', exploreQuery:'', communityQuery:'', chatId:null, chatPerson:null,
  chatPoll:null, chatMessages:[], chatLoading:false, searchTimer:null, eventSource:null,
  preferences:loadPreferences(), publicProfile:null, communityView:null, profileTab:'posts', offline:false
};
function loadPreferences(){
  try { return JSON.parse(localStorage.getItem('aitdin-preferences')||'{}'); } catch { return {}; }
}
function savePreferences(){ localStorage.setItem('aitdin-preferences',JSON.stringify(state.preferences)); }
function connectEvents(){
  if(!state.user || !('EventSource' in window)) return;
  state.eventSource?.close();
  const source=new EventSource('/api/events'); state.eventSource=source;
  source.addEventListener('message',event=>{
    let message; try{message=JSON.parse(event.data);}catch{return;}
    if(state.route.startsWith('#/chat/') && (message.senderId===state.chatId || message.recipientId===state.chatId)) loadChat().catch(()=>{});
    else if(state.route==='#/messages'){refreshData().then(render).catch(()=>{});}
  });
  source.addEventListener('notification',event=>{
    let note;try{note=JSON.parse(event.data);}catch{return;}
    if(state.data){state.data.notifications=[note,...(state.data.notifications||[])].slice(0,15);state.data.unreadNotifications=(state.data.unreadNotifications||0)+1;}
    const count=document.querySelector('[data-unread-count]');if(count){count.textContent=String(state.data.unreadNotifications);count.hidden=!state.data.unreadNotifications;}
    if(state.preferences.messages!==false || note.type!=='message') toast(note.body);
  });
  source.addEventListener('error',()=>{ /* EventSource retries automatically. */ });
}
function setTheme(theme){ document.documentElement.dataset.theme=theme||'white'; }
function formatTime(dateString){
  if(!dateString) return '';
  const date=new Date(dateString), diff=Math.max(0,Date.now()-date.getTime());
  if(diff<60_000)return 'только что';
  if(diff<3_600_000)return `${Math.floor(diff/60_000)} мин. назад`;
  if(diff<86_400_000)return `${Math.floor(diff/3_600_000)} ч. назад`;
  return date.toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
}
function clockTime(dateString){ return new Date(dateString).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); }
function toast(message,error=false){
  const stack=document.querySelector('.toast-stack') || createToastStack();
  const node=document.createElement('div'); node.className='toast'+(error?' error':''); node.textContent=message; stack.append(node);
  setTimeout(()=>node.remove(),3600);
}
function createToastStack(){ const n=document.createElement('div'); n.className='toast-stack'; document.body.append(n); return n; }
async function api(path, options={}){
  const response=await fetch(path,{credentials:'same-origin',...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});
  const data=await response.json().catch(()=>({error:'Сервер вернул некорректный ответ.'}));
  if(!response.ok) throw new Error(data.error||`Ошибка ${response.status}`);
  return data;
}
async function refreshData(){ state.data=await api('/api/bootstrap'); state.user=state.data.user; if(state.user){setTheme(state.user.theme);state.preferences=state.data.settings||state.preferences;} }
function currentRoute(){ return location.hash || '#/home'; }
function stopChatPoll(){ if(state.chatPoll){clearInterval(state.chatPoll);state.chatPoll=null;} }
function navLink(route,label,ico,active){
  return `<a class="nav-link ${active?'active':''}" href="${route}" data-route="${route}">${icon(ico)}<span>${label}</span></a>`;
}
function appShell(pageName,content,route){
  const nav=[['#/home','Главная','home'],['#/explore','Обзор','compass'],['#/communities','Сообщества','users'],['#/messages','Сообщения','message-circle'],['#/profile','Профиль','user'],['#/settings/appearance','Настройки','settings']];
  const mobile=[['#/home','Домой','home'],['#/explore','Обзор','compass'],['#/communities','Круги','users'],['#/messages','Чаты','message-circle'],['#/profile','Я','user'],['#/settings/appearance','Настройки','settings']];
  const user=state.user;
  return `<div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#/home" data-route="#/home"><span class="brand-mark">a</span><span><span class="brand-name">AITDIN</span><span class="brand-note">пространство рядом</span></span></a>
      <p class="nav-label">Пространство</p>
      <nav class="main-nav">${nav.map(n=>navLink(n[0],n[1],n[2],route===n[0] || (n[0]==='#/settings/appearance'&&route.startsWith('#/settings')))).join('')}</nav>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-note"><div class="note-title">Небольшая заметка</div><p>Здесь можно делиться мыслями, находить близкие по интересам сообщества и вести спокойные разговоры.</p></div>
      <div class="sidebar-user">${avatar(user)}<div class="user-copy"><strong>${escapeHTML(user.displayName)}</strong><small>@${escapeHTML(user.handle)}</small></div><button class="user-menu" type="button" data-route="#/settings/account" aria-label="Настройки профиля">${icon('more')}</button></div>
    </aside>
    <section class="workspace">
      <header class="topbar"><div class="topbar-title"><small>Ваше пространство</small><strong>${escapeHTML(pageName)}</strong></div>
        <form class="topbar-search" id="global-search">${icon('search')}<input name="q" type="search" placeholder="Найти темы и людей" autocomplete="off" aria-label="Поиск Aitdin"><span class="small-muted">↵</span></form>
        <button class="notification-trigger" type="button" data-action="show-notifications" aria-label="Уведомления">${icon('bell')}<span class="notification-count" data-unread-count ${state.data.unreadNotifications?'':'hidden'}>${state.data.unreadNotifications||''}</span></button><button class="topbar-profile" type="button" data-route="#/profile">${avatar(user,'small')}<span>${escapeHTML(user.displayName.split(' ')[0])}</span></button>
      </header>
      <main class="main-content">${content}</main>
    </section>
    <nav class="mobile-nav" aria-label="Основная навигация">${mobile.map(n=>`<a href="${n[0]}" data-route="${n[0]}" class="${route===n[0]?'active':''}">${icon(n[2])}<span>${n[1]}</span></a>`).join('')}</nav>
  </div>`;
}
function pageHeading(kicker,title,subtitle,button=''){
  return `<div class="page-heading"><div><p class="kicker">${escapeHTML(kicker)}</p><h1>${escapeHTML(title)}</h1>${subtitle?`<p class="page-subtitle">${escapeHTML(subtitle)}</p>`:''}</div>${button}</div>`;
}
function welcomeDoodle(){
  return `<svg class="welcome-illustration hand-icon" data-doodle="true" viewBox="0 0 100 85" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M45 75c4-18 12-33 29-53"/><path d="M67 25c-3-12 4-18 17-19-1 13-6 20-17 19Z"/><path d="M59 39c-13-13-23-11-29-1 10 9 20 11 29 1Z"/><path d="M53 54c-14-6-24-1-25 11 12 4 21 0 25-11Z"/><path d="M20 18c7-3 11-2 15 2"/><path d="M14 32c5-1 9 0 12 3"/><path d="M84 46c4 0 7 2 9 5"/><path d="M83 58c4 1 6 3 8 6"/></svg>`;
}
function renderPost(post){
  const landscape=post.id==='post_1'?'photo-forest':post.id==='post_3'?'photo-paper':post.id==='post_4'?'photo-botanical':'';
  return `<article class="surface-card post-card" data-post-card="${escapeHTML(post.id)}">
    <div class="post-head">${avatar({displayName:post.displayName,handle:post.handle},'small')}<div class="post-author"><strong><button class="text-button" type="button" data-profile="${escapeHTML(post.authorId)}">${escapeHTML(post.displayName)}</button></strong><small>@${escapeHTML(post.handle)} · ${formatTime(post.createdAt)}</small></div><button class="post-menu" type="button" data-action="${post.authorId===state.user.id?'delete-post':'report-post'}" data-id="${escapeHTML(post.id)}" title="${post.authorId===state.user.id?'Удалить запись':'Пожаловаться'}">${icon('more')}</button></div>
    <p class="post-body">${escapeHTML(post.body)}</p>
    ${landscape?`<div class="post-landscape ${landscape}" aria-label="Небольшая иллюстрация к записи"></div>`:''}
    <div class="post-actions"><button class="post-action ${post.liked?'active':''}" type="button" data-action="like" data-id="${escapeHTML(post.id)}">${icon('heart')}<span>${post.likes||0}</span></button><button class="post-action" type="button" data-action="comments" data-id="${escapeHTML(post.id)}">${icon('message-circle')}<span>${post.comments||0}</span></button><button class="post-action ${post.bookmarked?'active':''}" type="button" data-action="bookmark" data-id="${escapeHTML(post.id)}" aria-label="${post.bookmarked?'Убрать из сохранённого':'Сохранить'}">${icon('bookmark')}<span>${post.bookmarked?'Сохранено':'Сохранить'}</span></button><button class="post-action" type="button" data-action="report-post" data-id="${escapeHTML(post.id)}">${icon('shield')}<span>Сообщить</span></button></div>
    <div class="comment-area" id="comments-${escapeHTML(post.id)}"><div class="comments-list"><span class="small-muted">Загружаем обсуждение…</span></div><form class="comment-form" data-post="${escapeHTML(post.id)}"><input name="body" maxlength="500" placeholder="Написать комментарий…" aria-label="Комментарий"><button class="button subtle" type="submit">Ответить</button></form></div>
  </article>`;
}
function renderHome(){
  const data=state.data;
  const posts=data.posts||[];
  const communities=(data.communities||[]).slice(0,3);
  const people=(data.people||[]).filter(p=>p.id!==state.user.id).slice(0,3);
  const composer=`<form class="surface-card composer-card" id="composer-form"><div class="composer-top">${avatar(state.user)}<textarea name="body" maxlength="1200" placeholder="Чем хочется поделиться сегодня?" aria-label="Текст публикации" required></textarea></div><div class="composer-bottom"><span class="composer-hint">Пиши в своём темпе. До 1200 символов.</span><button class="button" type="submit">Опубликовать ${icon('arrow-up-right')}</button></div></form>`;
  const feed=posts.length?posts.map(renderPost).join(''):`<div class="empty-state">${icon('pen-line')}<strong>Лента пока пустая</strong><p>Добавь первую заметку — она появится здесь.</p></div>`;
  return pageHeading('Добро пожаловать','Главная','Место для заметок, открытий и небольших разговоров.')+`<div class="home-grid"><section>
    <div class="welcome-panel"><div><p class="kicker">Aitdin · заметки и люди</p><h2>Привет, ${escapeHTML(state.user.displayName.split(' ')[0])}. Хорошо, что ты здесь.</h2><p>Делись тем, что интересно, и находи людей со схожим взглядом.</p></div>${welcomeDoodle()}</div>
    ${composer}<div class="feed-label"><h2>Свежие записи</h2><span class="small-muted">Последние публикации</span></div>${feed}</section>
    <aside class="side-column"><section class="surface-card side-card"><div class="side-card-heading"><h3>Сообщества рядом</h3><a class="text-link" href="#/communities" data-route="#/communities">Все</a></div>${communities.map((c,i)=>`<div class="side-row"><span class="side-number">0${i+1}</span><div class="side-row-copy"><strong>${escapeHTML(c.name)}</strong><small>${Number(c.members)||0} участников</small></div></div>`).join('')||'<p class="small-muted">Пока нет сообществ.</p>'}</section>
    <section class="surface-card side-card"><div class="side-card-heading"><h3>Люди Aitdin</h3><a class="text-link" href="#/explore" data-route="#/explore">Обзор</a></div>${people.map(p=>`<div class="side-row">${avatar(p,'small')}<div class="side-row-copy"><strong>${escapeHTML(p.displayName)}</strong><small>@${escapeHTML(p.handle)}</small></div><button class="icon-button" data-chat="${escapeHTML(p.id)}" aria-label="Написать">${icon('message-circle')}</button></div>`).join('')||'<p class="small-muted">Новые люди скоро появятся.</p>'}</section>
    <div class="side-note">Aitdin задуман как спокойное пространство. Не публикуй личные данные и сообщай о контенте, который нарушает правила общения.</div></aside></div>`;
}
const EXPLORE_TOPICS=[
  {key:'Природа',title:'Внимание к природе',desc:'Наблюдения, маршруты и небольшие открытия на свежем воздухе.',members:'2,4 тыс.',art:'art-nature',index:'01',community:'com_nature'},
  {key:'Дизайн',title:'Практика дизайна',desc:'Интерфейсы, графика, композиция и осмысленные решения.',members:'1,8 тыс.',art:'art-design',index:'02',community:'com_design'},
  {key:'Технологии',title:'Технологии понятно',desc:'Инструменты и идеи без лишнего шума и сложных слов.',members:'3,1 тыс.',art:'art-tech',index:'03',community:'com_tech'},
  {key:'Книги',title:'Книжный стол',desc:'Чтение, заметки и разговоры о том, что осталось после книги.',members:'980',art:'art-books',index:'04',community:'com_books'},
  {key:'Фотография',title:'Медленная фотография',desc:'Свет, цвет, кадр и истории, которые хочется сохранить.',members:'1,2 тыс.',art:'art-photo',index:'05',community:'com_photo'},
  {key:'Обучение',title:'Открытые конспекты',desc:'Совместное обучение, вопросы и полезные материалы.',members:'760',art:'art-learning',index:'06',community:'com_learning'}
];
function renderExplore(){
  const q=state.exploreQuery.toLowerCase();
  const topics=EXPLORE_TOPICS.filter(t=>(state.exploreCategory==='Все'||t.key===state.exploreCategory)&&(!q||`${t.title} ${t.desc} ${t.key}`.toLowerCase().includes(q)));
  return pageHeading('Открывай новое','Обзор','Исследуй темы, находи людей и присоединяйся к сообществам.')+`
    <div class="search-bar">${icon('search')}<input id="explore-search" type="search" value="${escapeHTML(state.exploreQuery)}" placeholder="Попробуй: фотография, книги, дизайн…" aria-label="Поиск по темам"></div>
    <div class="filter-row">${['Все','Природа','Дизайн','Технологии','Книги','Фотография','Обучение'].map(c=>`<button class="filter-chip ${state.exploreCategory===c?'active':''}" data-category="${c}" type="button">${c}</button>`).join('')}</div>
    <div class="explore-grid">${topics.map(t=>{const com=state.data.communities.find(c=>c.id===t.community);return `<article class="surface-card explore-card"><div class="explore-art ${t.art}"><span class="art-index">${t.index}</span></div><div class="explore-copy"><p class="kicker">${t.key}</p><h3>${t.title}</h3><p>${t.desc}</p><div class="explore-meta"><span>${com?Number(com.members).toLocaleString('ru-RU')+' участников':t.members+' интересуются'}</span><a class="text-link" href="#/communities" data-route="#/communities">Открыть круг ↗</a></div></div></article>`;}).join('')||'<div class="empty-state" style="grid-column:1/-1">'+icon('search')+'<strong>Ничего не найдено</strong><p>Попробуй другое слово или выбери категорию «Все».</p></div>'}</div>
    <div class="result-list" id="people-results"></div>`;
}
function renderCommunities(){
  const q=state.communityQuery.toLowerCase();
  const items=(state.data.communities||[]).filter(c=>!q||`${c.name} ${c.description} ${c.category}`.toLowerCase().includes(q));
  const symbols=['leaf','pen-line','compass','message-circle','users','sprout'];
  return pageHeading('Общие интересы','Сообщества','Небольшие круги по интересам. Присоединяйся к существующему или создай свой.')+
    `<div class="search-bar">${icon('search')}<input id="community-search" type="search" value="${escapeHTML(state.communityQuery)}" placeholder="Поиск сообществ" aria-label="Поиск сообществ"></div>
    <div class="community-grid" style="margin-top:17px">${items.map((c,i)=>`<article class="surface-card community-card" data-community-open="${escapeHTML(c.id)}" tabindex="0" role="button"><div class="community-symbol">${icon(symbols[i%symbols.length])}</div><div class="community-info"><p class="kicker">${escapeHTML(c.category)}</p><h3>${escapeHTML(c.name)}</h3><p>${escapeHTML(c.description)}</p><div class="community-foot"><span class="community-count">${Number(c.members).toLocaleString('ru-RU')} участников</span><button class="button ${c.joined?'secondary':''}" type="button" data-action="join-community" data-id="${escapeHTML(c.id)}">${c.joined?'Вы участвуете':'Присоединиться'}</button></div></div></article>`).join('')||'<div class="empty-state" style="grid-column:1/-1">'+icon('users')+'<strong>Сообщества не найдены</strong><p>Проверь запрос или создай новый круг общения ниже.</p></div>'}</div>
    <form class="surface-card create-community" id="community-form"><div class="field"><label for="community-name">Название сообщества</label><input class="input" id="community-name" name="name" maxlength="44" placeholder="Например, Городские прогулки" required></div><div class="field"><label for="community-category">Категория</label><select class="select" id="community-category" name="category"><option>Общее</option><option>Природа</option><option>Дизайн</option><option>Технологии</option><option>Книги</option><option>Обучение</option></select></div><div class="field"><label for="community-description">О чём это сообщество</label><input class="input" id="community-description" name="description" maxlength="180" placeholder="Коротко расскажи, кому будет интересно…" required></div><button class="button" type="submit">${icon('plus')} Создать сообщество</button></form>`;
}
function renderMessages(){
  const conversations=state.data.conversations||[];
  return pageHeading('Личные разговоры','Сообщения','Твои переписки. Открой человека, чтобы перейти в отдельный экран чата.')+`<section class="message-page">${conversations.length?`<div class="message-list">${conversations.map(p=>`<button class="message-row" type="button" data-chat="${escapeHTML(p.id)}">${avatar(p)}<span class="message-info"><span class="message-meta"><strong>${escapeHTML(p.displayName)}</strong><small>${p.lastAt?formatTime(p.lastAt):''}</small>${Number(p.unread)>0?'<i class="unread-dot"></i>':''}</span><span class="message-preview">${state.preferences.messagePreview===false?'Содержание скрыто':escapeHTML(p.lastMessage||'Начни разговор')}</span></span>${icon('arrow-up-right')}</button>`).join('')}</div>`:`<div class="empty-state">${icon('message-circle')}<strong>Пока нет переписок</strong><p>Открой «Обзор», найди интересного человека и начни разговор.</p><a class="text-link" href="#/explore" data-route="#/explore">Перейти в обзор ↗</a></div>`}</section>`;
}
function renderProfile(){
  const user=state.user, posts=(state.data.posts||[]).filter(p=>p.authorId===user.id);
  const saved=state.data.savedPosts||[], stats=state.data.stats||{};
  const items=state.profileTab==='saved'?saved:posts;
  const empty=state.profileTab==='saved'
    ? `<div class="empty-state">${icon('bookmark')}<strong>Пока ничего не сохранено</strong><p>Сохраняй интересные записи, чтобы вернуться к ним позже.</p></div>`
    : `<div class="empty-state">${icon('pen-line')}<strong>Здесь пока тихо</strong><p>Твои публикации будут отображаться на этой странице.</p></div>`;
  return pageHeading('Твоя страница','Профиль','Информация о тебе и публикации, которыми ты поделился.')+
    `<div class="profile-layout"><section class="surface-card profile-card"><div class="profile-cover"></div><div class="profile-body"><div class="profile-avatar-wrap">${avatar(user,'large')}</div><h2>${escapeHTML(user.displayName)}</h2><div class="profile-handle">@${escapeHTML(user.handle)}</div><p class="profile-bio">${escapeHTML(user.bio||'Пока здесь нет описания.')}</p><div class="profile-stats"><div class="profile-stat"><strong>${stats.posts||0}</strong><small>Записи</small></div><div class="profile-stat"><strong>${stats.followers||0}</strong><small>Подписчики</small></div><div class="profile-stat"><strong>${stats.following||0}</strong><small>Подписки</small></div></div><button class="button secondary" style="width:100%;margin-top:17px" data-route="#/settings/account" type="button">${icon('pen-line')} Изменить профиль</button></div></section>
    <section class="surface-card profile-main"><div class="profile-toolbar"><div class="profile-tabs"><button type="button" data-profile-tab="posts" class="${state.profileTab==='posts'?'active':''}">Мои записи</button><button type="button" data-profile-tab="saved" class="${state.profileTab==='saved'?'active':''}">Сохранённое</button></div><span class="small-muted">${items.length} записей</span></div>${items.length?items.map(p=>`<article class="profile-post"><p class="kicker">${formatTime(p.createdAt)} · @${escapeHTML(p.handle)}</p><p>${escapeHTML(p.body)}</p></article>`).join(''):empty}</section></div>`;
}
function renderPublicProfile(){
  const item=state.publicProfile;if(!item)return '<div class="empty-state">Загружаем профиль…</div>';
  const p=item.person,stats=item.stats||{};
  return pageHeading('Участник Aitdin','Профиль',`Страница @${escapeHTML(p.handle)}`)+`<div class="profile-layout"><section class="surface-card profile-card"><div class="profile-cover"></div><div class="profile-body"><div class="profile-avatar-wrap">${avatar(p,'large')}</div><h2>${escapeHTML(p.displayName)}</h2><div class="profile-handle">@${escapeHTML(p.handle)}</div><p class="profile-bio">${escapeHTML(p.bio||'Пользователь пока не добавил описание.')}</p><div class="profile-stats"><div class="profile-stat"><strong>${stats.posts||0}</strong><small>Записи</small></div><div class="profile-stat"><strong>${stats.followers||0}</strong><small>Подписчики</small></div><div class="profile-stat"><strong>${stats.following||0}</strong><small>Подписки</small></div></div><div class="profile-buttons">${item.own?'<button class="button secondary" data-route="#/settings/account" type="button">Изменить профиль</button>':`<button class="button ${item.following?'secondary':''}" data-action="follow-user" data-id="${escapeHTML(p.id)}" type="button">${item.following?'Вы подписаны':'Подписаться'}</button><button class="button secondary" data-chat="${escapeHTML(p.id)}" type="button">Написать</button>`}</div></div></section><section class="surface-card profile-main"><div class="profile-toolbar"><h2>Публикации</h2><span class="small-muted">${item.posts.length} записей</span></div>${item.posts.length?item.posts.map(x=>`<article class="profile-post"><p class="kicker">${formatTime(x.createdAt)}</p><p>${escapeHTML(x.body)}</p></article>`).join(''):'<div class="empty-state">Публикаций пока нет.</div>'}</section></div>`;
}
function renderCommunityDetail(){
  const item=state.communityView;if(!item)return '<div class="empty-state">Загружаем сообщество…</div>';
  const c=item.community,posts=item.posts||[];
  return pageHeading('Сообщества','Сообщество',c.name,`<button class="button ${c.joined?'secondary':''}" data-action="join-community" data-id="${escapeHTML(c.id)}" type="button">${c.joined?'Покинуть сообщество':'Присоединиться'}</button>`)+`<section class="surface-card community-detail"><p class="kicker">${escapeHTML(c.category)} · ${Number(c.members).toLocaleString('ru-RU')} участников</p><h2>${escapeHTML(c.name)}</h2><p>${escapeHTML(c.description)}</p></section>${c.joined?`<form class="surface-card composer-card community-composer" id="composer-form" data-community="${escapeHTML(c.id)}"><div class="composer-top">${avatar(state.user)}<textarea name="body" maxlength="1200" placeholder="Поделиться с участниками сообщества…" required></textarea></div><div class="composer-bottom"><span class="composer-hint">Публикация появится в этом сообществе.</span><button class="button" type="submit">Опубликовать</button></div></form>`:''}<section class="community-feed">${posts.length?posts.map(renderPost).join(''):'<div class="empty-state">Здесь пока нет публикаций.</div>'}</section>`;
}
const SETTING_ITEMS=[['account','Аккаунт','user'],['appearance','Внешний вид','pen-line'],['notifications','Уведомления','bell'],['privacy','Приватность','shield'],['security','Безопасность','lock'],['about','О Aitdin','leaf']];
function renderSettings(tab='appearance'){
  state.settingsTab=SETTING_ITEMS.some(x=>x[0]===tab)?tab:'appearance';
  let panel='';
  if(tab==='appearance'){
    panel=`<h2>Внешний вид</h2><p>Выбери одну из трёх основных тем. Изменение применяется ко всему интерфейсу Aitdin.</p><div class="theme-grid">${[['white','WHITE','Светлая и спокойная'],['black','BLACK','Тёмная и сдержанная'],['gold','GOLD','Золотистая с чёрным']].map(([key,name,desc])=>`<button class="theme-option" type="button" data-theme-choice="${key}" aria-pressed="${state.user.theme===key}"><span class="theme-preview ${key}"><i class="preview-rail"></i><span class="preview-content"><i></i><i></i><i></i></span></span><span class="theme-name">${name}</span><span class="theme-description">${desc}</span><span class="theme-selected">${state.user.theme===key?'✓ Выбрана':'Нажми, чтобы выбрать'}</span></button>`).join('')}</div><p class="field-help" style="margin-top:17px">Здесь находятся все варианты оформления. Других переключателей темы в приложении нет.</p>`;
  } else if(tab==='account'){
    panel=`<h2>Аккаунт и профиль</h2><p>Обнови имя и короткое описание, которые видят другие участники Aitdin.</p><form class="settings-form" id="profile-form"><div class="field"><label for="display-name">Отображаемое имя</label><input class="input" id="display-name" name="displayName" maxlength="40" value="${escapeHTML(state.user.displayName)}" required></div><div class="field"><label>Уникальный ник</label><input class="input" value="@${escapeHTML(state.user.handle)}" disabled><span class="field-help">Ник используется в адресе профиля и пока не редактируется.</span></div><div class="field"><label for="bio">О себе</label><textarea class="textarea" id="bio" name="bio" maxlength="180" placeholder="Несколько слов о том, что тебе интересно…">${escapeHTML(state.user.bio||'')}</textarea><span class="field-help">До 180 символов.</span></div><button class="button" type="submit">Сохранить профиль</button></form><div class="account-actions"><button class="button secondary" type="button" data-action="export-account">Скачать мои данные</button><button class="button secondary" type="button" data-action="logout">Выйти из аккаунта</button></div><div class="danger-zone"><h3>Удаление аккаунта</h3><p>Удалит профиль, публикации, комментарии, подписки и сообщения. Действие нельзя отменить.</p><button class="button danger" type="button" data-action="delete-account">Удалить аккаунт</button></div>`;
  } else if(tab==='notifications'){
    panel=`<h2>Уведомления</h2><p>Настрой уведомления. Параметры хранятся в аккаунте и синхронизируются между устройствами.</p>${[['replies','Реакции и ответы','Когда кто-то отмечает или комментирует твою публикацию.'],['messages','Новые сообщения','Напоминание о новых личных сообщениях.'],['communities','Обновления сообществ','Новости из кругов, к которым ты присоединился.']].map(([k,t,d])=>`<div class="preference-row"><div><strong>${t}</strong><small>${d}</small></div><button class="toggle" type="button" data-toggle-pref="${k}" aria-pressed="${state.preferences[k]!==false}"></button></div>`).join('')}`;
  } else if(tab==='privacy'){
    panel=`<h2>Приватность</h2><p>Несколько простых правил помогут бережнее относиться к своим данным и разговорам.</p>${[['profileHints','Показывать подсказки приватности','Напоминать не публиковать адреса, контакты и другие личные данные.'],['messagePreview','Показывать превью сообщений','Отображать текст последнего сообщения в списке переписок.']].map(([k,t,d])=>`<div class="preference-row"><div><strong>${t}</strong><small>${d}</small></div><button class="toggle" type="button" data-toggle-pref="${k}" aria-pressed="${state.preferences[k]!==false}"></button></div>`).join('')}<div class="side-note" style="margin-top:17px">Никогда не отправляй пароль, коды подтверждения, точный адрес или платёжные данные в личных сообщениях.</div>`;
  } else if(tab==='security'){
    panel=`<h2>Безопасность</h2><p>Измени пароль аккаунта. Пароль хранится на сервере в виде криптографического хеша.</p><form class="settings-form" id="password-form"><div class="field"><label for="current-password">Текущий пароль</label><input class="input" id="current-password" name="currentPassword" type="password" autocomplete="current-password" required></div><div class="field"><label for="new-password">Новый пароль</label><input class="input" id="new-password" name="newPassword" type="password" minlength="10" maxlength="128" autocomplete="new-password" required><span class="field-help">Не менее 10 символов. Не используй пароль с других сайтов.</span></div><button class="button" type="submit">Обновить пароль</button></form>`;
  } else {
    panel=`<h2>Aitdin</h2><p>Самостоятельное пространство для публикаций, тематических сообществ и личных разговоров.</p><div class="preference-row"><div><strong>Версия проекта</strong><small>1.1.0 · самостоятельный релиз</small></div><span class="small-muted">2027</span></div><div class="preference-row"><div><strong>Визуальная система</strong><small>WHITE · BLACK · GOLD</small></div><span class="small-muted">3 темы</span></div><div class="preference-row"><div><strong>Иконки</strong><small>11 из 30 семейств иконок имеют авторский ручной линейный характер.</small></div><span class="small-muted">≈36,7%</span></div><div class="side-note" style="margin-top:17px">Это самостоятельный проект Aitdin. Интерфейс не использует готовую копию макета другой социальной платформы.</div>`;
  }
  return pageHeading('Твоё пространство','Настройки','Управляй профилем, внешним видом и параметрами безопасности.')+
    `<div class="settings-layout"><nav class="surface-card settings-menu"><p class="nav-label">Параметры</p>${SETTING_ITEMS.map(([key,label,ico])=>`<button class="settings-tab ${tab===key?'active':''}" type="button" data-settings-tab="${key}">${icon(ico)}<span>${label}</span></button>`).join('')}</nav><section class="surface-card settings-panel">${panel}</section></div>`;
}
function renderAuth(){
  const isLogin=state.authMode==='login';
  return `<main class="auth-screen"><aside class="auth-aside"><a class="brand" href="#"><span class="brand-mark">a</span><span><span class="brand-name">AITDIN</span><span class="brand-note">пространство рядом</span></span></a><div class="auth-copy"><p class="kicker">Место для своего</p><h1>Общение без лишнего шума.</h1><p>Делись заметками, находи сообщества по интересам и разговаривай один на один — в спокойном, понятном пространстве.</p></div><div class="auth-aside-foot">Aitdin · собственная визуальная система · 2027</div></aside><section class="auth-main"><div class="auth-card"><h2>${isLogin?'С возвращением':'Создать аккаунт'}</h2><p>${isLogin?'Войди в Aitdin, чтобы продолжить общение.':'Придумай ник и пароль — адрес электронной почты не требуется.'}</p><div class="auth-switch"><button class="${isLogin?'active':''}" type="button" data-auth-mode="login">Войти</button><button class="${!isLogin?'active':''}" type="button" data-auth-mode="register">Регистрация</button></div><form class="auth-form" id="auth-form">${!isLogin?`<div class="field"><label for="auth-display">Как тебя показывать</label><input class="input" id="auth-display" name="displayName" maxlength="40" placeholder="Например, Ая Нур" required></div>`:''}<div class="field"><label for="auth-handle">Ник</label><input class="input" id="auth-handle" name="handle" maxlength="24" pattern="[A-Za-z0-9_.]{3,24}" placeholder="например, aya.notes" autocomplete="username" required><span class="field-help">3–24 символа: латинские буквы, цифры, точка или _.</span></div><div class="field"><label for="auth-password">Пароль</label><input class="input" id="auth-password" name="password" type="password" minlength="10" maxlength="128" autocomplete="${isLogin?'current-password':'new-password'}" placeholder="Не менее 10 символов" required></div><button class="button" type="submit" style="width:100%;margin-top:4px">${isLogin?'Войти в Aitdin':'Создать аккаунт'} ${icon('arrow-up-right')}</button></form><div class="auth-divider">или попробуй</div>${state.demoEnabled?'<button class="button secondary auth-demo" type="button" data-action="demo-login">Открыть демонстрационный аккаунт</button>':''}<p class="auth-legal">Демо-режим содержит тестовые публикации и собеседников. Не используй настоящий пароль от других сервисов. Не публикуй личные или финансовые данные.</p></div></section></main>`;
}
function renderChatShell(){
  return `<main class="chat-page"><header class="chat-header"><button type="button" class="chat-back" data-route="#/messages">${icon('back')}<span>Сообщения</span></button><div class="chat-person">${avatar(state.chatPerson||{displayName:'…'},'small')}<div><strong>${escapeHTML(state.chatPerson?.displayName||'Загрузка…')}</strong><small>@${escapeHTML(state.chatPerson?.handle||'')} · личный разговор</small></div></div><div class="chat-header-tools"><button class="icon-button" type="button" data-action="report-chat" title="Пожаловаться">${icon('shield')}</button><button class="icon-button" type="button" data-action="block-chat" title="Заблокировать">${icon('lock')}</button></div></header><section class="chat-content"><div class="chat-date">Личная переписка</div><div class="chat-thread" id="chat-thread"><div class="chat-empty">Загружаем сообщения…</div></div><form class="chat-compose" id="chat-form"><textarea name="body" rows="1" maxlength="2000" placeholder="Написать сообщение…" aria-label="Текст сообщения" required></textarea><button class="send-button" type="submit" aria-label="Отправить">${icon('send')}</button></form>${state.preferences.profileHints!==false?'<p class="chat-footnote">Не отправляй пароли, коды, адрес или платёжные данные.</p>':''}</section></main>`;
}
function renderChatMessages(){
  const thread=document.getElementById('chat-thread'); if(!thread)return;
  const nearBottom=thread.scrollHeight-thread.scrollTop-thread.clientHeight<100;
  if(!state.chatMessages.length){thread.innerHTML='<div class="chat-empty">Это начало вашего разговора.<br>Напиши первое сообщение.</div>';return;}
  thread.innerHTML=state.chatMessages.map(m=>`<div class="chat-bubble ${m.senderId===state.user.id?'mine':''}">${escapeHTML(m.body)}<time>${clockTime(m.createdAt)}</time></div>`).join('');
  if(nearBottom)thread.scrollTop=thread.scrollHeight;
}
async function loadChat(){
  if(!state.chatId)return;
  const d=await api(`/api/messages/${encodeURIComponent(state.chatId)}`);
  state.chatPerson=d.person; state.chatMessages=d.messages;
  const p=document.querySelector('.chat-person');
  if(p) p.innerHTML=`${avatar(d.person,'small')}<div><strong>${escapeHTML(d.person.displayName)}</strong><small>@${escapeHTML(d.person.handle)} · личный разговор</small></div>`;
  renderChatMessages();
}
async function render(){
  stopChatPoll(); state.route=currentRoute();
  if(!state.user){ app.innerHTML=renderAuth(); return; }
  const parts=state.route.replace(/^#\//,'').split('/');
  if(parts[0]==='chat'&&parts[1]){
    state.chatId=parts[1]; state.chatPerson=null; state.chatMessages=[];
    app.innerHTML=renderChatShell();
    try { await loadChat(); }
    catch(e){toast(e.message,true); if(e.message.includes('недоступен')){location.hash='#/messages';return;} }
    return;
  }
  state.chatId=null;
  const route=parts[0]||'home';
  if(route==='profile'&&parts[1]){try{await loadPublicProfile(parts[1]);}catch(err){toast(err.message,true);location.hash='#/explore';return;}}
  if(route==='community'&&parts[1]){try{state.communityView=await api(`/api/communities/${encodeURIComponent(parts[1])}`);}catch(err){toast(err.message,true);location.hash='#/communities';return;}}
  let pageName='Главная',content='';
  if(route==='home'){pageName='Главная';content=renderHome();}
  else if(route==='explore'){pageName='Обзор';content=renderExplore();}
  else if(route==='communities'){pageName='Сообщества';content=renderCommunities();}
  else if(route==='messages'){pageName='Сообщения';content=renderMessages();}
  else if(route==='profile'){pageName='Профиль';content=parts[1]?renderPublicProfile():renderProfile();}
  else if(route==='community'&&parts[1]){pageName='Сообщество';content=renderCommunityDetail();}
  else if(route==='settings'){pageName='Настройки';content=renderSettings(parts[1]||'appearance');}
  else {location.hash='#/home';return;}
  app.innerHTML=appShell(pageName,content,state.route);
}
async function loadComments(postId){
  const area=document.getElementById(`comments-${postId}`); if(!area)return;
  const d=await api(`/api/posts/${encodeURIComponent(postId)}/comments`);
  const list=area.querySelector('.comments-list');
  list.innerHTML=d.comments.length?d.comments.map(c=>`<div class="comment-item"><span class="avatar small">${escapeHTML(initials(c.displayName))}</span><div><strong>${escapeHTML(c.displayName)} <span class="muted">· ${formatTime(c.createdAt)}</span></strong><p>${escapeHTML(c.body)}</p></div></div>`).join(''):'<span class="small-muted">Пока нет комментариев. Можно начать обсуждение.</span>';
}
function modal(title,description,buttons){
  const wrap=document.createElement('div'); wrap.className='modal-backdrop'; wrap.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>${title}</h2><p>${description}</p><div class="modal-actions">${buttons}</div></div>`;
  wrap.addEventListener('click',e=>{if(e.target===wrap)wrap.remove();}); document.body.append(wrap); return wrap;
}
function openReport(targetType,targetId){
  const m=modal('Сообщить о нарушении','Выбери причину. Жалоба сохраняется для последующей проверки администратором проекта.',`<button class="button secondary" data-modal-close type="button">Отмена</button><button class="button danger" data-report-confirm type="button">Отправить жалобу</button>`);
  const input=document.createElement('input'); input.className='input'; input.maxLength=300; input.placeholder='Причина жалобы'; input.style.marginTop='10px'; m.querySelector('p').after(input);
  m.querySelector('[data-report-confirm]').addEventListener('click',async()=>{try{await api('/api/reports',{method:'POST',body:JSON.stringify({targetType,targetId,reason:input.value.trim()||'Требует проверки'})});m.remove();toast('Жалоба отправлена.');}catch(e){toast(e.message,true);}});
  m.querySelector('[data-modal-close]').addEventListener('click',()=>m.remove());
}
async function showNotifications(){
  const notes=state.data?.notifications||[];
  const body=notes.length?notes.map(n=>`<div class="notification-item"><span class="notification-avatar">${escapeHTML((n.actorDisplayName||'A').slice(0,1).toUpperCase())}</span><div><strong>${escapeHTML(n.actorDisplayName||'Участник Aitdin')}</strong><p>${escapeHTML(n.body)}</p><small>${formatTime(n.createdAt)}</small></div>${n.readAt?'':'<i class="unread-dot"></i>'}</div>`).join(''):'<div class="empty-state">Пока нет уведомлений.</div>';
  const m=modal('Уведомления','',`<button class="button secondary" data-modal-close type="button">Закрыть</button>`);
  m.querySelector('p').outerHTML=`<div class="notification-list">${body}</div>`;
  try{await api('/api/notifications/read',{method:'POST',body:'{}'});await refreshData();const count=document.querySelector('[data-unread-count]');if(count){count.hidden=true;count.textContent='';}}catch(err){toast(err.message,true);}
  m.querySelector('[data-modal-close]').addEventListener('click',()=>m.remove());
}
async function deleteAccountFlow(){
  const m=modal('Удалить аккаунт?','Это окончательно удалит данные аккаунта. Сначала скачай архив, если хочешь сохранить свою информацию.',`<button class="button secondary" data-modal-close type="button">Отмена</button><button class="button danger" data-delete-account-confirm type="button">Удалить аккаунт</button>`);
  const input=document.createElement('input');input.className='input';input.type='password';input.autocomplete='current-password';input.placeholder='Подтверди текущим паролем';input.style.marginTop='12px';input.maxLength=128;m.querySelector('p').after(input);
  m.querySelector('[data-delete-account-confirm]').addEventListener('click',async()=>{try{await api('/api/me',{method:'DELETE',body:JSON.stringify({password:input.value})});m.remove();state.eventSource?.close();state.user=null;state.data=null;state.publicProfile=null;setTheme('white');location.hash='#/home';await render();toast('Аккаунт удалён.');}catch(err){toast(err.message,true);}});
  m.querySelector('[data-modal-close]').addEventListener('click',()=>m.remove());
}
async function loadPublicProfile(id){state.publicProfile=await api(`/api/users/${encodeURIComponent(id)}`);}
async function handleClick(e){
  const routeEl=e.target.closest('[data-route]');
  if(routeEl){e.preventDefault();const route=routeEl.dataset.route;if(route&&location.hash!==route)location.hash=route;else if(route)render();return;}
  const chatEl=e.target.closest('[data-chat]'); if(chatEl){location.hash=`#/chat/${encodeURIComponent(chatEl.dataset.chat)}`;return;}
  const profileEl=e.target.closest('[data-profile]');if(profileEl){location.hash=`#/profile/${encodeURIComponent(profileEl.dataset.profile)}`;return;}
  const communityEl=e.target.closest('[data-community-open]');if(communityEl && !e.target.closest('[data-action="join-community"]')){const cid=communityEl.dataset.communityOpen;if(cid){location.hash=`#/community/${encodeURIComponent(cid)}`;return;}}
  const profileTab=e.target.closest('[data-profile-tab]');if(profileTab){state.profileTab=profileTab.dataset.profileTab;await render();return;}
  const mode=e.target.closest('[data-auth-mode]'); if(mode){state.authMode=mode.dataset.authMode;render();return;}
  const tab=e.target.closest('[data-settings-tab]'); if(tab){location.hash=`#/settings/${tab.dataset.settingsTab}`;return;}
  const cat=e.target.closest('[data-category]'); if(cat){state.exploreCategory=cat.dataset.category;render();return;}
  const prefToggle=e.target.closest('[data-toggle-pref]');
  if(prefToggle){const key=prefToggle.dataset.togglePref;state.preferences[key]=state.preferences[key]===false;prefToggle.setAttribute('aria-pressed',String(state.preferences[key]));try{const result=await api('/api/me/preferences',{method:'PATCH',body:JSON.stringify({[key]:state.preferences[key]})});state.preferences=result.settings;}catch(err){state.preferences[key]=!state.preferences[key];prefToggle.setAttribute('aria-pressed',String(state.preferences[key]));toast(err.message,true);}return;}
  const action=e.target.closest('[data-action]');
  if(action){
    const a=action.dataset.action,id=action.dataset.id;
    try {
      if(a==='show-notifications'){await showNotifications();return;}
      if(a==='export-account'){const response=await fetch('/api/me/export',{credentials:'same-origin'});if(!response.ok)throw new Error('Не удалось экспортировать данные.');const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='aitdin-account-export.json';link.click();URL.revokeObjectURL(url);toast('Экспорт подготовлен.');return;}
      if(a==='delete-account'){await deleteAccountFlow();return;}
      if(a==='follow-user'){const result=await api(`/api/users/${encodeURIComponent(id)}/follow`,{method:'POST',body:'{}'});if(state.publicProfile){state.publicProfile.following=result.following;state.publicProfile.stats.followers=result.followers;}await refreshData();await render();toast(result.following?'Подписка оформлена.':'Подписка отменена.');return;}
      if(a==='bookmark'){const result=await api(`/api/posts/${encodeURIComponent(id)}/bookmark`,{method:'POST',body:'{}'});await refreshData();await render();toast(result.bookmarked?'Запись сохранена.':'Запись удалена из сохранённого.');return;}
      if(a==='logout'){state.eventSource?.close();await api('/api/auth/logout',{method:'POST',body:'{}'});state.user=null;state.data=null;setTheme('white');location.hash='#/home';await render();return;}
      if(a==='demo-login'){ 
        const d=await api('/api/auth/login',{method:'POST',body:JSON.stringify({handle:'aya.notes',password:'AitdinDemo2027!'})});
        state.user=d.user;await refreshData();connectEvents();location.hash='#/home';await render();
      }
      if(a==='like'){
        await api(`/api/posts/${encodeURIComponent(id)}/like`,{method:'POST',body:'{}'});await refreshData();await render();
      }
      if(a==='comments'){
        const area=document.getElementById(`comments-${id}`); area.classList.toggle('open'); if(area.classList.contains('open'))await loadComments(id);
      }
      if(a==='join-community'){
        await api(`/api/communities/${encodeURIComponent(id)}/join`,{method:'POST',body:'{}'});await refreshData();if(state.route.startsWith('#/community/'))state.communityView=await api(`/api/communities/${encodeURIComponent(id)}`);await render();
      }
      if(a==='report-post')openReport('post',id);
      if(a==='delete-post'){const m=modal('Удалить запись?','Эта публикация и её комментарии будут удалены без возможности восстановления.',`<button class="button secondary" data-modal-close type="button">Отмена</button><button class="button danger" data-delete-confirm type="button">Удалить</button>`);m.querySelector('[data-modal-close]').addEventListener('click',()=>m.remove());m.querySelector('[data-delete-confirm]').addEventListener('click',async()=>{try{await api(`/api/posts/${encodeURIComponent(id)}`,{method:'DELETE'});m.remove();await refreshData();await render();toast('Запись удалена.');}catch(err){toast(err.message,true);}});}
      if(a==='report-chat')openReport('user',state.chatId);
      if(a==='block-chat'){
        const m=modal('Заблокировать пользователя?','После блокировки переписка станет недоступна с обеих сторон в этом аккаунте.',`<button class="button secondary" data-modal-close type="button">Отмена</button><button class="button danger" data-block-confirm type="button">Заблокировать</button>`);
        m.querySelector('[data-modal-close]').addEventListener('click',()=>m.remove());
        m.querySelector('[data-block-confirm]').addEventListener('click',async()=>{try{await api(`/api/users/${encodeURIComponent(state.chatId)}/block`,{method:'POST',body:'{}'});m.remove();toast('Пользователь заблокирован.');location.hash='#/messages';await refreshData();await render();}catch(err){toast(err.message,true);}});
      }
      if(a==='toggle-pref'){
        const key=action.dataset.togglePref;state.preferences[key]=state.preferences[key]===false;action.setAttribute('aria-pressed',String(state.preferences[key]));await api('/api/me/preferences',{method:'PATCH',body:JSON.stringify({[key]:state.preferences[key]})});
      }
    } catch(err){toast(err.message,true);}
    return;
  }
  const theme=e.target.closest('[data-theme-choice]');
  if(theme){
    // The theme picker is deliberately available only inside Settings → Appearance.
    if(!state.route.startsWith('#/settings') || state.settingsTab!=='appearance')return;
    try{const choice=theme.dataset.themeChoice;await api('/api/settings/theme',{method:'PATCH',body:JSON.stringify({theme:choice})});state.user.theme=choice;setTheme(choice);await render();toast(`Тема ${choice.toUpperCase()} применена.`);}catch(err){toast(err.message,true);}return;
  }
  if(e.target.closest('[data-modal-close]'))e.target.closest('.modal-backdrop')?.remove();
}
async function handleSubmit(e){
  const form=e.target;
  if(!(form instanceof HTMLFormElement))return;
  e.preventDefault();const fd=new FormData(form);
  try{
    if(form.id==='auth-form'){
      const body=Object.fromEntries(fd.entries());
      const endpoint=state.authMode==='login'?'/api/auth/login':'/api/auth/register';
      const d=await api(endpoint,{method:'POST',body:JSON.stringify(body)});state.user=d.user;await refreshData();connectEvents();location.hash='#/home';await render();toast(state.authMode==='login'?'Ты вошёл в Aitdin.':'Аккаунт создан. Добро пожаловать!');
    }
    if(form.id==='composer-form'){
      const d=await api('/api/posts',{method:'POST',body:JSON.stringify({body:fd.get('body'),communityId:form.dataset.community||null})});await refreshData();if(form.dataset.community)state.communityView=await api(`/api/communities/${encodeURIComponent(form.dataset.community)}`);await render();toast('Запись опубликована.');
    }
    if(form.classList.contains('comment-form')){
      const postId=form.dataset.post;await api(`/api/posts/${encodeURIComponent(postId)}/comments`,{method:'POST',body:JSON.stringify({body:fd.get('body')})});await refreshData();await render();const area=document.getElementById(`comments-${postId}`);if(area){area.classList.add('open');await loadComments(postId);}toast('Комментарий добавлен.');
    }
    if(form.id==='community-form'){
      await api('/api/communities',{method:'POST',body:JSON.stringify(Object.fromEntries(fd.entries()))});state.communityQuery='';await refreshData();await render();toast('Сообщество создано.');
    }
    if(form.id==='profile-form'){
      const d=await api('/api/me',{method:'PATCH',body:JSON.stringify(Object.fromEntries(fd.entries()))});state.user=d.user;await refreshData();await render();toast('Профиль сохранён.');
    }
    if(form.id==='password-form'){
      await api('/api/me/password',{method:'POST',body:JSON.stringify(Object.fromEntries(fd.entries()))});form.reset();toast('Пароль обновлён.');
    }
    if(form.id==='chat-form'){
      const body=String(fd.get('body')||'').trim();if(!body)return;
      await api(`/api/messages/${encodeURIComponent(state.chatId)}`,{method:'POST',body:JSON.stringify({body})});form.reset();await loadChat();
    }
    if(form.id==='global-search'){
      state.exploreQuery=String(fd.get('q')||'').trim();state.exploreCategory='Все';location.hash='#/explore';await render();
    }
  }catch(err){toast(err.message,true);}
}
function handleInput(e){
  if(e.target.id==='explore-search'){
    state.exploreQuery=e.target.value;
    const q=state.exploreQuery.toLowerCase();
    const cards=[...document.querySelectorAll('.explore-card')];
    cards.forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(q);});
    if(state.searchTimer)clearTimeout(state.searchTimer);
    if(q.length<2){const el=document.getElementById('people-results');if(el)el.innerHTML='';}
    if(q.length>=2){state.searchTimer=setTimeout(async()=>{try{const d=await api(`/api/search?q=${encodeURIComponent(state.exploreQuery)}`);const el=document.getElementById('people-results');if(el)el.innerHTML=d.users.length?`<p class="kicker">Люди</p>${d.users.map(p=>`<div class="person-result">${avatar(p)}<div class="person-copy"><button class="text-button" type="button" data-profile="${escapeHTML(p.id)}"><strong>${escapeHTML(p.displayName)}</strong></button><small>@${escapeHTML(p.handle)}</small></div><button class="button secondary" type="button" data-chat="${escapeHTML(p.id)}">Написать</button></div>`).join('')}`:'';}catch{}},260);}
  }
  if(e.target.id==='community-search'){
    state.communityQuery=e.target.value;const q=state.communityQuery.toLowerCase();document.querySelectorAll('.community-card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q));
  }
}
async function bootstrap(){
  try{
    const d=await api('/api/session');state.user=d.user;state.demoEnabled=d.demoEnabled!==false;
    if(state.user){await refreshData();setTheme(state.user.theme);connectEvents();}
    state.offline=false;
  }catch(e){console.error(e);state.offline=true;}
  if(!location.hash)location.hash='#/home';
  if(state.offline){app.innerHTML='<main class=\"offline-screen\"><span class=\"brand-mark\">a</span><h1>Aitdin временно офлайн</h1><p>Интерфейс загружен, но сервер сейчас недоступен. Проверь соединение и повтори попытку.</p><button class=\"button\" id=\"retry-online\" type=\"button\">Повторить подключение</button></main>';document.getElementById('retry-online')?.addEventListener('click',()=>location.reload());return;}
  await render();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(err=>console.warn('PWA service worker:',err));
}
app.addEventListener('click',e=>handleClick(e));
app.addEventListener('submit',e=>handleSubmit(e));
app.addEventListener('input',e=>handleInput(e));
window.addEventListener('hashchange',()=>render());
window.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelector('.modal-backdrop')?.remove();}if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-community-open]')){e.preventDefault();location.hash=`#/community/${encodeURIComponent(e.target.dataset.communityOpen)}`;}});
window.addEventListener('offline',()=>toast('Соединение потеряно. Действия временно недоступны.',true));
window.addEventListener('online',()=>{toast('Соединение восстановлено.');if(state.offline)location.reload();});
bootstrap();
