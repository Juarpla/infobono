import { createRemoteJWKSet, jwtVerify } from "jose";
import { publicationAudience } from "./publication.mjs";

const issuer = "https://token.actions.githubusercontent.com";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"), {
  timeoutDuration: 5000,
});
const branch = "refs/heads/main";
const workflowPrefix = "Juarpla/infobono/.github/workflows/";

export async function editorialIdentity(request: Request) {
  const token = request.headers
    .get("Authorization")
    ?.match(/^Bearer ([\w.-]{20,8000})$/)?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience: publicationAudience,
      algorithms: ["RS256"],
      maxTokenAge: "10 minutes",
      requiredClaims: ["exp", "iat", "nbf"],
    });
    if (payload.repository_id !== "1497459289" || payload.ref !== branch ||
      !["schedule", "workflow_dispatch"].includes(String(payload.event_name))) return null;

    return ["noticias", "guias", "infografias"].find((kind) =>
      payload.workflow_ref === workflowPrefix + "editorial-" + kind + ".yml@" + branch,
    ) ?? null;
  } catch {
    return null;
  }
}
