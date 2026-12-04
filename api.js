"use strict";

window.DocumentosAPI = (() => {
  const FINALIDADES = Object.freeze([
    {
      codigo: "USO_PESSOAL",
      nome: "Uso pessoal do estudante ou egresso"
    },
    {
      codigo: "EMPRESA_ESTAGIO_TRABALHO",
      nome: "Apresentação em empresa de estágio ou trabalho"
    },
    {
      codigo: "OUTRA_INSTITUICAO",
      nome: "Transferência ou ingresso em outra instituição de ensino"
    },
    {
      codigo: "ORGAO_PUBLICO_ASSISTENCIA",
      nome: "Órgão público ou programa estudantil"
    }
  ]);

  function obterBase() {
    const base = window.IFCONECT_CONFIG?.apiUrl?.trim();

    if (!base) {
      throw new Error(
        "O endereço do back-end ainda não foi configurado no config.js."
      );
    }

    return base.replace(/\/+$/, "");
  }

  function criarErro(mensagem, status) {
    const erro = new Error(mensagem);
    erro.status = status;
    return erro;
  }

  function mensagemDaAPI(dados) {
    if (!dados || typeof dados !== "object") return "";

    for (const chave of [
      "erro",
      "message",
      "mensagem",
      "detail",
      "error"
    ]) {
      if (
        typeof dados[chave] === "string" &&
        dados[chave].trim()
      ) {
        return dados[chave];
      }
    }

    return "";
  }

  async function requisitar(
    caminho,
    opcoes = {},
    autenticada = true
  ) {
    const url = obterBase() + caminho;
    const headers = new Headers(opcoes.headers);

    headers.set("Accept", "application/json");

    if (opcoes.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    let resposta;

    try {
      const parametros = { ...opcoes, headers };

      resposta = autenticada
        ? await IfsistemSSO.fetch(url, parametros)
        : await window.fetch(url, {
            ...parametros,
            credentials: "omit"
          });
    } catch (erro) {
      if (erro?.message === "Não autenticado.") {
        throw criarErro(
          "Sua sessão terminou. Entre novamente pelo IFSISTEM.",
          401
        );
      }

      if (erro instanceof TypeError) {
        throw new Error(
          "Não foi possível conectar à API. Verifique se o back-end está ligado, se o endereço está correto e se o CORS permite este front."
        );
      }

      throw erro;
    }

    const texto = await resposta.text();
    let dados = null;
    let jsonValido = true;

    if (texto.trim()) {
      try {
        dados = JSON.parse(texto);
      } catch {
        jsonValido = false;
      }
    }

    if (!resposta.ok) {
      let mensagem = mensagemDaAPI(dados);

      if (resposta.status === 401) {
        mensagem =
          "Sua sessão não foi aceita. Entre novamente pelo IFSISTEM.";
      } else if (resposta.status === 403) {
        mensagem ||=
          "Seu perfil não tem permissão para esta operação.";
      } else if (resposta.status === 429) {
        mensagem ||=
          "Muitas tentativas. Aguarde um pouco antes de tentar novamente.";
      }

      throw criarErro(
        mensagem ||
          `Não foi possível concluir a operação (${resposta.status}).`,
        resposta.status
      );
    }

    if (!jsonValido || typeof dados === "string") {
      throw new Error(
        "A API retornou um conteúdo inesperado. Confira o endereço do back-end."
      );
    }

    return dados;
  }

  function protocoloNaUrl(protocolo) {
    const valor = String(protocolo ?? "").trim();

    if (!valor) {
      throw new Error("Informe o protocolo da solicitação.");
    }

    return encodeURIComponent(valor);
  }

  function cpfNaUrl(cpf) {
    const valor = String(cpf ?? "").replace(/\D/g, "");

    if (valor.length !== 11) {
      throw new Error("Informe um CPF com 11 números.");
    }

    return encodeURIComponent(valor);
  }

  function inteiro(valor, minimo, nome) {
    const numero = Number(valor);

    if (!Number.isInteger(numero) || numero < minimo) {
      throw new Error(`${nome} inválido.`);
    }

    return numero;
  }

  async function criarSolicitacao({
    tipo,
    finalidade,
    observacoes = ""
  }) {
    if (!tipo) {
      throw new Error("Escolha o tipo de documento.");
    }

    if (
      !FINALIDADES.some(
        (item) => item.codigo === finalidade
      )
    ) {
      throw new Error("Escolha uma finalidade válida.");
    }

    const texto = String(observacoes ?? "").trim();

    if (texto.length > 1000) {
      throw new Error(
        "As observações podem ter até 1000 caracteres."
      );
    }

    return requisitar("/solicitacoes", {
      method: "POST",
      body: JSON.stringify({
        tipo,
        finalidade,
        observacoes: texto
      })
    });
  }

  async function corrigirSolicitacao(protocolo, observacoes) {
    const protocoloCodificado = protocoloNaUrl(protocolo);
    const texto = String(observacoes ?? "").trim();

    if (!texto) {
      throw new Error("Descreva a correção realizada.");
    }

    if (texto.length > 1000) {
      throw new Error(
        "A correção pode ter até 1000 caracteres."
      );
    }

    return requisitar(
      `/solicitacoes/${protocoloCodificado}/corrigir`,
      {
        method: "POST",
        body: JSON.stringify({
          observacoes: texto
        })
      }
    );
  }

  function fila({
    status = "",
    page = 0,
    size = 20
  } = {}) {
    const parametros = new URLSearchParams({
      page: String(inteiro(page, 0, "Página")),
      size: String(inteiro(size, 1, "Tamanho da página"))
    });

    if (status) {
      parametros.set("status", status);
    }

    return requisitar(
      `/atendimento/fila?${parametros.toString()}`
    );
  }

  function iniciarAnalise(protocolo) {
    return requisitar(
      `/atendimento/${protocoloNaUrl(protocolo)}/iniciar-analise`,
      { method: "POST" }
    );
  }

  function pedirCorrecao(protocolo, motivo) {
    const texto = String(motivo ?? "").trim();

    if (!texto) {
      throw new Error("Informe o motivo da correção.");
    }

    if (texto.length > 500) {
      throw new Error(
        "O motivo pode ter até 500 caracteres."
      );
    }

    return requisitar(
      `/atendimento/${protocoloNaUrl(protocolo)}/pedir-correcao`,
      {
        method: "POST",
        body: JSON.stringify({ motivo: texto })
      }
    );
  }

  function emitir(protocolo) {
    return requisitar(
      `/atendimento/${protocoloNaUrl(protocolo)}/emitir`,
      { method: "POST" }
    );
  }

  function validarDocumento(codigo) {
    const valor = String(codigo ?? "").trim();

    if (!valor) {
      throw new Error(
        "Digite o código de autenticação do documento."
      );
    }

    return requisitar(
      `/public/validar/${encodeURIComponent(valor)}`,
      {},
      false
    );
  }

  return Object.freeze({
    finalidades: FINALIDADES,

    eu: () => requisitar("/me"),

    tipos: () => requisitar("/tipos-documento"),

    minhas: () => requisitar("/solicitacoes/minhas"),

    criarSolicitacao,

    corrigirSolicitacao,

    detalhe: (protocolo) =>
      requisitar(
        `/solicitacoes/${protocoloNaUrl(protocolo)}`
      ),

    documento: (protocolo) =>
      requisitar(
        `/solicitacoes/${protocoloNaUrl(protocolo)}/documento`
      ),

    fila,
    iniciarAnalise,
    pedirCorrecao,
    emitir,

    indicadores: () =>
      requisitar("/atendimento/indicadores"),

    obterRegistro: (cpf) =>
      requisitar(
        `/atendimento/registros-academicos/${cpfNaUrl(cpf)}`
      ),

    salvarRegistro: (cpf, dados) =>
      requisitar(
        `/atendimento/registros-academicos/${cpfNaUrl(cpf)}`,
        {
          method: "PUT",
          body: JSON.stringify(dados)
        }
      ),

    notificacoes: () =>
      requisitar("/notificacoes"),

    marcarNotificacoesComoLidas: () =>
      requisitar("/notificacoes/ler-todas", {
        method: "PATCH"
      }),

    validarDocumento,

    health: () => requisitar("/health", {}, false)
  });
})();