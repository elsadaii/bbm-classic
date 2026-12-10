import React,{useEffect,useMemo,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {Capacitor,registerPlugin} from '@capacitor/core';
import {App as NativeApp} from '@capacitor/app';
import appInfo from '../package.json';
import {LocalNotifications} from '@capacitor/local-notifications';
import {PushNotifications} from '@capacitor/push-notifications';
import {Users,Clock3,UserPlus,Search,Check,X,Plus,LogOut,RefreshCw,MessageCircle,ArrowLeft,Send,Menu,MoreVertical,UserCircle,Settings,MessageSquarePlus,Bell,Vibrate,Volume2,Camera,Pin,Trash2} from 'lucide-react';
import './style.css';
const APP_VERSION=appInfo.version;
const AppUpdater=registerPlugin('AppUpdater');
const PingVibration=registerPlugin('PingVibration');
const PING_CHANNEL_ID='bbm_ping_v5';
async function vibratePingNative(){if(Capacitor.isNativePlatform()){try{await PingVibration.vibrate();}catch(e){console.warn('BBM native Ping vibration:',e);}}}
const supabase=createClient('https://gttpibyjxjnapbypiztn.supabase.co','sb_publishable__tTK1UBaGO8Lz1AL9X9v2g_XgDyPnvD');
const initials=n=>String(n||'BB').trim().slice(0,2).toUpperCase();
const parseStatus=v=>{const m=String(v||'').match(/^\[\[BBMIMG:(.*?)\]\]\n?([\s\S]*)$/);return m?{image:m[1],text:m[2]}:{image:'',text:String(v||'')};};
const cleanPin=v=>v.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,8);
const err=e=>e?.message||String(e||'Terjadi kesalahan');
class UpdatesErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={error:null};}
 static getDerivedStateFromError(error){return {error};}
 componentDidCatch(error,info){console.error('BBM Updates render error:',error,info);}
 render(){
  if(this.state.error)return <section className="updates-screen updates-error"><div className="updates-section-title"><h2>Status</h2></div><div className="empty"><b>Halaman pembaruan mengalami kesalahan</b><p>{String(this.state.error?.message||this.state.error)}</p><button type="button" className="primary" onClick={()=>this.setState({error:null})}>Coba lagi</button></div></section>;
  return this.props.children;
 }
}
function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[loading,setLoading]=useState(true);
 const [mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
 const [editDisplayName,setEditDisplayName]=useState(''),[editStatusText,setEditStatusText]=useState(''),[editStatusImage,setEditStatusImage]=useState(''),[savingProfile,setSavingProfile]=useState(false),[avatarUploading,setAvatarUploading]=useState(false);
 const [cropPreview,setCropPreview]=useState(''),[cropSource,setCropSource]=useState(null),[cropZoom,setCropZoom]=useState(1),[cropOffset,setCropOffset]=useState({x:0,y:0}),[cropDims,setCropDims]=useState(null);const cropImageRef=useRef(null),cropDragRef=useRef(null);
 const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState('chats'),[pin,setPin]=useState('');
 useEffect(()=>{if(!msg)return;const timer=setTimeout(()=>setMsg(''),4000);return()=>clearTimeout(timer)},[msg]);
 const [menuOpen,setMenuOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[chatSearch,setChatSearch]=useState('');
 const [theme,setTheme]=useState(()=>localStorage.getItem('bbm-theme')||'light');
 const [chatPrefs,setChatPrefs]=useState(()=>{try{return JSON.parse(localStorage.getItem('bbm-chat-prefs')||'{}')}catch{return {}}});
 const [chatActionTarget,setChatActionTarget]=useState(null);
 const longPressTimer=useRef(null),longPressTriggered=useRef(false),chatPrefsRef=useRef(chatPrefs);
 useEffect(()=>{localStorage.setItem('bbm-chat-prefs',JSON.stringify(chatPrefs));chatPrefsRef.current=chatPrefs},[chatPrefs]);
 useEffect(()=>{localStorage.setItem('bbm-theme',theme)},[theme]);
 const [checkingUpdate,setCheckingUpdate]=useState(false),[updateStatus,setUpdateStatus]=useState('');
 const [statusComposerOpen,setStatusComposerOpen]=useState(false);
 const updateStatusTimer=useRef(null);
 function showUpdateStatus(text){setUpdateStatus(text);if(updateStatusTimer.current)clearTimeout(updateStatusTimer.current);if(text)updateStatusTimer.current=setTimeout(()=>{showUpdateStatus('');updateStatusTimer.current=null;},5000);}
 useEffect(()=>()=>{if(updateStatusTimer.current)clearTimeout(updateStatusTimer.current)},[]);
 const [notificationSettings,setNotificationSettings]=useState(()=>{try{const saved=JSON.parse(localStorage.getItem('bbm-notification-settings')||'{}');const chosen=localStorage.getItem('bbm-notification-choice')==='1';return {enabled:chosen?saved.enabled===true:true,vibration:saved.vibration!==false,sound:['classic','digital','bell','silent'].includes(saved.sound)?saved.sound:'classic'}}catch{return {enabled:true,vibration:true,sound:'classic'}}});
 const notificationSettingsRef=useRef(notificationSettings);
 useEffect(()=>{notificationSettingsRef.current=notificationSettings;localStorage.setItem('bbm-notification-settings',JSON.stringify(notificationSettings))},[notificationSettings]);

 const pullStartRef=useRef(null);const [pullDistance,setPullDistance]=useState(0); 
 const [result,setResult]=useState(null),[relations,setRelations]=useState([]),[statuses,setStatuses]=useState([]),[refreshing,setRefreshing]=useState(false),[working,setWorking]=useState(''),[chatFriend,setChatFriend]=useState(null),[messages,setMessages]=useState([]),[draft,setDraft]=useState(''),[chatLoading,setChatLoading]=useState(false),[onlineUsers,setOnlineUsers]=useState([]),[latestMessages,setLatestMessages]=useState({}),[unreadByPeer,setUnreadByPeer]=useState({}),[lastSeenMap,setLastSeenMap]=useState({}); const bottomRef=useRef(null);const relationsRef=useRef(relations);useEffect(()=>{relationsRef.current=relations},[relations]); useEffect(()=>{if(Capacitor.isNativePlatform())return;if(!session)return;const onBack=()=>{if(chatActionTarget){setChatActionTarget(null);return;}if(chatFriend){setChatFriend(null);setTab('chats')}else if(menuOpen){setMenuOpen(false)}else if(tab!=='chats'){setTab('chats')}else{return;}history.pushState({bbmBack:true},'','#bbm');};history.pushState({bbmBack:true},'','#bbm');window.addEventListener('popstate',onBack);return()=>window.removeEventListener('popstate',onBack)},[session,chatFriend,menuOpen,tab,chatActionTarget]);
 useEffect(()=>{if(!Capacitor.isNativePlatform())return;let listener;NativeApp.addListener('backButton',async()=>{if(chatActionTarget){setChatActionTarget(null);return;}if(chatFriend){setChatFriend(null);setTab('chats');return;}if(menuOpen){setMenuOpen(false);return;}if(tab!=='chats'){setTab('chats');return;}await NativeApp.minimizeApp();}).then(h=>{listener=h}).catch(e=>console.error('Native back button:',e));return()=>{listener?.remove()}},[chatFriend,menuOpen,tab,chatActionTarget]);
 useEffect(()=>{let alive=true;supabase.auth.getSession().then(({data,error})=>{if(alive){if(error)setMsg(err(error));setSession(data.session);setLoading(false)}});const {data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>{setSession(s);setLoading(false)});return()=>{alive=false;subscription.unsubscribe()}},[]);
 useEffect(()=>{if(session)load();else{setProfile(null);setRelations([])}},[session]);
 useEffect(()=>{if(profile){setEditDisplayName(profile.display_name||'');setEditStatusText(parseStatus(profile.status_text).text);setEditStatusImage(parseStatus(profile.status_text).image)}},[profile]);
 async function loadStatuses(){if(!session?.user?.id)return;const {data,error}=await supabase.from('bbm_statuses').select('*').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false});if(error){setMsg('Pembaruan: '+err(error));return;}setStatuses(data||[])}
 async function load(){if(!session?.user?.id)return;setRefreshing(true);const [p,r]=await Promise.all([supabase.from('profiles').select('*').eq('id',session.user.id).single(),supabase.rpc('bbm_get_friend_data')]);if(p.error)setMsg('Profil: '+err(p.error));else setProfile(p.data);if(r.error)setMsg('Kontak: '+err(r.error));else setRelations(r.data||[]);await loadStatuses();setRefreshing(false)}

 async function ensureNotificationPermission(){
  if(Capacitor.isNativePlatform()){
   let permission=await LocalNotifications.checkPermissions();
   if(permission.display!=='granted')permission=await LocalNotifications.requestPermissions();
   return permission.display==='granted';
  }
  if(!('Notification' in window))return false;
  let permission=window.Notification.permission;
  if(permission==='default')permission=await window.Notification.requestPermission();
  return permission==='granted';
 }
 async function updateNotificationSettings(patch){
  const next={...notificationSettings,...patch};
  if(patch.enabled===true&&!notificationSettings.enabled){
   try{const allowed=await ensureNotificationPermission();if(!allowed){setMsg('Izin notifikasi belum diberikan. Aktifkan izin notifikasi untuk BBM Classic di pengaturan perangkat.');return;}}
   catch(e){setMsg('Izin notifikasi gagal diaktifkan: '+err(e));return;}
  }
  localStorage.setItem('bbm-notification-choice','1');
  setNotificationSettings(next);
  if(Capacitor.isNativePlatform()&&next.enabled){try{await getNotificationChannel(next)}catch(e){console.warn('BBM notification channel:',e)}}
 }
 async function getNotificationChannel(prefs){
  const soundFiles={classic:'bbm_classic.wav',digital:'bbm_digital.wav',bell:'bbm_bell.wav'};
  const channelId='bbm_messages_v2_'+prefs.sound+'_'+(prefs.vibration?'vibrate':'quiet');
  const listed=await LocalNotifications.listChannels();
  if(!listed.channels.some(c=>c.id===channelId)){
   const channel={id:channelId,name:'Pesan BBM · '+({classic:'Klasik',digital:'Digital',bell:'Lonceng',silent:'Senyap'}[prefs.sound]||'Klasik'),description:'Notifikasi pesan masuk BBM Classic',importance:4,vibration:!!prefs.vibration};
   if(soundFiles[prefs.sound])channel.sound=soundFiles[prefs.sound];
   await LocalNotifications.createChannel(channel);
  }
  return channelId;
 }
 function playNotificationTone(kind){
  if(kind==='silent')return;
  try{
   const AudioContextClass=window.AudioContext||window.webkitAudioContext;
   if(!AudioContextClass)return;
   const context=new AudioContextClass();
   if(context.state==='suspended')context.resume();
   const patterns={classic:[{f:784,t:0,d:.19},{f:1175,t:.23,d:.3}],digital:[{f:880,t:0,d:.09},{f:1175,t:.12,d:.09},{f:880,t:.25,d:.18}],bell:[{f:740,t:0,d:.13},{f:988,t:.17,d:.13},{f:1175,t:.34,d:.22}]};
   (patterns[kind]||patterns.classic).forEach(({f,t,d})=>{
    const start=context.currentTime+t;
    [[1,.72],[2,.18],[3,.07]].forEach(([harmonic,level])=>{
     const osc=context.createOscillator(),gain=context.createGain();
     osc.type='sine';osc.frequency.setValueAtTime(f*harmonic,start);
     gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.42*level,start+.012);
     gain.gain.exponentialRampToValueAtTime(.0001,start+d);
     osc.connect(gain);gain.connect(context.destination);osc.start(start);osc.stop(start+d+.02);
    });
   });
   setTimeout(()=>context.close().catch(()=>{}),1200);
  }catch(e){console.warn('BBM preview sound:',e)}
 }
 async function sendIncomingNotification(row){
  const isPing=row.content==='[[BBM_PING_V1]]';
  const prefs=notificationSettingsRef.current;
  const friend=relationsRef.current.find(x=>x.other_user_id===row.sender_id);
  const title=friend?.other_display_name||'Teman BBM';
  if(isPing){
   const pattern=[260,100,260,100,520];
   if(Capacitor.isNativePlatform())await vibratePingNative();
   else if(navigator.vibrate)navigator.vibrate(pattern);
   if(Capacitor.isNativePlatform()){
    try{
     const permission=await LocalNotifications.checkPermissions();
     if(permission.display==='granted'){
      const channelId='bbm_ping_v5';
      const listed=await LocalNotifications.listChannels();
      if(!listed.channels.some(c=>c.id===channelId))await LocalNotifications.createChannel({id:channelId,name:'Ping BBM',description:'Nada dan getaran khusus saat teman mengirim ping',importance:5,vibration:true,sound:'bbm_ping.wav'});
      await LocalNotifications.schedule({notifications:[{id:Math.max(1,Date.now()%2147483646),title:'Ping BBM',body:title+' mengirim ping kepada Anda',channelId,foreground:true,schedule:{at:new Date(Date.now()+100)},isExactNotification:false,extra:{senderId:row.sender_id,ping:true}}]});
     }
    }catch(e){console.warn('BBM ping notification:',e)}
   }else if('Notification' in window&&window.Notification.permission==='granted'){
    try{new window.Notification('Ping BBM',{body:title+' mengirim ping kepada Anda',tag:'bbm-ping-'+row.id,silent:true})}catch(e){console.warn('BBM ping browser notification:',e)}
   }
   return;
  }
  if(!prefs.enabled)return;
  const body=String(row.content||'Mengirim lampiran').slice(0,140);
  if(Capacitor.isNativePlatform()){
   try{
    const permission=await LocalNotifications.checkPermissions();
    if(permission.display!=='granted')return;
    const channelId=await getNotificationChannel(prefs);
    await LocalNotifications.schedule({notifications:[{id:Math.max(1,Date.now()%2147483646),title,body,channelId,foreground:true,schedule:{at:new Date(Date.now()+150)},isExactNotification:false,extra:{senderId:row.sender_id}}]});
   }catch(e){console.warn('BBM local notification:',e)}
   return;
  }
  if('Notification' in window&&window.Notification.permission==='granted'){
   if(prefs.vibration&&navigator.vibrate)navigator.vibrate([140,70,140]);
   if(prefs.sound!=='silent')playNotificationTone(prefs.sound);
   try{new window.Notification(title,{body,tag:'bbm-'+row.id,silent:true})}catch(e){console.warn('BBM browser notification:',e)}
  }
 }
 useEffect(()=>{if(!session||!Capacitor.isNativePlatform())return;let active=true;const listeners=[];const register=async()=>{try{let permission=await PushNotifications.checkPermissions();if(permission.receive!=='granted')permission=await PushNotifications.requestPermissions();if(permission.receive!=='granted'){setMsg('Izin push notification belum diberikan.');return;}await getNotificationChannel({...notificationSettingsRef.current,enabled:true});const knownChannels=await LocalNotifications.listChannels();if(!knownChannels.channels.some(c=>c.id==='bbm_messages_v2_classic_vibrate'))await LocalNotifications.createChannel({id:'bbm_messages_v2_classic_vibrate',name:'Pesan BBM',description:'Notifikasi pesan masuk dengan suara dan getaran',importance:5,vibration:true,sound:'bbm_classic.wav'});if(!knownChannels.channels.some(c=>c.id==='bbm_ping_v5'))await LocalNotifications.createChannel({id:'bbm_ping_v5',name:'Ping BBM',description:'Nada dan getaran khusus saat teman mengirim ping',importance:5,vibration:true,sound:'bbm_ping.wav'});listeners.push(await PushNotifications.addListener('registration',async token=>{if(!active||!token?.value)return;const {error}=await supabase.from('bbm_device_tokens').upsert({user_id:session.user.id,token:token.value,platform:'android',updated_at:new Date().toISOString()},{onConflict:'token'});if(error)console.warn('BBM FCM token save:',error.message);else console.info('BBM FCM token registered');}));listeners.push(await PushNotifications.addListener('registrationError',error=>{console.warn('BBM FCM registration:',error);if(active)setMsg('Registrasi notifikasi gagal. Periksa koneksi dan konfigurasi Firebase.');}));listeners.push(await PushNotifications.addListener('pushNotificationReceived',async notification=>{if(!active)return;const data=notification.data||{};const isPing=data.type==='ping';if(isPing)await vibratePingNative();try{const permission=await LocalNotifications.checkPermissions();if(permission.display!=='granted')return;const prefs=notificationSettingsRef.current;const channelId=isPing?'bbm_ping_v5':await getNotificationChannel(prefs);if(isPing){const listed=await LocalNotifications.listChannels();if(!listed.channels.some(c=>c.id===channelId))await LocalNotifications.createChannel({id:channelId,name:'Ping BBM',description:'Nada dan getaran khusus saat teman mengirim ping',importance:5,vibration:true,sound:'bbm_ping.wav'});}await LocalNotifications.schedule({notifications:[{id:Math.max(1,Date.now()%2147483646),title:notification.title||(isPing?'Ping BBM':'Pesan BBM'),body:notification.body||'Pesan baru',channelId,foreground:true,schedule:{at:new Date(Date.now()+100)},isExactNotification:false,extra:{senderId:data.senderId||'',messageId:data.messageId||'',ping:isPing}}]});}catch(e){console.warn('BBM foreground push display:',e)}}));await PushNotifications.register();}catch(e){console.warn('BBM push setup:',e);if(active)setMsg('Push notification belum siap: '+err(e));}};register();return()=>{active=false;listeners.forEach(listener=>listener.remove())}},[session]);
 useEffect(()=>{if(!session)return;let active=true;(async()=>{try{if(notificationSettingsRef.current.enabled){const allowed=await ensureNotificationPermission();if(allowed&&Capacitor.isNativePlatform())await getNotificationChannel(notificationSettingsRef.current);}}catch(e){console.warn('BBM notification permission:',e)}})();const uid=session.user.id;const channel=supabase.channel('bbm-delivery-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'bbm_messages',filter:'receiver_id=eq.'+uid},async payload=>{const row=payload.new;if(row?.id&&!row.delivered_at){if(!Capacitor.isNativePlatform())await sendIncomingNotification(row);await supabase.from('bbm_messages').update({delivered_at:new Date().toISOString()}).eq('id',row.id).eq('receiver_id',uid).is('delivered_at',null);}}).subscribe(async status=>{if(status==='SUBSCRIBED'&&active){const {data,error}=await supabase.from('bbm_messages').select('id').eq('receiver_id',uid).is('delivered_at',null);if(!error&&data?.length){await supabase.from('bbm_messages').update({delivered_at:new Date().toISOString()}).eq('receiver_id',uid).is('delivered_at',null).in('id',data.map(x=>x.id));}}});return()=>{active=false;supabase.removeChannel(channel)}},[session]);
 useEffect(()=>{if(!session)return;const channel=supabase.channel('bbm-presence-global',{config:{presence:{key:session.user.id}}});channel.on('presence',{event:'sync'},()=>{const state=channel.presenceState();setOnlineUsers(Object.keys(state));}).subscribe(async status=>{if(status==='SUBSCRIBED'){await channel.track({user_id:session.user.id,online_at:new Date().toISOString()});}});return()=>{supabase.removeChannel(channel)}},[session]);
 useEffect(()=>{if(!session)return;let active=true;const uid=session.user.id;const stamp=async()=>{const {data,error}=await supabase.rpc('bbm_touch_last_seen');if(error){console.warn('BBM Last Seen:',error.message);return;}if(active&&data)setLastSeenMap(v=>({...v,[uid]:data}));};const loadLastSeen=async()=>{const {data,error}=await supabase.rpc('bbm_get_visible_last_seen');if(!error&&active&&data)setLastSeenMap(Object.fromEntries(data.filter(x=>x.last_seen_at).map(x=>[x.user_id,x.last_seen_at])));};const channel=supabase.channel('bbm-lastseen-global').on('postgres_changes',{event:'UPDATE',schema:'public',table:'profiles'},payload=>{if(active&&payload.new?.id){if(payload.new.show_last_seen===false)setLastSeenMap(v=>{const next={...v};delete next[payload.new.id];return next;});else if(payload.new.last_seen_at)setLastSeenMap(v=>({...v,[payload.new.id]:payload.new.last_seen_at}));}if(active&&payload.new?.id){const changed=payload.new;if(changed.id===uid)setProfile(v=>v?({...v,...changed}):changed);setRelations(v=>v.map(x=>x.other_user_id===changed.id?({...x,other_display_name:changed.display_name??x.other_display_name,other_status_text:changed.status_text??x.other_status_text}):x));}}).subscribe(status=>{if(status==='SUBSCRIBED')loadLastSeen();});stamp();loadLastSeen();const timer=setInterval(stamp,30000);const onVisible=()=>{if(document.visibilityState==='visible')stamp();};document.addEventListener('visibilitychange',onVisible);return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);supabase.removeChannel(channel);};},[session]);
useEffect(()=>{if(!session)return;let active=true;const refresh=()=>{if(active)loadStatuses()};const channel=supabase.channel('bbm-statuses-'+session.user.id).on('postgres_changes',{event:'*',schema:'public',table:'bbm_statuses'},refresh).subscribe();const timer=setInterval(refresh,30000);const onVisible=()=>{if(document.visibilityState==='visible')refresh()};document.addEventListener('visibilitychange',onVisible);refresh();return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);supabase.removeChannel(channel)}},[session]);
useEffect(()=>{if(!chatFriend||!session)return;let active=true;const fid=chatFriend.other_user_id;setChatLoading(true);setMessages([]);async function loadChat(){let query=supabase.from('bbm_messages').select('*').or('and(sender_id.eq.'+session.user.id+',receiver_id.eq.'+fid+'),and(sender_id.eq.'+fid+',receiver_id.eq.'+session.user.id+')');const clearedAt=chatPrefsRef.current[session.user.id]?.cleared?.[fid];if(clearedAt)query=query.gt('created_at',clearedAt);const {data,error}=await query.order('created_at',{ascending:true});if(!active)return;if(error){setMsg('Chat: '+err(error));setChatLoading(false);return;}setMessages(data||[]);setChatLoading(false);const unread=(data||[]).filter(m=>m.receiver_id===session.user.id&&!m.read_at).map(m=>m.id);if(unread.length)await supabase.from('bbm_messages').update({read_at:new Date().toISOString()}).in('id',unread);}loadChat();const channel=supabase.channel('bbm-chat-'+session.user.id+'-'+fid).on('postgres_changes',{event:'*',schema:'public',table:'bbm_messages'},()=>loadChat()).subscribe();return()=>{active=false;supabase.removeChannel(channel)}},[chatFriend,session]);
 useEffect(()=>{const el=bottomRef.current?.parentElement;if(el)el.scrollTop=el.scrollHeight;},[messages]);
 async function sendMessage(e){e.preventDefault();const text=draft.trim();if(!text||!chatFriend)return;setDraft('');const {error}=await supabase.from('bbm_messages').insert({sender_id:session.user.id,receiver_id:chatFriend.other_user_id,content:text});if(error){setDraft(text);setMsg('Pesan gagal: '+err(error));}}
 async function sendPing(){
  if(!chatFriend||working==='ping')return;
  setWorking('ping');
  const {error}=await supabase.from('bbm_messages').insert({sender_id:session.user.id,receiver_id:chatFriend.other_user_id,content:'[[BBM_PING_V1]]'});
  if(error)setMsg('Ping gagal dikirim: '+err(error));
  else setMsg('Ping terkirim ke '+(chatFriend.other_display_name||'teman')+'.');
  setWorking('');
 }
 async function auth(e){e.preventDefault();setBusy(true);setMsg('');try{if(!email.trim()||!password)throw Error('Email dan password wajib diisi.');if(password.length<6)throw Error('Password minimal 6 karakter.');if(mode==='signup'){const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim()||'BBM User'}}});if(error)throw error;setMsg(data.session?'Akun berhasil dibuat.':'Pendaftaran berhasil. Periksa email verifikasi.')}else{const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error}}catch(e){setMsg(err(e))}finally{setBusy(false)}}
 async function changeAvatar(file){
  if(!file)return;
  if(!file.type.startsWith('image/')){setMsg('File harus berupa gambar.');return;}
  if(file.size>10*1024*1024){setMsg('Ukuran foto maksimal 10 MB.');return;}
  const reader=new FileReader();
  reader.onload=()=>{setCropSource(file);setCropPreview(String(reader.result||''));setCropZoom(1);setCropOffset({x:0,y:0});setCropDims(null);setMsg('');};
  reader.onerror=()=>setMsg('Foto tidak dapat dibuka. Coba pilih foto lain.');
  reader.readAsDataURL(file);
 }
 function onCropImageLoad(e){
  const image=e.currentTarget;
  const baseScale=Math.max(280/image.naturalWidth,280/image.naturalHeight);
  setCropDims({width:image.naturalWidth,height:image.naturalHeight,baseScale});
 }
 function clampCropOffset(offset,zoom=cropZoom){
  if(!cropDims)return offset;
  const width=cropDims.width*cropDims.baseScale*zoom;
  const height=cropDims.height*cropDims.baseScale*zoom;
  const maxX=Math.max(0,(width-280)/2),maxY=Math.max(0,(height-280)/2);
  return {x:Math.max(-maxX,Math.min(maxX,offset.x)),y:Math.max(-maxY,Math.min(maxY,offset.y))};
 }
 function startCropDrag(e){
  if(!cropDims)return;
  e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);
  cropDragRef.current={x:e.clientX,y:e.clientY,origin:{...cropOffset}};
 }
 function moveCropDrag(e){
  if(!cropDragRef.current)return;
  const drag=cropDragRef.current;
  setCropOffset(clampCropOffset({x:drag.origin.x+e.clientX-drag.x,y:drag.origin.y+e.clientY-drag.y}));
 }
 function endCropDrag(){cropDragRef.current=null;}
 function changeCropZoom(value){
  const next=Number(value);setCropZoom(next);setCropOffset(current=>clampCropOffset(current,next));
 }
 function cancelAvatarCrop(){if(avatarUploading)return;setCropPreview('');setCropSource(null);setCropDims(null);setCropOffset({x:0,y:0});}
 async function saveCroppedAvatar(){
  const image=cropImageRef.current;
  if(!image||!cropDims||!cropSource)return;
  setAvatarUploading(true);setMsg('');
  try{
   const scale=cropDims.baseScale*cropZoom;
   const displayWidth=cropDims.width*scale,displayHeight=cropDims.height*scale;
   const left=(280-displayWidth)/2+cropOffset.x,top=(280-displayHeight)/2+cropOffset.y;
   const sourceX=Math.max(0,Math.min(cropDims.width-1,-left/scale));
   const sourceY=Math.max(0,Math.min(cropDims.height-1,-top/scale));
   const sourceSide=Math.min(280/scale,cropDims.width-sourceX,cropDims.height-sourceY);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
   const context=canvas.getContext('2d');if(!context)throw new Error('Tidak dapat memproses foto pada perangkat ini.');
   context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
   context.drawImage(image,sourceX,sourceY,sourceSide,sourceSide,0,0,512,512);
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('Gagal memotong foto.')),'image/jpeg',.92));
   const path=session.user.id+'/avatar-'+Date.now()+'.jpg';
   const {error:upErr}=await supabase.storage.from('profile-photos').upload(path,blob,{upsert:true,contentType:'image/jpeg'});
   if(upErr)throw upErr;
   const {data}=supabase.storage.from('profile-photos').getPublicUrl(path);
   const {data:updated,error}=await supabase.from('profiles').update({avatar_url:data.publicUrl}).eq('id',session.user.id).select('*').single();
   if(error)throw error;
   setProfile(updated);setCropPreview('');setCropSource(null);setCropDims(null);setMsg('Foto profil berhasil diperbarui.');
  }catch(e){setMsg('Foto gagal diunggah: '+err(e)+' (Pastikan bucket profile-photos tersedia dan dapat diakses.)');}
  finally{setAvatarUploading(false);}
 }
 async function uploadStatusImage(file){if(!file)return;if(!file.type.startsWith('image/')){setMsg('File harus berupa gambar.');return;}if(file.size>10*1024*1024){setMsg('Ukuran foto maksimal 10 MB.');return;}setAvatarUploading(true);try{const path=session.user.id+'/status-'+Date.now()+'.'+(file.name.split('.').pop()||'jpg');const {error}=await supabase.storage.from('profile-photos').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;const {data}=supabase.storage.from('profile-photos').getPublicUrl(path);setEditStatusImage(data.publicUrl);setMsg('Foto status siap disimpan.');}catch(e){setMsg('Foto status gagal diunggah: '+err(e));}finally{setAvatarUploading(false);}}
 async function saveProfile(e){e?.preventDefault();const display_name=editDisplayName.trim();if(!display_name){setMsg('Nama pengguna tidak boleh kosong.');return;}setSavingProfile(true);setMsg('');const {data,error}=await supabase.from('profiles').update({display_name}).eq('id',session.user.id).select('*').single();if(error)setMsg('Nama gagal disimpan: '+err(error));else{setProfile(data);setMsg('Nama tampilan berhasil diperbarui.');}setSavingProfile(false)}
 async function updatePrivacySettings(show_last_seen){
  if(!session?.user?.id)return;
  setSavingProfile(true);setMsg('');
  const {data,error}=await supabase.from('profiles').update({show_last_seen}).eq('id',session.user.id).select('*').single();
  if(error){setMsg('Pengaturan privasi gagal disimpan: '+err(error));}
  else{setProfile(data);setMsg(show_last_seen?'Last Seen sekarang ditampilkan kepada teman.':'Last Seen disembunyikan dari teman.');}
  setSavingProfile(false);
 }
 async function deleteAvatar(){
  if(!profile?.avatar_url||!session?.user?.id)return;
  if(!window.confirm('Hapus foto profil dan kembali ke avatar default BBM?'))return;
  setAvatarUploading(true);setMsg('');
  try{
   const marker='/profile-photos/';
   const index=profile.avatar_url.indexOf(marker);
   const path=index>=0?decodeURIComponent(profile.avatar_url.slice(index+marker.length).split('?')[0]):null;
   const {data,error}=await supabase.from('profiles').update({avatar_url:null}).eq('id',session.user.id).select('*').single();
   if(error)throw error;
   setProfile(data);
   if(path){const {error:storageError}=await supabase.storage.from('profile-photos').remove([path]);if(storageError)console.warn('Foto profil dihapus dari profil, file lama masih tersimpan:',storageError.message);}
   setMsg('Foto profil berhasil dihapus.');
  }catch(e){setMsg('Foto profil gagal dihapus: '+err(e));}
  finally{setAvatarUploading(false);}
 }
 async function saveStatus(e){e.preventDefault();const content=editStatusText.trim();const image_url=editStatusImage||null;if(!content&&!image_url){setMsg('Tulis status atau tambahkan foto terlebih dahulu.');return;}setSavingProfile(true);setMsg('');try{const {error}=await supabase.from('bbm_statuses').insert({user_id:session.user.id,content,image_url});if(error)throw error;setEditStatusText('');setEditStatusImage('');setStatusComposerOpen(false);await loadStatuses();setMsg('Pembaruan berhasil dibagikan dan akan hilang setelah 24 jam.');}catch(error){setMsg('Status gagal disimpan: '+err(error));}finally{setSavingProfile(false)}}
 async function deleteStatus(id){if(!window.confirm('Hapus pembaruan ini?'))return;const {error}=await supabase.from('bbm_statuses').delete().eq('id',id);if(error){setMsg('Status gagal dihapus: '+err(error));return;}setStatuses(v=>v.filter(x=>x.id!==id));setMsg('Pembaruan berhasil dihapus.');}
 async function logout(){setBusy(true);const {error}=await supabase.auth.signOut();if(error)setMsg(err(error));setBusy(false)}
 async function checkForUpdates(){
  if(checkingUpdate)return;
  setCheckingUpdate(true);showUpdateStatus('');showUpdateStatus('Memeriksa pembaruan terbaru…');
  try{
   if(!navigator.onLine)throw new Error('Tidak ada koneksi internet. Periksa koneksi lalu coba lagi.');
   const response=await fetch('https://api.github.com/repos/elsadaii/bbm-classic/releases/latest',{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});
   if(response.status===404)throw new Error('Informasi pembaruan belum tersedia. Coba lagi setelah rilis APK diterbitkan.');
   if(!response.ok)throw new Error('Gagal memeriksa pembaruan. Coba beberapa saat lagi.');
   const release=await response.json();
   if(!String(release.body||'').includes('BBM-UPDATE-READY: stable-signing-v1'))throw new Error('Pembaruan otomatis belum siap. Kunci tanda tangan APK perlu diatur pada GitHub Actions terlebih dahulu.');
   const latest=String(release.tag_name||'').replace(/^v/i,'');
   const current=APP_VERSION;
   const a=current.split('.').map(Number),b=latest.split('.').map(Number);
   let newer=false;
   for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]||0,y=b[i]||0;if(y>x){newer=true;break}if(y<x)break;}
   if(!latest||!/^\d+\.\d+\.\d+$/.test(latest))throw new Error('Format versi pembaruan tidak valid.');
   if(!newer){showUpdateStatus('Aplikasi sudah menggunakan versi terbaru ('+current+').');return;}
   const apk=(release.assets||[]).find(asset=>String(asset.name||'').toLowerCase().endsWith('.apk'));
   if(!apk?.browser_download_url)throw new Error('File APK pembaruan belum tersedia.');
   if(Capacitor.isNativePlatform()){
    const result=await AppUpdater.downloadAndInstall({url:apk.browser_download_url});
    if(result?.status==='permission_required'){
     showUpdateStatus('Aktifkan izin “Instal aplikasi tidak dikenal” untuk BBM Classic, lalu tekan Cek update kembali.');
    }else{
     showUpdateStatus('Pembaruan versi '+latest+' sedang diunduh. Pemasang Android akan terbuka otomatis setelah unduhan selesai.');
    }
   }else{
    window.open(apk.browser_download_url,'_blank','noopener,noreferrer');
    showUpdateStatus('Versi '+latest+' tersedia. File APK dibuka untuk diunduh.');
   }
  }catch(e){showUpdateStatus(err(e));}
  finally{setCheckingUpdate(false);}
 }
 async function searchPin(e){e.preventDefault();setMsg('');setResult(null);const v=cleanPin(pin);if(v.length!==8){setMsg('PIN harus terdiri dari 8 karakter.');return}setWorking('search');try{const {data,error}=await supabase.rpc('bbm_find_user_by_pin',{p_pin:v});if(error)throw error;const match=Array.isArray(data)?data[0]:data;setResult(match||{notFound:true})}catch(e){setMsg(err(e))}finally{setWorking('')}}
 async function add(){if(!result?.user_pin)return;setWorking('add');setMsg('');try{const {data,error}=await supabase.rpc('bbm_send_friend_request',{p_pin:result.user_pin});if(error)throw error;const msgs={sent:'Permintaan pertemanan dikirim.',already_sent:'Permintaan sudah terkirim dan menunggu jawaban.',already_friends:'Kalian sudah berteman.',accepted:'Permintaan sebelumnya otomatis diterima.'};setMsg(msgs[data]||'Permintaan diproses.');setResult(null);setPin('');await load()}catch(e){setMsg(err(e))}finally{setWorking('')}}
 async function respond(id,accept){setWorking(id);setMsg('');try{const {error}=await supabase.rpc('bbm_respond_friend_request',{p_request_id:id,p_accept:accept});if(error)throw error;setMsg(accept?'Permintaan diterima.':'Permintaan ditolak.');await load()}catch(e){setMsg(err(e))}finally{setWorking('')}}
 const friends=useMemo(()=>relations.filter(x=>x.direction==='friend'),[relations]),incoming=useMemo(()=>relations.filter(x=>x.direction==='incoming'),[relations]),outgoing=useMemo(()=>relations.filter(x=>x.direction==='outgoing'),[relations]);
 const activeChatPrefs=chatPrefs[session?.user?.id]||{};
 const pinnedChatIds=activeChatPrefs.pinned||[];
 const clearedChats=activeChatPrefs.cleared||{};
 const visibleFriends=useMemo(()=>friends.filter(friend=>{const cutoff=clearedChats[friend.other_user_id];if(!cutoff)return true;const latest=latestMessages[friend.other_user_id];return !!latest&&new Date(latest.created_at).getTime()>new Date(cutoff).getTime()}),[friends,clearedChats,latestMessages]);
 function beginChatLongPress(friend){longPressTriggered.current=false;if(longPressTimer.current)clearTimeout(longPressTimer.current);longPressTimer.current=setTimeout(()=>{longPressTriggered.current=true;setChatActionTarget(friend)},550);}
 function endChatLongPress(){if(longPressTimer.current){clearTimeout(longPressTimer.current);longPressTimer.current=null;}}
 function openChatFromRow(friend){if(longPressTriggered.current){longPressTriggered.current=false;return;}setChatFriend(friend);setMenuOpen(false);}
 function toggleChatPin(){if(!chatActionTarget||!session?.user?.id)return;const peer=chatActionTarget.other_user_id;setChatPrefs(prev=>{const current=prev[session.user.id]||{};const pins=current.pinned||[];const nextPins=pins.includes(peer)?pins.filter(id=>id!==peer):[...pins,peer];return {...prev,[session.user.id]:{...current,pinned:nextPins}}});setChatActionTarget(null)}
 function deleteChatForMe(){if(!chatActionTarget||!session?.user?.id)return;const peer=chatActionTarget.other_user_id;const cutoff=new Date().toISOString();setChatPrefs(prev=>{const current=prev[session.user.id]||{};return {...prev,[session.user.id]:{...current,cleared:{...(current.cleared||{}),[peer]:cutoff}}}});setUnreadByPeer(prev=>({...prev,[peer]:0}));setChatActionTarget(null);setMsg('Chat dihapus dari daftar dan riwayat akun ini. Teman Anda tetap memiliki riwayat chat mereka. Pesan baru akan menampilkan chat kembali.')}
 useEffect(()=>{if(!session||!friends.length)return;let active=true;const uid=session.user.id;async function refreshLatest(){const {data,error}=await supabase.from('bbm_messages').select('*').or('sender_id.eq.'+uid+',receiver_id.eq.'+uid).order('created_at',{ascending:false});if(error||!active)return;const map={},unread={};for(const m of data||[]){const peer=m.sender_id===uid?m.receiver_id:m.sender_id;const clearedAt=chatPrefsRef.current[uid]?.cleared?.[peer];if(clearedAt&&new Date(m.created_at).getTime()<=new Date(clearedAt).getTime())continue;if(!map[peer])map[peer]=m;if(m.receiver_id===uid&&!m.read_at)unread[peer]=(unread[peer]||0)+1;}setLatestMessages(map);setUnreadByPeer(unread);}refreshLatest();const ch=supabase.channel('bbm-list-latest-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'bbm_messages'},refreshLatest).subscribe();return()=>{active=false;supabase.removeChannel(ch)}},[session,friends.length]);

 const safeStatuses=Array.isArray(statuses)?statuses:[];
 const safeRelations=Array.isArray(relations)?relations:[];
 const myStatuses=safeStatuses.filter(st=>st&&st.user_id===session?.user?.id);
 const friendStatuses=safeStatuses.filter(st=>st&&st.user_id!==session?.user?.id&&safeRelations.some(friend=>friend&&friend.other_user_id===st.user_id));
 if(loading)return <div className="loading"><b>BB</b><p>Memuat BBM Classic…</p></div>;
 if(!session)return <div className="auth-page"><form className="auth-card" onSubmit={auth}><div className="logo">BB</div><h1>BBM Classic</h1><p>Classic Messenger</p><div className="switch"><button type="button" className={mode==='login'?'selected':''} onClick={()=>{setMode('login');setMsg('')}}>Login</button><button type="button" className={mode==='signup'?'selected':''} onClick={()=>{setMode('signup');setMsg('')}}>Daftar</button></div>{mode==='signup'&&<input placeholder="Nama tampilan" value={name} onChange={e=>setName(e.target.value)}/>}<input type="email" placeholder="Email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" placeholder="Password (min. 6 karakter)" autoComplete={mode==='login'?'current-password':'new-password'} required value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary" disabled={busy}>{busy?'Memproses…':mode==='login'?'Login':'Buat akun'}</button>{msg&&<div className="notice">{msg}</div>}<small>BBM Classic</small></form></div>;
 return <div className={(chatFriend ? "shell chatmode" : "shell")+(theme==="dark"?" theme-dark":" theme-light")} data-theme={theme}><header className="classic-toolbar"><div className="toolbar-left"><button className="toolbar-icon" aria-label="Buka menu" onClick={()=>setMenuOpen(true)}><Menu/></button><strong>{tab==='chats'?'Chats':tab==='newchat'?'New Chat':tab==='updates'?'Pembaruan':tab==='groups'?'Grup':tab==='contacts'?'Kontak':tab==='requests'?'Permintaan':tab==='profile'?'Profil':tab==='about'?'Tentang':'Pengaturan'}</strong></div><div className="toolbar-actions">{searchOpen&&!chatFriend&&tab==='chats'&&<input className="toolbar-search-input" placeholder="Cari chat..." value={chatSearch} onChange={e=>setChatSearch(e.target.value)} autoFocus/>}<button className="toolbar-icon" aria-label="Cari chat" onClick={()=>{setSearchOpen(v=>!v);if(searchOpen)setChatSearch('')}}><Search/></button><button className="toolbar-icon" aria-label="Menu lainnya" onClick={()=>setMenuOpen(true)}><MoreVertical/></button></div></header>{!chatFriend&&<nav className="classic-tabs" aria-label="Navigasi utama"><button type="button" className={tab==='chats'||tab==='newchat'?'active':''} aria-label="Chat" title="Chat" onClick={()=>setTab('chats')}><MessageCircle/></button><button type="button" className={tab==='updates'?'active':''} aria-label="Pembaruan" title="Pembaruan" onClick={()=>setTab('updates')}><RefreshCw/></button><button type="button" className={tab==='contacts'?'active':''} aria-label="Kontak" title="Kontak" onClick={()=>setTab('contacts')}><UserCircle/></button><button type="button" className={tab==='groups'?'active':''} aria-label="Grup" title="Grup" onClick={()=>setTab('groups')}><Users/></button></nav>}{menuOpen&&!chatFriend&&<><button className="drawer-scrim" aria-label="Tutup menu" onClick={()=>setMenuOpen(false)}></button><aside className="side-drawer"><div className="drawer-cover"><div className="drawer-avatar">{initials(profile?.display_name)}</div><b>{profile?.display_name||'Pengguna BBM'}</b><small>{profile?.bbm_pin?'PIN: '+profile.bbm_pin:session.user.email}</small></div><div className="drawer-menu"><button onClick={()=>{setTab('chats');setMenuOpen(false);setChatFriend(null)}}><MessageCircle/>Chats</button><button onClick={()=>{setTab('contacts');setMenuOpen(false);setChatFriend(null)}}><Users/>Kontak & tambah teman</button><button onClick={()=>{setTab('requests');setMenuOpen(false);setChatFriend(null)}}><Clock3/>Permintaan{incoming.length>0&&<em>{incoming.length}</em>}</button><button onClick={()=>{setTab('profile');setMenuOpen(false);setChatFriend(null)}}><UserCircle/>Profil</button><button onClick={()=>{setTab('settings');setMenuOpen(false);setChatFriend(null)}}><Settings/>Pengaturan</button><button onClick={()=>{setTab('about');setMenuOpen(false);setChatFriend(null)}}><MessageCircle/>Tentang BBM Classic</button><div className="drawer-divider"></div><button className="drawer-logout" onClick={logout}><LogOut/>Keluar</button></div></aside></>}<main>{msg&&<div className="notice global"><span>{msg}</span><button onClick={()=>setMsg('')}><X size={16}/></button></div>}
 {chatFriend&&<section className="chatpanel"><div className="chathead"><button className="backchat" onClick={()=>setChatFriend(null)}><ArrowLeft/></button><div className="avatar">{initials(chatFriend.other_display_name)}</div><div><b>{chatFriend.other_display_name||'Teman BBM'}</b><small>{onlineUsers.includes(chatFriend.other_user_id)?'Online':(lastSeenMap[chatFriend.other_user_id]?('Terakhir dilihat '+new Date(lastSeenMap[chatFriend.other_user_id]).toLocaleString('id-ID',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})):'Offline')}</small></div></div><div className="chatmessages">{chatLoading?<p className="muted">Memuat pesan…</p>:messages.length===0?<div className="empty"><MessageCircle/><b>Mulai percakapan</b><p>Kirim pesan pertama Anda.</p></div>:messages.map(m=><div className={'bubble '+(m.sender_id===session.user.id?'mine':'theirs')+(m.content==='[[BBM_PING_V1]]'?' ping-bubble':'')} key={m.id}><div>{m.content==='[[BBM_PING_V1]]'?<><Vibrate size={17}/> <b>Ping!</b></> :m.content}</div><small><span>{new Date(m.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</span>{m.sender_id===session.user.id&&<span className={'bbm-status '+(m.read_at?'read':m.delivered_at?'delivered':'sent')} aria-label={m.read_at?'Dibaca':m.delivered_at?'Terkirim ke perangkat':'Pesan terkirim'}>{m.read_at?'R':m.delivered_at?'D':<Check size={11} strokeWidth={3}/>}</span>}</small></div>)}<div ref={bottomRef}/></div><form className="chatcomposer" onSubmit={sendMessage}><button type="button" className="ping-button" title="Kirim Ping" aria-label="Kirim Ping" disabled={working==='ping'} onClick={sendPing}><Vibrate size={20}/></button><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ketik pesan…" maxLength={4000}/><button className="primary" disabled={!draft.trim()}><Send size={18}/></button></form></section>}
 {!chatFriend&&tab==='chats'&&<section className="chatlist-screen"><div className="chat-list">{refreshing&&<p className="muted">Memuat percakapan…</p>}{!refreshing&&visibleFriends.length===0&&<div className="empty"><MessageCircle/><b>Belum ada percakapan</b><p>Tambahkan teman untuk mulai mengobrol.</p></div>}{[...visibleFriends].filter(x=>{const m=latestMessages[x.other_user_id];const term=chatSearch.trim().toLowerCase();return !term||String(x.other_display_name||'').toLowerCase().includes(term)||String(m?.content||'').toLowerCase().includes(term)}).sort((a,b)=>(Number(pinnedChatIds.includes(b.other_user_id))-Number(pinnedChatIds.includes(a.other_user_id)))||(new Date(latestMessages[b.other_user_id]?.created_at||0).getTime())-(new Date(latestMessages[a.other_user_id]?.created_at||0).getTime())).map(x=>{const m=latestMessages[x.other_user_id];const unreadCount=unreadByPeer[x.other_user_id]||0;const preview=m?(m.content==='[[BBM_PING_V1]]'?'📳 Ping!':(m.content||'📷 Media')):('Hey there! I am using BBM Classic.');return <button className={'chat-row'+(unreadCount?' has-unread':'')+(pinnedChatIds.includes(x.other_user_id)?' is-pinned':'')} key={x.request_id} onPointerDown={()=>beginChatLongPress(x)} onPointerUp={endChatLongPress} onPointerLeave={endChatLongPress} onPointerCancel={endChatLongPress} onContextMenu={e=>{e.preventDefault();endChatLongPress();longPressTriggered.current=true;setChatActionTarget(x)}} onClick={()=>openChatFromRow(x)}><div className="avatar">{initials(x.other_display_name)}</div><div className="chat-row-body"><div className="chat-row-top"><div className="chat-row-name"><b>{x.other_display_name||'Pengguna BBM'}</b>{pinnedChatIds.includes(x.other_user_id)&&<Pin size={13}/>}</div><span className="listtime">{m?new Date(m.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):''}</span></div><small className={unreadCount?'chat-preview unread-preview':'chat-preview'}>{m?.sender_id===session.user.id&&<span className={'bbm-status list-bbm-status '+(m.read_at?'read':m.delivered_at?'delivered':'sent')} aria-label={m.read_at?'Dibaca':m.delivered_at?'Diterima perangkat':'Terkirim'}>{m.read_at?'R':m.delivered_at?'D':<Check size={11} strokeWidth={3}/>}</span>}{preview}</small></div></button>})}</div>{chatActionTarget&&<div className="chat-action-backdrop" role="presentation" onClick={()=>setChatActionTarget(null)}><section className="chat-action-sheet" role="dialog" aria-modal="true" aria-label="Pilihan chat" onClick={e=>e.stopPropagation()}><div className="chat-action-heading"><div className="avatar">{initials(chatActionTarget.other_display_name)}</div><div><b>{chatActionTarget.other_display_name||'Teman BBM'}</b><small>Pilihan percakapan</small></div></div><button type="button" className="chat-action-item" onClick={toggleChatPin}><Pin size={19}/>{pinnedChatIds.includes(chatActionTarget.other_user_id)?'Lepas sematan':'Sematkan chat'}</button><button type="button" className="chat-action-item is-danger" onClick={deleteChatForMe}><Trash2 size={19}/>Hapus chat</button><button type="button" className="chat-action-cancel" onClick={()=>setChatActionTarget(null)}>Batal</button></section></div>}<button className="fab-new-chat" aria-label="Mulai chat baru" onClick={()=>{setTab('newchat');setSearchOpen(false);setChatSearch('')}}><MessageSquarePlus/></button></section>}{!chatFriend&&tab==='updates'&&<UpdatesErrorBoundary><section className="updates-screen" onTouchStart={e=>{const main=e.currentTarget.closest('main');pullStartRef.current=main&&main.scrollTop<=0?e.touches[0].clientY:null;}} onTouchMove={e=>{if(pullStartRef.current!==null){const d=Math.max(0,e.touches[0].clientY-pullStartRef.current);setPullDistance(Math.min(d,110));}}} onTouchEnd={()=>{const d=pullDistance;pullStartRef.current=null;setPullDistance(0);if(d>=75&&!refreshing)loadStatuses();}}>
 <div className="pull-refresh-indicator" style={{height:pullDistance>=75?38:Math.min(pullDistance*.45,38)}}>{refreshing?'Memperbarui…':pullDistance>=75?'Lepaskan untuk memperbarui':'Tarik ke bawah untuk memperbarui'}</div>
 <div className="updates-section-title"><h2>Status</h2></div>
 <button type="button" className="add-status-row" aria-expanded={statusComposerOpen} onClick={()=>setStatusComposerOpen(v=>!v)}>
  <span className="add-status-avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt="Foto profil"/>:<UserCircle size={58} strokeWidth={1.7}/>}<span className="add-status-plus"><Plus size={25} strokeWidth={2.5}/></span></span>
  <span className="add-status-copy"><b>{myStatuses.length?'Status saya':'Tambah status'}</b><small>{myStatuses.length?myStatuses.length+' pembaruan aktif · Tambah status baru':'Foto terakhir yang Anda ambil?'}</small></span>
 </button>
 {statusComposerOpen&&<div className="status-composer-wrap">
  <form className="profile-edit-card update-compose-card" onSubmit={saveStatus}>
   <div className="status-composer-head"><h3>Buat pembaruan</h3><button type="button" aria-label="Tutup pembuat status" onClick={()=>setStatusComposerOpen(false)}><X size={19}/></button></div>
   <label>Status<textarea value={editStatusText} onChange={e=>setEditStatusText(e.target.value)} maxLength={120} rows={3} placeholder="Apa yang sedang Anda pikirkan?"/></label>
   <div className="status-image-edit"><label className="status-image-pick">{editStatusImage?'Ganti foto status':'Tambah foto status'}<input type="file" accept="image/*" onChange={e=>uploadStatusImage(e.target.files?.[0])} disabled={avatarUploading}/></label>{editStatusImage&&<button type="button" className="status-image-remove" onClick={()=>setEditStatusImage('')}>Hapus foto</button>}{editStatusImage&&<img src={editStatusImage} alt="Foto status"/>}</div>
   <small className="character-count">{editStatusText.length}/120 · Berlaku 24 jam</small>
   <button className="primary profile-save update-publish-button" disabled={savingProfile||avatarUploading}>{savingProfile?'Menyimpan…':'Bagikan pembaruan'}</button>
  </form>
  {myStatuses.length>0&&<div className="my-status-section"><div className="my-status-heading"><b>Status saya</b><span>{myStatuses.length} aktif</span></div><div className="my-status-list">{myStatuses.map(st=><div className="my-status-item" key={st.id}><div className="my-status-item-body">{st.image_url&&<img src={st.image_url} alt="Foto status saya"/>}{st.content&&<p>{st.content}</p>}<small>Berakhir {new Date(st.expires_at).toLocaleString('id-ID',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})}</small></div><button type="button" className="status-delete" onClick={()=>deleteStatus(st.id)}>Hapus</button></div>)}</div></div>}
 </div>}
 <div className="updates-subtitle updates-friends-title"><h3>Pembaruan terbaru</h3><span>{friendStatuses.length}</span></div>
 {friendStatuses.length===0?<div className="empty updates-empty"><RefreshCw/><b>Belum ada pembaruan teman</b><p>Pembaruan status dari teman kontak Anda akan muncul di sini selama 24 jam.</p></div>:<div className="updates-list">{friendStatuses.map(st=>{const friend=safeRelations.find(x=>x.other_user_id===st.user_id);return <article className="update-card" key={st.id}><div className="avatar">{initials(friend?.other_display_name)}</div><div className="update-content"><b>{friend?.other_display_name||'Teman BBM'}</b>{st.image_url&&<img className="status-photo" src={st.image_url} alt="Foto status"/>}{st.content&&<p>{st.content}</p>}<small className="status-expiry">{new Date(st.created_at).toLocaleString('id-ID',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})}</small></div></article>})}</div>}
 </section></UpdatesErrorBoundary>}{!chatFriend&&tab==='groups'&&<section className="groups-screen"><div className="empty"><Users/><b>Grup BBM</b><p>Tab Grup sudah tersedia. Fitur percakapan grup belum diaktifkan.</p></div></section>}{!chatFriend&&tab==='newchat'&&<section className="newchat-screen"><div className="listheading"><h3>Pilih kontak</h3><span>{friends.length} kontak</span></div>{friends.length===0?<div className="empty"><Users/><b>Belum ada kontak</b><p>Tambahkan teman melalui menu Kontak.</p></div>:<div className="chat-list">{[...friends].sort((a,b)=>String(a.other_display_name||'').localeCompare(String(b.other_display_name||''))).map(x=><button className="chat-row" key={x.request_id} onClick={()=>{setChatFriend(x);setTab('chats')}}><div className="avatar">{initials(x.other_display_name)}</div><div className="chat-row-body"><div className="chat-row-top"><b>{x.other_display_name||'Pengguna BBM'}</b><span className="contact-presence">{onlineUsers.includes(x.other_user_id)?'Online':'Offline'}</span></div></div></button>)}</div>}</section>}{!chatFriend&&tab==='contacts'&&<section><div className="heading"><div><h2>Tambah teman</h2><p>Cari pengguna menggunakan PIN BBM.</p></div><UserPlus/></div><form className="searchbox" onSubmit={searchPin}><label>PIN BBM teman</label><div className="searchrow"><input placeholder="Masukkan PIN" maxLength={8} value={pin} onChange={e=>{setPin(cleanPin(e.target.value));setResult(null)}}/><button className="primary" disabled={working==='search'}>{working==='search'?<RefreshCw className="spin"/>:<Search/>} Cari</button></div></form>{result?.notFound&&<div className="result empty-result">PIN tidak ditemukan. Periksa kembali PIN.</div>}{result?.user_pin&&<div className="result"><div className="avatar">{initials(result.display_name)}</div><div className="person"><b>{result.display_name||'Pengguna BBM'}</b><small>PIN: {result.user_pin}</small><small>{result.status_text||'Hey there! I am using BBM Classic.'}</small></div><button className="add" onClick={add} disabled={working==='add'}><UserPlus size={16}/>{working==='add'?'Mengirim…':'Tambah'}</button></div>}<div className="listheading"><h3>Kontak saya</h3><span>{friends.length} teman</span></div>{refreshing&&<p className="muted">Memuat…</p>}{!refreshing&&friends.length===0&&<div className="empty"><Users/><b>Belum ada teman</b><p>Masukkan PIN BBM teman untuk terhubung.</p></div>}<div className="people">{[...friends].sort((a,b)=>String(a.other_display_name||'').localeCompare(String(b.other_display_name||''))).map(x=><button className="result personrow contactbutton" key={x.request_id} onClick={()=>setChatFriend(x)}><div className="avatar">{initials(x.other_display_name)}</div><div className="person"><b>{x.other_display_name||'Pengguna BBM'}</b><small>PIN: {x.other_pin||'—'}</small></div></button>)}</div></section>}
 {!chatFriend&&tab==='requests'&&<section><div className="heading"><div><h2>Permintaan</h2><p>Kelola permintaan pertemanan.</p></div><Clock3/></div><div className="listheading"><h3>Masuk</h3><span>{incoming.length}</span></div>{incoming.length===0&&<div className="empty"><Clock3/><b>Tidak ada permintaan masuk</b><p>Permintaan baru akan muncul di sini.</p></div>}<div className="people">{incoming.map(x=><div className="result personrow" key={x.request_id}><div className="avatar">{initials(x.other_display_name)}</div><div className="person"><b>{x.other_display_name||'Pengguna BBM'}</b><small>PIN: {x.other_pin}</small></div><div className="actions"><button className="accept" onClick={()=>respond(x.request_id,true)} disabled={working===x.request_id}><Check/></button><button className="reject" onClick={()=>respond(x.request_id,false)} disabled={working===x.request_id}><X/></button></div></div>)}</div><div className="listheading"><h3>Terkirim</h3><span>{outgoing.length}</span></div>{outgoing.length===0&&<p className="muted">Belum ada permintaan menunggu.</p>}<div className="people">{outgoing.map(x=><div className="result personrow" key={x.request_id}><div className="avatar">{initials(x.other_display_name)}</div><div className="person"><b>{x.other_display_name||'Pengguna BBM'}</b><small>PIN: {x.other_pin}</small></div><span className="pending">Menunggu</span></div>)}</div></section>}
 {tab==='profile'&&<section className="profilepanel"><div className="profile-intro profile-edit-intro"><div className="largeavatar profile-photo-wrap">{profile?.avatar_url?<img src={profile.avatar_url} alt="Foto profil"/>:initials(profile?.display_name)}<label className="profile-camera" title="Ganti foto profil"><Camera size={16}/><input type="file" accept="image/*" onChange={e=>changeAvatar(e.target.files?.[0])} disabled={avatarUploading}/></label></div><div className="profile-name-edit"><input aria-label="Nama tampilan" value={editDisplayName} onChange={e=>setEditDisplayName(e.target.value)} maxLength={40} placeholder="Nama tampilan"/><button type="button" className="profile-name-save" title="Simpan nama" onClick={saveProfile} disabled={savingProfile}><Check size={20}/></button></div></div>{avatarUploading&&<small className="muted">Memproses foto…</small>}{profile?.avatar_url&&<button type="button" className="profile-avatar-delete" onClick={deleteAvatar} disabled={avatarUploading}>Hapus foto profil</button>}<div className="pincard"><small>PIN BBM ANDA</small><strong>{profile?.bbm_pin||'Memuat…'}</strong><span>Bagikan PIN ini agar teman menemukan Anda.</span></div></section>}{tab==='about'&&<section className="about-panel"><div className="about-logo">BB</div><h2>BBM Classic</h2><p className="about-tagline">Classic Messenger</p><div className="about-info"><div><span>Nama aplikasi</span><b>BBM Classic</b></div><div><span>Versi aplikasi</span><b>{APP_VERSION}</b></div><div><span>Platform</span><b>Web & Android</b></div></div><p className="about-description">Unofficial BBM — a classic BlackBerry Messenger-inspired messaging app.</p><button type="button" className="about-update-button" onClick={checkForUpdates} disabled={checkingUpdate}><RefreshCw size={17} className={checkingUpdate?'spin':''}/>{checkingUpdate?'Memeriksa…':'Cek update'}</button>{updateStatus&&<p className="about-update-status" role="status">{updateStatus}</p>}<small>BBM Classic · Versi {APP_VERSION}</small></section>}{tab==='settings'&&<section className="settingspanel"><div className="heading"><div><h2>Pengaturan</h2><p>Pengaturan akun BBM Classic.</p></div><Settings/></div><div className="settings-card notification-settings"><div className="notify-section-head"><div><h3>Notifikasi pesan</h3><p>Atur pemberitahuan saat ada pesan masuk.</p></div><span className={notificationSettings.enabled?'notify-status is-on':'notify-status'}>{notificationSettings.enabled?'Aktif':'Nonaktif'}</span></div><div className="notify-row"><div className="notify-label"><Bell/><div><b>Notifikasi</b><small>Tampilkan pemberitahuan pesan baru</small></div></div><button type="button" role="switch" aria-checked={notificationSettings.enabled} className={notificationSettings.enabled?'notify-switch is-on':'notify-switch'} onClick={()=>updateNotificationSettings({enabled:!notificationSettings.enabled})}><span></span></button></div><div className={notificationSettings.enabled?'notify-options':'notify-options is-disabled'}><div className="notify-row"><div className="notify-label"><Vibrate/><div><b>Getar</b><small>Getarkan perangkat saat pesan masuk</small></div></div><button type="button" role="switch" aria-checked={notificationSettings.vibration} className={notificationSettings.vibration?'notify-switch is-on':'notify-switch'} disabled={!notificationSettings.enabled} onClick={()=>updateNotificationSettings({vibration:!notificationSettings.vibration})}><span></span></button></div><div className="notify-sound-row"><div className="notify-label"><Volume2/><div><b>Nada notifikasi</b><small>Pilih suara pemberitahuan pesan</small></div></div><div className="notify-sound-controls"><select value={notificationSettings.sound} disabled={!notificationSettings.enabled} onChange={e=>updateNotificationSettings({sound:e.target.value})}><option value="classic">Klasik</option><option value="digital">Digital</option><option value="bell">Lonceng</option><option value="silent">Senyap</option></select><button type="button" className="notify-preview" disabled={!notificationSettings.enabled||notificationSettings.sound==='silent'} onClick={()=>playNotificationTone(notificationSettings.sound)}>Coba</button></div></div></div><p className="notify-footnote">Pengaturan ini tersimpan di perangkat. Izin notifikasi juga harus diizinkan pada pengaturan Android.</p></div><div className="settings-card privacy-settings"><div className="notify-section-head"><div><h3>Privasi</h3><p>Atur informasi yang dapat dilihat teman.</p></div><span className="notify-status">Akun</span></div><div className="notify-row"><div className="notify-label"><Clock3/><div><b>Tampilkan Last Seen</b><small>{profile?.show_last_seen===false?'Teman tidak dapat melihat waktu terakhir online.':'Teman dapat melihat waktu terakhir online.'}</small></div></div><button type="button" role="switch" aria-checked={profile?.show_last_seen!==false} className={profile?.show_last_seen!==false?'notify-switch is-on':'notify-switch'} disabled={savingProfile} onClick={()=>updatePrivacySettings(profile?.show_last_seen===false)}><span></span></button></div><p className="notify-footnote">Jika dimatikan, waktu terakhir online Anda tidak ditampilkan kepada teman. Status Online saat sedang menggunakan aplikasi tetap dapat terlihat.</p></div><div className="settings-card theme-settings"><div className="theme-category"><div className="theme-category-title"><h3>Tema</h3><p>Pilih tampilan aplikasi.</p></div><div className="theme-options"><button className={theme==='light'?'theme-option selected':'theme-option'} onClick={()=>setTheme('light')}><span className="theme-preview theme-preview-light"><span></span><i></i><i></i></span><b>Terang</b>{theme==='light'&&<Check size={18}/>}</button><button className={theme==='dark'?'theme-option selected':'theme-option'} onClick={()=>setTheme('dark')}><span className="theme-preview theme-preview-dark"><span></span><i></i><i></i></span><b>Gelap</b>{theme==='dark'&&<Check size={18}/>}</button></div></div></div></section>}</main>{cropPreview&&<div className="avatar-crop-backdrop"><section className="avatar-crop-dialog" role="dialog" aria-modal="true" aria-label="Atur foto profil"><div className="avatar-crop-heading"><div><h3>Atur Foto Profil</h3><p>Geser foto untuk mengatur posisi</p></div><button type="button" aria-label="Tutup" onClick={cancelAvatarCrop} disabled={avatarUploading}><X size={20}/></button></div><div className="avatar-crop-stage" onPointerDown={startCropDrag} onPointerMove={moveCropDrag} onPointerUp={endCropDrag} onPointerCancel={endCropDrag}><img ref={cropImageRef} src={cropPreview} alt="Pratinjau crop foto profil" onLoad={onCropImageLoad} draggable="false" style={cropDims?{width:cropDims.width*cropDims.baseScale,height:cropDims.height*cropDims.baseScale,transform:`translate(calc(-50% + ${cropOffset.x}px),calc(-50% + ${cropOffset.y}px)) scale(${cropZoom})`}:{}}/><div className="avatar-crop-guide"/></div><div className="avatar-crop-zoom"><span>−</span><input aria-label="Perbesar foto" type="range" min="1" max="3" step=".01" value={cropZoom} onChange={e=>changeCropZoom(e.target.value)} disabled={!cropDims||avatarUploading}/><span>+</span></div><p className="avatar-crop-hint">Atur posisi dan ukuran foto di dalam lingkaran</p><div className="avatar-crop-actions"><button type="button" className="avatar-crop-cancel" onClick={cancelAvatarCrop} disabled={avatarUploading}>Batal</button><button type="button" className="avatar-crop-use" onClick={saveCroppedAvatar} disabled={!cropDims||avatarUploading}>{avatarUploading?'Mengunggah…':'Gunakan Foto'}</button></div></section></div>}<footer>BBM Classic • {friends.length} kontak</footer></div>;
}
createRoot(document.getElementById('root')).render(<App/>);