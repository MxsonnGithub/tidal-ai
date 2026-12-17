
const CLIENT_ID = "85XAjN7zYrTcmfhI";
const REDIRECT_URI =
  "https://mxsonngithub.github.io/tidal-ai/callback/";

const TOKEN_URL = "https://auth.tidal.com/v1/oauth2/token";

async function connectTidal() {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32));

  const verifier = Array.from(randomBytes)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );

  const challenge = btoa(
    String.fromCharCode(...new Uint8Array(digest))
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const state = crypto.randomUUID();

  sessionStorage.setItem("tidal_verifier", verifier);
  sessionStorage.setItem("tidal_state", state);

  const params = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: "user.read search.read playlists.read playlists.write",
    code_challenge_method: "S256",
    code_challenge: challenge,
    state
  });

  window.location.href =
    "https://login.tidal.com/authorize?" + params.toString();
}

async function handleTidalCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const error = params.get("error");

  if (!code && !error) return;

  const status = document.getElementById("tidal-status");

  function show(message) {
    if (status) status.textContent = message;
  }

  if (error) {
    show("TIDAL authorization failed: " + error);
    return;
  }

  const savedState = sessionStorage.getItem("tidal_state");
  const returnedState = params.get("state");
  const verifier = sessionStorage.getItem("tidal_verifier");

  if (!savedState || returnedState !== savedState || !verifier) {
    show("Login session expired or state verification failed. Please reconnect.");
    return;
  }

  show("Connecting your TIDAL account...");

  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: CLIENT_ID,
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier
    });

    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });

    const data = await response.json();

    if (!response.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || "Token exchange failed");
    }

    sessionStorage.setItem("tidal_access_token", data.access_token);

    if (data.refresh_token) {
      sessionStorage.setItem("tidal_refresh_token", data.refresh_token);
    }

    sessionStorage.setItem(
      "tidal_token_expiry",
      String(Date.now() + data.expires_in * 1000)
    );

    sessionStorage.removeItem("tidal_verifier");
    sessionStorage.removeItem("tidal_state");

    show("TIDAL connected successfully!");

    // Remove the authorization code from the address bar.
    window.history.replaceState({}, document.title, REDIRECT_URI);

    setTimeout(() => {
      window.location.href = "/tidal-ai/";
    }, 1500);

  } catch (err) {
    show("Connection error: " + err.message);
  }
}

function getTidalAccessToken() {
  return sessionStorage.getItem("tidal_access_token");
}

function disconnectTidal() {
  sessionStorage.removeItem("tidal_access_token");
  sessionStorage.removeItem("tidal_refresh_token");
  sessionStorage.removeItem("tidal_token_expiry");
}

window.connectTidal = connectTidal;
window.handleTidalCallback = handleTidalCallback;
window.getTidalAccessToken = getTidalAccessToken;
window.disconnectTidal = disconnectTidal;

handleTidalCallback();
