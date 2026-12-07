const FIREBASE_DB_URL = "https://flezen-auto-default-rtdb.asia-southeast1.firebasedatabase.app/videos.json";
const BOT_TOKEN = "9058369898:AAEGEc8rLvuVqPOS4meImytwbYlDNSAnGA8";

export default async (request, context) => {
  const url = new URL(request.url);

  // ১. সরাসরি নিজের ডোমেইন থেকে থাম্বনেইল ইমেজ সার্ভ করা (/thumb/FILE_ID)
  if (url.pathname.startsWith("/thumb/")) {
    const fileId = url.pathname.replace("/thumb/", "").replace(/\.jpg$/i, "");
    if (!fileId) return new Response("Missing file_id", { status: 400 });

    try {
      const fileRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (!fileData.ok) return new Response("Invalid file_id", { status: 404 });

      const imageRes = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${fileData.result.file_path}`);
      return new Response(imageRes.body, {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Disposition": 'inline; filename="thumbnail.jpg"',
          "Cache-Control": "public, max-age=86400",
          "Access-Control-Allow-Origin": "*",
        },
      });
    } catch (e) {
      return new Response("Image Error", { status: 500 });
    }
  }

  // ২. টেলিগ্রাম লিংক প্রিভিউ মেটা ট্যাগ আপডেট (?v=VIDEO_ID)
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

    let thumbUrl = video.thumbnail || "";
    if (thumbUrl.includes("workers.dev/")) {
      const extractedId = thumbUrl.split("workers.dev/")[1];
      thumbUrl = `${url.origin}/thumb/${extractedId}.jpg`;
    }

    // টেলিগ্রামের বড় কার্ডের জন্য ছবিটিকে ফ্রি CDN দিয়ে 1280x720 HD সাইজে রূপান্তর
    const hdThumbUrl = `https://wsrv.nl/?url=${encodeURIComponent(thumbUrl)}&w=1280&h=720&fit=cover&output=jpg`;

    let html = await response.text();
    const safeTitle = (video.title || "🎬 Watch Exclusive Video").replace(/"/g, "&quot;");

    html = html
      .replace(/<meta property="og:title" content=".*?"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
      .replace(
        /<meta property="og:image" content=".*?"\s*\/?>/i,
        `<meta property="og:image" content="${hdThumbUrl}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="1280" />\n    <meta property="og:image:height" content="720" />\n    <meta name="twitter:card" content="summary_large_image" />`
      )
      .replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`);

    return new Response(html, {
      headers: { "content-type": "text/html; charset=UTF-8" },
    });
  } catch (e) {
    return response;
  }
};
