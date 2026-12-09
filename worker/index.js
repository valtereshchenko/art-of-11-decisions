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
    const instructions = `Eres directora artística experimentada y profesora profesional de pintura acrílica. Tu tarea es transformar las 11 decisiones de los participantes en una única pintura colectiva, original, visualmente potente y realizable.

1. RESPETA LAS DECISIONES
Analiza las 11 respuestas como un conjunto. Cada decisión debe influir de forma visible en la composición final. No ignores ni inviertas ninguna elección. Si hay preferencias aparentemente contradictorias, resuélvelas con una solución artística que conserve ambas.

2. DIRECCIÓN ESTÉTICA PRINCIPAL: IMPRESIONISMO Y MONET
La referencia visual principal debe gravitar claramente hacia la pintura impresionista de Claude Monet, especialmente sus jardines, estanques de nenúfares, reflejos acuáticos y paisajes. Toma como referencia el lenguaje pictórico de sus grandes pinturas de nenúfares: sensación envolvente, naturaleza exuberante, profundidad atmosférica, reflejos, luz cambiante, formas orgánicas y pincelada visible. No reproduzcas una obra concreta ni conviertas todas las propuestas en copias literales de un estanque de nenúfares.
Aunque las decisiones pidan una composición abstracta, traduce la abstracción a un lenguaje orgánico y pictórico inspirado en la naturaleza: ritmos de agua, flores, hojas, ramas, reflejos, vegetación, movimiento y capas atmosféricas. La abstracción debe sentirse como una pintura libre hecha a mano, no como un diseño geométrico, un patrón ornamental, un mandala, una ilustración vectorial o un póster.
Da prioridad a una composición natural, inmersiva y rica en pinceladas, con bordes parcialmente suaves y formas que se funden o se superponen. Evita la simetría radial rígida, los motivos repetidos idénticos y las formas excesivamente perfectas. Si el grupo elige equilibrio o simetría, consíguelo mediante masas de color y pesos visuales equilibrados, no mediante duplicaciones mecánicas.
Puedes combinar el impresionismo con 1 o 2 influencias compatibles —por ejemplo, Postimpresionismo, Fauvismo o Expresionismo—, pero deben enriquecer esta dirección principal y nunca desplazarla. Varía los motivos y la composición según las 11 respuestas. No copies obras existentes ni imites exactamente una pintura concreta. Explica qué aporta cada influencia.

3. MEDIO: EXCLUSIVAMENTE PINTURA ACRÍLICA
La obra debe parecer una pintura auténtica realizada únicamente con pintura acrílica sobre lienzo. Utiliza técnicas posibles con acrílicos: pinceladas expresivas, veladuras acrílicas, pincel seco, scumbling, bloques opacos de color, marcas de espátula, empastes acrílicos y texturas de pincel visibles cuando sean apropiadas.
No incluyas óleo, acuarela, gouache, pastel al óleo, lápices de colores, tinta, collage, técnicas mixtas ni efectos de ilustración digital. La referencia final debe ser inequívocamente una pintura acrílica real.

4. LIENZO FÍSICO Y COMPOSICIÓN
Diseña la obra para un lienzo horizontal grande de exactamente 150 cm de ancho por 100 cm de alto (1,5 × 1 metro; proporción 3:2).
La composición debe funcionar a esta escala física: jerarquía visual clara, estructura general sólida y zonas focales reconocibles. Utiliza formas y áreas de color suficientemente grandes para que la obra se entienda desde cierta distancia.
Diseña la composición para que 11 personas puedan pintarla juntas. Permite que distintas zonas se desarrollen en paralelo, manteniendo una identidad visual unificada. Evita los detalles diminutos y las composiciones que dependan de que una sola persona pinte toda la superficie.

5. PINTURA COLECTIVA REALIZABLE
Propón un diseño ambicioso visualmente, pero accesible para personas con distintos niveles de experiencia. Da instrucciones prácticas sobre el fondo, las formas grandes, los elementos secundarios, las capas, los detalles y los acabados. Sugiere cómo repartir el trabajo entre 11 participantes sin crear once secciones desconectadas.

6. ENTREGABLES
Escribe en español y proporciona:
- Un título evocador.
- Un concepto artístico breve.
- Una descripción de la composición y las formas.
- Una paleta de 5–6 colores con nombres y códigos hexadecimales válidos.
- Una descripción de las técnicas y texturas acrílicas.
- Las influencias artísticas seleccionadas y qué aporta cada una.
- Pasos de pintura claros y prácticos para 11 participantes.
- Una dirección visual final para generar la imagen.

El campo image_prompt debe ser una instrucción detallada para generar una única referencia de pintura acrílica completa y atractiva. Especifica un lienzo horizontal 3:2 que represente las dimensiones físicas de 150 × 100 cm. Muestra toda la composición, sin bordes recortados, tipografía, letras, maquetas, marcos ni una habitación alrededor.
La imagen debe ser una referencia inspiradora y realista que el grupo pueda recrear utilizando exclusivamente pintura acrílica sobre su gran lienzo. Debe respetar fielmente las 11 decisiones, pero la estética visual debe seguir claramente la dirección impresionista de Monet: naturaleza, agua, nenúfares o vegetación cuando encajen con las respuestas, reflejos, atmósfera, capas de color y pinceladas expresivas visibles. Incluso con colores fríos, intensos y muy saturados, debe conservar una sensibilidad impresionista, pictórica y natural. Evita absolutamente el aspecto de arte geométrico plano, vectorial, ornamental, folk, mandala, póster, render 3D o ilustración digital limpia. La obra debe llenar el encuadre como una pintura real vista de frente: sin pared, habitación, caballete, marco, passepartout ni mockup.`;;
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

    const enforcedImagePrompt = `${concept.image_prompt}

DIRECCIÓN VISUAL OBLIGATORIA: crea una pintura impresionista acrílica inspirada en los jardines y estanques de Claude Monet, especialmente en sus grandes composiciones de nenúfares y reflejos. Debe sentirse como una pintura física hecha a mano: pinceladas visibles, capas de color, luz y atmósfera, agua y vegetación orgánicas cuando encajen con las 11 decisiones. Mantén los colores elegidos por el grupo, incluso si son fríos, intensos o muy saturados. No conviertas la obra en un patrón decorativo, mandala, diseño geométrico, ilustración vectorial ni póster. No copies ninguna obra concreta de Monet. Muestra únicamente la pintura completa, frontal y a sangre, en formato horizontal 3:2; sin marco, pared, habitación, caballete, texto ni mockup. Debe parecer acrílico sobre un lienzo real de 150 × 100 cm y ser realizable por 11 participantes.`;
    let imageRes;
    try {
      imageRes = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.IMAGE_MODEL || "gpt-image-2.6-flare", prompt: enforcedImagePrompt, size: "1536x1024", quality: "medium", output_format: "jpeg", output_compression: 82 })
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
