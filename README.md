# TOURista — Front-end

**Projeto Integrado · Equipe 8**

- Lucas Velozo
- Bruno Venicius
- Arthur Fernandes
- Caio Brayner
- Leonardo Rodrigues

Protótipo acadêmico com dados de demonstração, sem servidor ou conexão com MySQL.

HTML, CSS e JavaScript puro. Não precisa instalar nada.

## Como abrir
Dê dois cliques em **`login.html`** (ou em qualquer tela: sem login, o sistema manda para o login). Abre no navegador e funciona sem internet.

Os dados ficam salvos no próprio navegador (localStorage). Uma reserva feita numa tela aparece no pagamento, no comprovante e no embarque. O botão **Restaurar dados**, no menu (só para o operador), volta tudo ao estado inicial, que é o mesmo do banco (`dml_TOURISTA.sql`).

## Login e perfis
Cada perfil entra e vê só as suas telas. Abrir pelo endereço uma tela que não é do perfil leva de volta à tela inicial dele. A sessão fica no `sessionStorage` e acaba ao clicar em **Sair** ou fechar a aba.

**Senha de todas as contas de demonstração:** `tourista` (dado fictício, só para a apresentação). Na tela de login, clicar numa conta preenche o e-mail e a senha.

| Perfil | E-mail de demonstração | Entra em | Telas |
|---|---|---|---|
| Operador (dono do negócio) | `operador@tourista.com.br` | Início | todas |
| Atendente | `bruno.costa1@tourista.com.br` | Disponibilidade | Disponibilidade, Reservas, Pagamentos, Comprovante |
| Parceiro revendedor | `vinicius.costa61@tourista.com.br` | Disponibilidade | Disponibilidade, Reservas, Comprovante |
| Condutor | `felipe.albuquerque45@tourista.com.br` | Embarque | Embarque |

Os outros usuários do banco também entram, com a mesma senha. Usuário desativado não entra.

Regras por perfil nas telas:
- **Atendente:** a reserva sai no nome dele, e o canal "Parceiro revendedor" não aparece. Remarcar e cancelar ficam com o operador.
- **Parceiro:** o canal fica travado em "Parceiro revendedor" (para gerar a comissão) e ele só vê as próprias reservas.
- **Condutor:** só aparecem os passeios em que ele está escalado.

O controle fica em `js/comum.js` (`PERMISSOES`, `entrar`, `protegerPagina`, `sair`) e a tela em `login.html` + `js/login.js`.

## Organização (MVC)
| Camada | Arquivos |
|---|---|
| **Model** | `js/dados.js` (os dados do banco) · `js/comum.js` (regras de negócio: assentos livres, conflito de horário, situação de pagamento, histórico) |
| **View** | um `.html` por tela · `css/app.css` · fotos em `img/` |
| **Controller** | um `js/<tela>.js` por tela, que recebe as ações e chama o Model |

## Visual
HTML com elementos básicos (títulos, listas, tabelas, formulários) e CSS simples:
- uma fonte só (Arial), texto todo na mesma cor escura;
- uma cor de destaque (azul-petróleo) no menu, nos títulos, nos cabeçalhos das tabelas e nos botões;
- cantos retos, bordas finas, sem sombra, sem degradê e sem animação;
- status em texto colorido (verde concluído, laranja atenção, vermelho cancelado);
- uma foto real por destino (pasta `img/`) na disponibilidade, na lista de passeios, no comprovante, no embarque, no início e no login;
- modo escuro pelo link no menu (`js/theme.js`).

### Computador e celular
A mesma página se adapta pela **largura da tela** (media queries do CSS):
- **Acima de 860 px (computador):** menu lateral fixo; o embarque usa duas colunas (passeio à esquerda, passageiros à direita).
- **Até 860 px (celular e tablet):** o menu vira uma barra no topo com o botão **Menu**; o embarque vira uma coluna.
- **Até 600 px:** cada linha de tabela vira um bloco com "coluna: valor", e campos e botões ficam maiores.

