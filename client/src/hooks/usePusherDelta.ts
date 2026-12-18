import { useEffect } from 'react';
import Pusher from 'pusher-js';

export function mergePostDelta<T extends { _id: string }>(prev: T[], incoming: T): T[] {
  const exists = prev.some((item) => item._id === incoming._id);
  if (exists) {
    return prev.map((item) => (item._id === incoming._id ? incoming : item));
  }
  return [incoming, ...prev];
}

export function usePusherDelta<T extends { _id: string }>(
  channelName: string,
  eventName: string,
  onDelta: (payload: T) => void
) {
  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;

    if (!key || !cluster) {
      return;
    }

    const pusher = new Pusher(key, { cluster });
    const channel = pusher.subscribe(channelName);

    channel.bind(eventName, (data: T) => {
      onDelta(data);
    });

    return () => {
      channel.unbind_all();
      pusher.disconnect();
    };
  }, [channelName, eventName, onDelta]);
}