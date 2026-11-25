const SESSION_KEY = "if_conect_sessao_v4";
const REQUESTS_KEY = "if_conect_pedidos_v4";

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
  student: { area: "ÁREA DO ESTUDANTE", label: "Estudante", tag: "Vínculo Discente" },
  alumni: { area: "ÁREA DO EGRESSO", label: "Egresso", tag: "Ex-aluno" },
  staff: { area: "ÁREA DA SECRETARIA", label: "Secretaria Acadêmica", tag: "Vínculo Servidor" },
  coordinator: { area: "COORDENAÇÃO DE CURSO", label: "Coordenador de Curso", tag: "Coordenação" }
};

const MOCK_ACCOUNTS = {
  "11111111111": {
    name: "Mariana Souza Mendes",
    cpf: "111.111.111-11",
    profiles: [
      {
        role: "student",
        code: "20241940088",
        course: "Bacharelado em Sistemas de Informação",
        period: "6º período",
        turno: "Matutino",
        email: "mariana.mendes@alunos.ifsuldeminas.edu.br"
      }
    ]
  },
  "22222222222": {
    name: "Lucia Helena",
    cpf: "222.222.222-22",
    profiles: [
      {
        role: "staff",
        code: "SIAPE-194022",
        course: "Registro Acadêmico / Secretaria",
        period: "Servidor Técnico-Administrativo",
        turno: "Integral",
        email: "secretaria.academica@ifsuldeminas.edu.br"
      }
    ]
  },
  "33333333333": {
    name: "Lucas Ferreira",
    cpf: "333.333.333-33",
    profiles: [
      {
        role: "alumni",
        code: "20221940041",
        course: "Bacharelado em Sistemas de Informação",
        period: "Concluído",
        turno: "Matutino",
        email: "lucas.ferreira@egressos.ifsuldeminas.edu.br"
      }
    ]
  },
  "44444444444": {
    name: "Rafael Costa Almeida",
    cpf: "444.444.444-44",
    profiles: [
      {
        role: "student",
        code: "20241940095",
        course: "Bacharelado em Sistemas de Informação",
        period: "6º período",
        turno: "Matutino",
        email: "rafael.almeida@alunos.ifsuldeminas.edu.br"
      },
      {
        role: "staff",
        code: "SIAPE-218940",
        course: "Registro Acadêmico / Secretaria",
        period: "Servidor Técnico-Administrativo",
        turno: "Integral",
        email: "rafael.almeida@ifsuldeminas.edu.br"
      }
    ]
  }
};

const SAMPLE_CURRICULUM = [
  { periodo: "2024/1", codigo: "9909", nome: "Algoritmos e Fundamentos de Programação", ch: "60,0", nota: "8.2", freq: "90%", situacao: "Aprovado" },
  { periodo: "2024/1", codigo: "9910", nome: "Arquitetura de Computadores", ch: "45,0", nota: "7.8", freq: "85%", situacao: "Aprovado" },
  { periodo: "2024/2", codigo: "9918", nome: "Banco de Dados I", ch: "60,0", nota: "8.6", freq: "92%", situacao: "Aprovado" },
  { periodo: "2025/1", codigo: "9927", nome: "Engenharia de Software I", ch: "45,0", nota: "9.4", freq: "95%", situacao: "Aprovado" },
  { periodo: "2025/2", codigo: "9931", nome: "Tecnologias de Desenvolvimento para Internet I", ch: "60,0", nota: "8.8", freq: "90%", situacao: "Aprovado" },
  { periodo: "2026/1", codigo: "9936", nome: "Redes de Computadores I", ch: "60,0", nota: "8.5", freq: "88%", situacao: "Aprovado" },
  { periodo: "2026/2", codigo: "9943", nome: "Redes de Computadores II", ch: "60,0", nota: "-", freq: "-", situacao: "Cursando" },
  { periodo: "2026/2", codigo: "9945", nome: "Gestão de Sistemas de Informação", ch: "45,0", nota: "-", freq: "-", situacao: "Cursando" }
];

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
      "Sim, egressos podem acessar com o próprio CPF e senha para pedir Histórico Escolar Final, Ementa de Disciplinas ou Certificado/Diploma Digital."
  }
];

const FALLBACK_CHAT_ANSWER =
  "Não tenho uma resposta pronta para essa dúvida.\n\nPor favor, entre em contato diretamente com a Secretaria Acadêmica:\n• E-mail: secretaria.academica@ifsuldeminas.edu.br\n• Telefone: (35) 3295-9700\n• Atendimento: segunda a sexta, das 08h às 19h";

let state = {
  account: null,
  activeProfile: null,
  requests: [],
  selectedOrderId: null,
  notifications: []
};

