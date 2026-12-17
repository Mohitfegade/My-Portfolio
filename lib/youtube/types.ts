export interface YoutubeUpload {
  id: string;
  title: string;
  publishedAt: string;
  thumbUrl: string;
  views: number;
  durationSec: number;
  url: string;
}

export interface YoutubeDay {
  date: string;
  count: number;
}

export interface YoutubeData {
  handle: string;
  channelId: string;
  channelUrl: string;
  title: string;
  avatarUrl: string;
  joinedAt: string;
  subscribers: number | null; // null if hidden
  views: number;
  videos: number;
  avgViewsPerVideo: number;
  lastUploadAt: string;
  uploads: YoutubeUpload[];
  uploadDays: YoutubeDay[]; // 12 months
  fetchedAt: string;
  isSnapshot: boolean;
}
