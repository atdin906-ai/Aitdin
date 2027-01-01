'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let child, base, cookie, tempDir;
async function freePort(){
  return await new Promise((resolve,reject)=>{
    const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});
  });
}
async function waitForServer(){
  for(let i=0;i<70;i++){
    try { const r=await fetch(base+'/api/session');if(r.ok)return; } catch {}
    await new Promise(r=>setTimeout(r,150));
  }
  throw new Error('Aitdin test server did not start.');
}
async function call(route, options={}){
  const headers={...(options.body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...(options.headers||{})};
  const response=await fetch(base+route,{...options,headers});
  const setCookie=response.headers.get('set-cookie');
  if(setCookie){cookie=setCookie.split(';')[0];}
  const body=await response.json().catch(()=>({}));
  return {status:response.status,body};
}

test('Aitdin end-to-end smoke test', async t=>{
  tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'aitdin-test-'));
  const port=await freePort();base=`http://127.0.0.1:${port}`;
  child=spawn(process.execPath,[path.join(__dirname,'..','server.js')],{
    env:{...process.env,PORT:String(port),HOST:'127.0.0.1',AITDIN_DATA_DIR:tempDir,NODE_ENV:'test'},
    stdio:'ignore'
  });
  try { await waitForServer(); } catch(e){ child.kill(); throw e; }

  await t.test('serves the app and exposes the demo switch',async()=>{
    const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/Aitdin/);
    const session=await call('/api/session');assert.equal(session.status,200);assert.equal(session.body.demoEnabled,true);
    const manifest=await fetch(base+'/manifest.webmanifest');assert.equal(manifest.status,200);assert.equal((await manifest.json()).display,'standalone');
    const sw=await fetch(base+'/sw.js');assert.equal(sw.status,200);assert.match(await sw.text(),/Never cache API responses/);
    const css=await fetch(base+'/styles.css');assert.equal(css.status,200);assert.ok(css.headers.get('etag'));
    const cached=await fetch(base+'/styles.css',{headers:{'If-None-Match':css.headers.get('etag')}});assert.equal(cached.status,304);
  });
  await t.test('authenticates a demo account and loads seeded data',async()=>{
    const login=await call('/api/auth/login',{method:'POST',body:JSON.stringify({handle:'aya.notes',password:'AitdinDemo2027!'})});
    assert.equal(login.status,200);assert.equal(login.body.user.handle,'aya.notes');assert.ok(cookie);
    const data=await call('/api/bootstrap');assert.equal(data.body.posts.length,4);assert.equal(data.body.communities.length,6);assert.equal(data.body.conversations.length,2);
  });
  await t.test('creates content, reactions, comments and communities',async()=>{
    let r=await call('/api/posts',{method:'POST',body:JSON.stringify({body:'Automated smoke-test publication.'})});assert.equal(r.status,201);const postId=r.body.post.id;
    r=await call(`/api/posts/${postId}/like`,{method:'POST',body:'{}'});assert.equal(r.status,200);assert.equal(r.body.liked,true);
    r=await call(`/api/posts/${postId}/comments`,{method:'POST',body:JSON.stringify({body:'Smoke-test comment.'})});assert.equal(r.status,201);
    r=await call(`/api/posts/${postId}`,{method:'DELETE'});assert.equal(r.status,200);
    r=await call(`/api/posts/${postId}/comments`);assert.equal(r.status,200);assert.equal(r.body.comments.length,0);
    r=await call('/api/communities',{method:'POST',body:JSON.stringify({name:'Testing circle',description:'A small circle for automated checks.',category:'Общее'})});assert.equal(r.status,201);assert.equal(r.body.community.name,'Testing circle');
    r=await call(`/api/communities/com_tech/join`,{method:'POST',body:'{}'});assert.equal(r.status,200);assert.equal(typeof r.body.joined,'boolean');
  });
  await t.test('persists the profile, theme, messages and reports',async()=>{
    let r=await call('/api/me',{method:'PATCH',body:JSON.stringify({displayName:'Ая Smoke',bio:'Проверка работы профиля.'})});assert.equal(r.status,200);assert.equal(r.body.user.displayName,'Ая Smoke');
    r=await call('/api/settings/theme',{method:'PATCH',body:JSON.stringify({theme:'gold'})});assert.equal(r.status,200);assert.equal(r.body.theme,'gold');
    r=await call('/api/messages/usr_mira',{method:'POST',body:JSON.stringify({body:'Проверочное сообщение.'})});assert.equal(r.status,201);
    r=await call('/api/messages/usr_mira');assert.equal(r.status,200);assert.ok(r.body.messages.some(m=>m.body==='Проверочное сообщение.'));
    r=await call('/api/reports',{method:'POST',body:JSON.stringify({targetType:'post',targetId:'post_1',reason:'Тестовая жалоба'})});assert.equal(r.status,201);
  });
  await t.test('supports follows, bookmarks, persistent settings and community pages',async()=>{
    let r=await call('/api/users/usr_mira/follow',{method:'POST',body:'{}'});assert.equal(r.status,200);assert.equal(r.body.following,true);
    r=await call('/api/posts/post_1/bookmark',{method:'POST',body:'{}'});assert.equal(r.status,200);assert.equal(r.body.bookmarked,true);
    r=await call('/api/me/preferences',{method:'PATCH',body:JSON.stringify({messages:false,messagePreview:false})});assert.equal(r.status,200);assert.equal(r.body.settings.messages,false);assert.equal(r.body.settings.messagePreview,false);
    r=await call('/api/bootstrap');assert.ok(r.body.savedPosts.some(post=>post.id==='post_1'));assert.equal(r.body.settings.messages,false);assert.equal(r.body.stats.following,1);
    r=await call('/api/communities/com_nature');assert.equal(r.status,200);assert.equal(r.body.community.name,'Nature Journal');assert.ok(Array.isArray(r.body.posts));
    r=await call('/api/notifications/read',{method:'POST',body:'{}'});assert.equal(r.status,200);
    r=await call('/api/posts',{method:'POST',body:JSON.stringify({body:'Community notification check.',communityId:'com_nature'})});assert.equal(r.status,201);
    const miraLogin=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:'mira.green',password:'AitdinDemo2027!'})});assert.equal(miraLogin.status,200);
    const miraCookie=miraLogin.headers.get('set-cookie').split(';')[0];
    const miraData=await fetch(base+'/api/bootstrap',{headers:{Cookie:miraCookie}});assert.equal(miraData.status,200);
    const miraBootstrap=await miraData.json();assert.ok(miraBootstrap.notifications.some(n=>n.type==='community_post'));
  });
  await t.test('exports account data and supports live event streams',async()=>{
    const exportResponse=await fetch(base+'/api/me/export',{headers:cookie?{Cookie:cookie}:{}});assert.equal(exportResponse.status,200);const exported=await exportResponse.json();assert.equal(exported.profile.handle,'aya.notes');assert.ok(Array.isArray(exported.messages));
    const miraLogin=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:'mira.green',password:'AitdinDemo2027!'})});assert.equal(miraLogin.status,200);
    const miraCookie=miraLogin.headers.get('set-cookie').split(';')[0];
    const controller=new AbortController();
    const stream=await fetch(base+'/api/events',{headers:{Cookie:miraCookie},signal:controller.signal});assert.equal(stream.status,200);assert.match(stream.headers.get('content-type')||'',/text\/event-stream/);
    const reader=stream.body.getReader();const first=await reader.read();assert.match(new TextDecoder().decode(first.value),/event: ready/);
    const outgoing=await fetch(base+'/api/messages/usr_mira',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({body:'SSE delivery check.'})});assert.equal(outgoing.status,201);
    const next=await Promise.race([reader.read(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('SSE event delivery timeout')),1500))]);
    assert.match(new TextDecoder().decode(next.value),/event: (notification|message)/);
    controller.abort();
  });
  await t.test('allows account deletion only after password verification',async()=>{
    let r=await call('/api/me',{method:'DELETE',body:JSON.stringify({password:'incorrect-password'})});assert.equal(r.status,400);
  });
  await t.test('changes a password and logs out',async()=>{
    let r=await call('/api/me/password',{method:'POST',body:JSON.stringify({currentPassword:'AitdinDemo2027!',newPassword:'AitdinChanged2027!'})});assert.equal(r.status,200);
    r=await call('/api/auth/logout',{method:'POST',body:'{}'});assert.equal(r.status,200);cookie='';
    r=await call('/api/auth/login',{method:'POST',body:JSON.stringify({handle:'aya.notes',password:'AitdinChanged2027!'})});assert.equal(r.status,200);
  });
  await t.test('registers and permanently deletes a test account',async()=>{
    let r=await call('/api/auth/register',{method:'POST',body:JSON.stringify({handle:'smoke.delete',displayName:'Smoke Delete',password:'AitdinTest2027!'})});assert.equal(r.status,201);assert.equal(r.body.user.handle,'smoke.delete');
    r=await call('/api/me',{method:'DELETE',body:JSON.stringify({password:'AitdinTest2027!'})});assert.equal(r.status,200);
    r=await call('/api/session');assert.equal(r.status,200);assert.equal(r.body.user,null);
  });
});

test.after(()=>{
  if(child&&!child.killed)child.kill();
  if(tempDir)fs.rmSync(tempDir,{recursive:true,force:true});
});
