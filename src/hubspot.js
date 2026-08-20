import crypto from "node:crypto";

const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000;
const URI_DECODINGS = new Map([
  ["%3A", ":"],
  ["%2F", "/"],
  ["%3F", "?"],
  ["%40", "@"],
  ["%21", "!"],
  ["%24", "$"],
  ["%27", "'"],
  ["%28", "("],
  ["%29", ")"],
  ["%2A", "*"],
  ["%2C", ","],
  ["%3B", ";"],
]);

function decodeSignatureUri(uri) {
  let decoded = uri;
  for (const [encoded, character] of URI_DECODINGS) {
    decoded = decoded.replaceAll(encoded, character).replaceAll(encoded.toLowerCase(), character);
  }
  return decoded;
}

export function createV3Signature({ method, url, body, timestamp, clientSecret }) {
  const source = `${method}${decodeSignatureUri(url)}${body}${timestamp}`;
  return crypto.createHmac("sha256", clientSecret).update(source).digest("base64");
}

export function isValidHubSpotRequest({
  method,
  url,
  body,
  timestamp,
  signature,
  clientSecret,
  now = Date.now(),
}) {
  const timestampNumber = Number(timestamp);
  if (!Number.isFinite(timestampNumber) || Math.abs(now - timestampNumber) > MAX_SIGNATURE_AGE_MS) {
    return false;
  }

  const expected = createV3Signature({ method, url, body, timestamp, clientSecret });
  const actualBuffer = Buffer.from(signature || "");
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function getDeal(dealId, accessToken, fetchImpl = fetch) {
  const url = new URL(`https://api.hubapi.com/crm/v3/objects/deals/${dealId}`);
  url.searchParams.set("properties", "dealname,amount,dealstage");

  const response = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`HubSpot deal request failed with HTTP ${response.status}`);
  }

  return response.json();
}
