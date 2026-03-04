const fastify = require('fastify')({ logger: true });
const { spawn } = require('child_process');

const HTML_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LinkedIn Video Downloader</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 480px;
      margin: 3rem auto;
      padding: 0 1rem;
    }
    h1 { font-size: 1.25rem; margin-bottom: 1.5rem; }
    label { display: block; font-weight: 500; margin-bottom: 0.5rem; }
    input[type="url"] {
      width: 100%;
      padding: 0.6rem 0.75rem;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 1rem;
    }
    button {
      margin-top: 1rem;
      padding: 0.6rem 1.25rem;
      background: #0a66c2;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 1rem;
      cursor: pointer;
    }
    button:hover { background: #004182; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .hint { font-size: 0.875rem; color: #666; margin-top: 0.5rem; }
    .error { color: #c00; font-size: 0.875rem; margin-top: 0.5rem; }
  </style>
</head>
<body>
  <h1>LinkedIn Video Downloader</h1>
  <form id="form" action="/download" method="get">
    <label for="url">Video URL</label>
    <input type="url" id="url" name="url" placeholder="https://www.linkedin.com/..." required>
    <p class="hint">Paste a LinkedIn post or video URL.</p>
    <p class="error" id="err" hidden></p>
    <button type="submit" id="btn">Download</button>
  </form>
  <script>
    document.getElementById('form').onsubmit = function() {
      document.getElementById('btn').disabled = true;
    };
  </script>
</body>
</html>
`;

function isValidUrl(s) {
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

fastify.get('/', async (request, reply) => {
  return reply.type('text/html').send(HTML_PAGE);
});

fastify.get('/download', async (request, reply) => {
  const url = request.query?.url?.trim();
  if (!url || !isValidUrl(url)) {
    return reply.code(400).send({ error: 'Valid URL is required' });
  }

  const ytdlp = spawn('yt-dlp', ['-o', '-', '--no-part', url], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  ytdlp.stderr.on('data', (chunk) => {
    fastify.log.warn({ stderr: chunk.toString() }, 'yt-dlp');
  });

  ytdlp.on('error', (err) => {
    fastify.log.error(err, 'yt-dlp spawn failed');
    if (!reply.sent) {
      reply.code(500).send({ error: 'Download failed. Is yt-dlp installed?' });
    }
  });

  ytdlp.on('close', (code) => {
    if (code !== 0 && !reply.sent) {
      reply.code(500).send({ error: 'yt-dlp failed', code });
    }
  });

  reply
    .header('Content-Disposition', 'attachment; filename="linkedin-video.mp4"')
    .type('video/mp4')
    .send(ytdlp.stdout);

  return reply;
});

const PORT = Number(process.env.PORT) || 3000;

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  fastify.log.info({ signal }, 'Shutting down');
  try {
    await fastify.close();
    process.exit(0);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
