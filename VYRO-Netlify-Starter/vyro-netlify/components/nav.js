 "use client";
import Link from "next/link";
import { Home,Compass,Users,MessageCircle,Bell,Settings } from "lucide-react";
const items=[["Feed","/feed",Home],["Discover","/discover",Compass],["Spaces","/spaces",Users],["Messages","/messages",MessageCircle],["Notifications","/notifications",Bell],["Settings","/settings",Settings]];
export default function Nav({active}) {return <><aside className="sidebar"><div className="brand">VYRO<span>.</span></div><nav className="nav">{items.map(([name,href,Icon])=><Link className={active===name?"active":""} href={href} key={name}><Icon/>{name}</Link>)}</nav><div className="side-bottom"><div className="profile-mini"><div className="avatar">V</div><div><b>VYRO member</b><div className="muted small">@yourspace</div></div></div><p className="muted small">Powered by BABA DEVELOPERS</p></div></aside><nav className="mobile-nav">{items.slice(0,5).map(([name,href,Icon])=><Link href={href} key={name} aria-label={name}><Icon/></Link>)}</nav></>}
