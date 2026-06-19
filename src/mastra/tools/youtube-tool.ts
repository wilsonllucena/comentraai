import { google } from "googleapis";
import { VideoComment } from "../../types.js";

const youtube = google.youtube({
  version: "v3",
  auth: process.env.YOUTUBE_API_KEY,
});

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function fetchVideoComments(
  videoUrl: string,
  maxComments = 200
): Promise<{ comments: VideoComment[]; videoTitle: string }> {
  const videoId = extractVideoId(videoUrl);
  if (!videoId) {
    throw new Error(`Could not extract video ID from URL: ${videoUrl}`);
  }

  // Get video title
  const videoResponse = await youtube.videos.list({
    part: ["snippet"],
    id: [videoId],
  });

  const videoTitle =
    videoResponse.data.items?.[0]?.snippet?.title ?? "Unknown Title";

  // Fetch comment threads
  const comments: VideoComment[] = [];
  let pageToken: string | undefined;

  do {
    const response = await youtube.commentThreads.list({
      part: ["snippet"],
      videoId,
      maxResults: Math.min(100, maxComments - comments.length),
      pageToken,
      textFormat: "plainText",
      order: "relevance",
    });

    const items = response.data.items ?? [];
    for (const item of items) {
      const top = item.snippet?.topLevelComment?.snippet;
      if (!top?.textDisplay) continue;
      comments.push({
        videoId,
        videoTitle,
        author: top.authorDisplayName ?? "Anonymous",
        text: top.textDisplay,
        likeCount: top.likeCount ?? 0,
        publishedAt: top.publishedAt ?? "",
      });
    }

    pageToken = response.data.nextPageToken ?? undefined;
  } while (pageToken && comments.length < maxComments);

  return { comments, videoTitle };
}