document.addEventListener("DOMContentLoaded", () => {
  bindLoginScreen();
  bindLoginVerify();  
  loadAllRequests();
  updateDateHeader();
  bindLoginScreen();
  bindProfileSelect();
  bindNavigation();
  bindForms();
  bindChat();
  bindModals();

  if (checkPublicQrValidation()) {
    return;
  }

  restoreSessionOrShowLogin();
});

function updateDateHeader() {
  const el = document.getElementById("topbarDate");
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

/* =========================
   BANCO LOCAL DE SOLICITAÇÕES
========================= */
function loadAllRequests() {
  const saved = localStorage.getItem(REQUESTS_KEY);
  if (saved) {
    state.requests = JSON.parse(saved);
    return;
  }

  const today = formatDateShort(new Date());
  state.requests = [
    {
      id: "DOC-2026-101",
      studentName: "Mariana Souza Mendes",
      studentCode: "20241940088",
      studentCpf: "111.111.111-11",
      studentCourse: "Bacharelado em Sistemas de Informação",
      studentPeriod: "6º período",
      studentTurno: "Matutino",
      studentEmail: "mariana.mendes@alunos.ifsuldeminas.edu.br",
      documentType: "Declaração de Matrícula",
      purpose: "Empresa de estágio ou trabalho",
      requestedAt: `${today} 08:15`,
      emittedDate: today,
      deadline: "Emissão imediata",
      deadlineDay: 25,
      status: "Finalizada",
      currentStep: 7,
      responsible: "Emissão Automática (Sistema)",
      authCode: "18B228",
      priority: "Normal",
      mode: "instant",
      notes: "Emitida pelo portal para apresentação em estágio."
    },
    {
      id: "DOC-2026-102",
      studentName: "Mariana Souza Mendes",
      studentCode: "20241940088",
      studentCpf: "111.111.111-11",
      studentCourse: "Bacharelado em Sistemas de Informação",
      studentPeriod: "6º período",
      studentTurno: "Matutino",
      studentEmail: "mariana.mendes@alunos.ifsuldeminas.edu.br",
      documentType: "Declaração para Estágio",
      purpose: "Empresa de estágio ou trabalho",
      requestedAt: "24/11/2026 14:40",
      emittedDate: "",
      deadline: "27/11/2026",
      deadlineDay: 27,
      status: "Em análise na secretaria",
      currentStep: 4,
      responsible: "Registro Acadêmico",
      authCode: "",
      priority: "Alta",
      mode: "manual",
      notes: "Empresa solicitou confirmação de carga horária."
    },
    {
      id: "DOC-2026-103",
      studentName: "Lucas Ferreira",
      studentCode: "20221940041",
      studentCpf: "333.333.333-33",
      studentCourse: "Bacharelado em Sistemas de Informação",
      studentPeriod: "Concluído",
      studentTurno: "Matutino",
      studentEmail: "lucas.ferreira@egressos.ifsuldeminas.edu.br",
      documentType: "Histórico Escolar Final",
      purpose: "Outra instituição de ensino",
      requestedAt: "23/11/2026 10:05",
      emittedDate: "",
      deadline: "30/11/2026",
      deadlineDay: 30,
      status: "Aguardando validação",
      currentStep: 3,
      responsible: "Fila da Secretaria",
      authCode: "",
      priority: "Média",
      mode: "manual",
      notes: "Ingresso em pós-graduação."
    }
  ];
  saveAllRequests();
}

function saveAllRequests() {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(state.requests));
}

function ensureSampleRequestsForStudent(account, profile) {
  if (isStaffRole(profile.role)) return;

  const hasAny = state.requests.some((r) => r.studentCode === profile.code);
  if (hasAny) return;

  const today = formatDateShort(new Date());
  const nextId = 101 + state.requests.length;

  state.requests.unshift(
    {
      id: `DOC-2026-${nextId}`,
      studentName: account.name,
      studentCode: profile.code,
      studentCpf: account.cpf,
      studentCourse: profile.course,
      studentPeriod: profile.period,
      studentTurno: profile.turno,
      studentEmail: profile.email,
      documentType: "Declaração de Matrícula",
      purpose: "Empresa de estágio ou trabalho",
      requestedAt: `${today} 08:30`,
      emittedDate: today,
      deadline: "Emissão imediata",
      deadlineDay: null,
      status: "Finalizada",
      currentStep: 7,
      responsible: "Emissão Automática (Sistema)",
      authCode: generateAuthCode(),
      priority: "Normal",
      mode: "instant",
      notes: "Emissão instantânea pelo IF Conect."
    },
    {
      id: `DOC-2026-${nextId + 1}`,
      studentName: account.name,
      studentCode: profile.code,
      studentCpf: account.cpf,
      studentCourse: profile.course,
      studentPeriod: profile.period,
      studentTurno: profile.turno,
      studentEmail: profile.email,
      documentType: "Declaração para Estágio",
      purpose: "Empresa de estágio ou trabalho",
      requestedAt: `${today} 09:15`,
      emittedDate: "",
      deadline: "27/11/2026",
      deadlineDay: 27,
      status: "Aguardando validação",
      currentStep: 3,
      responsible: "Fila da Secretaria",
      authCode: "",
      priority: "Alta",
      mode: "manual",
      notes: "Aguardando conferência do Registro Acadêmico."
    }
  );
  saveAllRequests();
}

