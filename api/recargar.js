module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Método no permitido." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const targetUrl = String(body.apiUrl || "").trim();

    if (!targetUrl.startsWith("https://script.google.com/macros/s/")) {
      return res.status(400).json({ ok: false, message: "URL de Apps Script inválida." });
    }

    const payload = {
      token: body.token,
      marca: body.marca,
      prefijo: body.prefijo,
      baseUrl: body.baseUrl,
      cantidad: body.cantidad
    };

    const upstream = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      redirect: "follow",
      body: JSON.stringify(payload)
    });

    const rawText = await upstream.text();

    try {
      const data = JSON.parse(rawText);
      return res.status(200).json(data);
    } catch (_) {
      const bodyMatch = rawText.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const htmlSource = bodyMatch ? bodyMatch[1] : rawText;
      const cleanSnippet = htmlSource
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 220);
      return res.status(200).json({
        ok: false,
        message: `Apps Script respondió error (HTTP ${upstream.status}): ${cleanSnippet || "respuesta vacía"}`
      });
    }
  } catch (err) {
    return res.status(502).json({
      ok: false,
      message: `Error al conectar con Google Apps Script: ${err.message || "desconocido"}`
    });
  }
};
