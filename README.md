# Lanchonete — Ially e Agnelo

Frontend HTML/CSS/JS e servidor Node.js nativo. Requer Node.js 20+. Sem dependências externas.

## Executar
Na raiz, `npm start`. Abra http://localhost:3001. O servidor serve somente o frontend; pedidos são enviados à API da transportadora. Sem API, a interface mostra erro de conexão, sem criar pedidos fictícios.

## Integração em dois PCs
1. Ambos os PCs na mesma rede privada. No PC da transportadora, execute `ipconfig` e identifique o IPv4 do adaptador ativo.
2. Quando a transportadora estiver pronta, execute-a na porta 3002, escutando em 0.0.0.0. Configure CORS conforme contrato-api.md e permita TCP 3002 no firewall somente na rede privada, se necessário.
3. No PC da lanchonete, edite frontend/config.js: `const URL_API = "http://192.168.1.50:3002";` (IP ilustrativo; use o real).
4. Teste `curl -i http://IP_DA_TRANSPORTADORA:3002/entregas` no Bash. Depois abra/recarregue a lanchonete.
5. Solicite um pedido fictício, confira o ID e situação retornados, altere a situação na transportadora, clique Atualizar lista na lanchonete. Teste duplicidade e desligamento da API.

O painel exibe HTTP e resposta real da API. A lanchonete não grava pedidos em LocalStorage, não gera IDs e não acessa o array da transportadora. A integração definitiva depende da implementação do outro sistema. Este projeto não inclui a transportadora.
