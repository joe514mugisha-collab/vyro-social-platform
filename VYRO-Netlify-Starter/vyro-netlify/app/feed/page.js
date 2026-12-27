import Nav from "../../components/nav";
import AuthGuard from "../../components/auth-guard";
import Feed from "../../components/feed";
export default function FeedPage(){return <AuthGuard><div className="app-shell"><Nav active="Feed"/><main className="main"><div className="topline"><h1>Your feed</h1><span className="muted small">A little more connected.</span></div><Feed/></main><aside className="rightbar"><div className="right-card"><h3>Welcome to VYRO</h3><p className="muted">A place for ideas, communities, and meaningful conversations.</p></div><div className="right-card"><h3>Trending spaces</h3><div className="trend"># Creators corner</div><div className="trend"># Student life</div><div className="trend"># Technology</div></div></aside></div></AuthGuard>}
