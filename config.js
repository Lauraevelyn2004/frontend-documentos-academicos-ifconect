window.IFCONECT_CONFIG = Object.freeze({
  // Proposta de identificador: precisa ser cadastrada pelo GG.
  clientId: "secretaria",

  authUrl: "https://ifsistem-auth.onrender.com",

  // URL real do back-end no Render para produção.
  apiUrl: ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://localhost:8080"
    : "https://secretaria-ifconect.onrender.com",

  paginaInicial: "/"
});

IfsistemSSO.init({
  authUrl: window.IFCONECT_CONFIG.authUrl,
  clientId: window.IFCONECT_CONFIG.clientId,
  redirectUri: location.origin + "/callback.html",
  postLogoutRedirectUri: location.origin + "/"
});