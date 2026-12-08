const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Workshop-Code",
  "Vary": "Origin"
});

function json(data, status, origin) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
    if (request.method === "OPTIONS") {
      if (!allowed.includes(origin)) return new Response("Origin not allowed", { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (!allowed.includes(origin)) return new Response("Origin not allowed", { status: 403 });
    if (new URL(request.url).pathname !== "/generate" || request.method !== "POST") return json({ error: "Not found" }, 404, origin);
    if (!env.OPENAI_API_KEY || !env.WORKSHOP_CODE) return json({ error: "Worker secrets are not configured." }, 500, origin);
    if (request.headers.get("X-Workshop-Code") !== env.WORKSHOP_CODE) return json({ error: "Código del taller incorrecto." }, 401, origin);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400, origin); }
    if (!Array.isArray(body.answers) || body.answers.length !== 11) return json({ error: "Se necesitan exactamente 11 respuestas." }, 400, origin);
    const answers = body.answers.map((a, i) => ({
      category: String(a?.category || "").slice(0, 80),
      question: String(a?.question || "").slice(0, 240),
      choice: String(a?.choice || "").slice(0, 120),
      description: String(a?.description || "").slice(0, 500)
    }));
    if (answers.some(a => !a.category || !a.question || !a.choice)) return json({ error: "Hay respuestas incompletas." }, 400, origin);

    const schema = {
      type: "object", additionalProperties: false,
      properties: {
        title: { type: "string" }, overview: { type: "string" },
        palette: { type: "array", items: { type: "object", additionalProperties: false, properties: { name: { type: "string" }, hex: { type: "string" } }, required: ["name", "hex"] } },
        composition: { type: "string" }, forms: { type: "string" }, texture: { type: "string" }, energy: { type: "string" },
        steps: { type: "array", items: { type: "string" } }, essence: { type: "string" },
        image_direction: { type: "string" }, image_prompt: { type: "string" }
      }, required: ["title", "overview", "palette", "composition", "forms", "texture", "energy", "steps", "essence", "image_direction", "image_prompt"]
    };
    const instructions = `Eres directora artística y profesora de pintura acrílica. Analiza las 11 decisiones como un conjunto coherente. No cambies, ignores ni contradigas ninguna respuesta. Si hay tensiones (por ejemplo, textura intensa y contraste ligero), resuélvelas con matices: conserva ambos deseos. Escribe en español. Diseña una única pintura colectiva realizable en un lienzo horizontal grande. La composición debe reflejar literalmente simetría/asimetría, densidad, mundo, formas, inspiración, textura y energía elegidas. Entrega 5-6 colores con nombres y hex válidos. Los pasos deben ser claros y ejecutables por un grupo de 11 personas. image_prompt debe describir una referencia de pintura acrílica sin texto, sin letras, sin marcos, lienzo horizontal 3:2, con formas y composición muy visibles, pincelada auténtica y una imagen completa que sirva de inspiración para pintar. No añadas elementos que contradigan las respuestas.`;
    let gptRes;
    try {
      gptRes = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.TEXT_MODEL || "gpt-6.2-astra", instructions, input: JSON.stringify(answers), text: { format: { type: "json_schema", name: "collective_painting_concept", strict: true, schema } }, max_output_tokens: 2200 })
      });
    } catch (error) {
      return json({ error: "No se pudo conectar con OpenAI: " + error.message }, 502, origin);
    }
    const gptData = await gptRes.json().catch(() => ({}));
    if (!gptRes.ok) return json({ error: gptData.error?.message || "OpenAI text generation failed." }, 502, origin);
    const raw = gptData.output?.flatMap(x => x.content || []).find(x => x.type === "output_text")?.text;
    if (!raw) return json({ error: "GPT no devolvió un concepto legible." }, 502, origin);
    let concept;
    try { concept = JSON.parse(raw); } catch { return json({ error: "La respuesta de GPT no tenía el formato esperado." }, 502, origin); }

    let imageRes;
    try {
      imageRes = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.IMAGE_MODEL || "gpt-image-2.6-flare", prompt: concept.image_prompt, size: "1536x1024", quality: "medium", output_format: "jpeg", output_compression: 82 })
      });
    } catch (error) {
      return json({ concept, error: "El concepto se creó, pero falló la conexión de imagen: " + error.message }, 200, origin);
    }
    const imageData = await imageRes.json().catch(() => ({}));
    if (!imageRes.ok) return json({ concept, error: imageData.error?.message || "La imagen no se pudo generar. El concepto de texto sí está disponible." }, 200, origin);
    const image = imageData.data?.[0];
    if (!image?.b64_json) return json({ concept, error: "OpenAI no devolvió la imagen esperada; el concepto de texto sí está disponible." }, 200, origin);
    return json({ concept, image_base64: image.b64_json, image_mime_type: "image/jpeg" }, 200, origin);
  }
};
