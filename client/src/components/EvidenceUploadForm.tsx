import { useId, useState, type FormEvent } from 'react';
import { postDraftSchema } from '../schemas/post';

export interface EvidenceSubmission {
  tag: string;
  caption: string;
  mediaFile: File | null;
}

interface EvidenceUploadFormProps {
  onSubmitEvidence: (payload: EvidenceSubmission) => void;
  onSimulateNewDelta: () => void;
  onSimulateDuplicateId: () => void;
}

const EVIDENCE_TAGS = ['#MatchLog', '#ReplayClip', '#ModeratorNote', '#CommunityReport'] as const;

export function EvidenceUploadForm({
  onSubmitEvidence,
  onSimulateNewDelta,
  onSimulateDuplicateId,
}: EvidenceUploadFormProps) {
  const tagId = useId();
  const captionId = useId();
  const mediaId = useId();

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    const rawTag = formData.get('tag');
    const tag =
      typeof rawTag === 'string' && rawTag.trim().length > 0 ? rawTag.trim() : EVIDENCE_TAGS[0];
    const rawCaption = formData.get('caption');
    const caption = typeof rawCaption === 'string' ? rawCaption : '';
    const rawMedia = formData.get('media');
    const mediaFile = rawMedia instanceof File && rawMedia.size > 0 ? rawMedia : null;

    const parsed = postDraftSchema.safeParse({ caption, mediaFile });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dữ liệu minh chứng không hợp lệ');
      return;
    }

    onSubmitEvidence({
      tag,
      caption: parsed.data.caption,
      mediaFile: parsed.data.mediaFile,
    });
    setNotice('Đã thêm hồ sơ minh chứng lên đầu feed (preview cục bộ bằng FormData).');
    formEl.reset();
  }

  return (
    <section className="panel" aria-labelledby="upload-form-heading">
      <div className="panel__header">
        <h2 id="upload-form-heading">Evidence Upload Form (Shell)</h2>
        <span className="muted">Native FormData · JPEG/PNG/WebP tối đa 5MB</span>
      </div>

      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor={tagId}>Phân loại bằng chứng</label>
          <select id={tagId} name="tag" defaultValue={EVIDENCE_TAGS[0]}>
            {EVIDENCE_TAGS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={captionId}>Mô tả bằng chứng / mốc thời gian</label>
          <textarea
            id={captionId}
            name="caption"
            rows={3}
            placeholder="Ví dụ: Tổng hợp mốc thời gian trận đấu và nguồn tham chiếu..."
          />
        </div>

        <div className="field">
          <label htmlFor={mediaId}>Ảnh đính kèm (tùy chọn)</label>
          <input id={mediaId} name="media" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>

        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="alert alert--ok" role="status">
            {notice}
          </p>
        )}

        <div className="btn-row">
          <button type="submit" className="btn btn--primary">
            Gửi minh chứng
          </button>
          <button type="button" className="btn" onClick={onSimulateNewDelta}>
            Giả lập delta mới
          </button>
          <button type="button" className="btn" onClick={onSimulateDuplicateId}>
            Giả lập trùng _id (dedupe)
          </button>
        </div>
      </form>
    </section>
  );
}