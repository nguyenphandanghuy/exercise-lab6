import { useState } from 'react';
import type { StoryProps } from '../types/post';

interface StoriesStripProps {
  stories: StoryProps[];
}

const STATUS_LABEL: Record<StoryProps['status'], string> = {
  verified: 'Đã xác minh',
  reviewing: 'Đang rà soát',
  new: 'Mới cập nhật',
};

export function StoriesStrip({ stories }: StoriesStripProps) {
  const [selectedId, setSelectedId] = useState<string | null>(stories[0]?._id ?? null);
  const selectedStory = stories.find((story) => story._id === selectedId) ?? null;

  return (
    <section className="panel" aria-labelledby="stories-heading">
      <div className="panel__header">
        <h2 id="stories-heading">Stories Strip — Nhật ký sự cố (Demo)</h2>
        <span className="muted">Chọn thẻ để xem chi tiết</span>
      </div>

      <div className="stories-strip" role="list" aria-label="Danh sách log sự cố">
        {stories.map((story) => {
          const isSelected = story._id === selectedId;
          return (
            <div key={story._id} role="listitem">
              <button
                type="button"
                className={`story-card ${isSelected ? 'story-card--active' : ''}`}
                aria-pressed={isSelected}
                aria-label={`Xem log ${story.player}: ${story.label}, trạng thái ${STATUS_LABEL[story.status]}`}
                onClick={() => setSelectedId(isSelected ? null : story._id)}
              >
                <span className={`story-avatar story-avatar--${story.status}`} aria-hidden="true">
                  {story.initials}
                </span>
                <span className="story-card__player">{story.player}</span>
                <span className="story-card__label">{story.label}</span>
              </button>
            </div>
          );
        })}
      </div>

      {selectedStory && (
        <article className="story-detail" aria-live="polite">
          <div className="story-detail__top">
            <div className="story-detail__meta">
              <strong>{selectedStory.player}</strong>
              <span className={`badge badge--${selectedStory.status}`}>
                {STATUS_LABEL[selectedStory.status]}
              </span>
            </div>
            <button
              type="button"
              className="btn btn--ghost"
              aria-label="Đóng chi tiết story"
              onClick={() => setSelectedId(null)}
            >
              Đóng
            </button>
          </div>
          <p className="story-detail__summary">{selectedStory.summary}</p>
          <p className="muted">
            Mã log: <code>{selectedStory._id}</code> · {selectedStory.timestamp}
          </p>
        </article>
      )}
    </section>
  );
}