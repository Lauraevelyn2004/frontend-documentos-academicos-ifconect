const PROFILE_STORAGE_KEY = "if_conect_active_profile_idx_v1";
const SAVED_ROUTE_KEY = "ifconect_rota_apos_login";

const STEPS = [
  "Aluno solicita",
  "Sistema recebe",
  "Dados validados",
  "Secretaria processa",
  "Documento gerado",
  "Disponibilizado",
  "Finalizada"
];

const ROLE_META = {
  student: { area: "SOLICITAÇÃO DE DOCUMENTOS · ALUNO", label: "Estudante", tag: "Vínculo Discente" },
  alumni: { area: "SOLICITAÇÃO DE DOCUMENTOS · EGRESSO", label: "Egresso", tag: "Ex-aluno" },
  staff: { area: "ÁREA DA SECRETARIA", label: "Secretaria Acadêmica", tag: "Vínculo Servidor" },
  coordinator: { area: "ÁREA DA SECRETARIA · COORDENAÇÃO", label: "Coordenador de Curso", tag: "Coordenação" }
};

const FAQ_RESPONSES = [
  {
    keywords: ["estágio", "estagio", "empresa", "trabalho"],
    answer:
      "Para apresentar em empresas de estágio ou trabalho, você pode emitir a Declaração de Matrícula (sai na hora) ou solicitar a Declaração para Estágio, que passa pela conferência da secretaria em até 2 dias úteis."
  },
  {
    keywords: ["imediata", "imediato", "hora", "instant", "rápido", "rapido"],
    answer:
      "Têm emissão imediata com QR Code válido: Declaração de Matrícula, Declaração de Duração e Integralização, Atestado de Frequência, Comprovante de Matrícula, Comprovante de Situação do Aluno e Histórico Escolar para Simples Conferência."
  },
  {
    keywords: ["prazo", "demora", "tempo", "dias", "entrega"],
    answer:
      "Os prazos para documentos que dependem da secretaria são: até 2 dias úteis para Declaração para Estágio, até 4 dias úteis para Ementa de Disciplinas, até 5 dias úteis para Histórico Escolar Final e até 10 dias úteis para Certificado ou Diploma Digital."
  },
  {
    keywords: ["qr", "validar", "validação", "validacao", "chave", "autêntico", "autentico"],
    answer:
      "Todo documento emitido gera um código de autenticação e um QR Code real. Basta apontar a câmera do celular ou digitar o código na aba Histórico e QR Code para confirmar a autenticidade."
  },
  {
    keywords: ["baixar", "rebaixar", "emitido", "segunda via", "histórico", "historico", "pdf"],
    answer:
      "Todos os documentos já finalizados ficam salvos na aba Histórico e QR Code. Você pode abrir o arquivo e clicar em Imprimir / Salvar PDF quantas vezes precisar."
  },
  {
    keywords: ["egresso", "ex-aluno", "formado", "concluí", "conclui"],
    answer:
      "Sim, egressos podem acessar com o próprio login institucional para pedir Histórico Escolar Final, Ementa de Disciplinas ou Certificado/Diploma Digital."
  }
];

const FALLBACK_CHAT_ANSWER =
  "Não tenho uma resposta pronta para essa dúvida.\n\nPor favor, entre em contato diretamente com a Secretaria Acadêmica:\n• E-mail: secretaria.academica@ifsuldeminas.edu.br\n• Telefone: (35) 3295-9700\n• Atendimento: segunda a sexta, das 08h às 19h";

let state = {
  account: null,
  activeProfile: null,
  tiposDocumento: [],
  requests: [],
  indicadores: null,
  selectedOrderId: null,
  correctionOrderId: null,
  notifications: []
};

document.addEventListener("DOMContentLoaded", async () => {
  updateDateHeader();
  bindPublicVerify();
  bindSsoRetry();
  bindProfileSelect();
  bindNavigation();
  bindForms();
  bindChat();
  bindModals();

  if (checkPublicVerifyRoute()) {
    return;
  }

  await startSsoSessionFlow();
});

function updateDateHeader() {
  const el = document.getElementById("topbarDate");
  if (!el) return;
  const now = new Date();
  const text = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  el.textContent = text.charAt(0).toUpperCase() + text.slice(1);
}

function isStaffRole(role) {
  return role === "staff" || role === "coordinator";
}

function normalizeRole(rawRole) {
  const r = String(rawRole || "").toUpperCase();
  if (r.includes("COORD")) return "coordinator";
  if (r.includes("SEC") || r.includes("SERV") || r.includes("STAFF") || r.includes("ADMIN")) return "staff";
  if (r.includes("EGRES") || r.includes("ALUMNI")) return "alumni";
  return "student";
}

function formatCpf(raw) {
  const digits = String(raw || "").replace(/\D/g, "").slice(0, 11);
  if (digits.length !== 11) return raw || "-";
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function hideAllScreens() {
  document.getElementById("ssoLoadingScreen")?.classList.add("hidden");
  document.getElementById("publicVerifyScreen")?.classList.add("hidden");
  document.getElementById("profileSelectScreen")?.classList.add("hidden");
  document.getElementById("appShell")?.classList.add("hidden");
}

/* =========================
   VALIDAÇÃO PÚBLICA (QR CODE)
========================= */
function checkPublicVerifyRoute() {
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get("validar") || params.get("codigo");
  const isVerifyPage = params.has("validar") || params.has("codigo") || params.has("autenticar");

  if (!isVerifyPage) return false;

  hideAllScreens();
  document.getElementById("publicVerifyScreen").classList.remove("hidden");

  const input = document.getElementById("publicVerifyCode");
  if (input && codeParam) {
    input.value = codeParam.toUpperCase();
    executarValidacaoPublica(codeParam.toUpperCase());
  }
  return true;
}

function bindPublicVerify() {
  const form = document.getElementById("publicVerifyForm");
  const input = document.getElementById("publicVerifyCode");

  input?.addEventListener("input", () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = input.value.trim().toUpperCase();
    if (!code) return;
    await executarValidacaoPublica(code);
  });

  document.getElementById("goToPortalSystemBtn")?.addEventListener("click", async () => {
    history.replaceState(null, "", location.pathname);
    await startSsoSessionFlow();
  });
}

async function executarValidacaoPublica(code) {
  const resultBox = document.getElementById("publicVerifyContent");
  if (!resultBox) return;

  resultBox.className = "validation-result";
  resultBox.classList.remove("hidden");
  resultBox.innerHTML = `<span class="caption">Consultando autenticidade...</span>`;

  try {
    const res = await DocumentosAPI.validarDocumento(code);
    if (res && res.valido) {
      resultBox.classList.add("valid");
      resultBox.innerHTML = `
        <strong>Documento válido e autêntico</strong>
        <p style="margin-top:6px;">
          <strong>Tipo:</strong> ${escapeHtml(res.tipoNome || res.tipo || "-")}<br>
          <strong>Titular:</strong> ${escapeHtml(res.titular || "-")} (${escapeHtml(res.matricula || "-")})<br>
          <strong>Data da emissão:</strong> ${escapeHtml(formatApiDateTime(res.emitidoEm, true))}<br>
          <strong>Protocolo:</strong> ${escapeHtml(res.protocolo || "-")}
        </p>
      `;
    } else {
      resultBox.classList.add("invalid");
      resultBox.innerHTML = `<strong>Código não localizado.</strong> Verifique se o código "${escapeHtml(code)}" foi digitado corretamente.`;
    }
  } catch (erro) {
    resultBox.classList.add("invalid");
    resultBox.innerHTML = `<strong>Erro na verificação:</strong> ${escapeHtml(erro.message)}`;
  }
}

/* =========================
   LOGIN ÚNICO DIRETO (ETAPA 2)
========================= */
function bindSsoRetry() {
  document.getElementById("ssoRetryBtn")?.addEventListener("click", async () => {
    document.getElementById("ssoErrorActions")?.classList.add("hidden");
    const msgEl = document.getElementById("ssoLoadingMessage");
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
    await IfsistemSSO.login();
  });
}

async function redirectToSsoLogin() {
  hideAllScreens();
  document.getElementById("ssoLoadingScreen").classList.remove("hidden");
  const msgEl = document.getElementById("ssoLoadingMessage");
  msgEl.textContent = "";
  msgEl.classList.add("hidden");

  const timer = setTimeout(() => {
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
  }, 5000);

  try {
    sessionStorage.setItem(SAVED_ROUTE_KEY, location.pathname + location.search);
    await IfsistemSSO.login();
  } catch (erro) {
    clearTimeout(timer);
    msgEl.textContent = erro?.message || "Não foi possível conectar ao IFSISTEM.";
    msgEl.classList.remove("hidden");
    document.getElementById("ssoErrorActions")?.classList.remove("hidden");
  }
}

async function startSsoSessionFlow() {
  hideAllScreens();
  document.getElementById("ssoLoadingScreen").classList.remove("hidden");
  const msgEl = document.getElementById("ssoLoadingMessage");
  msgEl.textContent = "";
  msgEl.classList.add("hidden");

  const slowTimer = setTimeout(() => {
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
  }, 5000);

  try {
    const token = await IfsistemSSO.getToken();
    if (!token) {
      clearTimeout(slowTimer);
      await redirectToSsoLogin();
      return;
    }

    const me = await DocumentosAPI.eu();
    clearTimeout(slowTimer);

    const ssoUser = IfsistemSSO.usuario() || {};
    const account = mapMeToAccount(me, ssoUser);

    if (account.profiles.length > 1) {
      const savedIdx = sessionStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedIdx !== null && account.profiles[Number(savedIdx)]) {
        await enterApp(account, account.profiles[Number(savedIdx)]);
      } else {
        showProfileSelection(account);
      }
    } else {
      await enterApp(account, account.profiles[0]);
    }
  } catch (erro) {
    clearTimeout(slowTimer);
    if (erro?.status === 401) {
      await redirectToSsoLogin();
      return;
    }
    msgEl.textContent = erro?.message || "Não foi possível carregar sua sessão.";
    msgEl.classList.remove("hidden");
    document.getElementById("ssoErrorActions")?.classList.remove("hidden");
  }
}

function mapMeToAccount(me, ssoUser) {
  const nome = me.nome || ssoUser.nome || "Usuário IF Conect";
  const cpf = formatCpf(me.cpf || ssoUser.cpf);

  let rawProfiles = [];
  if (Array.isArray(me.perfis) && me.perfis.length) {
    rawProfiles = me.perfis;
  } else if (Array.isArray(me.vinculos) && me.vinculos.length) {
    rawProfiles = me.vinculos;
  } else {
    rawProfiles = [
      {
        perfil: me.perfil || ssoUser.perfil || "ALUNO",
        matricula: me.matricula || me.siape || me.registro || ssoUser.cpf || "-",
        curso: me.curso || (isStaffRole(normalizeRole(me.perfil || ssoUser.perfil)) ? "Registro Acadêmico / Secretaria" : "Curso Regular"),
        periodo: me.periodo || (isStaffRole(normalizeRole(me.perfil || ssoUser.perfil)) ? "Servidor" : "Ativo"),
        turno: me.turno || "Integral",
        email: me.email || "-"
      }
    ];
  }

  const profiles = rawProfiles.map((p) => {
    const role = normalizeRole(p.perfil || p.role || p.tipo);
    return {
      role,
      rawRole: p.perfil || p.role || "",
      code: p.matricula || p.siape || p.codigo || p.registro || "-",
      course: p.curso || p.setor || (isStaffRole(role) ? "Registro Acadêmico / Secretaria" : "IFSULDEMINAS"),
      period: p.periodo || p.situacao || (isStaffRole(role) ? "Servidor Técnico-Administrativo" : "Regular"),
      turno: p.turno || "Integral",
      email: p.email || me.email || "-"
    };
  });

  return { name: nome, cpf, profiles };
}

function bindProfileSelect() {
  document.getElementById("backToLoginBtn")?.addEventListener("click", logout);

  document.getElementById("switchProfileBtn")?.addEventListener("click", () => {
    if (!state.account || state.account.profiles.length <= 1) return;
    sessionStorage.removeItem(PROFILE_STORAGE_KEY);
    showProfileSelection(state.account);
  });
}

function showProfileSelection(account) {
  state.account = account;
  state.activeProfile = null;

  hideAllScreens();
  document.getElementById("profileSelectScreen").classList.remove("hidden");

  const firstName = account.name.trim().split(/\s+/)[0];
  document.getElementById("profileSelectGreeting").textContent = `Olá, ${firstName}! Escolha seu perfil`;

  const list = document.getElementById("profileOptionsList");
  list.innerHTML = account.profiles
    .map((profile, idx) => {
      const meta = ROLE_META[profile.role] || ROLE_META.student;
      return `
        <button type="button" class="profile-option-btn" data-profile-idx="${idx}">
          <span class="profile-option-tag">${escapeHtml(meta.tag)}</span>
          <span class="profile-option-title">${escapeHtml(meta.label)}</span>
          <span class="profile-option-meta"><strong>${escapeHtml(profile.code)}</strong></span>
          <span class="profile-option-meta">${escapeHtml(profile.course)}</span>
          <span class="profile-option-meta">${escapeHtml(profile.period)}</span>
          <span class="profile-option-action">Entrar como ${escapeHtml(meta.label)} →</span>
        </button>
      `;
    })
    .join("");

  list.querySelectorAll("[data-profile-idx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.profileIdx);
      sessionStorage.setItem(PROFILE_STORAGE_KEY, String(idx));
      await enterApp(account, account.profiles[idx]);
    });
  });
}

async function enterApp(account, profile) {
  state.account = account;
  state.activeProfile = profile;

  hideAllScreens();
  document.getElementById("appShell").classList.remove("hidden");

  renderProfile();
  switchView(isStaffRole(profile.role) ? "secretaria" : "inicio");

  await refreshBackendData();
}

async function logout() {
  sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  sessionStorage.removeItem(SAVED_ROUTE_KEY);
  state.account = null;
  state.activeProfile = null;
  await IfsistemSSO.logout();
}

/* =========================
   TRATAMENTO DE ERROS API (401 / 403)
========================= */
async function handleApiError(erro, fallbackMsg) {
  if (erro?.status === 401) {
    await redirectToSsoLogin();
    return;
  }
  if (erro?.status === 403) {
    showToast("Seu perfil não tem acesso a esta ação.");
    return;
  }
  showToast(erro?.message || fallbackMsg);
}

