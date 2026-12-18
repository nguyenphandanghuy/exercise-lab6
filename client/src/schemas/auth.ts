import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username tối thiểu 3 ký tự'),
  email: z.string().trim().email('Email không đúng định dạng'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự'),
});

export type RegisterPayload = z.infer<typeof registerSchema>;