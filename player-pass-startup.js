/* Player Pass startup wiring — DEVELOPMENT ONLY.
 * Deliberately NOT referenced by index.html. This module contains public
 * client configuration only; no service-role key or Turnstile secret.
 * Caller must load the Cloudflare Turnstile script before invoking start().
 */
import { mountArcadePlayerPass } from "./player-pass-integration.js";

const SUPABASE_URL = "https://ndpqwuqphxezbrvqboyw.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_igL3pxW6TqvjWfpCclEjsg_PwWoz0SX"; // TEST project publishable key only.
const TURNSTILE_SITE_KEY = "0x4AAAAAAF7pNMnGbksEUOCw"; // Public site key; hostname already authorized.
const ARCADE_BASE = "https://g1lgamesh20.github.io/big-daddys-test-arcade/";
const FUNCTION_ENDPOINT = SUPABASE_URL + "/functions/v1";

export function handlesFromLegends(legends) {
  if (!Array.isArray(legends?.standings)) throw new Error("Verified player directory unavailable");
  const handles = [...new Set(legends.standings
    .map(row => typeof row?.player === "string" ? row.player.trim().toUpperCase() : "")
    .filter(value => /^[A-Z0-9 ]{1,24}$/.test(value)))].sort();
  if (!handles.length) throw new Error("Verified player directory is empty");
  return handles;
}

export async function startArcadePlayerPass({
  createClient,
  fetchJson = async url => {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load player directory");
    return response.json();
  },
  redirectTo = ARCADE_BASE,
} = {}) {
  if (typeof createClient !== "function") throw new Error("Supabase client factory required");
  if (!SUPABASE_PUBLIC_KEY || !TURNSTILE_SITE_KEY) throw new Error("Test Player Pass credentials not configured; activation disabled");
  if (typeof window.turnstile?.render !== "function") {
    throw new Error("Cloudflare Turnstile script must be loaded before Player Pass startup");
  }
  // Player names come from the published iScored-derived standings, never from
  // user-editable input. Server issuance/redemption still validates identities.
  const handles = [...new Set([...handlesFromLegends(await fetchJson(ARCADE_BASE + "legends.json")), "TESTPLAYER"])].sort(); // Isolated test identity only.
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    auth: { detectSessionInUrl: false, persistSession: true, autoRefreshToken: true, storageKey: "big-daddys-test-player-session" },
  });
  const integration = await mountArcadePlayerPass({
    supabase, handles, endpoint: FUNCTION_ENDPOINT,
    turnstileSiteKey: TURNSTILE_SITE_KEY, redirectTo,
  });
  return { ...integration, supabase };
}
