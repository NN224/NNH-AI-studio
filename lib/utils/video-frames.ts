/**
 * Video Frame Extraction Utility
 * Extracts multiple frames from a video file for thumbnail selection
 */

export interface VideoFrame {
  timestamp: number; // seconds
  dataUrl: string; // base64 image data URL
  blob: Blob; // blob for uploading
}

/**
 * Extract multiple frames from a video file
 * @param videoFile - The video file to extract frames from
 * @param frameCount - Number of frames to extract (default: 6)
 * @returns Array of VideoFrame objects
 */
export async function extractVideoFrames(
  videoFile: File,
  frameCount: number = 6,
): Promise<VideoFrame[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const objectUrl = URL.createObjectURL(videoFile);
    const frames: VideoFrame[] = [];

    video.onloadedmetadata = async (): Promise<void> => {
      const duration = video.duration;

      // Calculate timestamps to extract frames from
      // Skip first and last 0.5 seconds to avoid black frames
      const startOffset = Math.min(0.5, duration * 0.1);
      const endOffset = Math.min(0.5, duration * 0.1);
      const effectiveDuration = duration - startOffset - endOffset;
      const interval = effectiveDuration / (frameCount - 1);

      const timestamps: number[] = [];
      for (let i = 0; i < frameCount; i++) {
        timestamps.push(startOffset + i * interval);
      }

      try {
        for (const timestamp of timestamps) {
          const frame = await extractFrameAtTime(video, timestamp);
          frames.push(frame);
        }
        URL.revokeObjectURL(objectUrl);
        resolve(frames);
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        reject(error);
      }
    };

    video.onerror = (): void => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load video"));
    };

    // Timeout after 30 seconds
    const timeout = setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Video frame extraction timeout"));
    }, 30000);

    video.onloadedmetadata = async (): Promise<void> => {
      clearTimeout(timeout);
      const duration = video.duration;

      if (duration === 0 || !isFinite(duration)) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Invalid video duration"));
        return;
      }

      const startOffset = Math.min(0.5, duration * 0.1);
      const endOffset = Math.min(0.5, duration * 0.1);
      const effectiveDuration = duration - startOffset - endOffset;
      const interval = effectiveDuration / Math.max(1, frameCount - 1);

      const timestamps: number[] = [];
      for (let i = 0; i < frameCount; i++) {
        const ts = startOffset + i * interval;
        timestamps.push(Math.min(ts, duration - 0.1));
      }

      try {
        for (const timestamp of timestamps) {
          const frame = await extractFrameAtTime(video, timestamp);
          frames.push(frame);
        }
        URL.revokeObjectURL(objectUrl);
        resolve(frames);
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        reject(error);
      }
    };

    video.src = objectUrl;
  });
}

/**
 * Extract a single frame at a specific timestamp
 */
function extractFrameAtTime(
  video: HTMLVideoElement,
  timestamp: number,
): Promise<VideoFrame> {
  return new Promise((resolve, reject) => {
    video.currentTime = timestamp;

    video.onseeked = (): void => {
      try {
        // Create canvas and draw the frame
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Failed to get canvas context"));
          return;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Get data URL
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Failed to create blob"));
              return;
            }
            resolve({
              timestamp,
              dataUrl,
              blob,
            });
          },
          "image/jpeg",
          0.9,
        );
      } catch (error) {
        reject(error);
      }
    };

    video.onerror = (): void => {
      reject(new Error(`Failed to seek to timestamp ${timestamp}`));
    };
  });
}

/**
 * Convert a VideoFrame blob to a File object for upload
 */
export function frameToFile(frame: VideoFrame, originalFileName: string): File {
  const baseName = originalFileName.replace(/\.[^/.]+$/, "");
  const fileName = `${baseName}_frame_${Math.round(frame.timestamp * 1000)}.jpg`;

  return new File([frame.blob], fileName, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}
