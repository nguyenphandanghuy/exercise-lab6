import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { mergePostDelta, usePusherDelta } from '../hooks/usePusherDelta';
import { postDraftSchema } from '../schemas/post';
import type { PostItem } from '../types/post';

const INITIAL_POSTS: PostItem[] = [
  {
    _id: 'post-001',
    author: 'System Log',
    caption: 'Bài mẫu kiểm tra key ổn định và đồng bộ delta theo _id.',
    likes: 2,
    liked: false,
    createdAt: '2026-12-18T14:00:00.000Z',
  },
];

export function PostFeed() {
  const captionId = useId();
  const mediaId = useId();
  const objectUrlsRef = useRef<string[]>([]);

  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [error, setError] = useState<string | null>(null);

  const handleIncomingDelta = useCallback((incoming: PostItem) => {
    setPosts((prev) => mergePostDelta(prev, incoming));
  }, []);

  usePusherDelta('lab6-feed', 'new-post', handleIncomingDelta);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formEl = e.currentTarget;
    // Sử dụng native browser FormData để trình duyệt tự tạo multipart boundary
    const formData = new FormData(formEl);
    const rawCaption = formData.get('caption');
    const caption = typeof rawCaption === 'string' ? rawCaption : '';
    const rawMedia = formData.get('media');
    const mediaFile = rawMedia instanceof File && rawMedia.size > 0 ? rawMedia : null;

    const parsed = postDraftSchema.safeParse({ caption, mediaFile });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dữ liệu bài viết không hợp lệ');
      return;
    }

    let mediaUrl: string | undefined;
    let mediaName: string | undefined;
    if (parsed.data.mediaFile) {
      mediaUrl = URL.createObjectURL(parsed.data.mediaFile);
      mediaName = parsed.data.mediaFile.name;
      objectUrlsRef.current.push(mediaUrl);
    }

    const nextPost: PostItem = {
      _id: `post-${crypto.randomUUID().slice(0, 8)}`,
      author: 'Bạn',
      caption: parsed.data.caption,
      mediaUrl,
      mediaName,
      likes: 0,
      liked: false,
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) => mergePostDelta(prev, nextPost));
    formEl.reset();
  }

  function handleToggleLike(postId: string) {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId
          ? {
              ...post,
              liked: !post.liked,
              likes: post.liked ? post.likes - 1 : post.likes + 1,
            }
          : post
      )
    );
  }

  function handleSimulateNewDelta() {
    const newPost: PostItem = {
      _id: `delta-${crypto.randomUUID().slice(0, 6)}`,
      author: 'Realtime Feed',
      caption: 'Bài viết mới đến từ sự kiện delta (không refetch toàn bộ /posts).',
      likes: 1,
      liked: false,
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => mergePostDelta(prev, newPost));
  }

  function handleSimulateDuplicateId() {
    setPosts((prev) => {
      const first = prev[0];
      if (!first) return prev;
      return mergePostDelta(prev, {
        ...first,
        caption: `${first.caption} [delta updated]`,
      });
    });
  }

  return (
    <section aria-label="Bảng tin Exercise 0.2" style={{ marginTop: 24 }}>
      <h2>Feed Hygiene (Native FormData &amp; Delta Sync)</h2>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor={captionId}>Nội dung bài viết</label>
          <input id={captionId} name="caption" type="text" placeholder="Nhập nội dung..." />
        </div>

        <div>
          <label htmlFor={mediaId}>Ảnh đính kèm (JPEG/PNG/WebP, ≤ 5MB)</label>
          <input id={mediaId} name="media" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>

        {error && <p role="alert">{error}</p>}

        <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="submit">Đăng bài (FormData)</button>
          <button type="button" onClick={handleSimulateNewDelta}>
            Giả lập delta mới
          </button>
          <button type="button" onClick={handleSimulateDuplicateId}>
            Giả lập trùng _id (dedupe)
          </button>
        </div>
      </form>

      <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
        {posts.map((post) => (
          <article
            key={post._id}
            style={{ border: '1px solid #ccc', padding: 12, borderRadius: 6 }}
          >
            <p>
              <strong>{post.author}</strong> — <code>{post._id}</code>
            </p>
            <p>{post.caption}</p>
            {post.mediaUrl && (
              <img
                src={post.mediaUrl}
                alt={post.mediaName ?? 'Ảnh bài viết'}
                style={{ maxWidth: 280, display: 'block', marginBottom: 8 }}
              />
            )}
            <button
              type="button"
              className="post__option"
              aria-pressed={post.liked}
              aria-label={post.liked ? `Bỏ thích bài ${post._id}` : `Thích bài ${post._id}`}
              onClick={() => handleToggleLike(post._id)}
            >
              {post.liked ? 'Đã thích' : 'Thích'} ({post.likes})
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}