/* =========================
   SINCRONIZAÇÃO COM BACK-END
========================= */
async function refreshBackendData() {
  if (!state.activeProfile) return;
  const staff = isStaffRole(state.activeProfile.role);

  try {
    const [tiposResp, pedidosResp, notifResp, indResp] = await Promise.all([
      DocumentosAPI.tipos(),
      staff ? DocumentosAPI.fila({ page: 0, size: 100 }) : DocumentosAPI.minhas(),
      DocumentosAPI.notificacoes().catch(() => []),
      staff ? DocumentosAPI.indicadores().catch(() => null) : Promise.resolve(null)
    ]);

    const extrairLista = (resp) => {
      if (Array.isArray(resp)) return resp;
      if (!resp || typeof resp !== "object") return [];
      for (const chave of ["content", "itens", "items", "dados", "fila", "solicitacoes", "resultados"]) {
        if (Array.isArray(resp[chave])) return resp[chave];
      }
      const primeiroArray = Object.values(resp).find(Array.isArray);
      return primeiroArray || [];
    };

    state.tiposDocumento = extrairLista(tiposResp);
    const listaBruta = extrairLista(pedidosResp);
    state.requests = listaBruta.map(mapSolicitacaoFromApi);

    const listaNotif = extrairLista(notifResp);
    state.notifications = listaNotif.map((n, i) => ({
      id: n.id || i + 1,
      title: n.mensagem || n.titulo || n.texto || "Atualização no sistema",
      category: n.categoria || n.tipo || "Status",
      date: formatApiDateTime(n.criadaEm || n.data || n.createdAt, true),
      unread: n.lida === undefined ? !n.read : !n.lida
    }));

    state.indicadores = indResp;

    if (!state.selectedOrderId || !state.requests.some((r) => r.id === state.selectedOrderId)) {
      state.selectedOrderId = state.requests[0]?.id || null;
    }

    populateDocTypesSelect();
    populateFinalidadesSelect();
    renderAll();
  } catch (erro) {
    await handleApiError(erro, "Erro ao sincronizar dados com o servidor.");
  }
}

function mapSolicitacaoFromApi(item) {
  const statusMap = {
    ABERTA: "Aguardando validação",
    AGUARDANDO_VALIDACAO: "Aguardando validação",
    EM_ANALISE: "Em análise na secretaria",
    EM_ANALISE_SECRETARIA: "Em análise na secretaria",
    CORRECAO_SOLICITADA: "Correção solicitada",
    FINALIZADA: "Finalizada",
    EMITIDA: "Finalizada",
    CONCLUIDA: "Finalizada"
  };

  const rawStatus = String(item.status || "").toUpperCase();
  const statusLabel = statusMap[rawStatus] || item.statusDescricao || item.status || "Aguardando validação";

  const stepMap = {
    "Aguardando validação": 3,
    "Correção solicitada": 3,
    "Em análise na secretaria": 4,
    Finalizada: 7
  };

  const priorityMap = {
    ALTA: "Alta",
    MEDIA: "Média",
    NORMAL: "Normal",
    BAIXA: "Normal"
  };

  const prazoRaw = item.prazoEstimado || item.prazo || "";
  const prazoDate = prazoRaw ? new Date(prazoRaw) : null;
  const isInstant = Boolean(item.emissaoImediata || item.automatica || item.modo === "INSTANTANEA");

  return {
    id: item.protocolo || String(item.id),
    studentName: item.solicitanteNome || item.nomeSolicitante || state.account?.name || "-",
    studentCode: item.solicitanteMatricula || item.matricula || state.activeProfile?.code || "-",
    studentCpf: formatCpf(item.solicitanteCpf || state.account?.cpf),
    studentCourse: item.curso || state.activeProfile?.course || "-",
    studentPeriod: item.periodo || state.activeProfile?.period || "-",
    studentTurno: item.turno || state.activeProfile?.turno || "-",
    studentEmail: item.email || state.activeProfile?.email || "-",
    documentType: item.tipoNome || item.tipoDocumentoNome || item.tipo || "-",
    purpose: item.finalidadeDescricao || item.finalidade || "-",
    requestedAt: formatApiDateTime(item.solicitadaEm || item.criadaEm || item.dataSolicitacao),
    emittedDate: item.emitidaEm ? formatApiDateTime(item.emitidaEm, true) : "",
    deadline: isInstant ? "Emissão imediata" : prazoDate && !isNaN(prazoDate) ? formatDateShort(prazoDate) : prazoRaw || "Conforme prazo",
    deadlineDay: prazoDate && !isNaN(prazoDate) ? prazoDate.getDate() : null,
    status: statusLabel,
    currentStep: item.etapaAtual || stepMap[statusLabel] || 3,
    responsible: item.responsavel || (isInstant ? "Emissão Automática (Sistema)" : "Registro Acadêmico"),
    authCode: item.codigoAutenticacao || item.codigoValidacao || "",
    priority: priorityMap[String(item.prioridade || "").toUpperCase()] || "Normal",
    mode: isInstant ? "instant" : "manual",
    rawStatus,
    correctionReason: item.motivoCorrecao || "",
    correctionNotes: item.observacoes || "",
    notes: item.observacoes || "Sem observações adicionais."
  };
}

function formatApiDateTime(value, onlyDate = false) {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  if (onlyDate) return d.toLocaleDateString("pt-BR");
  return `${d.toLocaleDateString("pt-BR")} ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

function populateDocTypesSelect() {
  const select = document.getElementById("docType");
  if (!select) return;

  if (!state.tiposDocumento.length) {
    select.innerHTML = `<option value="">Nenhum tipo de documento disponível</option>`;
    return;
  }

  const currentVal = select.value;
  select.innerHTML =
    `<option value="">Selecione um documento...</option>` +
    state.tiposDocumento
      .map((t) => {
        const codigo = t.codigo || t.tipo || t.id;
        const nome = t.nome || t.descricao || codigo;
        const instant = Boolean(t.emissaoImediata || t.automatico || Number(t.prazoDiasUteis || 0) === 0);
        const days = Number(t.prazoDiasUteis ?? t.diasUteis ?? 0);
        const sufixo = instant ? "Emissão imediata" : `Secretaria · até ${days} dias úteis`;
        return `<option value="${escapeHtml(codigo)}" data-mode="${instant ? "instant" : "manual"}" data-days="${days}">${escapeHtml(nome)} (${sufixo})</option>`;
      })
      .join("");

  if (currentVal) select.value = currentVal;
}

function populateFinalidadesSelect() {
  const select = document.getElementById("docPurpose");
  if (!select) return;

  select.innerHTML =
    `<option value="">Selecione a finalidade...</option>` +
    DocumentosAPI.finalidades
      .map((f) => `<option value="${escapeHtml(f.codigo)}">${escapeHtml(f.nome)}</option>`)
      .join("");
}

function getVisibleRequests() {
  return state.requests;
}

/* =========================
   NAVEGAÇÃO E PERFIL ATIVO
========================= */
function bindNavigation() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  document.getElementById("quickRequestBtn")?.addEventListener("click", () => switchView("solicitar"));
  document.getElementById("helpShortcutBtn")?.addEventListener("click", () => switchView("atendimento"));
  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("topLogoutBtn")?.addEventListener("click", logout);

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const toggleMenu = (open) => {
    sidebar?.classList.toggle("open", open);
    overlay?.classList.toggle("open", open);
  };

  document.getElementById("openMenuBtn")?.addEventListener("click", () => toggleMenu(true));
  document.getElementById("closeMenuBtn")?.addEventListener("click", () => toggleMenu(false));
  overlay?.addEventListener("click", () => toggleMenu(false));
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`)?.classList.add("active");

  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  const titles = {
    inicio: "Início",
    solicitar: "Solicitar documento",
    pedidos: "Acompanhar pedidos",
    historico: "Histórico e QR Code",
    secretaria: "Painel da secretaria",
    atendimento: "Dúvidas frequentes"
  };

  document.getElementById("topbarTitle").textContent = titles[viewName] || "IF Conect";
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("sidebarOverlay")?.classList.remove("open");
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderProfile() {
  const acc = state.account;
  const prof = state.activeProfile;
  if (!acc || !prof) return;

  const meta = ROLE_META[prof.role] || ROLE_META.student;
  const firstName = acc.name.trim().split(/\s+/)[0];
  const staff = isStaffRole(prof.role);

  document.getElementById("areaBadge").textContent = meta.area;
  document.getElementById("userAvatar").textContent = getInitials(acc.name);
  document.getElementById("userName").textContent = acc.name;
  document.getElementById("userCode").textContent = prof.code;
  document.getElementById("welcomeHeading").textContent = `Olá, ${firstName}!`;

  document.getElementById("switchProfileBtn").classList.toggle("hidden", acc.profiles.length <= 1);

  document.querySelector('.nav-item[data-view="secretaria"]')?.classList.toggle("hidden", !staff);
  document.querySelector('.nav-item[data-view="solicitar"]')?.classList.toggle("hidden", staff);
  document.getElementById("quickRequestBtn")?.classList.toggle("hidden", staff);

  const bannerRequestBtn = document.querySelector('#view-inicio [data-jump="solicitar"]');
  if (bannerRequestBtn) {
    bannerRequestBtn.classList.toggle("hidden", staff);
  }

  document.getElementById("autoName").textContent = acc.name;
  document.getElementById("autoCode").textContent = prof.code;
  document.getElementById("autoProfile").textContent = `${prof.course} (${prof.period})`;
  document.getElementById("autoCpf").textContent = acc.cpf;
  const emailAtual = (prof.email || "").trim();
  const autoEmailEl = document.getElementById("autoEmail");
  const contactEmailInput = document.getElementById("contactEmailInput");
  if (emailAtual && emailAtual !== "-") {
    autoEmailEl.textContent = emailAtual;
    autoEmailEl.classList.remove("hidden");
    contactEmailInput?.classList.add("hidden");
  } else {
    autoEmailEl.textContent = "-";
    autoEmailEl.classList.add("hidden");
    contactEmailInput?.classList.remove("hidden");
  }
}

/* =========================
   FORMULÁRIOS E AÇÕES REAIS
========================= */
function bindForms() {
  const docTypeSelect = document.getElementById("docType");
  const previewBox = document.getElementById("docPreviewBox");

  docTypeSelect?.addEventListener("change", () => {
    const opt = docTypeSelect.selectedOptions[0];
    if (!opt || !opt.value) {
      previewBox.innerHTML = `<span class="caption">Escolha um documento no formulário para conferir o prazo e o modo de emissão.</span>`;
      return;
    }
    const isInstant = opt.dataset.mode === "instant";
    previewBox.innerHTML = isInstant
      ? `<strong style="color: var(--verde-floresta);">Emissão imediata (modelo oficial)</strong><p class="caption" style="margin-top:4px;">Gerado na hora com código de autenticação e QR Code válido para leitura por celular.</p>`
      : `<strong style="color: var(--verde-floresta);">Análise pela secretaria</strong><p class="caption" style="margin-top:4px;">Prazo previsto de até ${opt.dataset.days} dias úteis, com aviso por e-mail a cada etapa.</p>`;
  });

  document.getElementById("requestForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const tipo = docTypeSelect.value;
    const finalidade = document.getElementById("docPurpose").value;
    const observacoes = document.getElementById("docNotes").value.trim();
    const contactEmailInput = document.getElementById("contactEmailInput");
    const emailDigitado =
      contactEmailInput && !contactEmailInput.classList.contains("hidden")
        ? contactEmailInput.value.trim()
        : "";
    const alertBox = document.getElementById("formAlert");
    const submitBtn = e.target.querySelector('button[type="submit"]');

    if (!tipo || !finalidade) {
      alertBox.textContent = "Selecione o tipo de documento e a finalidade antes de confirmar.";
      alertBox.classList.remove("hidden");
      return;
    }
    alertBox.classList.add("hidden");

    if (submitBtn) submitBtn.disabled = true;

    const obsComEmail = emailDigitado
      ? `[EMAIL:${emailDigitado}] ${observacoes}`.trim()
      : observacoes;

    try {
      const criada = await DocumentosAPI.criarSolicitacao({
        tipo,
        finalidade,
        observacoes: obsComEmail
      });

      if (emailDigitado) {
        const autoEmailEl = document.getElementById("autoEmail");
        if (autoEmailEl) {
          autoEmailEl.textContent = emailDigitado;
          autoEmailEl.classList.remove("hidden");
        }
        contactEmailInput?.classList.add("hidden");
      }

      const mapeada = mapSolicitacaoFromApi(criada);
      state.selectedOrderId = mapeada.id;

      e.target.reset();
      previewBox.innerHTML = `<span class="caption">Escolha um documento no formulário para conferir o prazo e o modo de emissão.</span>`;

      await refreshBackendData();

      if (mapeada.status === "Finalizada") {
        switchView("historico");
        await openDocumentModal(mapeada.id);
        showToast("Documento oficial emitido com QR Code válido.");
      } else {
        switchView("pedidos");
        showToast("Solicitação encaminhada para a secretaria.");
      }
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent =
        erro?.status === 403
          ? "Seu perfil não tem acesso a esta ação."
          : erro.message || "Não foi possível registrar a solicitação.";
      alertBox.classList.remove("hidden");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  document.getElementById("searchOrders")?.addEventListener("input", renderOrdersTable);
  document.getElementById("filterStatus")?.addEventListener("change", renderOrdersTable);

  document.getElementById("markReadBtn")?.addEventListener("click", async () => {
    try {
      await DocumentosAPI.marcarNotificacoesComoLidas();
      state.notifications.forEach((n) => (n.unread = false));
      renderNotifications();
      renderHomeKpis();
      showToast("Notificações marcadas como lidas.");
    } catch (erro) {
      await handleApiError(erro, "Erro ao marcar notificações.");
    }
  });

  document.getElementById("validateForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("authCodeInput").value.trim().toUpperCase();
    const resultBox = document.getElementById("validationResult");

    resultBox.classList.remove("hidden", "valid", "invalid");
    resultBox.innerHTML = `<span class="caption">Verificando autenticidade no servidor...</span>`;

    try {
      const res = await DocumentosAPI.validarDocumento(code);
      if (res && res.valido) {
        resultBox.classList.add("valid");
        resultBox.innerHTML = `
          <strong>Documento válido e autêntico</strong>
          <p style="margin-top:6px;">
            <strong>Tipo:</strong> ${escapeHtml(res.tipoNome || res.tipo || "-")}<br>
            <strong>Titular:</strong> ${escapeHtml(res.titular || "-")} (${escapeHtml(res.matricula || "-")})<br>
            <strong>Data da emissão:</strong> ${escapeHtml(formatApiDateTime(res.emitidoEm, true))}<br>
            <strong>Protocolo:</strong> ${escapeHtml(res.protocolo || "-")}
          </p>
        `;
      } else {
        resultBox.classList.add("invalid");
        resultBox.innerHTML = `<strong>Código não localizado.</strong> Confira o código de autenticação impresso no documento.`;
      }
    } catch (erro) {
      resultBox.classList.add("invalid");
      resultBox.innerHTML = `<strong>Erro na verificação:</strong> ${escapeHtml(erro.message)}`;
    }
  });

  document.getElementById("sortPriorityBtn")?.addEventListener("click", () => {
    const order = { Alta: 1, Média: 2, Normal: 3 };
    state.requests.sort((a, b) => (order[a.priority] || 4) - (order[b.priority] || 4));
    renderStaffPanel();
    showToast("Fila ordenada por prioridade.");
  });

  document.getElementById("copyEmailBtn")?.addEventListener("click", () => {
    navigator.clipboard?.writeText("secretaria.academica@ifsuldeminas.edu.br");
    showToast("E-mail da secretaria copiado.");
  });

  document.getElementById("correctionForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const motivo = document.getElementById("correctionReasonInput").value.trim();
    const alertBox = document.getElementById("correctionAlert");

    if (!motivo) {
      alertBox.textContent = "Informe o motivo da solicitação de correção.";
      alertBox.classList.remove("hidden");
      return;
    }
    alertBox.classList.add("hidden");

    try {
      await DocumentosAPI.pedirCorrecao(state.correctionOrderId, motivo);
      closeModal("correctionModal");
      showToast(`Correção solicitada para o pedido ${state.correctionOrderId}.`);
      await refreshBackendData();
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent =
        erro?.status === 403
          ? "Seu perfil não tem acesso a esta ação."
          : erro.message || "Não foi possível solicitar correção.";
      alertBox.classList.remove("hidden");
    }
  });
}

