# Contrato HTTP/JSON — Lanchonete e Transportadora

Proposta para os dois integrantes adotarem. A lanchonete usa HTTP na porta 3001; a transportadora oferece API na porta 3002. A única fonte de dados é o array da transportadora, apagado ao reiniciar. Não compartilhar arquivos nem arrays.

| Método | Rota | Resposta de sucesso |
|---|---|---|
| POST | /entregas | 201, objeto entrega |
| GET | /entregas | 200, array de objetos entrega (ou []) |
| GET | /entregas/:id | 200, objeto entrega |
| PATCH | /entregas/:id | 200, objeto entrega atualizado |

POST, Content-Type: application/json:
```json
{"pedidoId":101,"cliente":"João Silva","endereco":"Rua Central, 150"}
```
Resposta:
```json
{"id":1,"pedidoId":101,"cliente":"João Silva","endereco":"Rua Central, 150","situacao":"aguardando_coleta"}
```
`id`: inteiro positivo gerado pela transportadora. `pedidoId`: inteiro positivo de até 12 dígitos, único no array. `cliente`: texto não vazio, até 120 caracteres; `endereco`: texto não vazio, até 200 caracteres. Remover espaços externos. A situação inicial é sempre `aguardando_coleta`.

PATCH recebe somente `{"situacao":"em_transporte"}` ou `{"situacao":"entregue"}`. A transportadora valida a sequência aguardando_coleta → em_transporte → entregue. A lanchonete não altera situação; atualiza a tabela com GET. GET por ID fica disponível para consulta específica futura.

Erros: 400 dados/JSON inválidos; 404 entrega inexistente; 409 pedido duplicado ou transição inválida; 405 método não permitido quando aplicável; 500 falha interna. Corpo JSON: `{"mensagem":"Descrição do erro"}`.

## Rede local
A transportadora deve escutar em 0.0.0.0:3002 e permitir CORS para a origem http://localhost:3001 (e http://127.0.0.1:3001 se usada). Responder OPTIONS de preflight com métodos GET, POST, PATCH, OPTIONS e cabeçalho Content-Type permitido. CORS não é autenticação; usar apenas rede privada e dados fictícios. Não abrir porta no roteador. No PC da lanchonete, configurar URL_API com o IPv4 privado do PC transportadora.
