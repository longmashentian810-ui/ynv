import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInAnonymously,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendPasswordResetEmail,updateProfile,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const config={apiKey:'AIzaSyD7yUoiaQBtGcPqM6g4O_G4IL57s3Paujk',authDomain:'vinay-ac95d.firebaseapp.com',databaseURL:'https://vinay-ac95d-default-rtdb.firebaseio.com/',projectId:'vinay-ac95d',storageBucket:'vinay-ac95d.firebasestorage.app',messagingSenderId:'417363884808',appId:'1:417363884808:web:e38cd0bf5f27c003938abd',measurementId:'G-1RDYZS9GP5'};
export const accountAuth=getAuth(getApps()[0]||initializeApp(config));
export function mountAccount({onReady,onSignedOut=()=>{},canLogout=()=>true}){
 const root=document.getElementById('accountPanel');
 root.innerHTML=`<style>#accountPanel{margin:12px 0;padding:16px;border:1px solid #ffffff30;border-radius:14px;background:#ffffff0c}#accountPanel label{display:block;margin:8px 0}#accountPanel input{display:block;width:100%;max-width:100%;box-sizing:border-box;margin:4px 0;padding:12px;border-radius:8px;border:1px solid #888}#accountPanel button{margin:5px 4px 4px 0;padding:10px 14px;border-radius:8px;cursor:pointer}#accountPanel [hidden]{display:none!important}#accountMessage{white-space:pre-wrap;font-size:14px}</style><div id="accountGuest"><h2>共通アカウント</h2><p>ヤニブ・ドボン共通のログインです。</p><form id="accountForm"><label>メールアドレス<input id="accountEmail" type="email" autocomplete="email" required></label><label>パスワード<input id="accountPassword" type="password" autocomplete="current-password" required minlength="6"></label><label id="accountNameLabel" hidden>プレイヤー名<input id="accountName" maxlength="16" autocomplete="nickname"></label><button id="accountSubmit" type="submit">ログイン</button><button id="accountToggle" type="button">新規登録</button><button id="accountReset" type="button">パスワードを忘れた</button></form><div id="guestPlayArea"><hr><button id="guestPlay" type="button">ゲストとして遊ぶ</button><p>登録せずに対戦できます。通算成績は登録ユーザー向けです。</p></div></div><div id="accountProfile" hidden><strong id="accountDisplay"></strong> <button id="accountLogout" type="button">ログアウト</button></div><p id="accountMessage" role="status" aria-live="polite"></p>`;
 const el=id=>document.getElementById(id);
 let mode='login',busy=false,notifiedUid=null,initialized=false;
 const say=t=>el('accountMessage').textContent=t;
 function setMode(m){mode=m;el('accountNameLabel').hidden=m!=='register'&&m!=='profile';el('accountName').required=m==='register'||m==='profile';el('accountEmail').parentElement.hidden=m==='profile';el('accountEmail').required=m!=='profile';el('accountPassword').parentElement.hidden=m==='profile';el('accountPassword').required=m!=='profile';el('accountPassword').autocomplete=m==='register'?'new-password':'current-password';el('accountSubmit').textContent=m==='register'?'アカウント作成':m==='profile'?'名前を登録':'ログイン';el('accountToggle').hidden=m==='profile';el('accountReset').hidden=m==='profile';el('guestPlayArea').hidden=m==='profile';el('accountToggle').textContent=m==='register'?'ログインに戻る':'新規登録';}
 function setBusy(v){busy=v;root.querySelectorAll('button').forEach(b=>b.disabled=v);}
 function apply(user){
  if(busy)return;
  if(!user){el('accountGuest').hidden=false;el('accountProfile').hidden=true;setMode('login');if(initialized&&notifiedUid)onSignedOut();notifiedUid=null;initialized=true;return;}
  if(!user.isAnonymous&&!user.displayName?.trim()){el('accountGuest').hidden=false;el('accountProfile').hidden=true;setMode('profile');return;}
  el('accountGuest').hidden=true;el('accountProfile').hidden=false;el('accountDisplay').textContent=user.isAnonymous?'ゲストで参加中':user.displayName+' さん';el('accountLogout').textContent=user.isAnonymous?'ログイン・登録に戻る':'ログアウト';el('accountPassword').value='';say('');
  if(notifiedUid!==user.uid){if(notifiedUid)onSignedOut();notifiedUid=user.uid;onReady(user);}initialized=true;
 }
 const errorMessage=e=>({'auth/user-disabled':'このアカウントは参加停止中です。管理者へお問い合わせください。','auth/invalid-credential':'メールアドレスまたはパスワードが違います。','auth/email-already-in-use':'既に登録されています。ログインしてください。','auth/weak-password':'パスワードを6文字以上にしてください。','auth/operation-not-allowed':'Firebaseでメール/パスワード認証を有効にしてください。','auth/too-many-requests':'しばらく待って再試行してください。','auth/network-request-failed':'通信エラーです。接続を確認してください。'}[e.code]||'認証処理に失敗しました。再試行してください。');
 el('accountToggle').onclick=()=>{setMode(mode==='login'?'register':'login');say('');};
 el('accountForm').onsubmit=async e=>{e.preventDefault();if(busy)return;setBusy(true);say('処理中…');try{
   const email=el('accountEmail').value.trim(), password=el('accountPassword').value, name=el('accountName').value.trim();
   if((mode==='register'||mode==='profile')&&(!name||name.length>16))throw new Error('name');
   if(mode==='register'){const cred=await createUserWithEmailAndPassword(accountAuth,email,password);await updateProfile(cred.user,{displayName:name});}
   else if(mode==='profile'){await updateProfile(accountAuth.currentUser,{displayName:name});}
   else await signInWithEmailAndPassword(accountAuth,email,password);
   setBusy(false);apply(accountAuth.currentUser);
  }catch(err){setBusy(false);apply(accountAuth.currentUser);say(err.message==='name'?'プレイヤー名を入力してください。':errorMessage(err));}};
 el('guestPlay').onclick=async()=>{if(busy)return;setBusy(true);say('接続中…');try{if(!accountAuth.currentUser?.isAnonymous)await signInAnonymously(accountAuth);setBusy(false);apply(accountAuth.currentUser);}catch(e){setBusy(false);say('ゲスト接続に失敗しました。Firebase の匿名認証と通信環境を確認してください。');}};
 el('accountReset').onclick=async()=>{const email=el('accountEmail').value.trim();if(!email||!el('accountEmail').checkValidity()){say('メールアドレスを入力してください。');return;}setBusy(true);try{await sendPasswordResetEmail(accountAuth,email);say('登録されている場合は再設定メールが届きます。');}catch(e){say(errorMessage(e));}finally{setBusy(false);}};
 el('accountLogout').onclick=async()=>{if(!canLogout()){say('ルームから退出してからログアウトしてください。');return;}if(accountAuth.currentUser?.isAnonymous&&!confirm('ゲストの接続情報は引き継がれません。ログイン・登録画面に戻りますか？'))return;setBusy(true);try{await signOut(accountAuth);setBusy(false);apply(null);}catch(e){setBusy(false);say(errorMessage(e));}};
 setBusy(true);say('認証状態を確認中…');let first=true;onAuthStateChanged(accountAuth,user=>{if(first){first=false;setBusy(false);}if(!busy){say('');apply(user);}},()=>{first=false;setBusy(false);say('認証状態を取得できませんでした。再読み込みしてください。');});
}