Nenhuma tela rola para o lado em 375 px. Para ver a versão de celular no computador: F12 → ícone de celular (Ctrl+Shift+M).

### Créditos das fotos (Wikimedia Commons)
| Arquivo | Autor | Licença |
|---|---|---|
| `carneiros.jpg` | ckturistando | CC0 |
| `catamara.jpg` | governadoreduardocampos | CC BY-SA 2.0 |
| `recife.jpg` | A. Júnior | CC BY 2.0 |
| `olinda.jpg` | Bruno Lima / MTur Destinos | Domínio público |
| `maracaipe.jpg` | FWehby | CC BY-SA 4.0 |
| `itamaraca.jpg` | Walber Moura / MTur Destinos | Domínio público |
| `muroalto.jpg` | Eduardo Marquetti | CC BY-SA 2.0 |
| `coroa.jpg` | patano | CC BY-SA 3.0 |
| `milagres.jpg` | Sitenl | CC BY-SA 4.0 |
| `capibaribe.jpg` | Marcos Elias de Oliveira Júnior | CC0 |
| `login.jpg` | Beto Quissak | CC BY-SA 4.0 |

## Telas
| Tela | Quem usa | O que faz |
|---|---|---|
| `passeios.html` | Operador | cadastrar, confirmar, cancelar, monitorar |
| `escala.html` | Operador | alocar e escalar, verificar disponibilidade |
| `cadastros.html` | Operador | usuários, guias, veículos, empresas |
| `notificacoes.html` | Operador | notificar turistas, com as respostas |
| `relatorios.html` | Operador | indicadores, comissão e repasse |
| `disponibilidade.html` | Atendente e parceiro | vagas livres de cada passeio (atualiza sozinha a cada 5 s) |
| `reserva.html` | Atendente e parceiro | registrar, repasse, remarcar, cancelar |
| `pagamento.html` | Atendente | sinal e pagamento |
| `comprovante.html` | Atendente e parceiro (entregue ao turista) | comprovante da reserva (dá para imprimir) |
| `embarque.html` | Condutor (celular) | lista, conferir, faltas, pagamento no embarque |

## Roteiro de demonstração (uns 3 minutos)
0. **Login:** entre como **atendente** e mostre que o menu só tem as telas de venda.
1. **Disponibilidade:** mostre os assentos livres.
2. **Reservas:** registre uma reserva. Ela abre o comprovante, com o pagamento PENDENTE.
3. **Pagamentos:** registre um sinal de 30% (SINALIZADA) e depois o restante (QUITADA). Depois saia e entre como **operador**.
4. **Passeios:** cancele um passeio escalado. O sistema abre **Notificações** com as reservas afetadas; envie e marque uma resposta "ACEITA REMARCACAO" e outra "RECUSA REMARCACAO".
5. Siga os botões **Remarcar** e **Cancelar**. A reserva cancelada que tinha pagamento vira REEMBOLSADA.
6. Saia e entre como **condutor**. **Embarque** (no modo celular do navegador): marque Embarcou ou Faltou, receba um saldo e finalize o passeio.
7. Entre de novo como operador. **Relatórios:** o demonstrativo bate com a consulta 24 do SQL.
8. Clique em **Restaurar dados** para a próxima apresentação.

## Testes feitos
Todas as telas carregam sem erro. Estes fluxos foram executados e conferidos:
- reserva → pagamento PENDENTE → SINALIZADA → QUITADA;
- venda acima da capacidade bloqueada, ou repassada para a empresa parceira;
- cancelamento do passeio → notificação única para todos os turistas → remarcação e reembolso;
- escala bloqueando CNH vencida, usuário inativo, veículo pequeno e conflito de horário (inclusive pelo tempo de deslocamento);
- embarque com pagamento no embarque e finalização como REALIZADO;
- login de cada perfil: menu filtrado, tela proibida redireciona, senha errada e usuário desativado recusados, Sair volta ao login;
- todas as telas em 1440 px (computador) e 375 px (celular), sem rolagem lateral e sem erro no console.
