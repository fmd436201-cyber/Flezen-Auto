export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const videoId = url.searchParams.get("v");

  const response = await next();
  const contentType = response.headers.get("content-type") || "";
  if (!videoId || !contentType.includes("text/html")) {
    return response;
  }

  try {
    const firebaseUrl = "https://flezen-auto-default-rtdb.asia-southeast1.firebasedatabase.app/videos.json";
    const data = await fetch(firebaseUrl).then((r) => r.json());

    let rawThumbUrl = "";
    let videoTitle = "🎬 Watch Exclusive Video";

    if (data && typeof data === "object") {
      const found = Object.values(data).find((v) => v && String(v.id) === String(videoId));
      if (found) {
        if (found.thumbnail) {
          const match = String(found.thumbnail).match(/\/thumb\/([^/.]+)\.jpg/i);
          rawThumbUrl = match
            ? `https://fragrant-field-4e70.fmd436201.workers.dev/thumb/${match[1]}.jpg`
            : found.thumbnail;
        }
        if (found.title) videoTitle = found.title;
      }
    }

    if (!rawThumbUrl) return response;

    // দুই পাশ কালো না রেখে পুরো 1280x720 কার্ড জুড়ে ছবি ফিট করা (উপরের অংশ ঠিক রেখে)
    const thumbUrl = `https://wsrv.nl/?url=${encodeURIComponent(rawThumbUrl)}&w=1280&h=720&fit=cover&a=top&output=jpg&q=85`;

    let html = await response.text();
    html = html.replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*>/gi, "");
    html = html.replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, "");

    const ogTags = `
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${request.url}" />
  <meta property="og:site_name" content="Viral Video Hub" />
  <meta property="og:title" content="${videoTitle}" />
  <meta property="og:description" content="Click to open Mini App and watch full HD video!" />
  <meta property="og:image" content="${thumbUrl}" />
  <meta property="og:image:secure_url" content="${thumbUrl}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1280" />
  <meta property="og:image:height" content="720" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${videoTitle}" />
  <meta name="twitter:image" content="${thumbUrl}" />
</head>`;

    html = html.replace(/<\/head>/i, ogTags);

    const newHeaders = new Headers(response.headers);
    newHeaders.delete("content-length");
    newHeaders.set("Cache-Control", "no-store, max-age=0");

    return new Response(html, {
      status: response.status,
      headers: newHeaders,
    });
  } catch (e) {
    return response;
  }
}