function getVisibleRequests() {
  if (!state.activeProfile) return [];
  if (isStaffRole(state.activeProfile.role)) {
    return state.requests;
  }
  return state.requests.filter((r) => r.studentCode === state.activeProfile.code);
}

/* =========================
   VALIDAÇÃO PÚBLICA VIA QR CODE
========================= */
let qrDocFromUrl = null;

function decodeQrPayload(str) {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  base64 += "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function checkPublicQrValidation() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref");
  if (!ref) return false;

  try {
    const data = decodeQrPayload(ref);
    if (data && data.c) {
      qrDocFromUrl = {
        authCode: String(data.c).toUpperCase(),
        documentType: data.t,
        studentName: data.n,
        studentCode: data.m,
        emittedDate: data.d,
        id: data.p
      };
    }
  } catch {
    qrDocFromUrl = null;
  }

  hideAllScreens();
  document.getElementById("loginScreen").classList.remove("hidden");

  const notice = document.getElementById("loginQrNotice");
  if (notice && qrDocFromUrl) {
    notice.classList.remove("hidden");
  }

  const input = document.getElementById("loginVerifyCode");
  if (input) input.focus();

  return true;
}

function hideAllScreens() {
  document.getElementById("publicVerifyScreen").classList.add("hidden");
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("profileSelectScreen").classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
}

/* =========================
   LOGIN (CPF E SENHA) + ESCOLHA DE PERFIL
========================= */
function bindLoginScreen() {
  const cpfInput = document.getElementById("loginCpf");
  const passInput = document.getElementById("loginPassword");
  const errBox = document.getElementById("loginErrorBox");

  cpfInput.addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    e.target.value = v;
  });

  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.demo === "staff") {
        cpfInput.value = "222.222.222-22";
      } else if (btn.dataset.demo === "both") {
        cpfInput.value = "444.444.444-44";
      } else {
        cpfInput.value = "111.111.111-11";
      }
      passInput.value = "123456";
      errBox.classList.add("hidden");
    });
  });

  document.getElementById("loginScreenForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const rawCpf = cpfInput.value.replace(/\D/g, "");
    const password = passInput.value.trim();

    if (rawCpf.length !== 11) {
      errBox.textContent = "Informe um CPF válido com 11 números.";
      errBox.classList.remove("hidden");
      return;
    }

    if (password.length < 4) {
      errBox.textContent = "Digite sua senha (mínimo de 4 caracteres).";
      errBox.classList.remove("hidden");
      return;
    }

    errBox.classList.add("hidden");

    const formattedCpf = rawCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    const account = MOCK_ACCOUNTS[rawCpf] || {
      name: "Estudante IF Conect",
      cpf: formattedCpf,
      profiles: [
        {
          role: "student",
          code: `2026${rawCpf.slice(-6)}`,
          course: "Bacharelado em Sistemas de Informação",
          period: "6º período",
          turno: "Matutino",
          email: `aluno.${rawCpf.slice(-4)}@alunos.ifsuldeminas.edu.br`
        }
      ]
    };

    if (account.profiles.length > 1) {
      saveSession(account, null);
      showProfileSelection(account);
    } else {
      enterApp(account, account.profiles[0]);
    }
  });
}

function bindProfileSelect() {
  document.getElementById("backToLoginBtn").addEventListener("click", logout);

  document.getElementById("switchProfileBtn").addEventListener("click", () => {
    if (!state.account || state.account.profiles.length <= 1) return;
    saveSession(state.account, null);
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
    btn.addEventListener("click", () => {
      const chosen = account.profiles[Number(btn.dataset.profileIdx)];
      enterApp(account, chosen);
    });
  });
}

function saveSession(account, activeProfile) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ account, activeProfile }));
}

function restoreSessionOrShowLogin() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed.account && parsed.activeProfile) {
      enterApp(parsed.account, parsed.activeProfile);
      return;
    }
    if (parsed.account && parsed.account.profiles?.length > 1) {
      showProfileSelection(parsed.account);
      return;
    }
  }
  hideAllScreens();
  document.getElementById("loginScreen").classList.remove("hidden");
}

