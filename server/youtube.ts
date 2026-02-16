import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";
import { storagePut } from "./storage";

const execAsync = promisify(exec);

/**
 * Validates if a string is a valid YouTube URL
 */
export function isValidYouTubeUrl(url: string): boolean {
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube|youtu|youtube-nocookie)\.(com|be)\//;
  return youtubeRegex.test(url);
}

/**
 * Extracts video ID from YouTube URL
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Gets video information from YouTube using yt-dlp
 */
export async function getVideoInfo(url: string): Promise<{
  title: string;
  duration: number;
  thumbnail: string;
}> {
  try {
    const { stdout } = await execAsync(
      `yt-dlp --dump-json --no-warnings "${url}"`,
      { timeout: 30000 }
    );

    const info = JSON.parse(stdout);

    return {
      title: info.title || "Unknown",
      duration: info.duration || 0,
      thumbnail: info.thumbnail || "",
    };
  } catch (error) {
    throw new Error(`Failed to fetch video info: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Converts YouTube video to MP3
 */
export async function convertToMp3(
  url: string,
  bitrate: "128" | "192" | "320" = "192",
  conversationId: number
): Promise<{ downloadUrl: string; fileSize: number }> {
  const tempDir = `/tmp/youtube-converter-${conversationId}`;
  const outputPath = path.join(tempDir, "%(title)s.%(ext)s");

  try {
    // Create temp directory
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    // Download and convert to MP3
    const command = `yt-dlp -x --audio-format mp3 --audio-quality ${bitrate}K -o "${outputPath}" "${url}"`;
    await execAsync(command, { timeout: 600000 }); // 10 minutes timeout

    // Find the converted file
    const files = fs.readdirSync(tempDir);
    const mp3File = files.find((f) => f.endsWith(".mp3"));

    if (!mp3File) {
      throw new Error("MP3 file not created");
    }

    const filePath = path.join(tempDir, mp3File);
    const fileBuffer = fs.readFileSync(filePath);
    const fileSize = fileBuffer.length;

    // Upload to S3
    const s3Key = `conversions/mp3/${conversationId}-${Date.now()}.mp3`;
    const { url: downloadUrl } = await storagePut(s3Key, fileBuffer, "audio/mpeg");

    // Cleanup
    fs.rmSync(tempDir, { recursive: true, force: true });

    return { downloadUrl, fileSize };
  } catch (error) {
    // Cleanup on error
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }

    throw new Error(
      `MP3 conversion failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Converts YouTube video to MP4
 */
export async function convertToMp4(
  url: string,
  resolution: "360" | "720" | "1080" = "720",
  conversationId: number
): Promise<{ downloadUrl: string; fileSize: number }> {
  const tempDir = `/tmp/youtube-converter-${conversationId}`;
  const outputPath = path.join(tempDir, "%(title)s.%(ext)s");

  try {
    // Create temp directory
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    // Map resolution to format selection
    const formatMap: Record<string, string> = {
      "360": "best[height<=360]",
      "720": "best[height<=720]",
      "1080": "best[height<=1080]",
    };

    const format = formatMap[resolution] || "best";

    // Download video
    const command = `yt-dlp -f "${format}" -o "${outputPath}" "${url}"`;
    await execAsync(command, { timeout: 600000 }); // 10 minutes timeout

    // Find the converted file
    const files = fs.readdirSync(tempDir);
    const videoFile = files.find((f) => f.endsWith(".mp4") || f.endsWith(".mkv") || f.endsWith(".webm"));

    if (!videoFile) {
      throw new Error("Video file not created");
    }

    const filePath = path.join(tempDir, videoFile);
    const fileBuffer = fs.readFileSync(filePath);
    const fileSize = fileBuffer.length;

    // Upload to S3
    const s3Key = `conversions/mp4/${conversationId}-${Date.now()}.mp4`;
    const { url: downloadUrl } = await storagePut(s3Key, fileBuffer, "video/mp4");

    // Cleanup
    fs.rmSync(tempDir, { recursive: true, force: true });

    return { downloadUrl, fileSize };
  } catch (error) {
    // Cleanup on error
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }

    throw new Error(
      `MP4 conversion failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
