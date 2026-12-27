
"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart, MessageCircle, Send, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [body, setBody] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [liking, setLiking] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (!supabase) {
        throw new Error("Supabase connection is unavailable.");
      }

      const {
        data: { user: currentUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      setUser(currentUser);

      const { data, error: fetchError } = await supabase
        .from("posts")
        .select(`
          id,
          body,
          author_id,
          media_url,
          profiles!posts_author_id_fkey (
            full_name,
            username
          )
        `)
        .order("id", { ascending: false })
        .limit(30);

      if (fetchError) throw fetchError;

      setPosts(data || []);
    } catch (err) {
      setError(err.message || "Unable to load your feed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function publish() {
    if (!user) {
      setError("Please sign in before publishing.");
      return;
    }

    if (!body.trim() || posting) return;

    setPosting(true);
    setError("");

    try {
      const { error: insertError } = await supabase
        .from("posts")
        .insert({
          body: body.trim(),
          author_id: user.id
        });

      if (insertError) throw insertError;

      setBody("");
      await load();
    } catch (err) {
      setError(err.message || "Your post could not be published.");
    } finally {
      setPosting(false);
    }
  }

  async function like(post) {
    if (!user) {
      setError("Please sign in to like posts.");
      return;
    }

    if (liking.includes(post.id)) return;

    setLiking(current => [...current, post.id]);
    setError("");

    try {
      const { error: likeError } = await supabase
        .from("likes")
        .insert({
          post_id: post.id,
          user_id: user.id
        });

      if (likeError) throw likeError;

      setPosts(current =>
        current.map(item =>
          item.id === post.id
            ? { ...item, liked: true }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to like this post.");
    } finally {
      setLiking(current =>
        current.filter(id => id !== post.id)
      );
    }
  }

  if (loading && posts.length === 0) {
    return (
      <section className="card">
        <div className="empty">Loading your VYRO feed...</div>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <div className="composer">
          <div className="avatar">
            {(user?.email || "V")[0].toUpperCase()}
          </div>

          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="What's happening in your world?"
            disabled={posting}
          />
        </div>

        <div className="composer-foot">
          <span className="muted small">
            Share something meaningful.
          </span>

          <button
            className="primary"
            onClick={publish}
            disabled={posting || !body.trim()}
          >
            {posting ? "Publishing..." : "Post"}
            <Send size={14} />
          </button>
        </div>
      </section>

      {error && (
        <section className="card notice">
          <p>{error}</p>
          <button onClick={load}>
            <RefreshCw size={14} /> Try again
          </button>
        </section>
      )}

      {loading && posts.length > 0 && (
        <div className="empty">Refreshing feed...</div>
      )}

      {posts.map(post => (
        <article className="card" key={post.id}>
          <div className="post-head">
            <div className="avatar">
              {(post.profiles?.full_name || "V")[0].toUpperCase()}
            </div>

            <div>
              <b>{post.profiles?.full_name || "VYRO member"}</b>
              <div className="muted small">
                @{post.profiles?.username || "member"}
              </div>
            </div>
          </div>

          <div className="post-content">{post.body}</div>

          <div className="post-actions">
            <button
              className={post.liked ? "liked" : ""}
              disabled={liking.includes(post.id)}
              onClick={() => like(post)}
            >
              <Heart size={17} />
              {liking.includes(post.id) ? "Liking..." : "Like"}
            </button>

            <button disabled>
              <MessageCircle size={17} /> Comment
            </button>
          </div>
        </article>
      ))}

      {!loading && posts.length === 0 && !error && (
        <section className="card empty">
          Your feed is ready. Be the first to share a post.
        </section>
      )}
    </>
  );
}