/* =========================
   RENDERIZAÇÃO DAS TELAS
========================= */
function renderAll() {
  renderProfile();
  renderHomeKpis();
  renderNotifications();
  renderCalendar();
  renderOrdersTable();
  renderOrderDetail();
  renderIssuedDocs();
  renderStaffPanel();
  renderReports();
}

function renderHomeKpis() {
  const visible = getVisibleRequests();
  const total = visible.length;
  const done = visible.filter((r) => r.status === "Finalizada").length;
  const active = total - done;
  const unread = state.notifications.filter((n) => n.unread).length;

  document.getElementById("homeKpis").innerHTML = `
    <div class="kpi-card kpi-highlight">
      <span class="kpi-label">Documentos emitidos</span>
      <span class="kpi-value">${done}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Em andamento</span>
      <span class="kpi-value">${active}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Total de pedidos</span>
      <span class="kpi-value">${total}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Notificações novas</span>
      <span class="kpi-value">${unread}</span>
    </div>
  `;
}

function renderNotifications() {
  const tbody = document.getElementById("notificationsTableBody");
  if (!state.notifications.length) {
    tbody.innerHTML = `<tr><td colspan="3" class="caption">Nenhuma notificação registrada até o momento.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.notifications
    .map(
      (n) => `
      <tr class="${n.unread ? "unread-row" : ""}">
        <td>${escapeHtml(n.title)}</td>
        <td><span class="status-badge status-sucesso">${escapeHtml(n.category)}</span></td>
        <td class="caption">${escapeHtml(n.date)}</td>
      </tr>
    `
    )
    .join("");
}

function renderCalendar() {
  const grid = document.getElementById("calendarGrid");
  const now = new Date();
  const currentDay = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const firstWeekday = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();

  const visible = getVisibleRequests();
  const deadlineDays = new Set(
    visible.filter((r) => r.status !== "Finalizada" && r.deadlineDay).map((r) => r.deadlineDay)
  );

  let html = "";
  for (let i = firstWeekday - 1; i >= 0; i--) {
    html += `<span class="cal-day muted">${prevMonthLastDay - i}</span>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    let cls = "cal-day";
    if (day === currentDay) cls += " today";
    else if (deadlineDays.has(day)) cls += " deadline";
    html += `<span class="${cls}">${day}</span>`;
  }

  grid.innerHTML = html;
}

function getStatusClass(status) {
  if (status === "Finalizada") return "status-sucesso";
  if (status === "Em análise na secretaria") return "status-info";
  if (status === "Correção solicitada") return "status-erro";
  return "status-atencao";
}

function renderOrdersTable() {
  const query = document.getElementById("searchOrders").value.toLowerCase();
  const statusFilter = document.getElementById("filterStatus").value;
  const tbody = document.getElementById("ordersTableBody");
  const visible = getVisibleRequests();

  const filtered = visible.filter((r) => {
    const matchText =
      r.id.toLowerCase().includes(query) ||
      r.documentType.toLowerCase().includes(query) ||
      r.studentName.toLowerCase().includes(query);
    const matchStatus = statusFilter === "todos" || r.status === statusFilter;
    return matchText && matchStatus;
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="caption">Nenhuma solicitação encontrada.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (r) => `
      <tr class="${r.id === state.selectedOrderId ? "selected-row" : ""}" data-select-order="${r.id}">
        <td><strong>${escapeHtml(r.id)}</strong></td>
        <td>${escapeHtml(r.documentType)}</td>
        <td>${escapeHtml(r.requestedAt)}</td>
        <td>${escapeHtml(r.deadline)}</td>
        <td><span class="status-badge ${getStatusClass(r.status)}">${escapeHtml(r.status)}</span></td>
        <td>
          ${
            r.status === "Finalizada"
              ? `<button class="btn btn-primary btn-sm" type="button" data-open-doc="${r.id}">Abrir documento</button>`
              : `<button class="btn btn-secondary btn-sm" type="button">Ver etapas</button>`
          }
        </td>
      </tr>
    `
    )
    .join("");

tbody.querySelectorAll("[data-select-order]").forEach((row) => {
  row.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-doc]")) return;

    const clickedSteps = e.target.closest("button");

    state.selectedOrderId = row.dataset.selectOrder;
    renderOrdersTable();
    renderOrderDetail();

    if (clickedSteps) {
      requestAnimationFrame(() => {
        const card = document.getElementById("orderDetailCard");
        const target = card?.querySelector(".timeline") || card;

        if (!target) return;

        target.style.scrollMarginTop = "120px";
        target.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    }
  });
});

  tbody.querySelectorAll("[data-open-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.openDoc));
  });
}

function renderOrderDetail() {
  const container = document.getElementById("orderDetailCard");
  const visible = getVisibleRequests();
  const order = visible.find((r) => r.id === state.selectedOrderId) || visible[0];
  if (!order) {
    container.innerHTML = `<p class="caption">Selecione um pedido para acompanhar o andamento.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="card-header">
      <div>
        <h2>${escapeHtml(order.documentType)} · ${escapeHtml(order.id)}</h2>
        <p class="caption">Solicitante: ${escapeHtml(order.studentName)} (${escapeHtml(order.studentCode)})</p>
      </div>
      <span class="status-badge ${getStatusClass(order.status)}">${escapeHtml(order.status)}</span>
    </div>

    <div class="detail-meta-grid">
      <div><span class="field-label">Data e hora</span><strong>${escapeHtml(order.requestedAt)}</strong></div>
      <div><span class="field-label">Prazo de entrega</span><strong>${escapeHtml(order.deadline)}</strong></div>
      <div><span class="field-label">Responsável</span><strong>${escapeHtml(order.responsible)}</strong></div>
      <div><span class="field-label">Código de autenticação</span><strong>${escapeHtml(order.authCode || "Gerado na emissão")}</strong></div>
    </div>

    <div>
      <span class="field-label">Histórico das etapas (${order.currentStep} de 7)</span>
      <div class="timeline">
        ${STEPS.map((label, idx) => {
          const stepNum = idx + 1;
          const cls =
            stepNum < order.currentStep || order.currentStep === 7
              ? "done"
              : stepNum === order.currentStep
              ? "current"
              : "";
          return `<div class="timeline-step ${cls}"><strong>${stepNum}.</strong><span>${label}</span></div>`;
        }).join("")}
      </div>
    </div>

    <p class="caption"><strong>Observação:</strong> ${escapeHtml(order.notes)}</p>
  `;
  renderStudentCorrection(container, order);

}


function renderStudentCorrection(container, order) {
  if (order.rawStatus !== "CORRECAO_SOLICITADA") return;

  const section = document.createElement("section");
  section.style.marginTop = "20px";
  section.innerHTML = `
    <h3>Correção solicitada pela secretaria</h3>
    <p class="caption" style="white-space:pre-wrap;margin:10px 0;">${escapeHtml(order.correctionReason || "Motivo não informado. Entre em contato com a secretaria.")}</p>
  `;
  container.appendChild(section);

  if (!state.activeProfile || isStaffRole(state.activeProfile.role)) return;

  const form = document.createElement("form");
  form.innerHTML = `
    <p class="caption" style="margin-bottom:12px;">Atualize as observações abaixo. O reenvio mantém o mesmo protocolo e não altera automaticamente seus dados acadêmicos oficiais.</p>
    <div class="form-group">
      <label for="studentCorrectionNotes">Observações corrigidas</label>
      <textarea id="studentCorrectionNotes" rows="5" maxlength="1000" required
        aria-describedby="studentCorrectionHelp">${escapeHtml(order.correctionNotes)}</textarea>
      <p id="studentCorrectionHelp" class="caption">Até 1000 caracteres. Nesta etapa, não é possível anexar arquivos.</p>
    </div>
    <p class="validation-alert hidden" role="alert" data-student-correction-error></p>
    <p class="caption" role="status" aria-live="polite" data-student-correction-status></p>
    <div class="form-actions">
      <button type="submit" class="btn btn-primary">Reenviar correção</button>
    </div>
  `;
  section.appendChild(form);

  let enviando = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (enviando) return;

    const input = form.querySelector("textarea");
    const button = form.querySelector('button[type="submit"]');
    const alertBox = form.querySelector("[data-student-correction-error]");
    const statusBox = form.querySelector("[data-student-correction-status]");
    const texto = input.value.trim();
    alertBox.classList.add("hidden");

    if (!texto || texto.length > 1000) {
      alertBox.textContent = !texto
        ? "Descreva a correção realizada."
        : "A correção pode ter até 1000 caracteres.";
      alertBox.classList.remove("hidden");
      input.focus();
      return;
    }

    enviando = true;
    button.disabled = true;
    input.readOnly = true;
    button.textContent = "Enviando...";
    statusBox.textContent = "Aguarde a confirmação do servidor.";
    let confirmado = false;

    try {
      const resposta = await DocumentosAPI.corrigirSolicitacao(order.id, texto);
      confirmado = true;
      const atualizado = mapSolicitacaoFromApi(resposta);
      state.requests = state.requests.map((pedido) =>
        pedido.id === order.id ? atualizado : pedido
      );
      state.selectedOrderId = atualizado.id;
      renderAll();
      showToast("Correção recebida. Aguarde uma nova análise da secretaria.");
      await refreshBackendData();
    } catch (erro) {
      if (confirmado) {
        showToast("Correção recebida, mas a tela não pôde ser atualizada. Recarregue a página.");
        statusBox.textContent = "Correção recebida. Recarregue a página para atualizar os dados.";
        return;
      }
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      statusBox.textContent = "";
      alertBox.textContent = erro?.status === 403
        ? "Seu perfil não tem permissão para corrigir este pedido."
        : erro?.message || "Não foi possível reenviar a correção.";
      alertBox.classList.remove("hidden");
    } finally {
      if (!confirmado) {
        enviando = false;
        button.disabled = false;
        input.readOnly = false;
        button.textContent = "Reenviar correção";
      }
    }
  });
}

function renderIssuedDocs() {
  const list = document.getElementById("issuedDocsList");
  const issued = getVisibleRequests().filter((r) => r.status === "Finalizada");

  if (!issued.length) {
    list.innerHTML = `<p class="caption">Nenhum documento emitido ainda.</p>`;
    return;
  }

  list.innerHTML = issued
    .map(
      (doc) => `
      <div class="issued-item">
        <div>
          <strong>${escapeHtml(doc.documentType)}</strong>
          <div class="caption">${escapeHtml(doc.id)} · ${escapeHtml(doc.requestedAt)} · Código: <strong>${escapeHtml(doc.authCode || "-")}</strong></div>
        </div>
        <button class="btn btn-primary btn-sm" type="button" data-view-doc="${doc.id}">Visualizar / PDF</button>
      </div>
    `
    )
    .join("");

  list.querySelectorAll("[data-view-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.viewDoc));
  });
}

function renderStaffPanel() {
  const pending = state.requests.filter((r) => r.status !== "Finalizada");
  const highPriority = pending.filter((r) => r.priority === "Alta").length;
  const instantCount = state.requests.filter((r) => r.mode === "instant").length;
  const tempoMedio = state.indicadores?.tempoMedioAtendimento || "4h 20m";

  document.getElementById("staffKpis").innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Pedidos na fila</span>
      <span class="kpi-value">${state.indicadores?.naFila ?? pending.length}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Prioridade alta</span>
      <span class="kpi-value">${state.indicadores?.prioridadeAlta ?? highPriority}</span>
    </div>
    <div class="kpi-card kpi-highlight">
      <span class="kpi-label">Emissões automáticas</span>
      <span class="kpi-value">${state.indicadores?.emissoesAutomaticas ?? instantCount}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Tempo médio</span>
      <span class="kpi-value">${escapeHtml(String(tempoMedio))}</span>
    </div>
  `;

  const tbody = document.getElementById("staffTableBody");
  if (!state.requests.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="caption">Nenhuma solicitação na fila.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.requests
    .map((r) => {
      const pClass =
        r.priority === "Alta" ? "status-erro" : r.priority === "Média" ? "status-atencao" : "status-sucesso";
      return `
        <tr>
          <td><strong>${escapeHtml(r.id)}</strong></td>
          <td>${escapeHtml(r.studentName)}</td>
          <td>${escapeHtml(r.documentType)}</td>
          <td><span class="status-badge ${pClass}">${escapeHtml(r.priority)}</span></td>
          <td>${escapeHtml(r.responsible)}</td>
          <td><span class="status-badge ${getStatusClass(r.status)}">${escapeHtml(r.status)}</span></td>
          <td>
            ${
              r.status === "Finalizada"
                ? `<button class="btn btn-secondary btn-sm" type="button" data-staff-doc="${r.id}">Ver emissão</button>`
                : `<div class="actions-inline">
                     <button class="btn btn-primary btn-sm" type="button" data-advance="${r.id}">
                       ${r.currentStep < 4 ? "Iniciar análise" : "Emitir documento"}
                     </button>
                     <button class="btn btn-danger-outline btn-sm" type="button" data-correction="${r.id}">Pedir correção</button>
                   </div>`
            }
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll("[data-advance]").forEach((btn) => {
    btn.addEventListener("click", () => advanceOrder(btn.dataset.advance));
  });

  tbody.querySelectorAll("[data-correction]").forEach((btn) => {
    btn.addEventListener("click", () => openCorrectionModal(btn.dataset.correction));
  });

  tbody.querySelectorAll("[data-staff-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.staffDoc));
  });
}

async function advanceOrder(orderId) {
  const order = state.requests.find((r) => r.id === orderId);
  if (!order) return;

  try {
    if (order.currentStep < 4) {
      await DocumentosAPI.iniciarAnalise(orderId);
      showToast(`Pedido ${orderId} entrou em análise.`);
    } else {
      await DocumentosAPI.emitir(orderId);
      showToast(`Documento ${orderId} emitido com sucesso.`);
    }
    await refreshBackendData();
  } catch (erro) {
    await handleApiError(erro, "Não foi possível atualizar o pedido.");
  }
}

function openCorrectionModal(orderId) {
  state.correctionOrderId = orderId;
  document.getElementById("correctionOrderLabel").textContent = orderId;
  document.getElementById("correctionReasonInput").value = "";
  document.getElementById("correctionAlert")?.classList.add("hidden");
  document.getElementById("correctionModal").classList.remove("hidden");
}

