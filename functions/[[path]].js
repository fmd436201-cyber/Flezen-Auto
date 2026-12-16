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

    let thumbUrl = "";
    let videoTitle = "🎬 Watch Exclusive Video";

    if (data && typeof data === "object") {
      const found = Object.values(data).find((v) => v && String(v.id) === String(videoId));
      if (found) {
        if (found.thumbnail) {
          const match = String(found.thumbnail).match(/\/thumb\/([^/.]+)\.jpg/i);
          thumbUrl = match
            ? `https://fragrant-field-4e70.fmd436201.workers.dev/thumb/${match[1]}.jpg`
            : found.thumbnail;
        }
        if (found.title) videoTitle = found.title;
      }
    }

    if (!thumbUrl) return response;

    let html = await response.text();

    // আগের যেকোনো og:image, og:title বা twitter:image ট্যাগ থাকলে পরিষ্কার করা
    html = html.replace(/<meta[^>]+property=["']og:image["'][^>]*>/gi, "");
    html = html.replace(/<meta[^>]+property=["']og:title["'][^>]*>/gi, "");
    html = html.replace(/<meta[^>]+name=["']twitter:image["'][^>]*>/gi, "");
    html = html.replace(/<meta[^>]+name=["']twitter:card["'][^>]*>/gi, "");

    // সরাসরি </head>-এর আগে নতুন মেটা ট্যাগ বসানো
    const ogTags = `
  <meta property="og:title" content="${videoTitle}" />
  <meta property="og:image" content="${thumbUrl}" />
  <meta property="og:image:secure_url" content="${thumbUrl}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${thumbUrl}" />
</head>`;

    html = html.replace(/<\/head>/i, ogTags);

    const newHeaders = new Headers(response.headers);
    newHeaders.delete("content-length");

    return new Response(html, {
      status: response.status,
      headers: newHeaders,
    });
  } catch (e) {
    return response;
  }
}
