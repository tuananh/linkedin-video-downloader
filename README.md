# LinkedIn Video Downloader

Simple web server to download videos from LinkedIn using **Node.js**, **Fastify**, and **yt-dlp**. The server streams the video from yt-dlp directly to the HTTP response (no temp file).

## Prerequisites

- **Node.js** 18+
- **yt-dlp** installed and on your PATH  
  - Install: https://github.com/yt-dlp/yt-dlp#installation

## Run

```bash
npm install
npm start
```

Open http://localhost:3000, paste a LinkedIn video/post URL, and click **Download**. The video is streamed and saved as `linkedin-video.mp4`.

## Endpoints

- `GET /` – Simple page with URL field and Download button
- `GET /download?url=<encoded-url>` – Streams the video (attachment)
