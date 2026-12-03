import React,{createContext,useCallback,useContext,useEffect,useState} from 'react';
import {apiRequest,base44,getToken,setToken} from '@/api/base44Client';
const AuthContext=createContext(null);
const NEXUS_API=(import.meta.env.VITE_NEXUS_AUTH_API_URL||'http://localhost:4000').replace(/\/+$/,'');
async function nexusRequest(path,body) {
  const response=await fetch(`${NEXUS_API}/api/auth/${path}`,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload.error||'Nexus Gate could not complete authentication.');
  return payload;
}
export function AuthProvider({children}) {
  const [user,setUser]=useState(null);
  const [isLoadingAuth,setIsLoadingAuth]=useState(true);
  const [authError,setAuthError]=useState(null);
  const [appPublicSettings]=useState({authentication:'nexus-gate'});
  const checkAppState=useCallback(async()=>{
    const token=getToken();
    if(!token){setUser(null);setIsLoadingAuth(false);return;}
    setIsLoadingAuth(true);
    try{const current=await base44.auth.me();setUser(current);setAuthError(null);}
    catch(error){setToken(null);setUser(null);if(error.status!==401)setAuthError({type:'unknown',message:error.message});}
    finally{setIsLoadingAuth(false);}
  },[]);
  useEffect(()=>{checkAppState();},[checkAppState]);
  const finishCentralSignIn=useCallback(async result=>{
    if(!result?.accessToken)throw new Error('Nexus Gate did not return an access token.');
    setToken(result.accessToken);
    try{const current=await base44.auth.me();setUser(current);setAuthError(null);return current;}
    catch(error){setToken(null);setUser(null);throw error;}
  },[]);
  const login=useCallback(async credentials=>finishCentralSignIn(await nexusRequest('login',credentials)),[finishCentralSignIn]);
  const register=useCallback(async details=>finishCentralSignIn(await nexusRequest('register',details)),[finishCentralSignIn]);
  const signInWithGoogle=useCallback(async credential=>finishCentralSignIn(await nexusRequest('google',{credential})),[finishCentralSignIn]);
  const logout=useCallback(async()=>{try{await base44.auth.logout();}catch{}finally{setToken(null);setUser(null);window.location.assign('/login');}},[]);
  const navigateToLogin=useCallback(()=>base44.auth.redirectToLogin(),[]);
  return <AuthContext.Provider value={{user,isAuthenticated:!!user,isLoadingAuth,isLoadingPublicSettings:false,authError,appPublicSettings,logout,navigateToLogin,checkAppState,login,register,signInWithGoogle}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used within an AuthProvider');return value;}
