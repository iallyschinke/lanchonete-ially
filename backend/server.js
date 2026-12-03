// Servidor de arquivos estáticos da lanchonete.
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
// Define a porta de funcionamento do servidor.
const PORTA = 3001;
// Define o caminho da pasta que contém os arquivos do frontend.
const pastaFrontend = path.join(__dirname, "..", "frontend");
// Define os tipos MIME dos arquivos disponibilizados pelo servidor.
const tipos = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

// Cria o servidor HTTP responsável por receber as requisições.
const servidor = http.createServer(async (requisicao, resposta) => {
  try {
    // Permite apenas requisições GET e rejeita os demais métodos.
    if (requisicao.method !== "GET") {
      resposta.writeHead(405, { Allow: "GET" });
      return resposta.end("Método não permitido");
    }
    // Identifica e decodifica o caminho solicitado pelo navegador.
    let caminho = decodeURIComponent(requisicao.url.split("?")[0]);

    // Define o index.html como página inicial da aplicação.
    if (caminho === "/") caminho = "/index.html";
    const arquivo = path.resolve(pastaFrontend, "." + caminho);
    if (!arquivo.startsWith(pastaFrontend + path.sep)) {
      resposta.writeHead(403);
      return resposta.end("Acesso negado");
    }
    const conteudo = await fs.readFile(arquivo);
    resposta.writeHead(200, {
      "Content-Type":
        tipos[path.extname(arquivo)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    resposta.end(conteudo);
  } catch (erro) {
    const codigo =
      erro instanceof URIError
        ? 400
        : ["ENOENT", "EISDIR", "ENOTDIR"].includes(erro.code)
          ? 404
          : 500;
    resposta.writeHead(codigo, { "Content-Type": "text/plain; charset=utf-8" });
    resposta.end(
      {
        400: "Caminho inválido",
        404: "Arquivo não encontrado",
        500: "Erro interno do servidor",
      }[codigo],
    );
  }
});
servidor.listen(PORTA, "127.0.0.1", () =>
  console.log("Lanchonete na porta " + PORTA),
);