function enterApp(account, profile) {
  state.account = account;
  state.activeProfile = profile;
  saveSession(account, profile);

  ensureSampleRequestsForStudent(account, profile);

  const visible = getVisibleRequests();
  state.selectedOrderId = visible[0]?.id || null;

  state.notifications = isStaffRole(profile.role)
    ? [
        {
          id: 1,
          title: `${state.requests.filter((r) => r.status !== "Finalizada").length} solicitações aguardam atendimento na fila da secretaria.`,
          category: "Fila",
          date: formatDateShort(new Date()),
          unread: true
        },
        {
          id: 2,
          title: "Pedidos com finalidade de estágio foram classificados com prioridade Alta.",
          category: "Prioridade",
          date: formatDateShort(new Date()),
          unread: false
        }
      ]
    : [
        {
          id: 1,
          title: "Declaração de Matrícula disponível no histórico com QR Code válido.",
          category: "Emissão",
          date: formatDateShort(new Date()),
          unread: true
        },
        {
          id: 2,
          title: "Você receberá avisos por e-mail a cada mudança de etapa nos seus pedidos.",
          category: "Status",
          date: formatDateShort(new Date()),
          unread: false
        }
      ];

  hideAllScreens();
  document.getElementById("appShell").classList.remove("hidden");

  renderAll();
  switchView(isStaffRole(profile.role) ? "secretaria" : "inicio");
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  state.account = null;
  state.activeProfile = null;
  hideAllScreens();
  document.getElementById("loginScreen").classList.remove("hidden");
  document.getElementById("loginPassword").value = "";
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

  document.getElementById("quickRequestBtn").addEventListener("click", () => switchView("solicitar"));
  document.getElementById("helpShortcutBtn").addEventListener("click", () => switchView("atendimento"));
  document.getElementById("logoutBtn").addEventListener("click", logout);
  document.getElementById("topLogoutBtn").addEventListener("click", logout);

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const toggleMenu = (open) => {
    sidebar.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
  };

  document.getElementById("openMenuBtn").addEventListener("click", () => toggleMenu(true));
  document.getElementById("closeMenuBtn").addEventListener("click", () => toggleMenu(false));
  overlay.addEventListener("click", () => toggleMenu(false));
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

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
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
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

  document.querySelector('.nav-item[data-view="secretaria"]').classList.toggle("hidden", !staff);
  document.querySelector('.nav-item[data-view="solicitar"]').classList.toggle("hidden", staff);
  document.getElementById("quickRequestBtn").classList.toggle("hidden", staff);

  const bannerRequestBtn = document.querySelector('#view-inicio [data-jump="solicitar"]');
  if (bannerRequestBtn) {
    bannerRequestBtn.classList.toggle("hidden", staff);
  }

  document.getElementById("autoName").textContent = acc.name;
  document.getElementById("autoCode").textContent = prof.code;
  document.getElementById("autoProfile").textContent = `${prof.course} (${prof.period})`;
  document.getElementById("autoCpf").textContent = acc.cpf;
  document.getElementById("autoEmail").textContent = prof.email;
}

