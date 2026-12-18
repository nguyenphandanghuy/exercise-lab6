import mongoose, { type InferSchemaType } from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    authorUid: { type: String, required: true, trim: true },
    mediaUrl: { type: String, required: true, trim: true },
    caption: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  {
    timestamps: true,
  }
);

// Compound index tối ưu cho truy vấn bài viết theo tác giả & sắp xếp mới nhất
postSchema.index({ authorUid: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

export type PostDocument = InferSchemaType<typeof postSchema>;
export const Post = mongoose.model('Post', postSchema);