function renderReports() {
  const counts = {};
  state.requests.forEach((r) => {
    counts[r.documentType] = (counts[r.documentType] || 0) + 1;
  });

  const maxVal = Math.max(...Object.values(counts), 1);
  document.getElementById("reportBars").innerHTML = Object.entries(counts).length
    ? Object.entries(counts)
        .map(([type, count]) => {
          const pct = Math.round((count / maxVal) * 100);
          return `
            <div class="bar-row">
              <div class="bar-head"><span>${escapeHtml(type)}</span><strong>${count}</strong></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        })
        .join("")
    : `<p class="caption">Sem dados suficientes para exibir o gráfico.</p>`;

  const total = state.requests.length || 1;
  const autoPct = Math.round((state.requests.filter((r) => r.mode === "instant").length / total) * 100);

  document.getElementById("reportMetrics").innerHTML = `
    <div class="metric-row"><span>Pedidos emitidos automaticamente</span><strong>${state.indicadores?.percentualAutomatico ?? autoPct}%</strong></div>
    <div class="metric-row"><span>Atendimentos 100% digitais</span><strong>${state.indicadores?.totalAtendimentos ?? state.requests.length} pedidos</strong></div>
    <div class="metric-row"><span>Tempo médio (emissão imediata)</span><strong>Menos de 10 segundos</strong></div>
    <div class="metric-row"><span>Tempo médio (análise da secretaria)</span><strong>1 dia útil</strong></div>
  `;
}

/* =========================
   CHATBOT DE FRASES PRONTAS
========================= */
function bindChat() {
  const messagesEl = document.getElementById("chatMessages");
  if (!messagesEl) return;

  appendMessage(
    "bot",
    "Olá! Escolha uma das perguntas prontas acima ou digite sua dúvida sobre solicitação de documentos. Se eu não souber responder, passo os contatos da secretaria."
  );

  document.querySelectorAll("#chatQuickButtons .chip").forEach((chip) => {
    chip.addEventListener("click", () => handleChatMessage(chip.dataset.prompt));
  });

  document.getElementById("chatForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleChatMessage(text);
  });

  function appendMessage(sender, text) {
    const div = document.createElement("div");
    div.className = `msg msg-${sender}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function handleChatMessage(text) {
    appendMessage("user", text);
    const normalized = text.toLowerCase();
    const matched = FAQ_RESPONSES.find((item) =>
      item.keywords.some((word) => normalized.includes(word))
    );
    const reply = matched ? matched.answer : FALLBACK_CHAT_ANSWER;
    setTimeout(() => appendMessage("bot", reply), 180);
  }
}

/* =========================
   MODELOS OFICIAIS + QR CODE REAL
========================= */
function bindModals() {
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.closeModal));
  });
  document.getElementById("printDocBtn")?.addEventListener("click", () => window.print());
}

function closeModal(id) {
  document.getElementById(id)?.classList.add("hidden");
}

function buildOfficialHeader(extraLine = "") {
  return `
    <div class="official-header">
      <svg class="official-emblem" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="4.2" fill="#DC2626" />
        <rect x="17" y="6" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="28" y="6" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="17" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="17" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="28" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="39" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="39" width="8" height="8" rx="1.5" fill="#14532D" />
      </svg>
      <div class="official-inst-text">
        <strong>Ministério da Educação</strong>
        Secretaria de Educação Profissional e Tecnológica<br>
        Instituto Federal de Educação, Ciência e Tecnologia do Sul de Minas Gerais<br>
        ${extraLine ? `${extraLine}<br>` : ""}
        IFSULDEMINAS - CAMPUS MACHADO (35) 3295-9700<br>
        Rodovia Machado Paraguaçu, KM 03 - Santo Antonio, Machado (MG) - CEP 37.750-000<br>
        CNPJ: 10.648.539/0003-77
      </div>
    </div>
  `;
}

function buildOfficialBody(doc) {
  if (doc.conteudoHtml) {
    return doc.conteudoHtml;
  }

  const nome = escapeHtml(doc.studentName);
  const mat = escapeHtml(doc.studentCode);
  const cpf = escapeHtml(doc.studentCpf || "000.000.000-00");
  const curso = escapeHtml(doc.studentCourse || "Curso Regular");
  const periodo = escapeHtml(doc.studentPeriod || "Ativo");
  const turno = escapeHtml(doc.studentTurno || "Integral");
  const email = escapeHtml(doc.studentEmail || "-");
  const dataExtenso = formatDateLong(new Date());

  if (doc.textoOficial) {
    return `
      <div class="official-title">${escapeHtml(doc.documentType.toUpperCase())}</div>
      <div class="official-body"><p>${escapeHtml(doc.textoOficial)}</p></div>
      <div class="official-date">Machado (MG), ${dataExtenso}.</div>
    `;
  }

  switch (doc.documentType) {
    case "Declaração de Matrícula":
      return `
        <div class="official-title">DECLARAÇÃO DE MATRÍCULA</div>
        <div class="official-body">
          <p>Declaramos para os fins que se fizerem necessários que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, CPF <strong>${cpf}</strong>, é aluno(a) regularmente matriculado(a) no <strong>${periodo}</strong> do curso <strong>${curso}</strong>, no turno <strong>${turno.toLowerCase()}</strong>, desta Instituição de Ensino.</p>
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Comprovante de Matrícula":
      return `
        <div class="official-title">COMPROVANTE DE MATRÍCULA</div>
        <div class="official-section-title">Dados Institucionais</div>
        <table class="official-table">
          <tbody>
            <tr><th>Matrícula</th><td>${mat}</td><th>Instituição</th><td>IFSULDEMINAS - Campus Machado</td></tr>
            <tr><th>Curso</th><td colspan="3">${curso}</td></tr>
            <tr><th>Turno</th><td>${turno}</td><th>Período Atual</th><td>${periodo}</td></tr>
          </tbody>
        </table>
        <div class="official-section-title">Dados Pessoais e Contato</div>
        <table class="official-table">
          <tbody>
            <tr><th>Nome</th><td>${nome}</td><th>CPF</th><td>${cpf}</td></tr>
            <tr><th>E-mail</th><td>${email}</td><th>Situação</th><td>Matriculado</td></tr>
          </tbody>
        </table>
        <div class="official-date">Machado (MG), ${formatDateShort(new Date())}</div>
      `;

    default:
      return `
        <div class="official-title">${escapeHtml(doc.documentType.toUpperCase())}</div>
        <div class="official-body">
          <p>Declaramos, para fins de <strong>${escapeHtml(doc.purpose.toLowerCase())}</strong>, que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, CPF <strong>${cpf}</strong>, encontra-se regularmente vinculado(a) ao curso <strong>${curso}</strong> (${periodo}, turno ${turno.toLowerCase()}) no IFSULDEMINAS – Campus Machado.</p>
          ${doc.notes && doc.notes !== "Sem observações adicionais." ? `<p>Observação registrada pela secretaria: ${escapeHtml(doc.notes)}</p>` : ""}
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;
  }
}

function buildValidationUrl(authCode) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({ validar: authCode });
  return `${base}?${params.toString()}`;
}

async function openDocumentModal(orderId) {
  const baseDoc = state.requests.find((r) => r.id === orderId);
  if (!baseDoc) return;

  let doc = { ...baseDoc };
  try {
    const apiDoc = await DocumentosAPI.documento(orderId);
    if (apiDoc) {
      doc = {
        ...doc,
        documentType: apiDoc.tipoNome || doc.documentType,
        studentName: apiDoc.titular || doc.studentName,
        studentCode: apiDoc.matricula || doc.studentCode,
        studentCpf: formatCpf(apiDoc.cpf || doc.studentCpf),
        studentCourse: apiDoc.curso || doc.studentCourse,
        studentPeriod: apiDoc.periodo || doc.studentPeriod,
        studentTurno: apiDoc.turno || doc.studentTurno,
        emittedDate: apiDoc.emitidoEm ? formatApiDateTime(apiDoc.emitidoEm, true) : doc.emittedDate,
        authCode: apiDoc.codigoAutenticacao || apiDoc.codigoValidacao || doc.authCode,
        textoOficial: apiDoc.texto || apiDoc.conteudo || "",
        conteudoHtml: apiDoc.html || ""
      };
    }
  } catch (erro) {
    if (erro?.status === 401) {
      await redirectToSsoLogin();
      return;
    }
  }

  const emittedDate = doc.emittedDate || formatDateShort(new Date());
  const validationUrl = buildValidationUrl(doc.authCode);

  document.getElementById("docModalBody").innerHTML = `
    <div class="official-sheet">
      ${buildOfficialHeader()}
      ${buildOfficialBody(doc)}

      <div class="official-auth-box">
        <div class="official-auth-text">
          <strong>Código para autenticação:</strong>
          <div class="official-auth-code">${escapeHtml(doc.authCode || "-")}</div>
          Documento emitido pelo <strong>IF Conect</strong>. Aponte a câmera do celular para o QR Code ao lado ou informe o código na aba de validação eletrônica.<br>
          <strong>Tipo de Documento:</strong> ${escapeHtml(doc.documentType)} · <strong>Data da Emissão:</strong> ${escapeHtml(emittedDate)}
        </div>
        <div id="docQrContainer" class="qr-box" aria-label="QR Code de autenticação eletrônica"></div>
      </div>

      <div class="official-footer-note">
        <span>Portal institucional: https://portal.mch.ifsuldeminas.edu.br/</span>
        <span>Página 1 de 1</span>
      </div>
    </div>
  `;

  const qrContainer = document.getElementById("docQrContainer");
  qrContainer.innerHTML = "";
  if (typeof QRCode !== "undefined" && doc.authCode) {
    new QRCode(qrContainer, {
      text: validationUrl,
      width: 112,
      height: 112,
      colorDark: "#14532D",
      colorLight: "#FFFFFF",
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrContainer.innerHTML = `<span class="caption">Chave: ${escapeHtml(doc.authCode || "-")}</span>`;
  }

  document.getElementById("docModal").classList.remove("hidden");
}

/* =========================
   UTILITÁRIOS
========================= */
function formatDateShort(date) {
  return date.toLocaleDateString("pt-BR");
}

function formatDateLong(date) {
  return date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const PROFILE_STORAGE_KEY = "if_conect_active_profile_idx_v1";
const SAVED_ROUTE_KEY = "ifconect_rota_apos_login";

const STEPS = [
  "Aluno solicita",
  "Sistema recebe",
  "Dados validados",
  "Secretaria processa",
  "Documento gerado",
  "Disponibilizado",
  "Finalizada"
];

const ROLE_META = {
  student: { area: "SOLICITAÇÃO DE DOCUMENTOS · ALUNO", label: "Estudante", tag: "Vínculo Discente" },
  alumni: { area: "SOLICITAÇÃO DE DOCUMENTOS · EGRESSO", label: "Egresso", tag: "Ex-aluno" },
  staff: { area: "SOLICITAÇÃO DE DOCUMENTOS", label: "Servidor", tag: "Vínculo Servidor" },
  coordinator: { area: "SOLICITAÇÃO DE DOCUMENTOS", label: "Coordenador", tag: "Coordenação" }
};

const FAQ_RESPONSES = [
  {
    keywords: ["estágio", "estagio", "empresa", "trabalho"],
    answer:
      "Para apresentar em empresas de estágio ou trabalho, você pode emitir a Declaração de Matrícula (sai na hora) ou solicitar a Declaração para Estágio, que passa pela conferência da secretaria em até 2 dias úteis."
  },
  {
    keywords: ["imediata", "imediato", "hora", "instant", "rápido", "rapido"],
    answer:
      "Têm emissão imediata com QR Code válido: Declaração de Matrícula, Declaração de Duração e Integralização, Atestado de Frequência, Comprovante de Matrícula, Comprovante de Situação do Aluno e Histórico Escolar para Simples Conferência."
  },
  {
    keywords: ["prazo", "demora", "tempo", "dias", "entrega"],
    answer:
      "Os prazos para documentos que dependem da secretaria são: até 2 dias úteis para Declaração para Estágio, até 4 dias úteis para Ementa de Disciplinas, até 5 dias úteis para Histórico Escolar Final e até 10 dias úteis para Certificado ou Diploma Digital."
  },
  {
    keywords: ["qr", "validar", "validação", "validacao", "chave", "autêntico", "autentico"],
    answer:
      "Todo documento emitido gera um código de autenticação e um QR Code real. Basta apontar a câmera do celular ou digitar o código na aba Histórico e QR Code para confirmar a autenticidade."
  },
  {
    keywords: ["baixar", "rebaixar", "emitido", "segunda via", "histórico", "historico", "pdf"],
    answer:
      "Todos os documentos já finalizados ficam salvos na aba Histórico e QR Code. Você pode abrir o arquivo e clicar em Imprimir / Salvar PDF quantas vezes precisar."
  },
  {
    keywords: ["egresso", "ex-aluno", "formado", "concluí", "conclui"],
    answer:
      "Sim, egressos podem acessar com o próprio login institucional para pedir Histórico Escolar Final, Ementa de Disciplinas ou Certificado/Diploma Digital."
  }
];

const FALLBACK_CHAT_ANSWER =
  "Não tenho uma resposta pronta para essa dúvida.\n\nPor favor, entre em contato diretamente com a Secretaria Acadêmica:\n• E-mail: secretaria.academica@ifsuldeminas.edu.br\n• Telefone: (35) 3295-9700\n• Atendimento: segunda a sexta, das 08h às 19h";

let state = {
  account: null,
  activeProfile: null,
  tiposDocumento: [],
  requests: [],
  users: [],
  indicadores: null,
  selectedOrderId: null,
  correctionOrderId: null,
  resetPassUserId: null,
  confirmUserTarget: null,
  notifications: []
};

document.addEventListener("DOMContentLoaded", async () => {
  updateDateHeader();
  bindPublicVerify();
  bindSsoRetry();
  bindProfileSelect();
  bindNavigation();
  bindForms();
  bindUsersManagement();
  bindChangePassword();
  bindChat();
  bindModals();

  if (checkPublicVerifyRoute()) {
    return;
  }

  await startSsoSessionFlow();
});

function updateDateHeader() {
  const el = document.getElementById("topbarDate");
  if (!el) return;
  const now = new Date();
  const text = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  el.textContent = text.charAt(0).toUpperCase() + text.slice(1);
}

function isStaffRole(role) {
  return role === "staff" || role === "coordinator";
}

function canManageUsers() {
  const raw = String(state.activeProfile?.rawRole || "").toUpperCase();
  return (
    raw.includes("SERVIDOR") ||
    raw.includes("ADMINISTRADOR") ||
    raw.includes("ADMIN") ||
    state.activeProfile?.role === "staff"
  );
}

function normalizeRole(rawRole) {
  const r = String(rawRole || "").toUpperCase();
  if (r.includes("COORD")) return "coordinator";
  if (r.includes("SEC") || r.includes("SERV") || r.includes("STAFF") || r.includes("ADMIN")) return "staff";
  if (r.includes("EGRES") || r.includes("ALUMNI")) return "alumni";
  return "student";
}

function formatCpf(raw) {
  const digits = String(raw || "").replace(/\D/g, "").slice(0, 11);
  if (digits.length !== 11) return raw || "-";
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function hideAllScreens() {
  document.getElementById("ssoLoadingScreen")?.classList.add("hidden");
  document.getElementById("publicVerifyScreen")?.classList.add("hidden");
  document.getElementById("profileSelectScreen")?.classList.add("hidden");
  document.getElementById("appShell")?.classList.add("hidden");
}

/* =========================
   VALIDAÇÃO PÚBLICA (QR CODE)
========================= */
function checkPublicVerifyRoute() {
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get("validar") || params.get("codigo");
  const isVerifyPage = params.has("validar") || params.has("codigo") || params.has("autenticar");

  if (!isVerifyPage) return false;

  hideAllScreens();
  document.getElementById("publicVerifyScreen").classList.remove("hidden");

  const input = document.getElementById("publicVerifyCode");
  if (input && codeParam) {
    input.value = codeParam.toUpperCase();
    executarValidacaoPublica(codeParam.toUpperCase());
  }
  return true;
}

function bindPublicVerify() {
  const form = document.getElementById("publicVerifyForm");
  const input = document.getElementById("publicVerifyCode");

  input?.addEventListener("input", () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = input.value.trim().toUpperCase();
    if (!code) return;
    await executarValidacaoPublica(code);
  });

  document.getElementById("goToPortalSystemBtn")?.addEventListener("click", async () => {
    history.replaceState(null, "", location.pathname);
    await startSsoSessionFlow();
  });
}

async function executarValidacaoPublica(code) {
  const resultBox = document.getElementById("publicVerifyContent");
  if (!resultBox) return;

  resultBox.className = "validation-result";
  resultBox.classList.remove("hidden");
  resultBox.innerHTML = `<span class="caption">Consultando autenticidade...</span>`;

  try {
    const res = await DocumentosAPI.validarDocumento(code);
    if (res && res.valido) {
      resultBox.classList.add("valid");
      resultBox.innerHTML = `
        <strong>Documento válido e autêntico</strong>
        <p style="margin-top:6px;">
          <strong>Tipo:</strong> ${escapeHtml(res.tipoNome || res.tipo || "-")}<br>
          <strong>Titular:</strong> ${escapeHtml(res.titular || "-")} (${escapeHtml(res.matricula || "-")})<br>
          <strong>Data da emissão:</strong> ${escapeHtml(formatApiDateTime(res.emitidoEm, true))}<br>
          <strong>Protocolo:</strong> ${escapeHtml(res.protocolo || "-")}
        </p>
      `;
    } else {
      resultBox.classList.add("invalid");
      resultBox.innerHTML = `<strong>Código não localizado.</strong> Verifique se o código "${escapeHtml(code)}" foi digitado corretamente.`;
    }
  } catch (erro) {
    resultBox.classList.add("invalid");
    resultBox.innerHTML = `<strong>Erro na verificação:</strong> ${escapeHtml(erro.message)}`;
  }
}

/* =========================
   LOGIN ÚNICO DIRETO (ETAPA 2)
========================= */
function bindSsoRetry() {
  document.getElementById("ssoRetryBtn")?.addEventListener("click", async () => {
    document.getElementById("ssoErrorActions")?.classList.add("hidden");
    const msgEl = document.getElementById("ssoLoadingMessage");
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
    await IfsistemSSO.login();
  });
}

async function redirectToSsoLogin() {
  hideAllScreens();
  document.getElementById("ssoLoadingScreen").classList.remove("hidden");
  const msgEl = document.getElementById("ssoLoadingMessage");
  msgEl.textContent = "";
  msgEl.classList.add("hidden");

  const timer = setTimeout(() => {
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
  }, 5000);

  try {
    sessionStorage.setItem(SAVED_ROUTE_KEY, location.pathname + location.search);
    await IfsistemSSO.login();
  } catch (erro) {
    clearTimeout(timer);
    msgEl.textContent = erro?.message || "Não foi possível conectar ao IFSISTEM.";
    msgEl.classList.remove("hidden");
    document.getElementById("ssoErrorActions")?.classList.remove("hidden");
  }
}

async function startSsoSessionFlow() {
  hideAllScreens();
  document.getElementById("ssoLoadingScreen").classList.remove("hidden");
  const msgEl = document.getElementById("ssoLoadingMessage");
  msgEl.textContent = "";
  msgEl.classList.add("hidden");

  const slowTimer = setTimeout(() => {
    msgEl.textContent = "Conectando ao IFSISTEM…";
    msgEl.classList.remove("hidden");
  }, 5000);

  try {
    const token = await IfsistemSSO.getToken();
    if (!token) {
      clearTimeout(slowTimer);
      await redirectToSsoLogin();
      return;
    }

    const me = await DocumentosAPI.eu();
    clearTimeout(slowTimer);

    const ssoUser = IfsistemSSO.usuario() || {};
    const account = mapMeToAccount(me, ssoUser);

    if (account.profiles.length > 1) {
      const savedIdx = sessionStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedIdx !== null && account.profiles[Number(savedIdx)]) {
        await enterApp(account, account.profiles[Number(savedIdx)]);
      } else {
        showProfileSelection(account);
      }
    } else {
      await enterApp(account, account.profiles[0]);
    }
  } catch (erro) {
    clearTimeout(slowTimer);
    if (erro?.status === 401) {
      await redirectToSsoLogin();
      return;
    }
    msgEl.textContent = erro?.message || "Não foi possível carregar sua sessão.";
    msgEl.classList.remove("hidden");
    document.getElementById("ssoErrorActions")?.classList.remove("hidden");
  }
}

function mapMeToAccount(me, ssoUser) {
  const nome = me.nome || ssoUser.nome || "Usuário IF Conect";
  const cpf = formatCpf(me.cpf || ssoUser.cpf);

  let rawProfiles = [];
  if (Array.isArray(me.perfis) && me.perfis.length) {
    rawProfiles = me.perfis;
  } else if (Array.isArray(me.vinculos) && me.vinculos.length) {
    rawProfiles = me.vinculos;
  } else {
    rawProfiles = [
      {
        perfil: me.perfil || ssoUser.perfil || "ALUNO",
        matricula: me.matricula || me.siape || me.registro || ssoUser.cpf || "-",
        curso: me.curso || (isStaffRole(normalizeRole(me.perfil || ssoUser.perfil)) ? "Registro Acadêmico / Secretaria" : "Curso Regular"),
        periodo: me.periodo || (isStaffRole(normalizeRole(me.perfil || ssoUser.perfil)) ? "Servidor" : "Ativo"),
        turno: me.turno || "Integral",
        email: me.email || "-"
      }
    ];
  }

  const profiles = rawProfiles.map((p) => {
    const role = normalizeRole(p.perfil || p.role || p.tipo);
    return {
      role,
      rawRole: String(p.perfil || p.role || "ALUNO").toUpperCase(),
      code: p.matricula || p.siape || p.codigo || p.registro || "-",
      course: p.curso || p.setor || (isStaffRole(role) ? "Registro Acadêmico / Secretaria" : "IFSULDEMINAS"),
      period: p.periodo || p.situacao || (isStaffRole(role) ? "Servidor Técnico-Administrativo" : "Regular"),
      turno: p.turno || "Integral",
      email: p.email || me.email || "-"
    };
  });

  return { name: nome, cpf, profiles };
}

function bindProfileSelect() {
  document.getElementById("backToLoginBtn")?.addEventListener("click", logout);

  document.getElementById("switchProfileBtn")?.addEventListener("click", () => {
    if (!state.account || state.account.profiles.length <= 1) return;
    sessionStorage.removeItem(PROFILE_STORAGE_KEY);
    showProfileSelection(state.account);
  });
}

function showProfileSelection(account) {
  state.account = account;
  state.activeProfile = null;

  hideAllScreens();
  document.getElementById("profileSelectScreen").classList.remove("hidden");

  const firstName = account.name.trim().split(/\s+/)[0];
  document.getElementById("profileSelectGreeting").textContent = `Olá, ${firstName}! Escolha seu perfil`;

  const list = document.getElementById("profileOptionsList");
  list.innerHTML = account.profiles
    .map((profile, idx) => {
      const meta = ROLE_META[profile.role] || ROLE_META.student;
      return `
        <button type="button" class="profile-option-btn" data-profile-idx="${idx}">
          <span class="profile-option-tag">${escapeHtml(meta.tag)}</span>
          <span class="profile-option-title">${escapeHtml(meta.label)}</span>
          <span class="profile-option-meta"><strong>${escapeHtml(profile.code)}</strong></span>
          <span class="profile-option-meta">${escapeHtml(profile.course)}</span>
          <span class="profile-option-meta">${escapeHtml(profile.period)}</span>
          <span class="profile-option-action">Entrar como ${escapeHtml(meta.label)} →</span>
        </button>
      `;
    })
    .join("");

  list.querySelectorAll("[data-profile-idx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.profileIdx);
      sessionStorage.setItem(PROFILE_STORAGE_KEY, String(idx));
      await enterApp(account, account.profiles[idx]);
    });
  });
}

