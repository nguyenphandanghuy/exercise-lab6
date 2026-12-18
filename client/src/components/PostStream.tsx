import type { PostProps } from '../types/post';

interface PostStreamProps {
  posts: PostProps[];
  onToggleLike: (postId: string) => void;
  onToggleVerify: (postId: string) => void;
  onShare: (postId: string) => void;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

export function PostStream({
  posts,
  onToggleLike,
  onToggleVerify,
  onShare,
}: PostStreamProps) {
  return (
    <section className="panel" aria-labelledby="stream-heading">
      <div className="panel__header">
        <h2 id="stream-heading">Post Stream ({posts.length})</h2>
        <span className="muted">Key theo _id · WCAG 2.2 AA actions</span>
      </div>

      <div className="post-list">
        {posts.map((post) => (
          <article key={post._id} className="post-card">
            <header className="post-card__header">
              <div>
                <div className="post-card__author-row">
                  <strong>{post.author}</strong>
                  {post.verifiedBadge && (
                    <span className="badge badge--verified">Mod Verified</span>
                  )}
                  <span className="tag">{post.tag}</span>
                </div>
                <p className="muted">
                  {post.role} · <code>{post._id}</code> ·{' '}
                  <time dateTime={post.createdAt}>{formatTime(post.createdAt)}</time>
                </p>
              </div>
            </header>

            <p className="post-card__caption">{post.caption}</p>

            {post.mediaUrl && (
              <img
                className="post-card__media"
                src={post.mediaUrl}
                alt={post.mediaName ? `Ảnh minh chứng: ${post.mediaName}` : 'Ảnh minh chứng'}
              />
            )}

            <div className="btn-row" role="group" aria-label={`Tương tác cho bài ${post._id}`}>
              <button
                type="button"
                className={`btn btn--action ${post.liked ? 'btn--active' : ''}`}
                aria-pressed={post.liked}
                aria-label={
                  post.liked
                    ? `Bỏ thích bài ${post._id}, hiện ${post.likes} lượt thích`
                    : `Thích bài ${post._id}, hiện ${post.likes} lượt thích`
                }
                onClick={() => onToggleLike(post._id)}
              >
                {post.liked ? 'Đã thích' : 'Thích'} ({post.likes})
              </button>

              <button
                type="button"
                className={`btn btn--action ${post.verifiedByMe ? 'btn--verified-active' : ''}`}
                aria-pressed={post.verifiedByMe}
                aria-label={
                  post.verifiedByMe
                    ? `Hủy xác nhận minh chứng ${post._id}, hiện ${post.verifiedCount} xác nhận`
                    : `Xác nhận minh chứng ${post._id}, hiện ${post.verifiedCount} xác nhận`
                }
                onClick={() => onToggleVerify(post._id)}
              >
                {post.verifiedByMe ? 'Đã xác minh' : 'Xác minh'} ({post.verifiedCount})
              </button>

              <button
                type="button"
                className={`btn btn--action ${post.sharedByMe ? 'btn--active' : ''}`}
                aria-pressed={post.sharedByMe}
                aria-label={`Chia sẻ bài ${post._id}, hiện ${post.shares} lượt chia sẻ`}
                onClick={() => onShare(post._id)}
              >
                {post.sharedByMe ? 'Đã chia sẻ' : 'Chia sẻ'} ({post.shares})
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}