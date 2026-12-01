
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import './style.css';

const supabase=createClient(
'https://gttpibyjxjnapbypiztn.supabase.co',
'sb_publishable__tTK1UBaGO8Lz1AL9X9v2g_XgDyPnvD'
);

function App(){
 const [session,setSession]=useState(null);
 const [profile,setProfile]=useState(null);
 const [mode,setMode]=useState('login');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [name,setName]=useState('');
 const [msg,setMsg]=useState('');
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  supabase.auth.getSession().then(({data})=>setSession(data.session));
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>setSession(s));
  return ()=>subscription.unsubscribe();
 },[]);

 useEffect(()=>{
  if(session) loadProfile();
 },[session]);

 async function loadProfile(){
  const {data,error}=await supabase.from('profiles')
   .select('*').eq('id',session.user.id).single();
  if(data)setProfile(data);
  if(error)setMsg(error.message);
 }

 async function submit(){
  setBusy(true);setMsg('');
  try{
   if(!email.trim()||!password)throw Error('Email dan password wajib diisi.');
   if(password.length<6)throw Error('Password minimal 6 karakter.');
   if(mode==='signup'){
    const {data,error}=await supabase.auth.signUp({
     email:email.trim(),password,
     options:{data:{display_name:name.trim()||'BBM User'}}
    });
    if(error)throw error;
    setMsg(data.session?'Akun berhasil dibuat!':'Registrasi berhasil. Periksa email verifikasi.');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
   }
  }catch(e){setMsg(e.message)}
  setBusy(false);
 }

 async function logout(){
  await supabase.auth.signOut();
  setProfile(null);setMsg('');
 }

 const box={maxWidth:420,margin:'auto',padding:24};
 const input={width:'100%',padding:14,margin:'8px 0',border:'1px solid #ddd',borderRadius:10,fontSize:16,boxSizing:'border-box'};
 const btn={width:'100%',padding:14,background:'#1687d9',color:'white',border:0,borderRadius:10,fontSize:16,fontWeight:'bold',marginTop:12};

 if(!session)return <div style={{minHeight:'100vh',background:'#eaf3f9',paddingTop:60}}>
  <div style={{...box,background:'white',borderRadius:20,boxShadow:'0 8px 30px #0001'}}>
   <div style={{textAlign:'center'}}>
    <div style={{background:'#1687d9',color:'white',width:65,height:65,borderRadius:18,margin:'auto',display:'grid',placeItems:'center',fontSize:25,fontWeight:900}}>BB</div>
    <h1 style={{color:'#1687d9'}}>BBM Classic</h1>
    <p>Classic Messenger</p>
   </div>
   <div style={{display:'flex',gap:8}}>
    <button style={{...btn,background:mode==='login'?'#1687d9':'#aaa'}} onClick={()=>setMode('login')}>Login</button>
    <button style={{...btn,background:mode==='signup'?'#1687d9':'#aaa'}} onClick={()=>setMode('signup')}>Daftar</button>
   </div>
   {mode==='signup'&&<input style={input} placeholder="Nama tampilan" value={name} onChange={e=>setName(e.target.value)}/>}
   <input style={input} type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
   <input style={input} type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()}/>
   <button style={btn} disabled={busy} onClick={submit}>{busy?'Memproses...':mode==='login'?'Login':'Buat akun'}</button>
   {msg&&<p style={{padding:12,background:'#f1f5f9',borderRadius:10,overflowWrap:'anywhere'}}>{msg}</p>}
   <p style={{textAlign:'center',fontSize:12,color:'#777'}}>BBM Classic</p>
  </div>
 </div>;

 return <div style={{minHeight:'100vh',background:'#eaf3f9',paddingTop:40}}>
  <div style={{...box,background:'white',borderRadius:20}}>
   <div style={{textAlign:'center'}}>
    <div style={{background:'#1687d9',color:'white',width:65,height:65,borderRadius:18,margin:'auto',display:'grid',placeItems:'center',fontSize:25,fontWeight:900}}>BB</div>
    <h1 style={{color:'#1687d9'}}>BBM Classic</h1>
   </div>
   <h2 style={{textAlign:'center'}}>{profile?.display_name||'Pengguna BBM'}</h2>
   <p style={{textAlign:'center'}}>{session.user.email}</p>
   <div style={{background:'#eaf3f9',padding:20,borderRadius:14,textAlign:'center',margin:'24px 0'}}>
    <small>PIN BBM ANDA</small>
    <h1 style={{letterSpacing:4,color:'#1687d9'}}>{profile?.bbm_pin||'...'}</h1>
   </div>
   <p>Status: {profile?.status_text||'Hey there! I am using BBM Classic.'}</p>
   <button style={btn} onClick={logout}>Logout</button>
   {msg&&<p>{msg}</p>}
  </div>
 </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
