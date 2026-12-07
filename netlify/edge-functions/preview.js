const FIREBASE_DB_URL = "https://flezen-auto-default-rtdb.asia-southeast1.firebasedatabase.app/videos.json";

export default async (request, context) => {
  const url = new URL(request.url);
  const videoId = url.searchParams.get("v");
  const response = await context.next();

  if (!videoId) return response;

  try {
    const res = await fetch(FIREBASE_DB_URL);
    const data = await res.json();
    if (!data) return response;

    const videos = Object.values(data);
    const video = videos.find((item) => String(item.id) === String(videoId));
    if (!video) return response;

    let html = await response.text();
    const safeTitle = (video.title || "🎬 Watch Exclusive Video").replace(/"/g, "&quot;");

    html = html
      .replace(/<meta property="og:title" content=".*?"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
      .replace(
        /<meta property="og:image" content=".*?"\s*\/?>/i,
        `<meta property="og:image" content="${video.thumbnail}" />\n    <meta property="og:image:width" content="1280" />\n    <meta property="og:image:height" content="720" />\n    <meta name="twitter:card" content="summary_large_image" />`
      )
      .replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`);

    return new Response(html, {
      headers: { "content-type": "text/html; charset=UTF-8" },
    });
  } catch (e) {
    return response;
  }
};
