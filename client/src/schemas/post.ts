import { z } from 'zod';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const postDraftSchema = z.object({
  caption: z.string().trim().min(3, 'Nội dung bài viết tối thiểu 3 ký tự'),
  mediaFile: z
    .instanceof(File)
    .refine(
      (file) => (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type),
      'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP'
    )
    .refine((file) => file.size <= MAX_IMAGE_BYTES, 'Dung lượng ảnh tối đa 5MB')
    .nullable(),
});