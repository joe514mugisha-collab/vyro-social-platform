
"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  Heart,
  MessageCircle,
  Send,
  RefreshCw
} from "lucide-react";
import { supabase } from "../lib/supabase";

const initialState = {
  posts: [],
  user: null,
  body: "",
  loading: true,
  refreshing: false,
  posting: false,
  liking: [],
  error: ""
};

function feedReducer(state, action) {
  switch (action.type) {
    case "SET_USER":
      return { ...state, user: action.payload };

    case "SET_BODY":
      return { ...state, body: action.payload };

    case "LOAD_START":
      return {
        ...state,
        loading: state.posts.length === 0,
        refreshing: state.posts.length > 0,
        error: ""
      };

    case "LOAD_SUCCESS":
      return {
        ...state,
        posts: action.payload,
        loading: false,
        refreshing: false,
        error: ""
      };

    case "LOAD_ERROR":
      return {
        ...state,
        loading: false,
        refreshing: false,
        error: action.payload
      };

    case "POST_START":
      return { ...state, posting: true, error: "" };

    case "POST_SUCCESS":
      return { ...state, body: "" };

    case "POST_END":
      return { ...state, posting: false };

    case "LIKE_START":
      return {
        ...state,
        liking: [...state.liking, action.payload],
        posts: state.posts.map(post =>
          post.id === action.payload
            ? { ...post, liked: true }
            : post
        ),
        error: ""
      };

    case "LIKE_SUCCESS":
      return {
        ...state,
        liking: state.liking.filter(id => id !== action.payload)
      };

    case "LIKE_ERROR":
      return {
        ...state,
        liking: state.liking.filter(id => id !== action.payload.id),
        posts: state.posts.map(post =>
          post.id === action.payload.id
            ? { ...post, liked: false }
            : post
        ),
        error: action.payload.error
      };

    case "SET_ERROR":
      return { ...state, error: action.payload };

    default:
      return state;
  }
}

export default function Feed() {
  const [state, dispatch] = useReducer(feedReducer, initialState);

  const requestId = useRef(0);
  const mounted = useRef(false);
  const likingIds = useRef(new Set());

  const {
    posts,
    user,
    body,
    loading,
    refreshing,
    posting,
    liking,
    error
  } = state;

  const load = useCallback(async () => {
    if (!supabase) {
      dispatch({
        type: "LOAD_ERROR",
        payload: "Supabase connection is unavailable."
      });
      return;
    }

    const currentRequest = ++requestId.current;
    dispatch({ type: "LOAD_START" });

    try {
      const {
        data: { user: currentUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      const { data, error: fetchError } = await supabase
        .from("posts")
        .select(`
          id,
          body,
          author_id,
          media_url,
          profiles!posts_author_id_fkey (
            display_name,
            username,
            avatar_url
          )
        `)
        .order("created_at", { ascending: false })
        .limit(30);

      if (fetchError) throw fetchError;

      if (!mounted.current || currentRequest !== requestId.current) {
        return;
      }

      dispatch({ type: "SET_USER", payload: currentUser });
      dispatch({ type: "LOAD_SUCCESS", payload: data || [] });

    } catch (err) {
      if (mounted.current && currentRequest === requestId.current) {
        dispatch({
          type: "LOAD_ERROR",
          payload: err.message || "Unable to load your feed."
        });
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();

    return () => {
      mounted.current = false;
      requestId.current++;
    };
  }, [load]);

  async function publish() {
    if (!user) {
      dispatch({
        type: "SET_ERROR",
        payload: "Please sign in before publishing."
      });
      return;
    }

    const content = body.trim();

    if (!content || posting) return;

    dispatch({ type: "POST_START" });

    try {
      const { error: insertError } = await supabase
        .from("posts")
        .insert({
          body: content,
          author_id: user.id
        });

      if (insertError) throw insertError;

      dispatch({ type: "POST_SUCCESS" });
      await load();

    } catch (err) {
      dispatch({
        type: "SET_ERROR",
        payload: err.message || "Unable to publish your post."
      });
    } finally {
      dispatch({ type: "POST_END" });
    }
  }

  async function like(post) {
    if (!user) {
      dispatch({
        type: "SET_ERROR",
        payload: "Please sign in to like posts."
      });
      return;
    }

    if (post.liked || likingIds.current.has(post.id)) return;

    likingIds.current.add(post.id);
    dispatch({ type: "LIKE_START", payload: post.id });

    try {
      const { error: likeError } = await supabase
        .from("likes")
        .insert({
          post_id: post.id,
          user_id: user.id
        });

      if (likeError) throw likeError;

      dispatch({ type: "LIKE_SUCCESS", payload: post.id });

    } catch (err) {
      dispatch({
        type: "LIKE_ERROR",
        payload: {
          id: post.id,
          error: err.message || "Unable to like this post."
        }
      });
    } finally {
      likingIds.current.delete(post.id);
    }
  }

  if (loading) {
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
            onChange={event =>
              dispatch({
                type: "SET_BODY",
                payload: event.target.value
              })
            }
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
            <RefreshCw size={14} /> Retry
          </button>
        </section>
      )}

      {refreshing && (
        <div className="muted small">Refreshing feed...</div>
      )}

      {posts.map(post => (
        <article className="card" key={post.id}>
          <div className="post-head">
            {post.profiles?.avatar_url ? (
              <img
                src={post.profiles.avatar_url}
                alt=""
                className="avatar"
              />
            ) : (
              <div className="avatar">
                {(post.profiles?.display_name || "V")[0].toUpperCase()}
              </div>
            )}

            <div>
              <b>{post.profiles?.display_name || "VYRO member"}</b>
              <div className="muted small">
                @{post.profiles?.username || "member"}
              </div>
            </div>
          </div>

          <div className="post-content">{post.body}</div>

          {post.media_url && (
            <img
              src={post.media_url}
              alt="Post media"
              className="post-media"
            />
          )}

          <div className="post-actions">
            <button
              className={post.liked ? "liked" : ""}
              disabled={liking.includes(post.id) || post.liked}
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

      {!posts.length && !error && (
        <section className="card empty">
          Your feed is ready. Be the first to share a post.
        </section>
      )}
    </>
  );
}
