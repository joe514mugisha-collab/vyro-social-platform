import Nav from "./nav";
import AuthGuard from "./auth-guard";
export default function PlaceholderPage({title,description}){return <AuthGuard><div className="app-shell"><Nav active={title}/><main className="main"><div className="topline"><h1>{title}</h1></div><section className="card empty"><h2>{title} is coming together</h2><p>{description}</p><p className="small">This section is a starter page and is not fully functional yet.</p></section></main></div></AuthGuard>}
