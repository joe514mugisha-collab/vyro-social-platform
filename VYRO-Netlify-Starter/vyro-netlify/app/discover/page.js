
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Compass,
  TrendingUp,
  Users,
  UserPlus,
  UserCheck,
  RefreshCw,
  Heart,
  MessageCircle,
  Sparkles
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function initials(name) {
  return (name || "V")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();
}

function timeAgo(date) {
  if (!date) return "";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

  if (!Number.isFinite(seconds)) return "";
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return new Date(date).toLocaleDateString();
}

function Avatar({ profile, size = 44 }) {
  const name = profile?.display_name || profile?.username || "VYRO member";

  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        overflow: "hidden",
        fontSize: size > 45 ? 17 : 14
      }}
    >
      {profile?.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt={name}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "50%"
          }}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

export default function DiscoverPage() {
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [trending, setTrending] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const loadDiscover = useCallback(async () => {
    if (!supabase) {
      setError("Supabase connection is unavailable.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setError("");
    setRefreshing(true);

    try {
      const {
        data: { user: currentUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      setUser(currentUser);

      let following = [];

      if (currentUser) {
        const { data: followData, error: followError } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", currentUser.id);

        if (followError) throw followError;

        following = (followData || []).map(item => item.following_id);
      }

      setFollowingIds(following);

      const [postsResult, profilesResult] = await Promise.all([
        supabase
          .from("posts")
          .select(`
            id,
            body,
            author_id,
            media_url,
            media_type,
            visibility,
            created_at,
            profiles!posts_author_id_fkey (
              display_name,
              username,
              avatar_url
            ),
            likes(count),
            comments(count)
          `)
          .eq("visibility", "public")
          .order("created_at", { ascending: false })
          .limit(40),

        supabase
          .from("profiles")
          .select(`
            id,
            username,
            display_name,
            bio,
            avatar_url,
            is_private
          `)
          .eq("is_private", false)
          .order("created_at", { ascending: false })
          .limit(30)
      ]);

      if (postsResult.error) throw postsResult.error;
      if (profilesResult.error) throw profilesResult.error;

      const rankedPosts = (postsResult.data || [])
        .map(post => ({
          ...post,
          likeCount: post.likes?.[0]?.count || 0,
          commentCount: post.comments?.[0]?.count || 0
        }))
        .sort((a, b) => {
          if (b.likeCount !== a.likeCount) {
            return b.likeCount - a.likeCount;
          }

          return new Date(b.created_at) - new Date(a.created_at);
        })
        .slice(0, 12);

      setTrending(rankedPosts);

      const creators = (profilesResult.data || [])
        .filter(profile =>
          profile.id !== currentUser?.id &&
          !following.includes(profile.id)
        )
        .slice(0, 12);

      setSuggested(creators);
    } catch (err) {
      setError(err.message || "Unable to load Discover.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDiscover();
  }, [loadDiscover]);

  // Search public profiles by username or display name.
  useEffect(() => {
    let cancelled = false;

    const term = search.trim();

    if (term.length < 2) {
      setSearchResults([]);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    const safeTerm = term
      .replace(/[,%()_*]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!safeTerm) return;

    setSearchLoading(true);
    setSearchError("");

    const timer = setTimeout(async () => {
      try {
        const { data, error: searchFetchError } = await supabase
          .from("profiles")
          .select(`
            id,
            username,
            display_name,
            bio,
            avatar_url,
            is_private
          `)
          .eq("is_private", false)
          .or(
            `username.ilike.%${safeTerm}%,display_name.ilike.%${safeTerm}%`
          )
          .limit(12);

        if (searchFetchError) throw searchFetchError;

        if (!cancelled) {
          setSearchResults(data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(err.message || "Search failed.");
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  async function toggleFollow(profile) {
    if (!user) {
      setActionMessage("Please sign in to follow creators.");
      return;
    }

    if (busyId) return;

    const alreadyFollowing = followingIds.includes(profile.id);

    setBusyId(profile.id);
    setActionMessage("");

    try {
      if (alreadyFollowing) {
        const { error: deleteError } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", user.id)
          .eq("following_id", profile.id);

        if (deleteError) throw deleteError;

        setFollowingIds(current =>
          current.filter(id => id !== profile.id)
        );

        setSuggested(current =>
          [...current, profile].slice(0, 12)
        );
      } else {
        const { error: insertError } = await supabase
          .from("follows")
          .insert({
            follower_id: user.id,
            following_id: profile.id
          });

        if (insertError) throw insertError;

        setFollowingIds(current => [...current, profile.id]);

        setSuggested(current =>
          current.filter(item => item.id !== profile.id)
        );
      }
    } catch (err) {
      setActionMessage(err.message || "Unable to update your follow.");
    } finally {
      setBusyId(null);
    }
  }

  const displayedSearchResults = searchResults;

  if (loading) {
    return (
      <main className="main">
        <section className="card empty">
          <RefreshCw size={23} />
          <p>Preparing your VYRO Discover experience...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="main">
      <div className="topline">
        <div>
          <h1>Discover</h1>
          <p className="muted small" style={{ marginTop: 5 }}>
            Find conversations, creators and communities worth following.
          </p>
        </div>

        <button
          className="icon-btn"
          onClick={loadDiscover}
          disabled={refreshing}
          aria-label="Refresh Discover"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <section className="card notice">
          <p>{error}</p>
          <button className="primary" onClick={loadDiscover}>
            Try again
          </button>
        </section>
      )}

      {/* SEARCH */}
      <section className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Search size={21} color="var(--muted)" />

          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search people by name or username..."
            aria-label="Search VYRO creators"
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              color: "var(--text)",
              padding: "8px 0",
              minWidth: 0
            }}
          />
        </div>

        {search.trim().length >= 2 && (
          <div style={{ marginTop: 18 }}>
            <h3 style={{ font: "700 15px Manrope", marginBottom: 12 }}>
              Search results
            </h3>

            {searchLoading && (
              <p className="muted small">Searching creators...</p>
            )}

            {searchError && (
              <p className="muted small">{searchError}</p>
            )}

            {!searchLoading &&
              !searchError &&
              displayedSearchResults.length === 0 && (
                <p className="muted small">
                  No public creators found for "{search}".
                </p>
              )}

            {displayedSearchResults.map(profile => {
              const isFollowing = followingIds.includes(profile.id);

              return (
                <div
                  key={profile.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 0",
                    borderTop: "1px solid var(--line)"
                  }}
                >
                  <Avatar profile={profile} />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{profile.display_name || profile.username}</b>
                    <div className="muted small">
                      @{profile.username || "member"}
                    </div>
                    {profile.bio && (
                      <p className="muted small" style={{ margin: "5px 0 0" }}>
                        {profile.bio}
                      </p>
                    )}
                  </div>

                  {profile.id !== user?.id && (
                    <button
                      className={isFollowing ? "icon-btn" : "primary"}
                      onClick={() => toggleFollow(profile)}
                      disabled={busyId === profile.id}
                      style={{ whiteSpace: "nowrap" }}
                    >
                      {busyId === profile.id
                        ? "..."
                        : isFollowing
                          ? "Following"
                          : "Follow"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {actionMessage && (
        <div className="notice">{actionMessage}</div>
      )}

      {/* SUGGESTED CREATORS */}
      <section style={{ marginBottom: 27 }}>
        <div className="topline" style={{ marginBottom: 13 }}>
          <div>
            <h2 style={{ font: "800 19px Manrope", margin: 0 }}>
              Creators to follow
            </h2>
            <p className="muted small" style={{ marginTop: 5 }}>
              Discover people in the VYRO community.
            </p>
          </div>

          <UserPlus size={21} color="var(--accent)" />
        </div>

        {suggested.length === 0 ? (
          <section className="card empty">
            You're all caught up. New creators will appear here.
          </section>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 13
            }}
          >
            {suggested.map(profile => (
              <article className="card" key={profile.id}>
                <div style={{ display: "flex", gap: 11, alignItems: "center" }}>
                  <Avatar profile={profile} size={48} />
                  <div style={{ minWidth: 0 }}>
                    <b>
                      {profile.display_name || profile.username || "VYRO member"}
                    </b>
                    <div className="muted small">
                      @{profile.username || "member"}
                    </div>
                  </div>
                </div>

                <p
                  className="muted small"
                  style={{
                    minHeight: 35,
                    lineHeight: 1.5,
                    margin: "13px 0"
                  }}
                >
                  {profile.bio || "Discover this creator on VYRO."}
                </p>

                <button
                  className="primary"
                  onClick={() => toggleFollow(profile)}
                  disabled={busyId === profile.id}
                  style={{ width: "100%" }}
                >
                  <UserPlus size={15} />
                  {busyId === profile.id ? "Please wait..." : "Follow"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* TRENDING POSTS */}
      <section style={{ marginBottom: 28 }}>
        <div className="topline" style={{ marginBottom: 13 }}>
          <div>
            <h2 style={{ font: "800 19px Manrope", margin: 0 }}>
              Trending on VYRO
            </h2>
            <p className="muted small" style={{ marginTop: 5 }}>
              Public posts getting attention from the community.
            </p>
          </div>

          <TrendingUp size={22} color="var(--accent)" />
        </div>

        {trending.length === 0 ? (
          <section className="card empty">
            <Sparkles size={27} />
            <p>There are no public trending posts yet.</p>
            <Link href="/feed" className="auth-link">
              Visit your feed
            </Link>
          </section>
        ) : (
          trending.map(post => (
            <article className="card" key={post.id}>
              <div className="post-head">
                <Avatar profile={post.profiles} />

                <div style={{ minWidth: 0 }}>
                  <b>
                    {post.profiles?.display_name ||
                      post.profiles?.username ||
                      "VYRO member"}
                  </b>

                  <div className="muted small">
                    @{post.profiles?.username || "member"}
                    {" · "}
                    {timeAgo(post.created_at)}
                  </div>
                </div>
              </div>

              {post.body && (
                <div className="post-content">{post.body}</div>
              )}

              {post.media_url && (
                <img
                  src={post.media_url}
                  alt="Post media"
                  style={{
                    width: "100%",
                    maxHeight: 420,
                    objectFit: "cover",
                    borderRadius: 14,
                    marginTop: 8
                  }}
                />
              )}

              <div className="post-actions">
                <span className="muted small">
                  <Heart size={15} style={{ verticalAlign: "middle" }} />
                  {" "}{post.likeCount} likes
                </span>

                <span className="muted small">
                  <MessageCircle size={15} style={{ verticalAlign: "middle" }} />
                  {" "}{post.commentCount} comments
                </span>
              </div>
            </article>
          ))
        )}

        <div style={{ textAlign: "center", marginTop: 15 }}>
          <Link href="/feed" className="auth-link">
            Explore the full feed →
          </Link>
        </div>
      </section>

      {/* COMMUNITIES */}
      <section style={{ marginBottom: 25 }}>
        <div className="topline" style={{ marginBottom: 13 }}>
          <div>
            <h2 style={{ font: "800 19px Manrope", margin: 0 }}>
              Communities
            </h2>
            <p className="muted small" style={{ marginTop: 5 }}>
              Find people who share your interests.
            </p>
          </div>

          <Users size={22} color="var(--accent)" />
        </div>

        <section className="card">
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: "var(--surface2)",
                display: "grid",
                placeItems: "center",
                color: "var(--accent)",
                flexShrink: 0
              }}
            >
              <Users size={25} />
            </div>

            <div style={{ flex: 1 }}>
              <b>VYRO Communities</b>
              <p className="muted small" style={{ margin: "5px 0 0" }}>
                A place for shared interests, discussions and group activities.
              </p>
            </div>
          </div>

          <div className="notice" style={{ marginTop: 16 }}>
            Community creation and joining are coming soon.
          </div>
        </section>
      </section>

      <p
        className="muted small"
        style={{ textAlign: "center", padding: "10px 0 20px" }}
      >
        Discover more. Connect better. Welcome to VYRO.
      </p>
    </main>
  );
}
