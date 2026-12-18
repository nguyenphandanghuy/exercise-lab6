import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { auth } from '../lib/firebase';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '../schemas/post';

export interface UploadedPost {
  _id: string;
  authorUid: string;
  caption: string;
  mediaUrl: string;
  createdAt: string;
}

interface ImageUploadProps {
  onPostCreated: (post: UploadedPost) => void;
}

interface SignResponse {
  uploadUrl: string;
  mediaUrl: string;
  objectKey?: string;
  expiresIn?: number;
}

type UploadStage = 'idle' | 'signing' | 'uploading' | 'saving' | 'done';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:4000'
).replace(/\/+$/, '');

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === 'string' && body.error.trim().length > 0) {
      return body.error;
    }
  } catch {
    // Bỏ qua nếu server không trả JSON
  }
  return `${fallback} (HTTP ${res.status})`;
}

function uploadWithProgress(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
  onRegisterXhr: (xhr: XMLHttpRequest | null) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onRegisterXhr(xhr);

    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      onRegisterXhr(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      reject(new Error(`Upload trực tiếp lên storage thất bại (HTTP ${xhr.status}).`));
    };

    xhr.onerror = () => {
      onRegisterXhr(null);
      reject(new Error('Lỗi mạng hoặc CORS khi đẩy file trực tiếp lên storage.'));
    };

    xhr.onabort = () => {
      onRegisterXhr(null);
      reject(new Error('Đã hủy quá trình tải ảnh lên.'));
    };

    xhr.send(file);
  });
}

