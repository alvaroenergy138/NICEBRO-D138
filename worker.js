export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/verify") {
      if (request.method !== "POST") {
        return json({ success: false, error: "Method not allowed" }, 405);
      }
      if (!env.RECAPTCHA_SECRET || !env.TARGET_URL) {
        return json({ success: false, error: "Server belum dikonfigurasi" }, 500);
      }

      const body = await request.json().catch(() => ({}));
      const token = body.token;
      if (!token) return json({ success: false, error: "Token kosong" }, 400);

      const form = new URLSearchParams({
        secret: env.RECAPTCHA_SECRET,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") || ""
      });

      let result;
      try {
        const r = await fetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form
        });
        result = await r.json();
      } catch (e) {
        return json({ success: false, error: "Gagal menghubungi Google" }, 502);
      }

      if (result.success && result.action === "verify" && (result.score ?? 0) >= 0.5) {
        return json({ success: true, redirect: env.TARGET_URL });
      }
      return json({ success: false, error: "Verifikasi ditolak" }, 400);
    }

    return env.ASSETS.fetch(request);
  }
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
