 "use client";
import Nav from "../../components/nav";
import AuthGuard from "../../components/auth-guard";
import {useTheme} from "../../components/theme-provider";
import {supabase} from "../../lib/supabase";
export default function Page(){const {theme,setTheme}=useTheme();return <AuthGuard><div className="app-shell"><Nav active="Settings"/><main className="main"><div className="topline"><h1>Settings</h1></div><section className="card"><h3>Appearance</h3><div className="settings-row"><div><b>Theme</b><div className="muted small">Choose how VYRO looks on this device.</div></div><select value={theme} onChange={e=>setTheme(e.target.value)}><option value="system">System default</option><option value="light">Light mode</option><option value="dark">Dark mode</option></select></div><div className="settings-row"><div><b>Account</b><div className="muted small">Sign out of your account.</div></div><button className="ghost-btn" onClick={async()=>{await supabase?.auth.signOut();location.href="/login"}}>Sign out</button></div></section></main></div></AuthGuard>}
