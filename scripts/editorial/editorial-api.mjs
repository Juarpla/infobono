import { publicationAudience } from "../../src/editorial/publication.mjs";

export async function editorialRequest(kind, { body, params = {} } = {}) {
  const requestUrl = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  requestUrl.searchParams.set("audience", publicationAudience);
  const identity = await fetch(requestUrl, {
    headers: {
      Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN,
    },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!identity.ok) throw new Error(`GitHub OIDC HTTP ${identity.status}.`);
  const { value } = await identity.json();
  const route = new URL(publicationAudience + "/" + kind);
  for (const [key, value] of Object.entries(params)) route.searchParams.set(key, value);
  const response = await fetch(route, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + value,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error(`Publicación en Infobono HTTP ${response.status}.`);
  return response.json();
}
