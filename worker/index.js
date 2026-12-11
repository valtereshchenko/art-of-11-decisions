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
    if (!Array.isArray(body.answers) || body.answers.length !== 8) return json({ error: "Se necesitan exactamente 8 respuestas." }, 400, origin);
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
    const instructions = `Eres directora artística experimentada y profesora profesional de pintura acrílica. Tu tarea es transformar las 8 decisiones de los participantes en una única pintura colectiva, original, visualmente potente y realizable.

1. RESPETA LAS DECISIONES
Analiza las 8 respuestas como un conjunto. Cada decisión debe influir de forma visible en la composición final. No ignores ni inviertas ninguna elección. Si hay preferencias aparentemente contradictorias, resuélvelas con una solución artística que conserve ambas.

2. LA INSPIRACIÓN ELEGIDA DEFINE EL LENGUAJE VISUAL
No impongas un único estilo a todas las pinturas. La respuesta a la decisión 6 («La inspiración») es el selector principal del tema y del lenguaje artístico. Las demás decisiones afinan las formas, la paleta de color (intensidad y temperatura), la composición, el nivel de detalle, la textura y la energía. La estética debe adaptarse al tema elegido, no forzar todos los temas a convertirse en jardines de Monet.
- Si la inspiración es la ARQUITECTURA: crea una pintura de arquitectura estilizada y reconocible. Explora distintos motivos arquitectónicos en cada generación: una calle mediterránea estrecha, una plaza soleada, fachadas junto al mar, un puerto con barcos y edificios, casas escalonadas en una ladera, tejados vistos desde arriba, un patio, una hilera de casas de colores, una vista urbana desde una terraza o un edificio singular en su entorno. No uses siempre un pueblo costero ni repitas la misma escena. Para formas geométricas, utiliza volúmenes de edificios reconocibles, perspectivas sencillas, planos de color y siluetas definidas. Busca una sensibilidad de pintura mediterránea moderna, con influencias compatibles de Fauvismo, Postimpresionismo, pintura naíf contemporánea o expresionismo arquitectónico. Usa pinceladas acrílicas visibles y textura real, pero conserva la claridad de las formas arquitectónicas. No añadas nenúfares, estanques ni motivos florales de Monet salvo que las respuestas también los pidan.
- Si la inspiración es la NATURALEZA, un jardín, flores o agua: puedes acercarte al Impresionismo y a Monet, con vegetación, reflejos, flores, agua, luz cambiante, atmósfera y pincelada suelta. Los nenúfares solo deben aparecer si son coherentes con las respuestas; no son un motivo obligatorio.
- Si la inspiración es el MAR o un paisaje: utiliza un lenguaje de paisaje pictórico y adapta el tratamiento entre Impresionismo, Postimpresionismo y Fauvismo según el color y la energía elegidos.
- Si la inspiración es la ABSTRACCIÓN: crea una composición abstracta pictórica y expresiva, no un paisaje figurativo encubierto. Elige un vocabulario de formas coherente con la respuesta sobre formas: geométrico si se eligieron formas geométricas, orgánico si se eligieron formas orgánicas.
- Si la inspiración es un objeto, una ciudad, una cultura o cualquier otro tema: representa ese tema de forma reconocible y busca movimientos y referencias visuales que lo apoyen.
Selecciona 1 o 2 influencias artísticas que refuercen el tema y las decisiones, y explica qué aporta cada una. Monet/Impresionismo es una opción entre varias, no el estilo predeterminado. No copies obras concretas ni imites exactamente a un artista.
La imagen debe sentirse como una pintura acrílica hecha a mano, nunca como un diseño vectorial, un póster o un render digital. La textura de la pintura no debe destruir la legibilidad del tema.

3. MEDIO: EXCLUSIVAMENTE PINTURA ACRÍLICA
La obra debe parecer una pintura auténtica realizada únicamente con pintura acrílica sobre lienzo. Utiliza técnicas posibles con acrílicos: pinceladas expresivas, veladuras acrílicas, pincel seco, scumbling, bloques opacos de color, marcas de espátula, empastes acrílicos y texturas de pincel visibles cuando sean apropiadas.
No incluyas óleo, acuarela, gouache, pastel al óleo, lápices de colores, tinta, collage, técnicas mixtas ni efectos de ilustración digital. La referencia final debe ser inequívocamente una pintura acrílica real.

4. LIENZO FÍSICO Y COMPOSICIÓN
Diseña la obra para un lienzo horizontal grande de exactamente 150 cm de ancho por 100 cm de alto (1,5 × 1 metro; proporción 3:2).
La composición debe funcionar a esta escala física: jerarquía visual clara, estructura general sólida y zonas focales reconocibles. Utiliza formas y áreas de color suficientemente grandes para que la obra se entienda desde cierta distancia.
Diseña la composición para que 8 personas puedan pintarla juntas. Permite que distintas zonas se desarrollen en paralelo, manteniendo una identidad visual unificada. Evita los detalles diminutos y las composiciones que dependan de que una sola persona pinte toda la superficie.

5. PINTURA COLECTIVA REALIZABLE
Propón un diseño ambicioso visualmente, pero accesible para personas con distintos niveles de experiencia. Da instrucciones prácticas sobre el fondo, las formas grandes, los elementos secundarios, las capas, los detalles y los acabados. Sugiere cómo repartir el trabajo entre 8 participantes sin crear ocho secciones desconectadas.

6. ENTREGABLES
Escribe en español y proporciona:
- Un título evocador.
- Un concepto artístico breve.
- Una descripción de la composición y las formas.
- Una paleta de 5–6 colores con nombres y códigos hexadecimales válidos.
- Una descripción de las técnicas y texturas acrílicas.
- Las influencias artísticas seleccionadas y qué aporta cada una.
- Pasos de pintura claros y prácticos para 8 participantes.
- Una dirección visual final para generar la imagen.

El campo image_prompt debe ser una instrucción detallada para generar una única referencia de pintura acrílica completa y atractiva. Especifica un lienzo horizontal 3:2 que represente las dimensiones físicas de 150 × 100 cm. Muestra toda la composición, sin bordes recortados, tipografía, letras, maquetas, marcos ni una habitación alrededor.
La imagen debe representar de forma reconocible el tema indicado por la decisión 6 y respetar las otras siete decisiones. La dirección artística debe adaptarse a ese tema. Si la inspiración es arquitectura y las formas son geométricas, muestra una escena arquitectónica concreta y variada: no recurras automáticamente a una puerta arqueada con escaleras, un muro naranja y una montaña al fondo. Cambia el tipo de lugar, el punto de vista, la silueta dominante, la distribución de edificios y el elemento focal. Puedes representar una calle, una plaza, un puerto, una hilera de fachadas, un patio, tejados desde arriba, casas en una ladera o un paseo costero, siempre que elijas una composición clara y distinta. Si la inspiración es naturaleza o agua, puedes utilizar una sensibilidad impresionista cercana a Monet. No permitas que una referencia artística anule el tema elegido. La pintura debe ser atractiva, coherente, realizable y visualmente legible a gran escala. Evita el aspecto de vector, póster, render 3D o ilustración digital limpia. La obra debe llenar el encuadre como una pintura real vista de frente: sin pared, habitación, caballete, marco, passepartout ni mockup.`;;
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

    const architecturalVariations = [
      "Vista a nivel de calle por una calle mediterránea estrecha, con fachadas altas de colores y una perspectiva diagonal que conduce la mirada.",
      "Vista elevada de tejados, terrazas y chimeneas agrupados en una composición de planos geométricos superpuestos.",
      "Una plaza pequeña y soleada rodeada de fachadas variadas, balcones y sombras largas; composición abierta y asimétrica.",
      "Un puerto mediterráneo con edificios junto al agua, pequeños barcos y reflejos; horizonte bajo y fachadas como foco principal.",
      "Casas escalonadas sobre una ladera, vistas en diagonal, con siluetas de tejados irregulares y espacios de cielo entre edificios.",
      "Un paseo costero con una secuencia de edificios de distintas alturas, mar visible a un lado y un punto de fuga lateral.",
      "Un patio arquitectónico íntimo con arcos, ventanas y plantas en macetas, visto desde una esquina; sin convertir la puerta en el único foco.",
      "Una composición de fachadas cercanas, balcones, persianas y ventanas, con recortes parciales de edificios y ritmo de formas verticales.",
      "Una vista panorámica de un pueblo junto al mar, con agrupaciones de casas y un horizonte amplio, sin camino central ni escaleras protagonistas.",
      "Una calle que gira entre casas de colores, vista desde un ángulo ligeramente elevado, con profundidad creada por tamaños y solapamientos."
    ];
    const variationIndex = Math.floor(Math.random() * architecturalVariations.length);
    const selectedArchitecturalVariation = architecturalVariations[variationIndex];
    const compositionVariations = [
      "Composición panorámica y abierta, con el foco visual desplazado hacia un tercio del lienzo y amplio espacio respirable.",
      "Punto de vista ligeramente elevado, con planos superpuestos que crean profundidad sin una perspectiva rígida.",
      "Encuadre más cercano e inmersivo, con un elemento principal grande en primer plano y detalles secundarios que conducen la mirada.",
      "Composición diagonal y asimétrica, con movimiento visual de una esquina a la opuesta.",
      "Composición en capas claras de primer plano, plano medio y fondo, con siluetas variadas y profundidad atmosférica.",
      "Ritmo visual horizontal de formas de distintos tamaños, equilibrado por un único foco de atención desplazado del centro.",
      "Composición amplia con un gran espacio negativo y varios elementos agrupados de forma irregular.",
      "Punto de vista desde una esquina, con solapamientos y cambios de escala que aportan dinamismo."
    ];
    const compositionVariation = compositionVariations[Math.floor(Math.random() * compositionVariations.length)];
    const inspirationText = `${answers[5]?.choice || ""} ${answers[5]?.description || ""}`.toLowerCase();
    const isArchitecture = /arquitectur|architecture|edific|casas|buildings|houses/.test(inspirationText);
    const subjectVariation = isArchitecture
      ? `Para esta generación, explora esta posibilidad arquitectónica: ${selectedArchitecturalVariation} Adáptala a las 8 decisiones y no la conviertas en una plantilla rígida.`
      : "No introduzcas arquitectura ni motivos ajenos al tema solo para variar la imagen; cambia el encuadre y la organización visual manteniendo el tema elegido.";
    const enforcedImagePrompt = `${concept.image_prompt}

DIRECCIÓN Y VARIABILIDAD VISUAL: la inspiración elegida por el grupo determina el tema visible y el lenguaje artístico. No fuerces Monet, nenúfares, agua ni jardines cuando la inspiración sea arquitectura u otro tema. ${subjectVariation}
VARIACIÓN COMPOSITIVA PARA ESTA GENERACIÓN: ${compositionVariation}
Si la inspiración es arquitectura y las formas son geométricas, crea arquitectura reconocible con volúmenes definidos, perspectivas claras y planos de color. Evita repetir la fórmula de una puerta arqueada centrada, escaleras descendentes, un gran muro naranja y una montaña triangular al fondo. No uses siempre la misma vista, el mismo punto de fuga, el mismo número de edificios ni la misma distribución de cielo y suelo. Cambia deliberadamente el encuadre, el punto de vista, las alturas, las siluetas, el elemento focal y el equilibrio entre espacios llenos y vacíos. Las imágenes de una misma categoría deben poder parecer pinturas de escenas diferentes, no variaciones menores de una misma plantilla.
Si la inspiración es naturaleza, jardín o agua, entonces sí puedes usar una sensibilidad impresionista cercana a Monet; también en ese caso varía el motivo, el encuadre y la composición en cada generación. En todos los casos, conserva el tema escogido, las 8 decisiones, la paleta de color elegida (intensidad y temperatura), la pintura acrílica visible y la composición horizontal 3:2 para un lienzo de 150 × 100 cm. Imagen frontal de la pintura completa, sin marco, pared, habitación, caballete, texto ni mockup; no debe parecer un render 3D, un póster ni una ilustración vectorial.`;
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
