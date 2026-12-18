import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import {
  EvidenceUploadForm,
  type EvidenceSubmission,
} from './components/EvidenceUploadForm';
import { ImageUpload, type UploadedPost } from './components/ImageUpload';
import { PostStream } from './components/PostStream';
import { StoriesStrip } from './components/StoriesStrip';
import { mergePostDelta, usePusherDelta } from './hooks/usePusherDelta';
import type { PostProps, StoryProps } from './types/post';

const INITIAL_STORIES: StoryProps[] = [
  {
    _id: 'story-01',
    player: 'Himass Log',
    label: 'Match Timeline',
    timestamp: 'Demo · 14:05',
    status: 'verified',
    summary: 'Mốc dữ liệu mẫu (demo) để kiểm tra giao diện hồ sơ sự cố trận đấu và badge xác minh.',
    initials: 'HM',
  },
  {
    _id: 'story-02',
    player: 'TanVuu Log',
    label: 'Replay Clip',
    timestamp: 'Demo · 14:12',
    status: 'reviewing',
    summary: 'Thẻ mẫu (demo) mô phỏng trạng thái chờ Moderator đối chiếu timestamp video.',
    initials: 'TV',
  },
  {
    _id: 'story-03',
    player: 'Moderator',
    label: 'Checklist Audit',
    timestamp: 'Demo · 14:20',
    status: 'verified',
    summary: 'Mẫu kiểm tra tính minh bạch, chuẩn hóa nguồn gửi và chống trùng lặp bài theo _id.',
    initials: 'MD',
  },
  {
    _id: 'story-04',
    player: 'Community',
    label: 'Queue Shell',
    timestamp: 'Demo · 14:32',
    status: 'new',
    summary: 'Khu vực nhận đóng góp minh chứng mới (nối API upload trực tiếp ở Sprint 2).',
    initials: 'CM',
  },
];

const INITIAL_POSTS: PostProps[] = [
  {
    _id: 'post-001',
    author: 'Moderator Dossier',
    role: 'Verified Reviewer',
    tag: '#ModeratorNote',
    caption:
      'Bài mẫu (demo) cho Sprint 1 #JusticeForHimassTanVuu: kiểm tra key ổn định theo _id, badge xác minh và các nút tương tác chuẩn WCAG 2.2 AA.',
    likes: 12,
    liked: false,
    verifiedCount: 4,
    verifiedByMe: false,
    shares: 3,
    sharedByMe: false,
    verifiedBadge: true,
    createdAt: '2026-12-18T07:00:00.000Z',
  },
  {
    _id: 'post-002',
    author: 'Community Contributor',
    role: 'Reporter (Demo)',
    tag: '#MatchLog',
    caption:
      'Bản ghi thử nghiệm luồng delta-state sync: bài mới sẽ được chèn lên đầu danh sách mà không refetch toàn bộ /posts.',
    likes: 5,
    liked: false,
    verifiedCount: 1,
    verifiedByMe: false,
    shares: 1,
    sharedByMe: false,
    verifiedBadge: false,
    createdAt: '2026-12-18T07:15:00.000Z',
  },
];

export function App() {
  const [posts, setPosts] = useState<PostProps[]>(INITIAL_POSTS);
  const objectUrlsRef = useRef<string[]>([]);

  const handleIncomingDelta = useCallback((incoming: PostProps) => {
    setPosts((prev) => mergePostDelta(prev, incoming));
  }, []);

  usePusherDelta<PostProps>('justice-feed', 'new-post', handleIncomingDelta);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function handleSubmitEvidence(payload: EvidenceSubmission) {
    let mediaUrl: string | undefined;
    let mediaName: string | undefined;

    if (payload.mediaFile) {
      mediaUrl = URL.createObjectURL(payload.mediaFile);
      mediaName = payload.mediaFile.name;
      objectUrlsRef.current.push(mediaUrl);
    }

    const nextPost: PostProps = {
      _id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      author: 'Bạn',
      role: 'Community Member',
      tag: payload.tag,
      caption: payload.caption,
      ...(mediaUrl ? { mediaUrl } : {}),
      ...(mediaName ? { mediaName } : {}),
      likes: 0,
      liked: false,
      verifiedCount: 0,
      verifiedByMe: false,
      shares: 0,
      sharedByMe: false,
      verifiedBadge: false,
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) => mergePostDelta(prev, nextPost));
  }

  function handleRemotePostCreated(uploaded: UploadedPost) {
    const nextPost: PostProps = {
      _id: uploaded._id,
      author: uploaded.authorUid,
      role: 'Verified API Upload',
      tag: '#DirectUpload',
      caption: uploaded.caption,
      mediaUrl: uploaded.mediaUrl,
      mediaName: 'Ảnh minh chứng từ CDN',
      likes: 0,
      liked: false,
      verifiedCount: 0,
      verifiedByMe: false,
      shares: 0,
      sharedByMe: false,
      verifiedBadge: true,
      createdAt: uploaded.createdAt,
    };

    setPosts((prev) => mergePostDelta(prev, nextPost));
  }

  function handleSimulateNewDelta() {
    const deltaPost: PostProps = {
      _id: `delta-${crypto.randomUUID().slice(0, 6)}`,
      author: 'Realtime Feed',
      role: 'Pusher Delta (Demo)',
      tag: '#ReplayClip',
      caption:
        'Hồ sơ mới vừa tới qua kênh delta và được prepend lên đầu mà không gọi lại GET /posts.',
      likes: 1,
      liked: false,
      verifiedCount: 0,
      verifiedByMe: false,
      shares: 0,
      sharedByMe: false,
      verifiedBadge: true,
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => mergePostDelta(prev, deltaPost));
  }

  function handleSimulateDuplicateId() {
    setPosts((prev) => {
      const first = prev[0];
      if (!first) return prev;
      return mergePostDelta(prev, {
        ...first,
        caption: first.caption.includes('[delta synced]')
          ? first.caption
          : `${first.caption} [delta synced]`,
      });
    });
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

  function handleToggleVerify(postId: string) {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId
          ? {
              ...post,
              verifiedByMe: !post.verifiedByMe,
              verifiedCount: post.verifiedByMe ? post.verifiedCount - 1 : post.verifiedCount + 1,
            }
          : post
      )
    );
  }

  function handleShare(postId: string) {
    const shareText = `${window.location.origin}/#${postId}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareText).catch(() => undefined);
    }
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId
          ? {
              ...post,
              sharedByMe: true,
              shares: post.sharedByMe ? post.shares : post.shares + 1,
            }
          : post
      )
    );
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">UIT Lab 6 · Sprint 1–2</p>
          <h1>#JusticeForHimassTanVuu — Social Evidence Feed</h1>
        </div>
        <AuthModal />
      </header>

      <main className="feed-layout">
        <StoriesStrip stories={INITIAL_STORIES} />
        <ImageUpload onPostCreated={handleRemotePostCreated} />
        <EvidenceUploadForm
          onSubmitEvidence={handleSubmitEvidence}
          onSimulateNewDelta={handleSimulateNewDelta}
          onSimulateDuplicateId={handleSimulateDuplicateId}
        />
        <PostStream
          posts={posts}
          onToggleLike={handleToggleLike}
          onToggleVerify={handleToggleVerify}
          onShare={handleShare}
        />
      </main>
    </div>
  );
}

export default App;