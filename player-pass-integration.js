/* Stage 12 isolated Test Arcade Player Pass integration — DORMANT.
 * TESTADMIN uses a separate verified operator console and auth storage.
 * Never replace the existing hidden robot Developer Control Room.
 * Not loaded by index.html; production remains untouched.
 */
import { mountPlayerPass } from "./player-pass-ui.js";
import { createPlayerPassTurnstile } from "./player-pass-turnstile.js";
import { installAdminControlRoomShortcut } from "./player-pass-admin-shortcut.js";

export async function mountArcadePlayerPass({
  supabase, handles, endpoint, getTurnstileToken, turnstileSiteKey,
}) {
  if (!supabase?.auth || !Array.isArray(handles) || !endpoint ||
      (typeof getTurnstileToken !== "function" && !turnstileSiteKey)) {
    throw new Error("Player Pass integration prerequisites missing");
  }
  const panel = document.querySelector("#arcade-settings-panel > .arcade-settings-body");
  if (!panel) throw new Error("Arcade Control Panel missing");
  if (document.getElementById("arcade-player-pass-host")) throw new Error("Player Pass already mounted");
  const host = document.createElement("div");
  host.id = "arcade-player-pass-host";
  panel.append(host);
  let pass, turnstileWidget, adminShortcut;
  try {
    let tokenProvider = getTurnstileToken;
    if (!tokenProvider) {
      const challengeHost = document.createElement("div");
      host.append(challengeHost);
      turnstileWidget = createPlayerPassTurnstile({host: challengeHost, siteKey: turnstileSiteKey});
      tokenProvider = turnstileWidget.getTurnstileToken;
    }
    pass = mountPlayerPass({host, supabase, handles, endpoint, getTurnstileToken: tokenProvider});
    // A separate, server-verified DON-only entry at the bottom of the Control Panel.
    // The Space Invader Test Lab is independent and never grants administrator access.
    adminShortcut = await installAdminControlRoomShortcut({supabase, controlPanel: panel});
    // TESTADMIN stays in its existing dedicated, independently authenticated console.
    // A player anonymous session must never be reused as an operator session.
    const operatorLink = document.createElement("a");
    operatorLink.href = "https://g1lgamesh20.github.io/big-daddys-test-arcade/player-pass-testadmin.html";
    operatorLink.textContent = "🧪 TESTADMIN Player Pass console";
    operatorLink.rel = "noopener noreferrer";
    operatorLink.target = "_blank";
    operatorLink.style.cssText = "display:block;margin:14px 0;color:#8cff7b";
    host.append(operatorLink);
  } catch (error) {
    adminShortcut?.destroy();
    turnstileWidget?.destroy();
    pass?.remove();
    host.remove();
    throw error;
  }
  return {
    refresh: async () => { /* Player form independently verifies its active registration. */ },
    destroy: () => {
      turnstileWidget?.destroy();
      pass?.remove();
      host.remove();
    },
  };
}
