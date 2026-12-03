import {useCallback,useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Code2,Loader2,LogIn,UserPlus} from 'lucide-react';
import {useAuth} from '@/lib/AuthContext';
import AuthLayout from '@/components/AuthLayout';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';

export default function Login(){
 const {login,register,signInWithGoogle}=useAuth();
 const navigate=useNavigate();
 const googleButton=useRef(null);
 const [mode,setMode]=useState('login'),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const finish=useCallback(()=>{const target=new URLSearchParams(window.location.search).get('returnTo');let destination='/';try{const parsed=new URL(target||'/',window.location.origin);if(parsed.origin===window.location.origin)destination=parsed.pathname+parsed.search+parsed.hash;}catch{}navigate(destination);},[navigate]);
 useEffect(()=>{
  const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID;if(!clientId)return;
  const render=()=>{if(!window.google?.accounts?.id||!googleButton.current)return;
   window.google.accounts.id.initialize({client_id:clientId,auto_select:false,callback:async response=>{
    setBusy(true);setError('');try{await signInWithGoogle(response.credential);finish();}catch(err){setError(err.message||'Google sign-in failed.');}finally{setBusy(false);}
   }});
   window.google.accounts.id.renderButton(googleButton.current,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',width:320});
  };
  if(window.google?.accounts?.id){render();return;}
  let script=document.getElementById('google-identity-services');
  if(!script){script=document.createElement('script');script.id='google-identity-services';script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;document.head.appendChild(script);}
  script.addEventListener('load',render);return()=>script.removeEventListener('load',render);
 },[signInWithGoogle,finish]);
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{if(mode==='register')await register({name,email,password});else await login({email,password});finish();}catch(err){setError(err.message||'Unable to authenticate.');}finally{setBusy(false);}};
 return <AuthLayout icon={mode==='login'?LogIn:UserPlus} title={mode==='login'?'Welcome back':'Create your account'} subtitle="One Wajeeh Codes account for ForgeFlow and your other apps." footer={<span>{mode==='login'?"New to Wajeeh Codes? ":"Already have an account? "}<button className="font-semibold text-primary hover:underline" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Create an account':'Sign in'}</button></span>}>
  <div ref={googleButton} className="flex justify-center min-h-10 mb-4"/>
  {!import.meta.env.VITE_GOOGLE_CLIENT_ID&&<p className="text-xs text-center text-muted-foreground mb-4">Google sign-in appears after the Google Client ID is configured.</p>}
  <div className="flex items-center gap-3 my-4 text-xs text-muted-foreground"><span className="h-px bg-border flex-1"/><span>OR CONTINUE WITH EMAIL</span><span className="h-px bg-border flex-1"/></div>
  <form onSubmit={submit} className="space-y-4">
   {mode==='register'&&<div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={80}/></div>}
   <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
   <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==='register'?10:1} maxLength={128}/>{mode==='register'&&<p className="text-xs text-muted-foreground">Use 10 to 128 characters.</p>}</div>
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
   <Button type="submit" className="w-full" disabled={busy}>{busy?<Loader2 className="w-4 h-4 mr-2 animate-spin"/>:<Code2 className="w-4 h-4 mr-2"/>}{mode==='login'?'Sign in':'Create account'}</Button>
  </form>
  <p className="text-xs text-muted-foreground text-center mt-5">Your sign-in is securely handled by Nexus Gate.</p>
  <div className="text-center mt-4"><Link to="/" className="text-xs text-muted-foreground hover:text-primary">Back to Explore</Link></div>
 </AuthLayout>;
}
