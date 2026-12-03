// Elementos responsáveis pela consulta de endereço.
const campoCep = document.querySelector("#cep");
const campoEndereco = document.querySelector("#endereco");
const campoNumeroCasa = document.querySelector("#numeroCasa");
const botaoBuscarCep = document.querySelector("#buscarCep");
const mensagemCep = document.querySelector("#mensagemCep");
const formularioCep = document.querySelector("#formPedido");

let consultaEmAndamento = false;

// Exibe o resultado da consulta.
function mostrarMensagemCep(texto, erro = false) {
  mensagemCep.textContent = texto;
  mensagemCep.classList.toggle("error", erro);
}

// Aplica a máscara de formatação do CEP.
campoCep.addEventListener("input", () => {
  let cep = campoCep.value.replace(/\D/g, "");

  cep = cep.slice(0, 8);

  if (cep.length > 5) {
    cep = cep.replace(/^(\d{5})(\d)/, "$1-$2");
  }

  campoCep.value = cep;
  mostrarMensagemCep("");
});

// Consulta o endereço através do ViaCEP.
async function consultarCep() {
  if (consultaEmAndamento) return;

  const cep = campoCep.value.replace(/\D/g, "");

  // Valida a quantidade de dígitos.
  if (!/^\d{8}$/.test(cep)) {
    mostrarMensagemCep("Informe um CEP válido.", true);
    campoCep.focus();
    return;
  }

  consultaEmAndamento = true;
  botaoBuscarCep.disabled = true;
  campoCep.readOnly = true;
  botaoBuscarCep.textContent = "Buscando...";

  mostrarMensagemCep("Consultando endereço...");

  const controlador = new AbortController();

  const limite = setTimeout(() => {
    controlador.abort();
  }, 8000);

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: controlador.signal,
    });

    if (!resposta.ok) {
      throw new Error("Falha na consulta do CEP.");
    }

    const dados = await resposta.json();

    // Verifica se o CEP existe.
    if (dados.erro) {
      throw new Error("CEP não encontrado.");
    }

    // Organiza os dados recebidos.
    const endereco = [
      dados.logradouro,
      dados.bairro,
      dados.localidade,
      dados.uf,
    ]
      .filter(Boolean)
      .join(", ");

    campoEndereco.value = endereco;

    // Alguns CEPs não possuem uma rua específica.
    if (!dados.logradouro) {
      mostrarMensagemCep("CEP encontrado. Complete o endereço manualmente.");

      campoEndereco.focus();
      return;
    }

    mostrarMensagemCep("Endereço encontrado com sucesso.");

    campoNumeroCasa.focus();
  } catch (erro) {
    const texto =
      erro.name === "AbortError"
        ? "Tempo de consulta excedido."
        : erro instanceof TypeError
          ? "Não foi possível conectar ao ViaCEP."
          : erro.message;

    mostrarMensagemCep(
      texto + " Você pode informar o endereço manualmente.",
      true,
    );
  } finally {
    clearTimeout(limite);

    consultaEmAndamento = false;
    botaoBuscarCep.disabled = false;
    campoCep.readOnly = false;
    botaoBuscarCep.textContent = "Buscar";
  }
}

// Executa a consulta ao clicar no botão.
botaoBuscarCep.addEventListener("click", consultarCep);

// Permite consultar pressionando Enter no campo CEP.
campoCep.addEventListener("keydown", (evento) => {
  if (evento.key === "Enter") {
    evento.preventDefault();
    consultarCep();
  }
});

// Limpa a mensagem após o envio de uma entrega.
formularioCep.addEventListener("reset", () => {
  mostrarMensagemCep("");
});
