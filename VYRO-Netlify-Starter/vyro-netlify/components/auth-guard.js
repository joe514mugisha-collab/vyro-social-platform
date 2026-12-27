 "use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
export default function AuthGuard({children}) {
 const router=useRouter();const [ready,setReady]=useState(false);
 useEffect(()=>{let alive=true;if(!supabase){setReady(true);return;}supabase.auth.getSession().then(({data})=>{if(!data.session)router.replace("/login");else if(alive)setReady(true)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,session)=>{if(!session)router.replace("/login")});return()=>{alive=false;subscription.unsubscribe()}},[router]);
 if(!ready)return <div className="empty">Loading VYRO…</div>;
 if(!supabase)return <div className="empty">Connect Supabase by adding the required environment variables in Netlify.</div>;
 return children;
}
