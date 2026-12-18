import { describe, expect, it } from 'vitest';
import { mergePostDelta } from '../hooks/usePusherDelta';
import { MAX_IMAGE_BYTES, postDraftSchema } from '../schemas/post';
import type { PostItem } from '../types/post';

const basePost: PostItem = {
  _id: 'post-001',
  author: 'Moderator',
  caption: 'Bản ghi gốc',
  likes: 1,
  liked: false,
  createdAt: '2026-12-18T08:00:00.000Z',
};

describe('mergePostDelta (Ex 0.2 regression guard)', () => {
  it('prepends a new post without mutating existing order', () => {
    const incoming: PostItem = { ...basePost, _id: 'post-002', caption: 'Bài mới' };
    const result = mergePostDelta([basePost], incoming);

    expect(result).toHaveLength(2);
    expect(result[0]?._id).toBe('post-002');
    expect(result[1]?._id).toBe('post-001');
  });

  it('deduplicates and replaces in place when _id already exists', () => {
    const updated: PostItem = { ...basePost, caption: 'Bản ghi đã cập nhật delta' };
    const result = mergePostDelta([basePost], updated);

    expect(result).toHaveLength(1);
    expect(result[0]?.caption).toBe('Bản ghi đã cập nhật delta');
  });
});

describe('postDraftSchema (Zod validation guard)', () => {
  it('rejects captions shorter than 3 characters', () => {
    const parsed = postDraftSchema.safeParse({ caption: 'ab', mediaFile: null });
    expect(parsed.success).toBe(false);
  });

  it('accepts valid image/png within 5MB limit', () => {
    const file = new File([new Uint8Array(1024)], 'evidence.png', { type: 'image/png' });
    const parsed = postDraftSchema.safeParse({ caption: 'Ảnh minh chứng hợp lệ', mediaFile: file });
    expect(parsed.success).toBe(true);
  });

  it('rejects unsupported MIME types', () => {
    const file = new File([new Uint8Array(128)], 'payload.txt', { type: 'text/plain' });
    const parsed = postDraftSchema.safeParse({ caption: 'Nội dung hợp lệ', mediaFile: file });
    expect(parsed.success).toBe(false);
  });

  it('rejects files exceeding 5MB', () => {
    const file = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'huge.webp', {
      type: 'image/webp',
    });
    const parsed = postDraftSchema.safeParse({ caption: 'Nội dung hợp lệ', mediaFile: file });
    expect(parsed.success).toBe(false);
  });
});