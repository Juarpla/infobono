export async function agnes(system, data, maxTokens, model = "agnes-2.5-flash", image) {
  const key = process.env.AGNES_API_KEY;
  if (!key) throw new Error("Falta AGNES_API_KEY.");
  const response = await fetch(
    "https://apihub.agnes-ai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          {
            role: "user",
            content: image
              ? [{ type: "text", text: JSON.stringify(data) }, { type: "image_url", image_url: { url: image } }]
              : JSON.stringify(data),
          },
        ],
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        temperature: 0.15,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(100000),
    },
  );
  if (!response.ok) {
    const error = new Error(`Agnes HTTP ${response.status}.`);
    const retry = response.headers.get("retry-after");
    if (retry) error.retryAfterMs = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
    throw error;
  }
  const result = await response.json();
  const choice = result.choices?.[0];
  if (choice?.finish_reason === "length") {
    console.warn("Agnes alcanzó el límite de generación.");
    return null;
  }
  const content = choice?.message?.content;
  if (typeof content !== "string") throw new Error("Agnes no devolvió texto.");
  try {
    return JSON.parse(
      content
        .trim()
        .replace(/^\x60\x60\x60(?:json)?\s*/i, "")
        .replace(/\s*\x60\x60\x60$/, ""),
    );
  } catch {
    console.warn("Agnes devolvió JSON incompleto o inválido.");
    return null;
  }
}
