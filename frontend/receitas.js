// Endereço da API de receitas.
const URL_RECEITAS = "https://www.themealdb.com/api/json/v1/1/search.php?s=";

// Elementos da interface.
const formularioReceitas = document.querySelector("#formReceitas");
const campoReceita = document.querySelector("#nomeReceita");
const botaoPesquisar = document.querySelector("#botaoPesquisar");
const listaReceitas = document.querySelector("#listaReceitas");
const mensagemReceitas = document.querySelector("#mensagemReceitas");

let pesquisando = false;

// Exibe mensagens de sucesso, aviso ou erro.
function mostrarMensagemReceitas(texto, erro = false) {
  mensagemReceitas.textContent = texto;
  mensagemReceitas.classList.toggle("erro", erro);
}

// Extrai os ingredientes e suas respectivas quantidades.
function obterIngredientes(receita) {
  const ingredientes = [];

  for (let i = 1; i <= 20; i++) {
    const ingrediente = receita[`strIngredient${i}`]?.trim();

    const quantidade = receita[`strMeasure${i}`]?.trim();

    if (ingrediente) {
      ingredientes.push([quantidade, ingrediente].filter(Boolean).join(" "));
    }
  }

  return ingredientes;
}

// Cria um cartão para cada receita encontrada.
function criarCartaoReceita(receita) {
  const cartao = document.createElement("article");
  cartao.className = "receita";

  const imagem = document.createElement("img");
  imagem.src = receita.strMealThumb;
  imagem.alt = receita.strMeal;
  imagem.loading = "lazy";

  const conteudo = document.createElement("div");
  conteudo.className = "conteudo-receita";

  const titulo = document.createElement("h2");
  titulo.textContent = receita.strMeal;

  const categoria = document.createElement("p");
  categoria.className = "categoria";

  categoria.textContent = [receita.strCategory, receita.strArea]
    .filter(Boolean)
    .join(" • ");

  const tituloIngredientes = document.createElement("h3");
  tituloIngredientes.textContent = "Ingredientes";

  const listaIngredientes = document.createElement("ul");
  listaIngredientes.className = "ingredientes";

  // Adiciona cada ingrediente à lista.
  for (const ingrediente of obterIngredientes(receita)) {
    const item = document.createElement("li");

    item.textContent = ingrediente;

    listaIngredientes.appendChild(item);
  }

  // Cria uma seção expansível para o modo de preparo.
  const detalhes = document.createElement("details");

  const resumo = document.createElement("summary");
  resumo.textContent = "Modo de preparo";

  const instrucoes = document.createElement("p");

  instrucoes.textContent =
    receita.strInstructions || "Modo de preparo não disponível.";

  detalhes.append(resumo, instrucoes);

  conteudo.append(
    titulo,
    categoria,
    tituloIngredientes,
    listaIngredientes,
    detalhes,
  );

  cartao.append(imagem, conteudo);

  return cartao;
}

// Renderiza as receitas recebidas da API.
function exibirReceitas(receitas) {
  listaReceitas.replaceChildren();

  for (const receita of receitas) {
    const cartao = criarCartaoReceita(receita);

    listaReceitas.appendChild(cartao);
  }
}

// Consulta receitas na API TheMealDB.
async function buscarReceitas(nome) {
  if (pesquisando) return;

  pesquisando = true;

  botaoPesquisar.disabled = true;
  botaoPesquisar.textContent = "Buscando...";

  listaReceitas.replaceChildren();

  mostrarMensagemReceitas("Consultando receitas...");

  const controlador = new AbortController();

  const limite = setTimeout(() => {
    controlador.abort();
  }, 10000);

  try {
    const resposta = await fetch(URL_RECEITAS + encodeURIComponent(nome), {
      signal: controlador.signal,
    });

    if (!resposta.ok) {
      throw new Error("Falha ao consultar a API.");
    }

    const dados = await resposta.json();

    // Trata pesquisas sem resultados.
    if (!Array.isArray(dados.meals) || dados.meals.length === 0) {
      mostrarMensagemReceitas(
        "Nenhuma receita encontrada. Tente outro nome.",
        true,
      );

      return;
    }

    exibirReceitas(dados.meals);

    mostrarMensagemReceitas(`${dados.meals.length} receita(s) encontrada(s).`);
  } catch (erro) {
    // Trata erros de conexão e tempo de resposta.
    const mensagem =
      erro.name === "AbortError"
        ? "Tempo de consulta excedido. Tente novamente."
        : "Não foi possível consultar as receitas.";

    mostrarMensagemReceitas(mensagem, true);

    console.error("Erro na consulta:", erro.message);
  } finally {
    clearTimeout(limite);

    pesquisando = false;

    botaoPesquisar.disabled = false;
    botaoPesquisar.textContent = "Buscar receitas";
  }
}

// Controla o envio do formulário de pesquisa.
formularioReceitas.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const nome = campoReceita.value.trim();

  if (!nome) {
    mostrarMensagemReceitas("Informe o nome de uma receita.", true);

    return;
  }

  buscarReceitas(nome);
});
