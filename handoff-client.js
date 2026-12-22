import {accountAuth} from './account.js';
import {signInWithCustomToken} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const base={dobon:'https://dobon-online-2sw1.onrender.com',yanibu:'https://longmashentian810-ui.github.io/ynv'};
const landing={dobon:base.dobon+'/',stats:base.dobon+'/stats.html',yanibu:base.yanibu+'/'};
const targetSite={dobon:'dobon',stats:'dobon',yanibu:'yanibu'};
const site=location.origin===new URL(base.yanibu).origin?'yanibu':location.origin===base.dobon?'dobon':null;
const url=new URL(location.href),mode=url.searchParams.get('mode'),target=url.searchParams.get('target'),from=url.searchParams.get('from');
const storeKey='card-login-handoff-v1',valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const text=s=>document.getElementById('status').textContent=s;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const rand=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const challenge=async s=>b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
function link(which,params){const u=new URL(base[which]+'/handoff.html');for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u;}
function go(u){location.replace(String(u));}
function showError(e){
 text(e?.message||'ログイン引き継ぎに失敗しました。');
 const next=document.getElementById('continue');
 if(Object.hasOwn(landing,target)){next.href=landing[target];next.hidden=false;
  const source=targetSite[target]==='yanibu'?'dobon':'yanibu';
  const retry=document.getElementById('retry');retry.href=link(targetSite[target],{mode:'start',from:source,target}).toString();retry.hidden=false;
 }
}
async function api(op,b,token=null){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),75000);
 try{const res=await fetch(base.dobon+'/api/handoff/'+op,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(b),cache:'no-store',credentials:'omit',signal:controller.signal,referrerPolicy:'no-referrer'});
  const data=await res.json();if(!res.ok)throw Error(data.error||'ログイン引き継ぎに失敗しました。');return data;
 }catch(e){if(e.name==='AbortError')throw Error('接続に時間がかかっています。再試行してください。');throw e;}finally{clearTimeout(timer);}
}
async function run(){
 if(!site||!Object.hasOwn(landing,target))throw Error('移動先が不正です。');
 const dest=targetSite[target];
 if(mode==='start'){
  if(dest!==site||!Object.hasOwn(base,from)||from===site)throw Error('移動元が不正です。');
  const verifier=rand(),state=rand();
  sessionStorage.setItem(storeKey,JSON.stringify({target,verifier,state,created:Date.now()}));
  go(link(from,{mode:'issue',target,state,challenge:await challenge(verifier)}));return;
 }
 if(mode==='issue'){
  const state=url.searchParams.get('state'),proof=url.searchParams.get('challenge');
  if(dest===site||!valid(state)||!valid(proof))throw Error('引き継ぎ情報が不正です。');
  await accountAuth.authStateReady();const user=accountAuth.currentUser;
  if(!user||user.isAnonymous){go(landing[target]);return;}
  text('ログインを引き継いでいます…');
  const {code}=await api('issue',{target,challenge:proof},await user.getIdToken());
  if(!valid(code))throw Error('引き継ぎ情報を取得できませんでした。');
  const next=link(dest,{mode:'finish',target});next.hash=new URLSearchParams({code,state}).toString();go(next);return;
 }
 if(mode==='finish'){
  if(dest!==site)throw Error('移動先が不正です。');
  const fragment=new URLSearchParams(url.hash.slice(1)),code=fragment.get('code'),state=fragment.get('state');
  history.replaceState(null,'',url.pathname+url.search);
  let saved;try{saved=JSON.parse(sessionStorage.getItem(storeKey));}finally{sessionStorage.removeItem(storeKey);}
  if(!saved||saved.target!==target||saved.state!==state||!valid(code)||!valid(saved.verifier)||Date.now()-saved.created>300000)throw Error('引き継ぎが無効です。もう一度お試しください。');
  await accountAuth.authStateReady();
  const {token,uid}=await api('exchange',{target,code,verifier:saved.verifier});
  const old=accountAuth.currentUser;if(old&&!old.isAnonymous&&old.uid!==uid&&!confirm('移動元のアカウントに切り替えますか？')){go(landing[target]);return;}
  if(!old||old.uid!==uid||old.isAnonymous)await signInWithCustomToken(accountAuth,token);
  go(landing[target]);return;
 }
 throw Error('引き継ぎ方法が不正です。');
}
run().catch(showError);