export function ImageUpload({ onPostCreated }: ImageUploadProps) {
  const captionId = useId();
  const fileId = useId();
  const progressLabelId = useId();

  const activeXhrRef = useRef<XMLHttpRequest | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stage, setStage] = useState<UploadStage>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isBusy = stage === 'signing' || stage === 'uploading' || stage === 'saving';

  useEffect(() => {
    return () => {
      activeXhrRef.current?.abort();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
    setSelectedFile(null);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setNotice(null);
    setProgress(0);
    setStage('idle');

    const file = e.target.files?.[0] ?? null;
    if (!file) {
      clearPreview();
      return;
    }

    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      clearPreview();
      e.target.value = '';
      setError('Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      clearPreview();
      e.target.value = '';
      setError('Dung lượng ảnh vượt quá giới hạn tối đa 5MB.');
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
    setSelectedFile(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isBusy) return;

    setError(null);
    setNotice(null);
    setProgress(0);

    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    const rawCaption = formData.get('caption');
    const caption = typeof rawCaption === 'string' ? rawCaption.trim() : '';

    if (caption.length < 3) {
      setError('Nội dung bài viết tối thiểu 3 ký tự.');
      return;
    }

    if (!selectedFile) {
      setError('Vui lòng chọn một file ảnh (JPEG, PNG hoặc WebP, tối đa 5MB).');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Bạn cần đăng nhập (Firebase Auth) ở góc trên trước khi xin Presigned URL.');
      return;
    }

    try {
      const idToken = await currentUser.getIdToken();

      // Bước 1: Xin Presigned PUT URL từ Express 5
      setStage('signing');
      const signRes = await fetch(`${API_BASE_URL}/api/v2/media/sign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          contentType: selectedFile.type,
          sizeBytes: selectedFile.size,
        }),
      });

      if (!signRes.ok) {
        throw new Error(await readErrorMessage(signRes, 'Không thể ký URL upload'));
      }

      const signed = (await signRes.json()) as Partial<SignResponse>;
      if (typeof signed.uploadUrl !== 'string' || typeof signed.mediaUrl !== 'string') {
        throw new Error('Phản hồi /api/v2/media/sign thiếu uploadUrl hoặc mediaUrl.');
      }

      // Bước 2: Đẩy binary trực tiếp lên R2/S3 bằng XMLHttpRequest để theo dõi % tiến trình
      setStage('uploading');
      await uploadWithProgress(
        signed.uploadUrl,
        selectedFile,
        setProgress,
        (xhr) => {
          activeXhrRef.current = xhr;
        }
      );

      // Bước 3: Lưu caption + mediaUrl CDN vào MongoDB qua Express 5
      setStage('saving');
      const postRes = await fetch(`${API_BASE_URL}/api/v2/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          caption,
          mediaUrl: signed.mediaUrl,
        }),
      });

      if (!postRes.ok) {
        throw new Error(await readErrorMessage(postRes, 'Không thể lưu bài viết vào MongoDB'));
      }

      const payload = (await postRes.json()) as { data?: Partial<UploadedPost> };
      const saved = payload.data;
      if (!saved || typeof saved._id !== 'string' || typeof saved.mediaUrl !== 'string') {
        throw new Error('Phản hồi /api/v2/posts không đúng định dạng mong đợi.');
      }

      onPostCreated({
        _id: saved._id,
        authorUid: typeof saved.authorUid === 'string' ? saved.authorUid : currentUser.uid,
        caption: typeof saved.caption === 'string' ? saved.caption : caption,
        mediaUrl: saved.mediaUrl,
        createdAt:
          typeof saved.createdAt === 'string' ? saved.createdAt : new Date().toISOString(),
      });

      setStage('done');
      setNotice('Đã upload trực tiếp lên CDN và lưu bài viết vào MongoDB.');
      clearPreview();
      formEl.reset();
    } catch (err) {
      setStage('idle');
      setProgress(0);
      setError(err instanceof Error ? err.message : 'Upload thất bại.');
    }
  }

  const stageLabel: Record<UploadStage, string> = {
    idle: 'Sẵn sàng tải lên',
    signing: 'Đang xin Presigned URL...',
    uploading: `Đang tải trực tiếp lên storage (${progress}%)`,
    saving: 'Đang lưu metadata bài viết vào MongoDB...',
    done: 'Hoàn tất upload (100%)',
  };

  return (
    <section className="panel" aria-labelledby="direct-upload-heading">
      <div className="panel__header">
        <h2 id="direct-upload-heading">Direct Media Upload (Sprint 2 — R2 / Presigned PUT)</h2>
        <span className="muted">API: {API_BASE_URL}</span>
      </div>

      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor={captionId}>Mô tả bài viết</label>
          <input
            id={captionId}
            name="caption"
            type="text"
            placeholder="Nhập nội dung đi kèm ảnh minh chứng..."
            disabled={isBusy}
          />
        </div>

        <div className="field">
          <label htmlFor={fileId}>Chọn ảnh (JPEG, PNG, WebP · tối đa 5MB)</label>
          <input
            id={fileId}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={isBusy}
          />
        </div>

        {previewUrl && selectedFile && (
          <div className="upload-preview">
            <img
              className="post-card__media"
              src={previewUrl}
              alt={`Xem trước ảnh: ${selectedFile.name}`}
            />
            <p className="muted">
              {selectedFile.name} · {(selectedFile.size / 1024).toFixed(1)} KB · {selectedFile.type}
            </p>
          </div>
        )}

        {(isBusy || stage === 'done') && (
          <div className="progress-group">
            <p id={progressLabelId} className="muted" aria-live="polite">
              {stageLabel[stage]}
            </p>
            <div
              className="progress-track"
              role="progressbar"
              aria-labelledby={progressLabelId}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`progress-bar ${stage === 'uploading' ? 'progress-bar--active' : ''}`}
                style={{ width: `${stage === 'signing' ? 12 : stage === 'saving' ? 95 : progress}%` }}
              />
            </div>
          </div>
        )}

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
          <button type="submit" className="btn btn--primary" disabled={isBusy}>
            {isBusy ? 'Đang xử lý...' : 'Upload trực tiếp & Đăng bài'}
          </button>
        </div>
      </form>
    </section>
  );
}