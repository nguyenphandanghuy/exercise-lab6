import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { registerSchema, type RegisterPayload } from '../schemas/auth';

export function AuthModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const usernameId = useId();
  const emailId = useId();
  const passwordId = useId();

  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState<RegisterPayload>({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ');
      return;
    }

    try {
      setSubmitting(true);
      const cred = await createUserWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password
      );
      await updateProfile(cred.user, { displayName: parsed.data.username });
      setForm({ username: '', email: '', password: '' });
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-label="Xác thực người dùng">
      {user ? (
        <div>
          <p>Xin chào, {user.displayName ?? user.email}</p>
          <button type="button" onClick={() => void signOut(auth)}>
            Đăng xuất
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => dialogRef.current?.showModal()}>
          Đăng ký tài khoản
        </button>
      )}

      <dialog ref={dialogRef} aria-labelledby={titleId}>
        <h2 id={titleId}>Tạo tài khoản</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor={usernameId}>Username</label>
            <input
              id={usernameId}
              name="username"
              type="text"
              value={form.username}
              onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor={passwordId}>Mật khẩu</label>
            <input
              id={passwordId}
              name="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            />
          </div>

          {error && <p role="alert">{error}</p>}

          <div>
            <button type="submit" disabled={submitting}>
              {submitting ? 'Đang xử lý...' : 'Xác nhận'}
            </button>
            <button type="button" onClick={() => dialogRef.current?.close()}>
              Đóng
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}