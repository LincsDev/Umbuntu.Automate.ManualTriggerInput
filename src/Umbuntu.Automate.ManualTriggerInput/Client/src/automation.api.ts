import { UMB_AUTH_CONTEXT } from "@umbraco-cms/backoffice/auth";
import type { UmbClassInterface } from "@umbraco-cms/backoffice/class-api";

const AUTOMATIONS_API = "/umbraco/automate/management/api/v1/automations";

// There's no generated OpenAPI client for Automate's management API (it isn't published as an
// npm package), so auth is wired by hand per the documented manual-fetch pattern on
// UmbAuthContext.getOpenApiConfiguration(). Path segments are encoded individually, e.g.
// [automationId, "trigger-with-input"].
export async function automationFetch(
  host: UmbClassInterface,
  segments: ReadonlyArray<string>,
  init: RequestInit = {},
): Promise<Response | undefined> {
  const authContext = await host.getContext(UMB_AUTH_CONTEXT);
  if (!authContext) return undefined;
  const config = authContext.getOpenApiConfiguration();

  const path = segments.map(encodeURIComponent).join("/");
  const headers = new Headers(init.headers);

  // Umbraco 17 and 18 expose UmbAuthContext.getLatestToken() (which config.token() delegates to)
  // to refresh/supply a bearer token. Umbraco 19 switched to plain cookie auth, removed
  // getLatestToken(), and deprecated config.token() (which logs a warning and resolves to
  // undefined). Guarding on getLatestToken avoids both the deprecation warning and a malformed
  // "Authorization: Bearer undefined" header on Umbraco 19 while relying on credentials: "include".
  if ("getLatestToken" in authContext && typeof authContext.getLatestToken === "function") {
    const token = await config.token();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${config.base ?? ""}${AUTOMATIONS_API}/${path}`, {
    ...init,
    credentials: config.credentials,
    headers,
  });
}