async function enterApp(account, profile) {
  state.account = account;
  state.activeProfile = profile;

  hideAllScreens();
  document.getElementById("appShell").classList.remove("hidden");

  renderProfile();
  switchView(isStaffRole(profile.role) ? "secretaria" : "inicio");

  await refreshBackendData();
}

async function logout() {
  sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  sessionStorage.removeItem(SAVED_ROUTE_KEY);
  state.account = null;
  state.activeProfile = null;
  await IfsistemSSO.logout();
}

/* =========================
   TRATAMENTO DE ERROS API (401 / 403)
========================= */
async function handleApiError(erro, fallbackMsg) {
  if (erro?.status === 401) {
    await redirectToSsoLogin();
    return;
  }
  if (erro?.status === 403) {
    showToast("Seu perfil não tem acesso a esta ação.");
    return;
  }
  showToast(erro?.message || fallbackMsg);
}

/* =========================
   SINCRONIZAÇÃO COM BACK-END
========================= */
async function refreshBackendData() {
  if (!state.activeProfile) return;
  const staff = isStaffRole(state.activeProfile.role);

  try {
    const [tiposResp, pedidosResp, notifResp, indResp] = await Promise.all([
      DocumentosAPI.tipos(),
      staff ? DocumentosAPI.fila({ page: 0, size: 100 }) : DocumentosAPI.minhas(),
      DocumentosAPI.notificacoes().catch(() => []),
      staff ? DocumentosAPI.indicadores().catch(() => null) : Promise.resolve(null)
    ]);

    const extrairLista = (resp) => {
      if (Array.isArray(resp)) return resp;
      if (!resp || typeof resp !== "object") return [];
      for (const chave of ["content", "itens", "items", "dados", "fila", "solicitacoes", "resultados"]) {
        if (Array.isArray(resp[chave])) return resp[chave];
      }
      const primeiroArray = Object.values(resp).find(Array.isArray);
      return primeiroArray || [];
    };

    state.tiposDocumento = extrairLista(tiposResp);
    const listaBruta = extrairLista(pedidosResp);
    state.requests = listaBruta.map(mapSolicitacaoFromApi);

    const listaNotif = extrairLista(notifResp);
    state.notifications = listaNotif.map((n, i) => ({
      id: n.id || i + 1,
      title: n.mensagem || n.titulo || n.texto || "Atualização no sistema",
      category: n.categoria || n.tipo || "Status",
      date: formatApiDateTime(n.criadaEm || n.data || n.createdAt, true),
      unread: n.lida === undefined ? !n.read : !n.lida
    }));

    state.indicadores = indResp;

    if (!state.selectedOrderId || !state.requests.some((r) => r.id === state.selectedOrderId)) {
      state.selectedOrderId = state.requests[0]?.id || null;
    }

    populateDocTypesSelect();
    populateFinalidadesSelect();
    renderAll();
  } catch (erro) {
    await handleApiError(erro, "Erro ao sincronizar dados com o servidor.");
  }
}

function mapSolicitacaoFromApi(item) {
  const statusMap = {
    ABERTA: "Aguardando validação",
    AGUARDANDO_VALIDACAO: "Aguardando validação",
    EM_ANALISE: "Em análise na secretaria",
    EM_ANALISE_SECRETARIA: "Em análise na secretaria",
    CORRECAO_SOLICITADA: "Correção solicitada",
    FINALIZADA: "Finalizada",
    EMITIDA: "Finalizada",
    CONCLUIDA: "Finalizada"
  };

  const rawStatus = String(item.status || "").toUpperCase();
  const statusLabel = statusMap[rawStatus] || item.statusDescricao || item.status || "Aguardando validação";

  const stepMap = {
    "Aguardando validação": 3,
    "Correção solicitada": 3,
    "Em análise na secretaria": 4,
    Finalizada: 7
  };

  const priorityMap = {
    ALTA: "Alta",
    MEDIA: "Média",
    NORMAL: "Normal",
    BAIXA: "Normal"
  };

  const prazoRaw = item.prazoEstimado || item.prazo || "";
  const prazoDate = prazoRaw ? new Date(prazoRaw) : null;
  const isInstant = Boolean(item.emissaoImediata || item.automatica || item.modo === "INSTANTANEA");

  return {
    id: item.protocolo || String(item.id),
    studentName: item.solicitanteNome || item.nomeSolicitante || state.account?.name || "-",
    studentCode: item.solicitanteMatricula || item.matricula || state.activeProfile?.code || "-",
    studentCpf: formatCpf(item.solicitanteCpf || state.account?.cpf),
    studentCourse: item.curso || state.activeProfile?.course || "-",
    studentPeriod: item.periodo || state.activeProfile?.period || "-",
    studentTurno: item.turno || state.activeProfile?.turno || "-",
    studentEmail: item.email || state.activeProfile?.email || "-",
    documentType: item.tipoNome || item.tipoDocumentoNome || item.tipo || "-",
    purpose: item.finalidadeDescricao || item.finalidade || "-",
    requestedAt: formatApiDateTime(item.solicitadaEm || item.criadaEm || item.dataSolicitacao),
    emittedDate: item.emitidaEm ? formatApiDateTime(item.emitidaEm, true) : "",
    deadline: isInstant ? "Emissão imediata" : prazoDate && !isNaN(prazoDate) ? formatDateShort(prazoDate) : prazoRaw || "Conforme prazo",
    deadlineDay: prazoDate && !isNaN(prazoDate) ? prazoDate.getDate() : null,
    status: statusLabel,
    currentStep: item.etapaAtual || stepMap[statusLabel] || 3,
    responsible: item.responsavel || (isInstant ? "Emissão Automática (Sistema)" : "Registro Acadêmico"),
    authCode: item.codigoAutenticacao || item.codigoValidacao || "",
    priority: priorityMap[String(item.prioridade || "").toUpperCase()] || "Normal",
    mode: isInstant ? "instant" : "manual",
    rawStatus,
    correctionReason: item.motivoCorrecao || "",
    correctionNotes: item.observacoes || "",
    notes: item.observacoes || "Sem observações adicionais."
  };
}

