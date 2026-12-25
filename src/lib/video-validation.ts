export const BACKGROUND_VIDEO_MAX_BYTES = 25 * 1024 * 1024;

export function isValidBackgroundVideoDuration(duration: number): boolean {
  return Number.isFinite(duration) && duration >= 5 && duration <= 10;
}

export function readBackgroundVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute("src");
      video.load();
    };

    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      cleanup();
      resolve(duration);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error("Video tidak dapat dibaca."));
    };
    video.src = objectUrl;
  });
}