/* =========================
   FORMULÁRIOS E VALIDAÇÃO
========================= */
function bindForms() {
  const docTypeSelect = document.getElementById("docType");
  const previewBox = document.getElementById("docPreviewBox");

  docTypeSelect.addEventListener("change", () => {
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

  document.getElementById("requestForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const docType = docTypeSelect.value;
    const purpose = document.getElementById("docPurpose").value;
    const notes = document.getElementById("docNotes").value.trim();
    const alertBox = document.getElementById("formAlert");

    if (!docType || !purpose) {
      alertBox.textContent = "Selecione o tipo de documento e a finalidade antes de confirmar.";
      alertBox.classList.remove("hidden");
      return;
    }
    alertBox.classList.add("hidden");

    const opt = docTypeSelect.selectedOptions[0];
    const isInstant = opt.dataset.mode === "instant";
    const days = Number(opt.dataset.days || 0);

    const now = new Date();
    const todayStr = formatDateShort(now);
    const timeStr = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const deadlineDate = new Date(now.getTime() + days * 86400000);
    const deadlineStr = isInstant ? "Emissão imediata" : formatDateShort(deadlineDate);

    const acc = state.account;
    const prof = state.activeProfile;

    const newOrder = {
      id: `DOC-2026-${101 + state.requests.length}`,
      studentName: acc.name,
      studentCode: prof.code,
      studentCpf: acc.cpf,
      studentCourse: prof.course,
      studentPeriod: prof.period,
      studentTurno: prof.turno,
      studentEmail: prof.email,
      documentType: docType,
      purpose,
      requestedAt: `${todayStr} ${timeStr}`,
      emittedDate: isInstant ? todayStr : "",
      deadline: deadlineStr,
      deadlineDay: isInstant ? null : deadlineDate.getDate(),
      status: isInstant ? "Finalizada" : "Aguardando validação",
      currentStep: isInstant ? 7 : 3,
      responsible: isInstant ? "Emissão Automática (Sistema)" : "Fila da Secretaria",
      authCode: isInstant ? generateAuthCode() : "",
      priority: calculatePriority(purpose, notes, isInstant),
      mode: isInstant ? "instant" : "manual",
      notes: notes || "Sem observações adicionais."
    };

    state.requests.unshift(newOrder);
    state.selectedOrderId = newOrder.id;
    saveAllRequests();

    addNotification(
      isInstant
        ? `${docType} (${newOrder.id}) emitido com código ${newOrder.authCode}.`
        : `Solicitação ${newOrder.id} (${docType}) registrada. Prazo: ${deadlineStr}.`,
      isInstant ? "Emissão" : "Status"
    );

    e.target.reset();
    previewBox.innerHTML = `<span class="caption">Escolha um documento no formulário para conferir o prazo e o modo de emissão.</span>`;
    renderAll();

    if (isInstant) {
      switchView("historico");
      openDocumentModal(newOrder.id);
      showToast("Documento oficial emitido com QR Code válido.");
    } else {
      switchView("pedidos");
      showToast("Solicitação encaminhada para a secretaria.");
    }
  });

  document.getElementById("searchOrders").addEventListener("input", renderOrdersTable);
  document.getElementById("filterStatus").addEventListener("change", renderOrdersTable);

  document.getElementById("markReadBtn").addEventListener("click", () => {
    state.notifications.forEach((n) => (n.unread = false));
    renderNotifications();
    renderHomeKpis();
    showToast("Notificações marcadas como lidas.");
  });

  document.getElementById("validateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = document.getElementById("authCodeInput").value.trim().toUpperCase();
    const resultBox = document.getElementById("validationResult");
    const found = state.requests.find((r) => r.authCode.toUpperCase() === code && r.authCode !== "");

    resultBox.classList.remove("hidden", "valid", "invalid");
    if (found) {
      resultBox.classList.add("valid");
      resultBox.innerHTML = `
        <strong>Documento válido e autêntico</strong>
        <p style="margin-top:6px;">
          <strong>Tipo:</strong> ${escapeHtml(found.documentType)}<br>
          <strong>Titular:</strong> ${escapeHtml(found.studentName)} (${escapeHtml(found.studentCode)})<br>
          <strong>Data da emissão:</strong> ${escapeHtml(found.emittedDate || found.requestedAt)}<br>
          <strong>Protocolo:</strong> ${escapeHtml(found.id)}
        </p>
      `;
    } else {
      resultBox.classList.add("invalid");
      resultBox.innerHTML = `<strong>Código não localizado.</strong> Confira o código de autenticação impresso no documento (ex.: 18B228).`;
    }
  });

  document.getElementById("sortPriorityBtn").addEventListener("click", () => {
    const order = { Alta: 1, Média: 2, Normal: 3 };
    state.requests.sort((a, b) => (order[a.priority] || 4) - (order[b.priority] || 4));
    renderStaffPanel();
    showToast("Fila ordenada por prioridade.");
  });

  document.getElementById("copyEmailBtn").addEventListener("click", () => {
    navigator.clipboard?.writeText("secretaria.academica@ifsuldeminas.edu.br");
    showToast("E-mail da secretaria copiado.");
  });
}

function calculatePriority(purpose, notes, isInstant) {
  if (isInstant) return "Normal";
  const text = `${purpose} ${notes}`.toLowerCase();
  if (text.includes("estágio") || text.includes("estagio") || text.includes("urgente") || text.includes("prazo")) {
    return "Alta";
  }
  if (text.includes("instituição") || text.includes("transferência") || text.includes("pós")) {
    return "Média";
  }
  return "Normal";
}