function formatApiDateTime(value, onlyDate = false) {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  if (onlyDate) return d.toLocaleDateString("pt-BR");
  return `${d.toLocaleDateString("pt-BR")} ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

function populateDocTypesSelect() {
  const select = document.getElementById("docType");
  if (!select) return;

  if (!state.tiposDocumento.length) {
    select.innerHTML = `<option value="">Nenhum tipo de documento disponível</option>`;
    return;
  }

  const currentVal = select.value;
  select.innerHTML =
    `<option value="">Selecione um documento...</option>` +
    state.tiposDocumento
      .map((t) => {
        const codigo = t.codigo || t.tipo || t.id;
        const nome = t.nome || t.descricao || codigo;
        const instant = Boolean(t.emissaoImediata || t.automatico || Number(t.prazoDiasUteis || 0) === 0);
        const days = Number(t.prazoDiasUteis ?? t.diasUteis ?? 0);
        const sufixo = instant ? "Emissão imediata" : `Secretaria · até ${days} dias úteis`;
        return `<option value="${escapeHtml(codigo)}" data-mode="${instant ? "instant" : "manual"}" data-days="${days}">${escapeHtml(nome)} (${sufixo})</option>`;
      })
      .join("");

  if (currentVal) select.value = currentVal;
}

function populateFinalidadesSelect() {
  const select = document.getElementById("docPurpose");
  if (!select) return;

  select.innerHTML =
    `<option value="">Selecione a finalidade...</option>` +
    DocumentosAPI.finalidades
      .map((f) => `<option value="${escapeHtml(f.codigo)}">${escapeHtml(f.nome)}</option>`)
      .join("");
}

function getVisibleRequests() {
  return state.requests;
}

/* =========================
   NAVEGAÇÃO E PERFIL ATIVO
========================= */
function bindNavigation() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      switchView(view);
      if (view === "usuarios") {
        loadUsers();
      }
    });
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  document.getElementById("quickRequestBtn")?.addEventListener("click", () => switchView("solicitar"));
  document.getElementById("helpShortcutBtn")?.addEventListener("click", () => switchView("atendimento"));
  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("topLogoutBtn")?.addEventListener("click", logout);

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const toggleMenu = (open) => {
    sidebar?.classList.toggle("open", open);
    overlay?.classList.toggle("open", open);
  };

  document.getElementById("openMenuBtn")?.addEventListener("click", () => toggleMenu(true));
  document.getElementById("closeMenuBtn")?.addEventListener("click", () => toggleMenu(false));
  overlay?.addEventListener("click", () => toggleMenu(false));
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`)?.classList.add("active");

  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  const titles = {
    inicio: "Início",
    solicitar: "Solicitar documento",
    pedidos: "Acompanhar pedidos",
    historico: "Histórico e QR Code",
    secretaria: "Painel da secretaria",
    atendimento: "Dúvidas frequentes",
    usuarios: "Usuários"
  };

  document.getElementById("topbarTitle").textContent = titles[viewName] || "IF Conect";
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("sidebarOverlay")?.classList.remove("open");
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatPerfilDisplay(rawRole) {
  const map = {
    ALUNO: "Aluno",
    PROFESSOR: "Professor",
    SERVIDOR: "Servidor",
    ADMINISTRADOR: "Administrador"
  };
  return map[String(rawRole || "").toUpperCase()] || rawRole || "Usuário";
}

function renderProfile() {
  const acc = state.account;
  const prof = state.activeProfile;
  if (!acc || !prof) return;

  const meta = ROLE_META[prof.role] || ROLE_META.student;
  const firstName = acc.name.trim().split(/\s+/)[0];
  const staff = isStaffRole(prof.role);
  const allowUsers = canManageUsers();

  document.getElementById("areaBadge").textContent = meta.area;
  document.getElementById("userAvatar").textContent = getInitials(acc.name);
  document.getElementById("userName").textContent = acc.name;
  const profileLabelEl = document.getElementById("userProfileLabel");
  if (profileLabelEl) {
    profileLabelEl.textContent = formatPerfilDisplay(prof.rawRole);
  }
  document.getElementById("welcomeHeading").textContent = `Olá, ${firstName}!`;

  document.getElementById("switchProfileBtn").classList.toggle("hidden", acc.profiles.length <= 1);

  document.querySelector('.nav-item[data-view="secretaria"]')?.classList.toggle("hidden", !staff);
  document.getElementById("secretariaAdminSection")?.classList.toggle("hidden", !allowUsers);
  document.querySelector('.nav-item[data-view="solicitar"]')?.classList.toggle("hidden", staff);
  document.getElementById("quickRequestBtn")?.classList.toggle("hidden", staff);

  const bannerRequestBtn = document.querySelector('#view-inicio [data-jump="solicitar"]');
  if (bannerRequestBtn) {
    bannerRequestBtn.classList.toggle("hidden", staff);
  }

  document.getElementById("autoName").textContent = acc.name;
  document.getElementById("autoCode").textContent = prof.code;
  document.getElementById("autoProfile").textContent = `${prof.course} (${prof.period})`;
  document.getElementById("autoCpf").textContent = acc.cpf;
  const emailAtual = (prof.email || "").trim();
  const autoEmailEl = document.getElementById("autoEmail");
  const contactEmailInput = document.getElementById("contactEmailInput");
  if (emailAtual && emailAtual !== "-") {
    autoEmailEl.textContent = emailAtual;
    autoEmailEl.classList.remove("hidden");
    contactEmailInput?.classList.add("hidden");
  } else {
    autoEmailEl.textContent = "-";
    autoEmailEl.classList.add("hidden");
    contactEmailInput?.classList.remove("hidden");
  }
}

