// Elementos da interface da lanchonete.
const formulario = document.querySelector("#formPedido");
const listaEntregas = document.querySelector("#listaEntregas");
const botaoAtualizar = document.querySelector("#atualizar");
const botaoSolicitar = formulario.querySelector("button[type=submit]");
const mensagem = document.querySelector("#mensagem");
const resultado = document.querySelector("#resultado");
document.querySelector("#enderecoApi").textContent = URL_API;
const situacoes = {
  aguardando_coleta: "Aguardando coleta",
  em_transporte: "Em transporte",
  entregue: "Entregue",
};
let ocupado = false;

// Exibe mensagens sem inserir HTML vindo da API.
function mostrarMensagem(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle("error", erro);
}

// Evita requisições concorrentes e cliques duplicados.
function bloquear(estado) {
  ocupado = estado;
  botaoSolicitar.disabled = estado;
  botaoAtualizar.disabled = estado;
}

// Comunicação HTTP/JSON exclusivamente com a transportadora.
async function requisitar(metodo, rota, dados) {
  const url = URL_API.replace(/\/$/, "") + rota;
  resultado.textContent = `${metodo} ${url}\nAguardando resposta...`;
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 8000);
  try {
    const opcoes = {
      method: metodo,
      signal: controlador.signal,
      cache: "no-store",
    };
    if (dados !== undefined) {
      opcoes.headers = { "Content-Type": "application/json" };
      opcoes.body = JSON.stringify(dados);
    }
    const resposta = await fetch(url, opcoes);
    const texto = await resposta.text();
    resultado.textContent = `${metodo} ${url}\nHTTP ${resposta.status}\n${texto}`;
    let json;
    try {
      json = JSON.parse(texto);
    } catch {
      throw new Error(`Resposta inválida da API (HTTP ${resposta.status}).`);
    }
    if (!resposta.ok)
      throw new Error(
        typeof json?.mensagem === "string"
          ? json.mensagem
          : `Falha HTTP ${resposta.status}.`,
      );
    return json;
  } catch (erro) {
    if (erro.name === "AbortError" || erro instanceof TypeError) {
      const texto =
        erro.name === "AbortError"
          ? "Tempo de resposta excedido."
          : "Não foi possível conectar à transportadora. Confira IP, porta, rede e CORS.";
      resultado.textContent = `${metodo} ${url}\n${texto}`;
      throw new Error(texto);
    }
    throw erro;
  } finally {
    clearTimeout(limite);
  }
}

// Verifica o contrato antes de mostrar os dados recebidos.
function entregaValida(entrega) {
  return (
    entrega &&
    Number.isSafeInteger(entrega.id) &&
    entrega.id > 0 &&
    Number.isSafeInteger(entrega.pedidoId) &&
    entrega.pedidoId > 0 &&
    typeof entrega.cliente === "string" &&
    typeof entrega.endereco === "string" &&
    Object.hasOwn(situacoes, entrega.situacao)
  );
}
function renderizarLista(entregas) {
  if (!Array.isArray(entregas) || !entregas.every(entregaValida))
    throw new Error("A resposta não segue o contrato da API.");
  listaEntregas.replaceChildren();
  if (!entregas.length) {
    const linha = listaEntregas.insertRow();
    const celula = linha.insertCell();
    celula.colSpan = 5;
    celula.textContent = "Nenhuma entrega solicitada.";
    return;
  }
  for (const entrega of entregas) {
    const linha = listaEntregas.insertRow();
    for (const [indice, valor] of [
      entrega.id,
      entrega.pedidoId,
      entrega.cliente,
      entrega.endereco,
      situacoes[entrega.situacao],
    ].entries()) {
      const celula = linha.insertCell();
      celula.textContent = String(valor);
      if (indice === 4) celula.className = `situacao ${entrega.situacao}`;
    }
  }
}
async function consultarEntregas() {
  if (ocupado) return;
  bloquear(true);
  try {
    renderizarLista(await requisitar("GET", "/entregas"));
    mostrarMensagem("Lista atualizada com sucesso.");
  } catch (erro) {
    mostrarMensagem("Consulta não atualizada: " + erro.message, true);
  } finally {
    bloquear(false);
  }
}

// Solicita uma entrega; o ID e a situação são definidos pela API.
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (ocupado) return;

  if (consultaEmAndamento) {
    mostrarMensagem("Aguarde a conclusão da consulta do CEP.", true);

    return;
  }
  const dados = new FormData(formulario);
  const numero = String(dados.get("pedidoId")).trim();
  const pedidoId = Number(numero);

  const cliente = String(dados.get("cliente")).trim();

  // Organiza o endereço completo da entrega.
  const enderecoBase = String(dados.get("endereco")).trim();

  const numeroCasa = String(dados.get("numeroCasa")).trim();

  const cep = String(dados.get("cep")).trim();

  const endereco = [
    enderecoBase,
    numeroCasa ? "Nº " + numeroCasa : "",
    cep ? "CEP: " + cep : "",
  ]
    .filter(Boolean)
    .join(", ");

  // Valida os dados antes de solicitar a entrega.
  if (
    !/^\d{1,12}$/.test(numero) ||
    pedidoId <= 0 ||
    !cliente ||
    !enderecoBase ||
    !numeroCasa ||
    cliente.length > 120 ||
    endereco.length > 200 ||
    (cep && !/^\d{5}-\d{3}$/.test(cep))
  ) {
    mostrarMensagem("Preencha todos os campos corretamente.", true);

    return;
  }
  bloquear(true);
  try {
    const entrega = await requisitar("POST", "/entregas", {
      pedidoId,
      cliente,
      endereco,
    });
    if (!entregaValida(entrega))
      throw new Error(
        "Resposta fora do contrato. Consulte a lista antes de reenviar.",
      );
    formulario.reset();
    const respostaPost = resultado.textContent;
    const confirmacao = `Entrega #${entrega.id} solicitada: ${situacoes[entrega.situacao]}.`;
    try {
      renderizarLista(await requisitar("GET", "/entregas"));
      mostrarMensagem(confirmacao);
    } catch (erro) {
      mostrarMensagem(
        confirmacao + " Lista não atualizada: " + erro.message,
        true,
      );
    }
    resultado.textContent = respostaPost + "\n\n" + resultado.textContent;
  } catch (erro) {
    mostrarMensagem("Solicitação não confirmada: " + erro.message, true);
  } finally {
    bloquear(false);
  }
});
botaoAtualizar.addEventListener("click", consultarEntregas);
// Consulta inicial; não inventa pedidos quando a API está indisponível.
consultarEntregas();
