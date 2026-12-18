export interface PostItem {
  _id: string;
  author: string;
  caption: string;
  mediaUrl?: string;
  mediaName?: string;
  likes: number;
  liked: boolean;
  createdAt: string;
}

export type StoryStatus = 'verified' | 'reviewing' | 'new';

export interface StoryProps {
  _id: string;
  player: string;
  label: string;
  timestamp: string;
  status: StoryStatus;
  summary: string;
  initials: string;
}

export interface PostProps {
  _id: string;
  author: string;
  role: string;
  caption: string;
  tag: string;
  mediaUrl?: string;
  mediaName?: string;
  likes: number;
  liked: boolean;
  verifiedCount: number;
  verifiedByMe: boolean;
  shares: number;
  sharedByMe: boolean;
  verifiedBadge: boolean;
  createdAt: string;
}
