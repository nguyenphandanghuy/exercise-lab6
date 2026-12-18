import { useEffect } from 'react';
import Pusher from 'pusher-js';
import type { PostItem } from '../types/post';

export function mergePostDelta(prev: PostItem[], incoming: PostItem): PostItem[] {
  const exists = prev.some((item) => item._id === incoming._id);
  if (exists) {
    return prev.map((item) => (item._id === incoming._id ? incoming : item));
  }
  return [incoming, ...prev];
}

export function usePusherDelta(
  channelName: string,
  eventName: string,
  onDelta: (payload: PostItem) => void
) {
  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;

    if (!key || !cluster) {
      return;
    }

    const pusher = new Pusher(key, { cluster });
    const channel = pusher.subscribe(channelName);

    channel.bind(eventName, (data: PostItem) => {
      onDelta(data);
    });

    return () => {
      channel.unbind_all();
      pusher.disconnect();
    };
  }, [channelName, eventName, onDelta]);
}