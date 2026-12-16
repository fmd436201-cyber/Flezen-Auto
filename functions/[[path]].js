export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const videoId = url.searchParams.get("v");

  // মূল স্ট্যাটিক index.html রেসপন্স নেওয়া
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
        if (found.thumbnail) thumbUrl = found.thumbnail;
        if (found.title) videoTitle = found.title;
      }
    }

    if (!thumbUrl) return response;

    // HTML-এর og:image ও og:title ডাইনামিকভাবে পরিবর্তন করা
    let html = await response.text();
    html = html.replace(
      /<meta property="og:image" content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${thumbUrl}" />`
    );
    html = html.replace(
      /<meta property="og:title" content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${videoTitle}" />`
    );

    // Twitter/Telegram বড় প্রিভিউ কার্ডের জন্য summary_large_image যোগ করা
    if (!html.includes("twitter:card")) {
      html = html.replace(
        "</head>",
        `  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="twitter:image" content="${thumbUrl}" />\n</head>`
      );
    }

    return new Response(html, {
      status: response.status,
      headers: response.headers,
    });
  } catch (e) {
    return response;
  }
}
