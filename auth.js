
const CLIENT_ID = "85XAjN7zYrTcmfhI";
const REDIRECT_URI =
  "https://mxsonngithub.github.io/tidal-ai/callback";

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
  ).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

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

window.connectTidal = connectTidal;