/* =========================
   TROCAR MINHA SENHA (PUT /me/senha NO AUTH)
========================= */
function bindChangePassword() {
  document.getElementById("changePasswordBtn")?.addEventListener("click", () => {
    document.getElementById("changePasswordForm")?.reset();
    document.getElementById("changePasswordAlert")?.classList.add("hidden");
    document.getElementById("changePasswordModal")?.classList.remove("hidden");
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebarOverlay")?.classList.remove("open");
  });

  document.getElementById("changePasswordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const senhaAtual = document.getElementById("currentPasswordInput").value;
    const novaSenha = document.getElementById("newPasswordInput").value;
    const confirmar = document.getElementById("confirmNewPasswordInput").value;
    const alertBox = document.getElementById("changePasswordAlert");
    const submitBtn = document.getElementById("changePasswordSubmitBtn");

    alertBox.classList.add("hidden");

    if (!senhaAtual || !novaSenha) {
      alertBox.textContent = "Preencha a senha atual e a nova senha.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (novaSenha.length < 6) {
      alertBox.textContent = "A nova senha deve ter pelo menos 6 caracteres.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (novaSenha !== confirmar) {
      alertBox.textContent = "A confirmação da nova senha não confere.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      await DocumentosAPI.trocarMinhaSenha(senhaAtual, novaSenha);
      closeModal("changePasswordModal");
      showToast("Senha alterada com sucesso.");
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      // Status 400 = senha atual errada -> exibe erro sem deslogar
      alertBox.textContent = erro?.message || "Não foi possível alterar a senha.";
      alertBox.classList.remove("hidden");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* =========================
   GESTÃO DE USUÁRIOS (API DO AUTH)
========================= */
function bindUsersManagement() {
  document.getElementById("newUserBtn")?.addEventListener("click", () => openUserFormModal());
  document.getElementById("refreshUsersBtn")?.addEventListener("click", loadUsers);
  document.getElementById("searchUsers")?.addEventListener("input", renderUsersTable);
  document.getElementById("filterUserPerfil")?.addEventListener("change", loadUsers);
  document.getElementById("filterUserStatus")?.addEventListener("change", loadUsers);

  document.getElementById("userForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editUserId").value.trim();
    const nome = document.getElementById("userFormNome").value.trim();
    const cpfDigits = document.getElementById("userFormCpf").value.replace(/\D/g, "");
    const perfil = document.getElementById("userFormPerfil").value;
    const senha = document.getElementById("userFormSenha").value;
    const alertBox = document.getElementById("userFormAlert");
    const submitBtn = document.getElementById("userFormSubmitBtn");

    alertBox.classList.add("hidden");

    if (!nome) {
      alertBox.textContent = "Informe o nome completo do usuário.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (!id && cpfDigits.length !== 11) {
      alertBox.textContent = "Informe um CPF válido com 11 números.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (!id && (!senha || senha.length < 6)) {
      alertBox.textContent = "Informe uma senha inicial com pelo menos 6 caracteres.";
      alertBox.classList.remove("hidden");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      if (id) {
        await DocumentosAPI.atualizarUsuario(id, { nome, perfil });
        showToast("Usuário atualizado com sucesso.");
      } else {
        await DocumentosAPI.criarUsuario({ nome, cpf: cpfDigits, perfil, senha });
        showToast("Usuário cadastrado com sucesso.");
      }
      closeModal("userFormModal");
      await loadUsers();
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent = erro?.message || "Não foi possível salvar o usuário.";
      alertBox.classList.remove("hidden");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  document.getElementById("resetUserPassForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const novaSenha = document.getElementById("resetUserPassInput").value;
    const alertBox = document.getElementById("resetUserPassAlert");
    alertBox.classList.add("hidden");

    if (!novaSenha || novaSenha.length < 6) {
      alertBox.textContent = "A nova senha deve ter pelo menos 6 caracteres.";
      alertBox.classList.remove("hidden");
      return;
    }

    try {
      await DocumentosAPI.redefinirSenhaUsuario(state.resetPassUserId, novaSenha);
      closeModal("resetUserPassModal");
      showToast("Senha do usuário redefinida.");
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent = erro?.message || "Não foi possível redefinir a senha.";
      alertBox.classList.remove("hidden");
    }
  });

  document.getElementById("confirmUserActionBtn")?.addEventListener("click", async () => {
    const target = state.confirmUserTarget;
    if (!target) return;
    const alertBox = document.getElementById("confirmUserActionAlert");
    alertBox.classList.add("hidden");

    try {
      await DocumentosAPI.alterarStatusUsuario(target.id, !target.ativo);
      closeModal("confirmUserActionModal");
      showToast(`Usuário ${target.ativo ? "inativado" : "reativado"} com sucesso.`);
      await loadUsers();
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent = erro?.message || "Não foi possível alterar o status.";
      alertBox.classList.remove("hidden");
    }
  });
}

async function loadUsers() {
  if (!canManageUsers()) return;
  const tbody = document.getElementById("usersTableBody");
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="5" class="caption">Carregando usuários...</td></tr>`;
  }

  try {
    const perfil = document.getElementById("filterUserPerfil")?.value || "";
    const status = document.getElementById("filterUserStatus")?.value || "";
    const resp = await DocumentosAPI.listarUsuarios({ perfil, status });
    const lista = Array.isArray(resp)
      ? resp
      : Array.isArray(resp?.content)
      ? resp.content
      : [];

    state.users = lista.map((u) => {
      const ativo =
        u.ativo !== undefined
          ? Boolean(u.ativo)
          : String(u.status || "ATIVO").toUpperCase() === "ATIVO";
      return {
        id: u.id,
        nome: u.nome || "-",
        cpf: formatCpf(u.cpf),
        rawCpf: String(u.cpf || "").replace(/\D/g, ""),
        perfil: String(u.perfil || "ALUNO").toUpperCase(),
        ativo
      };
    });

    renderUsersTable();
  } catch (erro) {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="5" class="caption">${escapeHtml(erro?.message || "Erro ao carregar usuários.")}</td></tr>`;
    }
    await handleApiError(erro, "Não foi possível carregar os usuários.");
  }
}

function renderUsersTable() {
  const tbody = document.getElementById("usersTableBody");
  if (!tbody) return;

  const query = (document.getElementById("searchUsers")?.value || "").toLowerCase().trim();
  const perfilFilter = document.getElementById("filterUserPerfil")?.value || "";
  const statusFilter = document.getElementById("filterUserStatus")?.value || "";

  const filtered = state.users.filter((u) => {
    const matchText =
      !query ||
      u.nome.toLowerCase().includes(query) ||
      u.cpf.includes(query) ||
      u.rawCpf.includes(query);
    const matchPerfil = !perfilFilter || u.perfil === perfilFilter;
    const matchStatus =
      !statusFilter ||
      (statusFilter === "ATIVO" && u.ativo) ||
      (statusFilter === "INATIVO" && !u.ativo);
    return matchText && matchPerfil && matchStatus;
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="caption">Nenhum usuário encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (u) => `
      <tr>
        <td><strong>${escapeHtml(u.nome)}</strong></td>
        <td>${escapeHtml(u.cpf)}</td>
        <td><span class="status-badge status-info">${escapeHtml(formatPerfilDisplay(u.perfil))}</span></td>
        <td><span class="status-badge ${u.ativo ? "status-sucesso" : "status-erro"}">${u.ativo ? "Ativo" : "Inativo"}</span></td>
        <td>
          <div class="actions-inline">
            <button class="btn btn-secondary btn-sm" type="button" data-edit-user="${escapeHtml(u.id)}">Editar</button>
            <button class="btn btn-secondary btn-sm" type="button" data-reset-user-pass="${escapeHtml(u.id)}">Senha</button>
            <button class="btn btn-danger-outline btn-sm" type="button" data-toggle-user="${escapeHtml(u.id)}">
              ${u.ativo ? "Inativar" : "Ativar"}
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");

  tbody.querySelectorAll("[data-edit-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = state.users.find((x) => String(x.id) === String(btn.dataset.editUser));
      if (user) openUserFormModal(user);
    });
  });

  tbody.querySelectorAll("[data-reset-user-pass]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = state.users.find((x) => String(x.id) === String(btn.dataset.resetUserPass));
      if (!user) return;
      state.resetPassUserId = user.id;
      document.getElementById("resetUserPassLabel").textContent = user.nome;
      document.getElementById("resetUserPassInput").value = "";
      document.getElementById("resetUserPassAlert")?.classList.add("hidden");
      document.getElementById("resetUserPassModal")?.classList.remove("hidden");
    });
  });

  tbody.querySelectorAll("[data-toggle-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = state.users.find((x) => String(x.id) === String(btn.dataset.toggleUser));
      if (!user) return;
      state.confirmUserTarget = user;
      document.getElementById("confirmUserActionText").textContent = user.ativo
        ? `Deseja inativar o acesso de ${user.nome} (${user.cpf})?`
        : `Deseja reativar o acesso de ${user.nome} (${user.cpf})?`;
      document.getElementById("confirmUserActionAlert")?.classList.add("hidden");
      document.getElementById("confirmUserActionModal")?.classList.remove("hidden");
    });
  });
}

function openUserFormModal(user = null) {
  document.getElementById("userFormAlert")?.classList.add("hidden");
  document.getElementById("editUserId").value = user ? user.id : "";
  document.getElementById("userFormModalTitle").textContent = user
    ? "Editar usuário"
    : "Cadastrar usuário";
  document.getElementById("userFormNome").value = user ? user.nome : "";
  document.getElementById("userFormCpf").value = user ? user.cpf : "";
  document.getElementById("userFormPerfil").value = user ? user.perfil : "ALUNO";
  document.getElementById("userFormSenha").value = "";

  document.getElementById("userFormCpfGroup").classList.toggle("hidden", Boolean(user));
  document.getElementById("userFormSenhaGroup").classList.toggle("hidden", Boolean(user));
  document.getElementById("userFormModal")?.classList.remove("hidden");
}

/* =========================
   FORMULÁRIOS E AÇÕES REAIS
========================= */
function bindForms() {
  const docTypeSelect = document.getElementById("docType");
  const previewBox = document.getElementById("docPreviewBox");

  docTypeSelect?.addEventListener("change", () => {
    const opt = docTypeSelect.selectedOptions[0];
    if (!opt || !opt.value) {
      previewBox.innerHTML = `<span class="caption">Escolha um documento no formulário para conferir o prazo e o modo de emissão.</span>`;
      return;
    }
    const isInstant = opt.dataset.mode === "instant";
    previewBox.innerHTML = isInstant
      ? `<strong style="color: var(--verde-floresta);">Emissão imediata (modelo oficial)</strong><p class="caption" style="margin-top:4px;">Gerado na hora com código de autenticação e QR Code válido para leitura por celular.</p>`
      : `<strong style="color: var(--verde-floresta);">Análise pela secretaria</strong><p class="caption" style="margin-top:4px;">Prazo previsto de até ${opt.dataset.days} dias úteis, com aviso por e-mail a cada etapa.</p>`;
  });

  document.getElementById("requestForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const tipo = docTypeSelect.value;
    const finalidade = document.getElementById("docPurpose").value;
    const observacoes = document.getElementById("docNotes").value.trim();
    const contactEmailInput = document.getElementById("contactEmailInput");
    const emailDigitado =
      contactEmailInput && !contactEmailInput.classList.contains("hidden")
        ? contactEmailInput.value.trim()
        : "";
    const alertBox = document.getElementById("formAlert");
    const submitBtn = e.target.querySelector('button[type="submit"]');

    if (!tipo || !finalidade) {
      alertBox.textContent = "Selecione o tipo de documento e a finalidade antes de confirmar.";
      alertBox.classList.remove("hidden");
      return;
    }
    alertBox.classList.add("hidden");

    if (submitBtn) submitBtn.disabled = true;

    const obsComEmail = emailDigitado
      ? `[EMAIL:${emailDigitado}] ${observacoes}`.trim()
      : observacoes;

    try {
      const criada = await DocumentosAPI.criarSolicitacao({
        tipo,
        finalidade,
        observacoes: obsComEmail
      });

      if (emailDigitado) {
        const autoEmailEl = document.getElementById("autoEmail");
        if (autoEmailEl) {
          autoEmailEl.textContent = emailDigitado;
          autoEmailEl.classList.remove("hidden");
        }
        contactEmailInput?.classList.add("hidden");
      }

      const mapeada = mapSolicitacaoFromApi(criada);
      state.selectedOrderId = mapeada.id;

      e.target.reset();
      previewBox.innerHTML = `<span class="caption">Escolha um documento no formulário para conferir o prazo e o modo de emissão.</span>`;

      await refreshBackendData();

      if (mapeada.status === "Finalizada") {
        switchView("historico");
        await openDocumentModal(mapeada.id);
        showToast("Documento oficial emitido com QR Code válido.");
      } else {
        switchView("pedidos");
        showToast("Solicitação encaminhada para a secretaria.");
      }
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent =
        erro?.status === 403
          ? "Seu perfil não tem acesso a esta ação."
          : erro.message || "Não foi possível registrar a solicitação.";
      alertBox.classList.remove("hidden");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  document.getElementById("searchOrders")?.addEventListener("input", renderOrdersTable);
  document.getElementById("filterStatus")?.addEventListener("change", renderOrdersTable);

  document.getElementById("markReadBtn")?.addEventListener("click", async () => {
    try {
      await DocumentosAPI.marcarNotificacoesComoLidas();
      state.notifications.forEach((n) => (n.unread = false));
      renderNotifications();
      renderHomeKpis();
      showToast("Notificações marcadas como lidas.");
    } catch (erro) {
      await handleApiError(erro, "Erro ao marcar notificações.");
    }
  });

  document.getElementById("validateForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("authCodeInput").value.trim().toUpperCase();
    const resultBox = document.getElementById("validationResult");

    resultBox.classList.remove("hidden", "valid", "invalid");
    resultBox.innerHTML = `<span class="caption">Verificando autenticidade no servidor...</span>`;

    try {
      const res = await DocumentosAPI.validarDocumento(code);
      if (res && res.valido) {
        resultBox.classList.add("valid");
        resultBox.innerHTML = `
          <strong>Documento válido e autêntico</strong>
          <p style="margin-top:6px;">
            <strong>Tipo:</strong> ${escapeHtml(res.tipoNome || res.tipo || "-")}<br>
            <strong>Titular:</strong> ${escapeHtml(res.titular || "-")} (${escapeHtml(res.matricula || "-")})<br>
            <strong>Data da emissão:</strong> ${escapeHtml(formatApiDateTime(res.emitidoEm, true))}<br>
            <strong>Protocolo:</strong> ${escapeHtml(res.protocolo || "-")}
          </p>
        `;
      } else {
        resultBox.classList.add("invalid");
        resultBox.innerHTML = `<strong>Código não localizado.</strong> Confira o código de autenticação impresso no documento.`;
      }
    } catch (erro) {
      resultBox.classList.add("invalid");
      resultBox.innerHTML = `<strong>Erro na verificação:</strong> ${escapeHtml(erro.message)}`;
    }
  });

  document.getElementById("sortPriorityBtn")?.addEventListener("click", () => {
    const order = { Alta: 1, Média: 2, Normal: 3 };
    state.requests.sort((a, b) => (order[a.priority] || 4) - (order[b.priority] || 4));
    renderStaffPanel();
    showToast("Fila ordenada por prioridade.");
  });

  document.getElementById("copyEmailBtn")?.addEventListener("click", () => {
    navigator.clipboard?.writeText("secretaria.academica@ifsuldeminas.edu.br");
    showToast("E-mail da secretaria copiado.");
  });

  document.getElementById("correctionForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const motivo = document.getElementById("correctionReasonInput").value.trim();
    const alertBox = document.getElementById("correctionAlert");

    if (!motivo) {
      alertBox.textContent = "Informe o motivo da solicitação de correção.";
      alertBox.classList.remove("hidden");
      return;
    }
    alertBox.classList.add("hidden");

    try {
      await DocumentosAPI.pedirCorrecao(state.correctionOrderId, motivo);
      closeModal("correctionModal");
      showToast(`Correção solicitada para o pedido ${state.correctionOrderId}.`);
      await refreshBackendData();
    } catch (erro) {
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      alertBox.textContent =
        erro?.status === 403
          ? "Seu perfil não tem acesso a esta ação."
          : erro.message || "Não foi possível solicitar correção.";
      alertBox.classList.remove("hidden");
    }
  });
}

/* =========================
   RENDERIZAÇÃO DAS TELAS
========================= */
function renderAll() {
  renderProfile();
  renderHomeKpis();
  renderNotifications();
  renderCalendar();
  renderOrdersTable();
  renderOrderDetail();
  renderIssuedDocs();
  renderStaffPanel();
  renderReports();
}

function renderHomeKpis() {
  const visible = getVisibleRequests();
  const total = visible.length;
  const done = visible.filter((r) => r.status === "Finalizada").length;
  const active = total - done;
  const unread = state.notifications.filter((n) => n.unread).length;

  document.getElementById("homeKpis").innerHTML = `
    <div class="kpi-card kpi-highlight">
      <span class="kpi-label">Documentos emitidos</span>
      <span class="kpi-value">${done}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Em andamento</span>
      <span class="kpi-value">${active}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Total de pedidos</span>
      <span class="kpi-value">${total}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Notificações novas</span>
      <span class="kpi-value">${unread}</span>
    </div>
  `;
}

function renderNotifications() {
  const tbody = document.getElementById("notificationsTableBody");
  if (!state.notifications.length) {
    tbody.innerHTML = `<tr><td colspan="3" class="caption">Nenhuma notificação registrada até o momento.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.notifications
    .map(
      (n) => `
      <tr class="${n.unread ? "unread-row" : ""}">
        <td>${escapeHtml(n.title)}</td>
        <td><span class="status-badge status-sucesso">${escapeHtml(n.category)}</span></td>
        <td class="caption">${escapeHtml(n.date)}</td>
      </tr>
    `
    )
    .join("");
}

function renderCalendar() {
  const grid = document.getElementById("calendarGrid");
  const now = new Date();
  const currentDay = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const firstWeekday = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();

  const visible = getVisibleRequests();
  const deadlineDays = new Set(
    visible.filter((r) => r.status !== "Finalizada" && r.deadlineDay).map((r) => r.deadlineDay)
  );

  let html = "";
  for (let i = firstWeekday - 1; i >= 0; i--) {
    html += `<span class="cal-day muted">${prevMonthLastDay - i}</span>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    let cls = "cal-day";
    if (day === currentDay) cls += " today";
    else if (deadlineDays.has(day)) cls += " deadline";
    html += `<span class="${cls}">${day}</span>`;
  }

  grid.innerHTML = html;
}

function getStatusClass(status) {
  if (status === "Finalizada") return "status-sucesso";
  if (status === "Em análise na secretaria") return "status-info";
  if (status === "Correção solicitada") return "status-erro";
  return "status-atencao";
}

function renderOrdersTable() {
  const query = document.getElementById("searchOrders").value.toLowerCase();
  const statusFilter = document.getElementById("filterStatus").value;
  const tbody = document.getElementById("ordersTableBody");
  const visible = getVisibleRequests();

  const filtered = visible.filter((r) => {
    const matchText =
      r.id.toLowerCase().includes(query) ||
      r.documentType.toLowerCase().includes(query) ||
      r.studentName.toLowerCase().includes(query);
    const matchStatus = statusFilter === "todos" || r.status === statusFilter;
    return matchText && matchStatus;
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="caption">Nenhuma solicitação encontrada.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (r) => `
      <tr class="${r.id === state.selectedOrderId ? "selected-row" : ""}" data-select-order="${r.id}">
        <td><strong>${escapeHtml(r.id)}</strong></td>
        <td>${escapeHtml(r.documentType)}</td>
        <td>${escapeHtml(r.requestedAt)}</td>
        <td>${escapeHtml(r.deadline)}</td>
        <td><span class="status-badge ${getStatusClass(r.status)}">${escapeHtml(r.status)}</span></td>
        <td>
          ${
            r.status === "Finalizada"
              ? `<button class="btn btn-primary btn-sm" type="button" data-open-doc="${r.id}">Abrir documento</button>`
              : `<button class="btn btn-secondary btn-sm" type="button">Ver etapas</button>`
          }
        </td>
      </tr>
    `
    )
    .join("");

  tbody.querySelectorAll("[data-select-order]").forEach((row) => {
    row.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-doc]")) return;

      const clickedSteps = e.target.closest("button");

      state.selectedOrderId = row.dataset.selectOrder;
      renderOrdersTable();
      renderOrderDetail();

      if (clickedSteps) {
        requestAnimationFrame(() => {
          const card = document.getElementById("orderDetailCard");
          const target = card?.querySelector(".timeline") || card;

          if (!target) return;

          target.style.scrollMarginTop = "120px";
          target.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        });
      }
    });
  });

  tbody.querySelectorAll("[data-open-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.openDoc));
  });
}

function renderOrderDetail() {
  const container = document.getElementById("orderDetailCard");
  const visible = getVisibleRequests();
  const order = visible.find((r) => r.id === state.selectedOrderId) || visible[0];
  if (!order) {
    container.innerHTML = `<p class="caption">Selecione um pedido para acompanhar o andamento.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="card-header">
      <div>
        <h2>${escapeHtml(order.documentType)} · ${escapeHtml(order.id)}</h2>
        <p class="caption">Solicitante: ${escapeHtml(order.studentName)} (${escapeHtml(order.studentCode)})</p>
      </div>
      <span class="status-badge ${getStatusClass(order.status)}">${escapeHtml(order.status)}</span>
    </div>

    <div class="detail-meta-grid">
      <div><span class="field-label">Data e hora</span><strong>${escapeHtml(order.requestedAt)}</strong></div>
      <div><span class="field-label">Prazo de entrega</span><strong>${escapeHtml(order.deadline)}</strong></div>
      <div><span class="field-label">Responsável</span><strong>${escapeHtml(order.responsible)}</strong></div>
      <div><span class="field-label">Código de autenticação</span><strong>${escapeHtml(order.authCode || "Gerado na emissão")}</strong></div>
    </div>

    <div>
      <span class="field-label">Histórico das etapas (${order.currentStep} de 7)</span>
      <div class="timeline">
        ${STEPS.map((label, idx) => {
          const stepNum = idx + 1;
          const cls =
            stepNum < order.currentStep || order.currentStep === 7
              ? "done"
              : stepNum === order.currentStep
              ? "current"
              : "";
          return `<div class="timeline-step ${cls}"><strong>${stepNum}.</strong><span>${label}</span></div>`;
        }).join("")}
      </div>
    </div>

    <p class="caption"><strong>Observação:</strong> ${escapeHtml(order.notes)}</p>
  `;
  renderStudentCorrection(container, order);
}

function renderStudentCorrection(container, order) {
  if (order.rawStatus !== "CORRECAO_SOLICITADA") return;

  const section = document.createElement("section");
  section.style.marginTop = "20px";
  section.innerHTML = `
    <h3>Correção solicitada pela secretaria</h3>
    <p class="caption" style="white-space:pre-wrap;margin:10px 0;">${escapeHtml(order.correctionReason || "Motivo não informado. Entre em contato com a secretaria.")}</p>
  `;
  container.appendChild(section);

  if (!state.activeProfile || isStaffRole(state.activeProfile.role)) return;

  const form = document.createElement("form");
  form.innerHTML = `
    <p class="caption" style="margin-bottom:12px;">Atualize as observações abaixo. O reenvio mantém o mesmo protocolo e não altera automaticamente seus dados acadêmicos oficiais.</p>
    <div class="form-group">
      <label for="studentCorrectionNotes">Observações corrigidas</label>
      <textarea id="studentCorrectionNotes" rows="5" maxlength="1000" required
        aria-describedby="studentCorrectionHelp">${escapeHtml(order.correctionNotes)}</textarea>
      <p id="studentCorrectionHelp" class="caption">Até 1000 caracteres. Nesta etapa, não é possível anexar arquivos.</p>
    </div>
    <p class="validation-alert hidden" role="alert" data-student-correction-error></p>
    <p class="caption" role="status" aria-live="polite" data-student-correction-status></p>
    <div class="form-actions">
      <button type="submit" class="btn btn-primary">Reenviar correção</button>
    </div>
  `;
  section.appendChild(form);

  let enviando = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (enviando) return;

    const input = form.querySelector("textarea");
    const button = form.querySelector('button[type="submit"]');
    const alertBox = form.querySelector("[data-student-correction-error]");
    const statusBox = form.querySelector("[data-student-correction-status]");
    const texto = input.value.trim();
    alertBox.classList.add("hidden");

    if (!texto || texto.length > 1000) {
      alertBox.textContent = !texto
        ? "Descreva a correção realizada."
        : "A correção pode ter até 1000 caracteres.";
      alertBox.classList.remove("hidden");
      input.focus();
      return;
    }

    enviando = true;
    button.disabled = true;
    input.readOnly = true;
    button.textContent = "Enviando...";
    statusBox.textContent = "Aguarde a confirmação do servidor.";
    let confirmado = false;

    try {
      const resposta = await DocumentosAPI.corrigirSolicitacao(order.id, texto);
      confirmado = true;
      const atualizado = mapSolicitacaoFromApi(resposta);
      state.requests = state.requests.map((pedido) =>
        pedido.id === order.id ? atualizado : pedido
      );
      state.selectedOrderId = atualizado.id;
      renderAll();
      showToast("Correção recebida. Aguarde uma nova análise da secretaria.");
      await refreshBackendData();
    } catch (erro) {
      if (confirmado) {
        showToast("Correção recebida, mas a tela não pôde ser atualizada. Recarregue a página.");
        statusBox.textContent = "Correção recebida. Recarregue a página para atualizar os dados.";
        return;
      }
      if (erro?.status === 401) {
        await redirectToSsoLogin();
        return;
      }
      statusBox.textContent = "";
      alertBox.textContent = erro?.status === 403
        ? "Seu perfil não tem permissão para corrigir este pedido."
        : erro?.message || "Não foi possível reenviar a correção.";
      alertBox.classList.remove("hidden");
    } finally {
      if (!confirmado) {
        enviando = false;
        button.disabled = false;
        input.readOnly = false;
        button.textContent = "Reenviar correção";
      }
    }
  });
}

function renderIssuedDocs() {
  const list = document.getElementById("issuedDocsList");
  const issued = getVisibleRequests().filter((r) => r.status === "Finalizada");

  if (!issued.length) {
    list.innerHTML = `<p class="caption">Nenhum documento emitido ainda.</p>`;
    return;
  }

  list.innerHTML = issued
    .map(
      (doc) => `
      <div class="issued-item">
        <div>
          <strong>${escapeHtml(doc.documentType)}</strong>
          <div class="caption">${escapeHtml(doc.id)} · ${escapeHtml(doc.requestedAt)} · Código: <strong>${escapeHtml(doc.authCode || "-")}</strong></div>
        </div>
        <button class="btn btn-primary btn-sm" type="button" data-view-doc="${doc.id}">Visualizar / PDF</button>
      </div>
    `
    )
    .join("");

  list.querySelectorAll("[data-view-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.viewDoc));
  });
}

function renderStaffPanel() {
  const pending = state.requests.filter((r) => r.status !== "Finalizada");
  const highPriority = pending.filter((r) => r.priority === "Alta").length;
  const instantCount = state.requests.filter((r) => r.mode === "instant").length;
  const tempoMedio = state.indicadores?.tempoMedioAtendimento || "4h 20m";

  document.getElementById("staffKpis").innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Pedidos na fila</span>
      <span class="kpi-value">${state.indicadores?.naFila ?? pending.length}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Prioridade alta</span>
      <span class="kpi-value">${state.indicadores?.prioridadeAlta ?? highPriority}</span>
    </div>
    <div class="kpi-card kpi-highlight">
      <span class="kpi-label">Emissões automáticas</span>
      <span class="kpi-value">${state.indicadores?.emissoesAutomaticas ?? instantCount}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Tempo médio</span>
      <span class="kpi-value">${escapeHtml(String(tempoMedio))}</span>
    </div>
  `;

  const tbody = document.getElementById("staffTableBody");
  if (!state.requests.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="caption">Nenhuma solicitação na fila.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.requests
    .map((r) => {
      const pClass =
        r.priority === "Alta" ? "status-erro" : r.priority === "Média" ? "status-atencao" : "status-sucesso";
      return `
        <tr>
          <td><strong>${escapeHtml(r.id)}</strong></td>
          <td>${escapeHtml(r.studentName)}</td>
          <td>${escapeHtml(r.documentType)}</td>
          <td><span class="status-badge ${pClass}">${escapeHtml(r.priority)}</span></td>
          <td>${escapeHtml(r.responsible)}</td>
          <td><span class="status-badge ${getStatusClass(r.status)}">${escapeHtml(r.status)}</span></td>
          <td>
            ${
              r.status === "Finalizada"
                ? `<button class="btn btn-secondary btn-sm" type="button" data-staff-doc="${r.id}">Ver emissão</button>`
                : `<div class="actions-inline">
                     <button class="btn btn-primary btn-sm" type="button" data-advance="${r.id}">
                       ${r.currentStep < 4 ? "Iniciar análise" : "Emitir documento"}
                     </button>
                     <button class="btn btn-danger-outline btn-sm" type="button" data-correction="${r.id}">Pedir correção</button>
                   </div>`
            }
          </td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll("[data-advance]").forEach((btn) => {
    btn.addEventListener("click", () => advanceOrder(btn.dataset.advance));
  });

  tbody.querySelectorAll("[data-correction]").forEach((btn) => {
    btn.addEventListener("click", () => openCorrectionModal(btn.dataset.correction));
  });

  tbody.querySelectorAll("[data-staff-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.staffDoc));
  });
}

async function advanceOrder(orderId) {
  const order = state.requests.find((r) => r.id === orderId);
  if (!order) return;

  try {
    if (order.currentStep < 4) {
      await DocumentosAPI.iniciarAnalise(orderId);
      showToast(`Pedido ${orderId} entrou em análise.`);
    } else {
      await DocumentosAPI.emitir(orderId);
      showToast(`Documento ${orderId} emitido com sucesso.`);
    }
    await refreshBackendData();
  } catch (erro) {
    await handleApiError(erro, "Não foi possível atualizar o pedido.");
  }
}

function openCorrectionModal(orderId) {
  state.correctionOrderId = orderId;
  document.getElementById("correctionOrderLabel").textContent = orderId;
  document.getElementById("correctionReasonInput").value = "";
  document.getElementById("correctionAlert")?.classList.add("hidden");
  document.getElementById("correctionModal").classList.remove("hidden");
}

function renderReports() {
  const counts = {};
  state.requests.forEach((r) => {
    counts[r.documentType] = (counts[r.documentType] || 0) + 1;
  });

  const maxVal = Math.max(...Object.values(counts), 1);
  document.getElementById("reportBars").innerHTML = Object.entries(counts).length
    ? Object.entries(counts)
        .map(([type, count]) => {
          const pct = Math.round((count / maxVal) * 100);
          return `
            <div class="bar-row">
              <div class="bar-head"><span>${escapeHtml(type)}</span><strong>${count}</strong></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        })
        .join("")
    : `<p class="caption">Sem dados suficientes para exibir o gráfico.</p>`;

  const total = state.requests.length || 1;
  const autoPct = Math.round((state.requests.filter((r) => r.mode === "instant").length / total) * 100);

  document.getElementById("reportMetrics").innerHTML = `
    <div class="metric-row"><span>Pedidos emitidos automaticamente</span><strong>${state.indicadores?.percentualAutomatico ?? autoPct}%</strong></div>
    <div class="metric-row"><span>Atendimentos 100% digitais</span><strong>${state.indicadores?.totalAtendimentos ?? state.requests.length} pedidos</strong></div>
    <div class="metric-row"><span>Tempo médio (emissão imediata)</span><strong>Menos de 10 segundos</strong></div>
    <div class="metric-row"><span>Tempo médio (análise da secretaria)</span><strong>1 dia útil</strong></div>
  `;
}

/* =========================
   CHATBOT DE FRASES PRONTAS
========================= */
function bindChat() {
  const messagesEl = document.getElementById("chatMessages");
  if (!messagesEl) return;

  appendMessage(
    "bot",
    "Olá! Escolha uma das perguntas prontas acima ou digite sua dúvida sobre solicitação de documentos. Se eu não souber responder, passo os contatos da secretaria."
  );

  document.querySelectorAll("#chatQuickButtons .chip").forEach((chip) => {
    chip.addEventListener("click", () => handleChatMessage(chip.dataset.prompt));
  });

  document.getElementById("chatForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleChatMessage(text);
  });

  function appendMessage(sender, text) {
    const div = document.createElement("div");
    div.className = `msg msg-${sender}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function handleChatMessage(text) {
    appendMessage("user", text);
    const normalized = text.toLowerCase();
    const matched = FAQ_RESPONSES.find((item) =>
      item.keywords.some((word) => normalized.includes(word))
    );
    const reply = matched ? matched.answer : FALLBACK_CHAT_ANSWER;
    setTimeout(() => appendMessage("bot", reply), 180);
  }
}

/* =========================
   MODELOS OFICIAIS + QR CODE REAL
========================= */
function bindModals() {
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.dataset.closeModal));
  });
  document.getElementById("printDocBtn")?.addEventListener("click", () => window.print());
}

function closeModal(id) {
  document.getElementById(id)?.classList.add("hidden");
}

function buildOfficialHeader(extraLine = "") {
  return `
    <div class="official-header">
      <svg class="official-emblem" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="4.2" fill="#DC2626" />
        <rect x="17" y="6" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="28" y="6" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="17" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="17" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="28" y="28" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="6" y="39" width="8" height="8" rx="1.5" fill="#14532D" />
        <rect x="17" y="39" width="8" height="8" rx="1.5" fill="#14532D" />
      </svg>
      <div class="official-inst-text">
        <strong>Ministério da Educação</strong>
        Secretaria de Educação Profissional e Tecnológica<br>
        Instituto Federal de Educação, Ciência e Tecnologia do Sul de Minas Gerais<br>
        ${extraLine ? `${extraLine}<br>` : ""}
        IFSULDEMINAS - CAMPUS MACHADO (35) 3295-9700<br>
        Rodovia Machado Paraguaçu, KM 03 - Santo Antonio, Machado (MG) - CEP 37.750-000<br>
        CNPJ: 10.648.539/0003-77
      </div>
    </div>
  `;
}

function buildOfficialBody(doc) {
  if (doc.conteudoHtml) {
    return doc.conteudoHtml;
  }

  const nome = escapeHtml(doc.studentName);
  const mat = escapeHtml(doc.studentCode);
  const cpf = escapeHtml(doc.studentCpf || "000.000.000-00");
  const curso = escapeHtml(doc.studentCourse || "Curso Regular");
  const periodo = escapeHtml(doc.studentPeriod || "Ativo");
  const turno = escapeHtml(doc.studentTurno || "Integral");
  const email = escapeHtml(doc.studentEmail || "-");
  const dataExtenso = formatDateLong(new Date());

  if (doc.textoOficial) {
    return `
      <div class="official-title">${escapeHtml(doc.documentType.toUpperCase())}</div>
      <div class="official-body"><p>${escapeHtml(doc.textoOficial)}</p></div>
      <div class="official-date">Machado (MG), ${dataExtenso}.</div>
    `;
  }

  switch (doc.documentType) {
    case "Declaração de Matrícula":
      return `
        <div class="official-title">DECLARAÇÃO DE MATRÍCULA</div>
        <div class="official-body">
          <p>Declaramos para os fins que se fizerem necessários que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, CPF <strong>${cpf}</strong>, é aluno(a) regularmente matriculado(a) no <strong>${periodo}</strong> do curso <strong>${curso}</strong>, no turno <strong>${turno.toLowerCase()}</strong>, desta Instituição de Ensino.</p>
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Comprovante de Matrícula":
      return `
        <div class="official-title">COMPROVANTE DE MATRÍCULA</div>
        <div class="official-section-title">Dados Institucionais</div>
        <table class="official-table">
          <tbody>
            <tr><th>Matrícula</th><td>${mat}</td><th>Instituição</th><td>IFSULDEMINAS - Campus Machado</td></tr>
            <tr><th>Curso</th><td colspan="3">${curso}</td></tr>
            <tr><th>Turno</th><td>${turno}</td><th>Período Atual</th><td>${periodo}</td></tr>
          </tbody>
        </table>
        <div class="official-section-title">Dados Pessoais e Contato</div>
        <table class="official-table">
          <tbody>
            <tr><th>Nome</th><td>${nome}</td><th>CPF</th><td>${cpf}</td></tr>
            <tr><th>E-mail</th><td>${email}</td><th>Situação</th><td>Matriculado</td></tr>
          </tbody>
        </table>
        <div class="official-date">Machado (MG), ${formatDateShort(new Date())}</div>
      `;

    default:
      return `
        <div class="official-title">${escapeHtml(doc.documentType.toUpperCase())}</div>
        <div class="official-body">
          <p>Declaramos, para fins de <strong>${escapeHtml(doc.purpose.toLowerCase())}</strong>, que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, CPF <strong>${cpf}</strong>, encontra-se regularmente vinculado(a) ao curso <strong>${curso}</strong> (${periodo}, turno ${turno.toLowerCase()}) no IFSULDEMINAS – Campus Machado.</p>
          ${doc.notes && doc.notes !== "Sem observações adicionais." ? `<p>Observação registrada pela secretaria: ${escapeHtml(doc.notes)}</p>` : ""}
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;
  }
}

function buildValidationUrl(authCode) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({ validar: authCode });
  return `${base}?${params.toString()}`;
}

async function openDocumentModal(orderId) {
  const baseDoc = state.requests.find((r) => r.id === orderId);
  if (!baseDoc) return;

  let doc = { ...baseDoc };
  try {
    const apiDoc = await DocumentosAPI.documento(orderId);
    if (apiDoc) {
      doc = {
        ...doc,
        documentType: apiDoc.tipoNome || doc.documentType,
        studentName: apiDoc.titular || doc.studentName,
        studentCode: apiDoc.matricula || doc.studentCode,
        studentCpf: formatCpf(apiDoc.cpf || doc.studentCpf),
        studentCourse: apiDoc.curso || doc.studentCourse,
        studentPeriod: apiDoc.periodo || doc.studentPeriod,
        studentTurno: apiDoc.turno || doc.studentTurno,
        emittedDate: apiDoc.emitidoEm ? formatApiDateTime(apiDoc.emitidoEm, true) : doc.emittedDate,
        authCode: apiDoc.codigoAutenticacao || apiDoc.codigoValidacao || doc.authCode,
        textoOficial: apiDoc.texto || apiDoc.conteudo || "",
        conteudoHtml: apiDoc.html || ""
      };
    }
  } catch (erro) {
    if (erro?.status === 401) {
      await redirectToSsoLogin();
      return;
    }
  }

  const emittedDate = doc.emittedDate || formatDateShort(new Date());
  const validationUrl = buildValidationUrl(doc.authCode);

  document.getElementById("docModalBody").innerHTML = `
    <div class="official-sheet">
      ${buildOfficialHeader()}
      ${buildOfficialBody(doc)}

      <div class="official-auth-box">
        <div class="official-auth-text">
          <strong>Código para autenticação:</strong>
          <div class="official-auth-code">${escapeHtml(doc.authCode || "-")}</div>
          Documento emitido pelo <strong>IF Conect</strong>. Aponte a câmera do celular para o QR Code ao lado ou informe o código na aba de validação eletrônica.<br>
          <strong>Tipo de Documento:</strong> ${escapeHtml(doc.documentType)} · <strong>Data da Emissão:</strong> ${escapeHtml(emittedDate)}
        </div>
        <div id="docQrContainer" class="qr-box" aria-label="QR Code de autenticação eletrônica"></div>
      </div>

      <div class="official-footer-note">
        <span>Portal institucional: https://portal.mch.ifsuldeminas.edu.br/</span>
        <span>Página 1 de 1</span>
      </div>
    </div>
  `;

  const qrContainer = document.getElementById("docQrContainer");
  qrContainer.innerHTML = "";
  if (typeof QRCode !== "undefined" && doc.authCode) {
    new QRCode(qrContainer, {
      text: validationUrl,
      width: 112,
      height: 112,
      colorDark: "#14532D",
      colorLight: "#FFFFFF",
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrContainer.innerHTML = `<span class="caption">Chave: ${escapeHtml(doc.authCode || "-")}</span>`;
  }

  document.getElementById("docModal").classList.remove("hidden");
}

/* =========================
   UTILITÁRIOS
========================= */
function formatDateShort(date) {
  return date.toLocaleDateString("pt-BR");
}

function formatDateLong(date) {
  return date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 2800);
}
function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 2800);
}