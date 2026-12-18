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