function generateAuthCode() {
  const chars = "0123456789ABCDEF";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function addNotification(title, category) {
  state.notifications.unshift({
    id: Date.now(),
    title,
    category,
    date: formatDateShort(new Date()),
    unread: true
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
  const visible = getVisibleRequests();
  const deadlineDays = new Set(
    visible.filter((r) => r.status !== "Finalizada" && r.deadlineDay).map((r) => r.deadlineDay)
  );

  const prevMonthDays = [26, 27, 28, 29, 30, 31];
  let html = prevMonthDays.map((d) => `<span class="cal-day muted">${d}</span>`).join("");

  for (let day = 1; day <= 30; day++) {
    let cls = "cal-day";
    if (day === 25) cls += " today";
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
      state.selectedOrderId = row.dataset.selectOrder;
      renderOrdersTable();
      renderOrderDetail();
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
          <div class="caption">${escapeHtml(doc.id)} · ${escapeHtml(doc.requestedAt)} · Código: <strong>${escapeHtml(doc.authCode)}</strong></div>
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

  document.getElementById("staffKpis").innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Pedidos na fila</span>
      <span class="kpi-value">${pending.length}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Prioridade alta</span>
      <span class="kpi-value">${highPriority}</span>
    </div>
    <div class="kpi-card kpi-highlight">
      <span class="kpi-label">Emissões automáticas</span>
      <span class="kpi-value">${instantCount}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Tempo médio</span>
      <span class="kpi-value">4h 20m</span>
    </div>
  `;

  const tbody = document.getElementById("staffTableBody");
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
    btn.addEventListener("click", () => requestCorrection(btn.dataset.correction));
  });

  tbody.querySelectorAll("[data-staff-doc]").forEach((btn) => {
    btn.addEventListener("click", () => openDocumentModal(btn.dataset.staffDoc));
  });
}

function advanceOrder(orderId) {
  const order = state.requests.find((r) => r.id === orderId);
  if (!order) return;

  const staffName = state.account ? `${state.account.name} (Secretaria)` : "Registro Acadêmico";

  if (order.currentStep < 4) {
    order.currentStep = 4;
    order.status = "Em análise na secretaria";
    order.responsible = staffName;
    addNotification(`Pedido ${order.id} entrou em análise pela secretaria.`, "Status");
  } else {
    order.currentStep = 7;
    order.status = "Finalizada";
    order.responsible = staffName;
    order.emittedDate = formatDateShort(new Date());
    order.authCode = order.authCode || generateAuthCode();
    addNotification(`Documento ${order.documentType} (${order.id}) liberado com código ${order.authCode}.`, "Emissão");
  }

  saveAllRequests();
  renderAll();
  showToast(`Pedido ${order.id} atualizado para "${order.status}".`);
}

function requestCorrection(orderId) {
  const order = state.requests.find((r) => r.id === orderId);
  if (!order) return;

  order.status = "Correção solicitada";
  order.currentStep = 3;
  order.responsible = state.account ? `${state.account.name} (Secretaria)` : "Registro Acadêmico";
  order.notes = "Secretaria solicitou conferência dos dados complementares antes da emissão.";

  addNotification(`Correção solicitada no pedido ${order.id}.`, "Aviso");
  saveAllRequests();
  renderAll();
  showToast(`Pedido ${order.id} marcado como correção solicitada.`);
}

function renderReports() {
  const counts = {};
  state.requests.forEach((r) => {
    counts[r.documentType] = (counts[r.documentType] || 0) + 1;
  });

  const maxVal = Math.max(...Object.values(counts), 1);
  document.getElementById("reportBars").innerHTML = Object.entries(counts)
    .map(([type, count]) => {
      const pct = Math.round((count / maxVal) * 100);
      return `
        <div class="bar-row">
          <div class="bar-head"><span>${escapeHtml(type)}</span><strong>${count}</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join("");

  const total = state.requests.length || 1;
  const autoPct = Math.round((state.requests.filter((r) => r.mode === "instant").length / total) * 100);

  document.getElementById("reportMetrics").innerHTML = `
    <div class="metric-row"><span>Pedidos emitidos automaticamente</span><strong>${autoPct}%</strong></div>
    <div class="metric-row"><span>Atendimentos 100% digitais</span><strong>${state.requests.length} pedidos</strong></div>
    <div class="metric-row"><span>Tempo médio (emissão imediata)</span><strong>Menos de 10 segundos</strong></div>
    <div class="metric-row"><span>Tempo médio (análise da secretaria)</span><strong>1 dia útil</strong></div>
  `;
}

/* =========================
   CHATBOT DE FRASES PRONTAS
========================= */
function bindChat() {
  const messagesEl = document.getElementById("chatMessages");
  appendMessage(
    "bot",
    "Olá! Escolha uma das perguntas prontas acima ou digite sua dúvida sobre solicitação de documentos. Se eu não souber responder, passo os contatos da secretaria."
  );

  document.querySelectorAll("#chatQuickButtons .chip").forEach((chip) => {
    chip.addEventListener("click", () => handleChatMessage(chip.dataset.prompt));
  });

  document.getElementById("chatForm").addEventListener("submit", (e) => {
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
  document.getElementById("printDocBtn").addEventListener("click", () => window.print());
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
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
  const nome = escapeHtml(doc.studentName);
  const mat = escapeHtml(doc.studentCode);
  const cpf = escapeHtml(doc.studentCpf || "000.000.000-00");
  const curso = escapeHtml(doc.studentCourse || "Bacharelado em Sistemas de Informação");
  const periodo = escapeHtml(doc.studentPeriod || "6º período");
  const turno = escapeHtml(doc.studentTurno || "Matutino");
  const email = escapeHtml(doc.studentEmail || "-");
  const dataExtenso = formatDateLong(new Date());

  switch (doc.documentType) {
    case "Declaração de Matrícula":
      return `
        <div class="official-title">DECLARAÇÃO DE MATRÍCULA</div>
        <div class="official-body">
          <p>Declaramos para os fins que se fizerem necessários que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, CPF <strong>${cpf}</strong>, é aluno(a) regularmente matriculado(a) no <strong>${periodo}</strong> do curso <strong>${curso}</strong>, no turno <strong>${turno.toLowerCase()}</strong>, desta Instituição de Ensino no período letivo de 2026.2.</p>
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Declaração de Duração e Integralização do Curso":
      return `
        <div class="official-title">DECLARAÇÃO DE DURAÇÃO E INTEGRALIZAÇÃO DO CURSO</div>
        <div class="official-body">
          <p>Declaro, para os devidos fins, que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, inscrito(a) no CPF <strong>${cpf}</strong>, é aluno(a) regularmente matriculado(a) no Curso de <strong>${curso}</strong>, desta Instituição Federal de Ensino, o qual possui duração regular de <strong>8 períodos/séries</strong>.</p>
          <p>Informamos ainda que no 2º semestre letivo de 2026 o(a) referido(a) estudante cursa o <strong>${periodo}</strong>.</p>
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Atestado de Frequência":
      return `
        <div class="official-title">ATESTADO DE FREQUÊNCIA</div>
        <div class="official-body">
          <p>Declaramos para os fins que se fizerem necessários que <strong>${nome}</strong>, matrícula <strong>${mat}</strong>, é regularmente matriculado(a) no curso <strong>${curso}</strong>, turno <strong>${turno}</strong>, desta Instituição de Ensino no período letivo de 2026.2.</p>
          <p>Declaramos ainda que <strong>${nome}</strong> está frequentando regularmente as aulas, e que até o momento não se ausentou por 30 (trinta) dias consecutivos, para fins do disposto no art. 2º, III, do Decreto 16577/02.</p>
        </div>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Comprovante de Matrícula":
      return `
        <div class="official-title">COMPROVANTE DE MATRÍCULA</div>
        <div class="official-section-title">Dados Institucionais</div>
        <table class="official-table">
          <tbody>
            <tr><th>Matrícula</th><td>${mat}</td><th>Ano/Período Letivo</th><td>2026/2</td></tr>
            <tr><th>Curso</th><td colspan="3">${curso}</td></tr>
            <tr><th>Instituição</th><td>IFSULDEMINAS - Campus Machado</td><th>Modalidade</th><td>Bacharelado</td></tr>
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

    case "Comprovante de Situação do Aluno":
      return `
        <div class="official-title">COMPROVANTE DE SITUAÇÃO DO ALUNO</div>
        <div class="official-section-title">Dados Institucionais</div>
        <table class="official-table">
          <tbody>
            <tr><th>Nome</th><td>${nome}</td><th>Matrícula</th><td>${mat}</td></tr>
            <tr><th>Curso</th><td colspan="3">${curso}</td></tr>
            <tr><th>Modalidade</th><td>Bacharelado</td><th>Nível de Ensino</th><td>Graduação</td></tr>
            <tr><th>Período Atual</th><td>${periodo}</td><th>Turno</th><td>${turno}</td></tr>
            <tr><th>Situação de Matrícula</th><td><strong>Matriculado</strong></td><th>I.R.A.</th><td>8,38</td></tr>
          </tbody>
        </table>
        <div class="official-section-title">Histórico de Procedimentos</div>
        <p style="font-size:12.5px;">Nenhum procedimento administrativo pendente até o momento.</p>
        <div class="official-date">Machado (MG), ${dataExtenso}.</div>
      `;

    case "Histórico Escolar para Simples Conferência":
      return `
        <div class="official-title">HISTÓRICO ESCOLAR PARA SIMPLES CONFERÊNCIA</div>
        <div class="official-section-title">Dados Acadêmicos</div>
        <table class="official-table">
          <tbody>
            <tr><th>Nome</th><td>${nome}</td><th>CPF</th><td>${cpf}</td></tr>
            <tr><th>Matrícula</th><td>${mat}</td><th>Situação</th><td>Matriculado</td></tr>
            <tr><th>Curso</th><td>${curso}</td><th>Período Atual</th><td>${periodo}</td></tr>
          </tbody>
        </table>
        <div class="official-section-title">Componentes Curriculares</div>
        <table class="official-table">
          <thead>
            <tr><th>Período</th><th>Cód.</th><th>Componente Curricular</th><th>C.H.</th><th>Nota</th><th>Freq.</th><th>Situação</th></tr>
          </thead>
          <tbody>
            ${SAMPLE_CURRICULUM.map(
              (c) => `<tr><td>${c.periodo}</td><td>${c.codigo}</td><td>${c.nome}</td><td>${c.ch}</td><td>${c.nota}</td><td>${c.freq}</td><td>${c.situacao}</td></tr>`
            ).join("")}
          </tbody>
        </table>
        <div class="official-section-title">Quadro Resumo</div>
        <table class="official-table">
          <thead>
            <tr><th>CH Obrigatória (Prev. / Cump.)</th><th>CH Ativ. Complementar</th><th>CH Estágio Obr.</th><th>CH Total (Prev. / Cump.)</th><th>I.R.A.</th></tr>
          </thead>
          <tbody>
            <tr><td>2665,0 / 1740,0</td><td>100,0 / 100,0</td><td>200,0 / 0,0</td><td>3025,0 / 1840,0</td><td><strong>8,38</strong></td></tr>
          </tbody>
        </table>
        <p style="font-size:11.5px; color:#4B5563;">Obs.: A escala de notas utilizada é de 0 a 10 pontos, sendo o mínimo necessário para aprovação de 6 pontos. Documento para simples conferência e uso interno no IFSULDEMINAS.</p>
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

function buildValidationUrl(doc) {
  const base =
    window.location.protocol === "http:" || window.location.protocol === "https:"
      ? `${window.location.origin}${window.location.pathname}`
      : "https://portal.mch.ifsuldeminas.edu.br/autenticar";

  const params = new URLSearchParams({
    validar: doc.authCode,
    tipo: doc.documentType,
    titular: doc.studentName,
    mat: doc.studentCode,
    data: doc.emittedDate || formatDateShort(new Date())
  });

  return `${base}?${params.toString()}`;
}

function openDocumentModal(orderId) {
  const doc = state.requests.find((r) => r.id === orderId);
  if (!doc) return;

  const extraHeader =
    doc.documentType === "Histórico Escolar para Simples Conferência"
      ? "Ato de Recredenciamento Institucional: Portaria nº 638, DOU 18/05/2017 · Código INEP: 31170674 · Código e-MEC: 1313407"
      : "";

  const emittedDate = doc.emittedDate || formatDateShort(new Date());
  const validationUrl = buildValidationUrl(doc);

  document.getElementById("docModalBody").innerHTML = `
    <div class="official-sheet">
      ${buildOfficialHeader(extraHeader)}
      ${buildOfficialBody(doc)}

      <div class="official-auth-box">
        <div class="official-auth-text">
          <strong>Código para autenticação:</strong>
          <div class="official-auth-code">${escapeHtml(doc.authCode)}</div>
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
  if (typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
      text: validationUrl,
      width: 112,
      height: 112,
      colorDark: "#14532D",
      colorLight: "#FFFFFF",
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrContainer.innerHTML = `<span class="caption">Chave: ${escapeHtml(doc.authCode)}</span>`;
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
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 2800);
}
/* =========================
   AUTENTICAÇÃO PÚBLICA NA TELA DE LOGIN
========================= */
const PUBLIC_SAMPLE_CODES = [
  {
    authCode: "18B228",
    documentType: "Declaração de Matrícula",
    studentName: "Mariana Souza Mendes",
    studentCode: "20241940088",
    emittedDate: "25/11/2026",
    id: "DOC-2026-101"
  },
  {
    authCode: "195377",
    documentType: "Declaração de Duração e Integralização do Curso",
    studentName: "Mariana Souza Mendes",
    studentCode: "20241940088",
    emittedDate: "25/11/2026",
    id: "DOC-2026-104"
  },
  {
    authCode: "C29BEA",
    documentType: "Comprovante de Situação do Aluno",
    studentName: "Mariana Souza Mendes",
    studentCode: "20241940088",
    emittedDate: "25/11/2026",
    id: "DOC-2026-105"
  }
];

function bindLoginVerify() {
  const form = document.getElementById("loginVerifyForm");
  const input = document.getElementById("loginVerifyCode");
  const resultBox = document.getElementById("loginVerifyResult");
  if (!form || !input || !resultBox) return;

  input.addEventListener("input", () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = input.value.trim().toUpperCase();

    if (!code) {
      resultBox.className = "validation-result invalid";
      resultBox.innerHTML = "<strong>Informe um código.</strong> Digite o código de autenticação impresso no documento.";
      return;
    }

    const found =
      state.requests.find((r) => r.authCode && r.authCode.toUpperCase() === code) ||
      PUBLIC_SAMPLE_CODES.find((r) => r.authCode === code);

    if (found) {
      resultBox.className = "validation-result valid";
      resultBox.innerHTML = `
        <strong>Documento autêntico</strong>
        <p style="margin-top:6px;">
          <strong>Tipo:</strong> ${escapeHtml(found.documentType)}<br>
          <strong>Titular:</strong> ${escapeHtml(found.studentName)} (${escapeHtml(found.studentCode)})<br>
          <strong>Emissão:</strong> ${escapeHtml(found.emittedDate || found.requestedAt)} · <strong>Protocolo:</strong> ${escapeHtml(found.id)}
        </p>
      `;
    } else {
      resultBox.className = "validation-result invalid";
      resultBox.innerHTML = `<strong>Código não localizado.</strong> Verifique se o código "${escapeHtml(code)}" foi digitado corretamente ou contate a secretaria.`;
    }
  });
}