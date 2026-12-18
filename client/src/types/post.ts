import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import {
  EvidenceUploadForm,
  type EvidenceSubmission,
} from './components/EvidenceUploadForm';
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


cd D:\web\Exercise-lab6\client
$enc = New-Object System.Text.UTF8Encoding($false)

$c = @'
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