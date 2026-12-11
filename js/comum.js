const CHAVE = "tourista_dados";
function carregarDados() {
  const salvo = localStorage.getItem(CHAVE);
  if (salvo) {
    return JSON.parse(salvo);
  }
  return JSON.parse(JSON.stringify(DADOS_INICIAIS));
}

function salvarDados(db) {
  localStorage.setItem(CHAVE, JSON.stringify(db));
}

function restaurarDados() {
  if (confirm("Voltar todos os dados para o estado inicial?")) {
    localStorage.removeItem(CHAVE);
    location.reload();
  }
}

let db = carregarDados();
function dinheiro(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function dataBR(data) {
  if (!data) return "—";
  const p = data.substring(0, 10).split("-");
  return p[2] + "/" + p[1] + "/" + p[0];
}

function hora(texto) {
  if (!texto) return "—";
  return texto.length > 8 ? texto.substring(11, 16) : texto.substring(0, 5);
}

function dataHoraBR(texto) {
  if (!texto) return "—";
  return dataBR(texto) + " " + hora(texto);
}

function agora() {
  const d = new Date();
  const dois = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()) + " " +
         dois(d.getHours()) + ":" + dois(d.getMinutes()) + ":" + dois(d.getSeconds());
}

function nomeCanal(canal) {
  const nomes = { BALCAO_PROPRIO: "Balcão próprio", PARCEIRO_REVENDEDOR: "Parceiro revendedor", MENSAGEM: "Mensagem", REDE_SOCIAL: "Rede social" };
  return nomes[canal] || canal;
}

function porcentagem(valor) {
  return valor.toFixed(1).replace(".", ",") + "%";
}

const NOMES_STATUS = {
  PROGRAMADO: "Programado", ABERTO: "Aberto", LOTADO: "Lotado", ESCALADO: "Escalado", CONFIRMADO: "Confirmado",
  REALIZADO: "Realizado", CANCELADO: "Cancelado", CONFIRMADA: "Confirmada", EMBARCADA: "Embarcada",
  NAO_COMPARECEU: "Não compareceu", REMARCADA: "Remarcada", CANCELADA: "Cancelada", PENDENTE: "Pendente",
  SINALIZADA: "Sinalizada", QUITADA: "Quitada", REEMBOLSADA: "Reembolsada"
};

function etiqueta(status) {
  return '<span class="status ' + status + '">' + (NOMES_STATUS[status] || status) + "</span>";
}
function buscar(tabela, campo, valor) {
  return db[tabela].find(linha => linha[campo] == valor);
}

function filtrar(tabela, campo, valor) {
  return db[tabela].filter(linha => linha[campo] == valor);
}

function proximoId(tabela, campo) {
  let maior = 0;
  db[tabela].forEach(linha => { if (linha[campo] > maior) maior = linha[campo]; });
  return maior + 1;
}

function nomeUsuario(id) {
  const u = buscar("usuario", "id_usuario", id);
  return u ? u.nome : "—";
}

function nomeCondutor(numCnh) {
  const c = buscar("condutor", "num_cnh", numCnh);
  return c ? nomeUsuario(c.id_usuario) : "—";
}

function parametro(nome) {
  return new URLSearchParams(location.search).get(nome);
}
function assentosVendidos(idPasseio) {
  let total = 0;
  db.reserva.forEach(r => {
    if (r.id_passeio == idPasseio && r.status != "CANCELADA" && r.id_empresa_parceira == null) {
      total += r.qtd_assentos;
    }
  });
  return total;
}

function assentosLivres(idPasseio) {
  const p = buscar("passeio", "id_passeio", idPasseio);
  return p.capacidade - assentosVendidos(idPasseio);
}

function taxaOcupacao(idPasseio) {
  const p = buscar("passeio", "id_passeio", idPasseio);
  return p.capacidade > 0 ? assentosVendidos(idPasseio) / p.capacidade * 100 : 0;
}
function mudarStatusPasseio(passeio, novoStatus, localizacao) {
  passeio.status = novoStatus;
  db.historico_passeio.push({
    id_passeio: passeio.id_passeio,
    data_hora: agora(),
    status: novoStatus,
    localizacao: localizacao || "Sistema TOURISTA"
  });
}
function atualizarSituacao(pagamento, valorTotal) {
  const pago = valorTotal - pagamento.saldo;
  if (pagamento.situacao_pagamento == "REEMBOLSADA") return;
  if (pago <= 0) pagamento.situacao_pagamento = "PENDENTE";
  else if (pagamento.saldo <= 0) pagamento.situacao_pagamento = "QUITADA";
  else pagamento.situacao_pagamento = "SINALIZADA";
}
function momento(data, horaTexto) {
  return new Date(data + "T" + horaTexto);
}
function janela(passeio) {
  const margem = (passeio.tempo_deslocamento_min || 0) * 60000;
  return {
    inicio: momento(passeio.data, passeio.horario_partida).getTime() - margem,
    fim: momento(passeio.data, passeio.horario_termino_previsto).getTime() + margem
  };
}

function janelasSobrepostas(p1, p2) {
  const a = janela(p1), b = janela(p2);
  return a.inicio < b.fim && b.inicio < a.fim;
}
function mensagem(texto, tipo) {
  let caixa = document.getElementById("mensagem");
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.id = "mensagem";
    document.body.appendChild(caixa);
  }
  caixa.textContent = texto;
  caixa.className = tipo || "ok";
  clearTimeout(caixa.temporizador);
  caixa.temporizador = setTimeout(() => { caixa.className = ""; }, 4000);
}
const AREAS = [
  ["Atendimento", [["disponibilidade.html", "Disponibilidade"], ["reserva.html", "Reservas"],
                   ["pagamento.html", "Pagamentos"], ["comprovante.html", "Comprovante"]]],
  ["Operador", [["passeios.html", "Passeios"], ["escala.html", "Escala"], ["cadastros.html", "Cadastros"],
                ["notificacoes.html", "Notificações"], ["relatorios.html", "Relatórios"]]],
  ["Condutor", [["embarque.html", "Embarque"]]]
];
function contadores() {
  const venda = db.passeio.filter(p => ["ABERTO", "ESCALADO", "CONFIRMADO"].includes(p.status) && assentosLivres(p.id_passeio) > 0).length;
  const saldo = db.pagamento.filter(g => g.saldo > 0 && g.situacao_pagamento != "REEMBOLSADA").length;
  const avisar = db.passeio.filter(p => p.status == "CANCELADO" &&
                   db.reserva.some(r => r.id_passeio == p.id_passeio && r.status == "CONFIRMADA")).length;
  return { "disponibilidade.html": venda, "pagamento.html": saldo, "notificacoes.html": avisar };
}
const SENHA_DEMO = "tourista";
const OPERADOR = { email: "operador@tourista.com.br", nome: "Operador Tourista" };
const PERMISSOES = {
  OPERADOR: { inicio: "index.html", paginas: ["index.html", "disponibilidade.html", "reserva.html", "pagamento.html", "comprovante.html",
              "passeios.html", "escala.html", "cadastros.html", "notificacoes.html", "relatorios.html", "embarque.html"] },
  ATENDENTE: { inicio: "disponibilidade.html", paginas: ["disponibilidade.html", "reserva.html", "pagamento.html", "comprovante.html"] },
  PARCEIRO_REVENDEDOR: { inicio: "disponibilidade.html", paginas: ["disponibilidade.html", "reserva.html", "comprovante.html"] },
  CONDUTOR: { inicio: "embarque.html", paginas: ["embarque.html"] }
};
const NOMES_PERFIL = { OPERADOR: "Operador", ATENDENTE: "Atendente", PARCEIRO_REVENDEDOR: "Parceiro revendedor", CONDUTOR: "Condutor" };

function sessao() {
  const s = sessionStorage.getItem("tourista_sessao");
  return s ? JSON.parse(s) : null;
}
function entrar(email, senha) {
  email = email.trim().toLowerCase();
  let s = null;
  if (email == OPERADOR.email) {
    s = { perfil: "OPERADOR", id_usuario: null, nome: OPERADOR.nome };
  } else {
    const u = db.usuario.find(x => x.email.toLowerCase() == email);
    if (!u) return { erro: "E-mail ou senha incorretos." };
    if (!u.ativo) return { erro: "Este usuário está desativado. Fale com o operador." };
    s = { perfil: u.perfil, id_usuario: u.id_usuario, nome: u.nome };
    if (u.perfil == "CONDUTOR") s.num_cnh = buscar("condutor", "id_usuario", u.id_usuario).num_cnh;
  }
  if (senha != SENHA_DEMO) return { erro: "E-mail ou senha incorretos." };
  sessionStorage.setItem("tourista_sessao", JSON.stringify(s));
  return { sessao: s };
}

function sair() {
  sessionStorage.removeItem("tourista_sessao");
  location.href = "login.html";
}
function protegerPagina(pagina) {
  const s = sessao();
  if (!s) { location.replace("login.html"); return null; }
  const regra = PERMISSOES[s.perfil];
  if (!regra.paginas.includes(pagina)) { location.replace(regra.inicio); return null; }
  return s;
}
function montarMenu(paginaAtual) {
  const s = protegerPagina(paginaAtual);
  if (!s) return;
  const permitidas = PERMISSOES[s.perfil].paginas;
  const n = contadores();
  let html = '<div class="barra-topo"><a class="marca" href="' + PERMISSOES[s.perfil].inicio + '">TOURISTA</a>' +
             '<button type="button" class="menu-botao" aria-expanded="false" aria-controls="menuCorpo">Menu</button></div>' +
             '<div class="menu-corpo" id="menuCorpo">';
  AREAS.forEach(a => {
    const telas = a[1].filter(l => permitidas.includes(l[0]));
    if (telas.length == 0) return;
    html += '<div class="grupo">' + a[0] + '</div><nav aria-label="' + a[0] + '">';
    telas.forEach(l => {
      const ativo = l[0] == paginaAtual;
      html += '<a class="nav-link' + (ativo ? " active" : "") + '" href="' + l[0] + '"' + (ativo ? ' aria-current="page"' : "") + ">" +
              l[1] + (n[l[0]] ? " (" + n[l[0]] + ")" : "") + "</a>";
    });
    html += "</nav>";
  });
  html += '<div class="rodape-lateral"><div class="usuario"><b>' + s.nome + "</b><br>" + NOMES_PERFIL[s.perfil] + "</div>" +
          '<button id="theme-toggle" type="button">Modo escuro</button>' +
          (s.perfil == "OPERADOR" ? '<button type="button" onclick="restaurarDados()">Restaurar dados</button>' : "") +
          '<button type="button" onclick="sair()">Sair</button></div></div>';
  const lateral = document.querySelector(".sidebar");
  lateral.innerHTML = html;
  const botao = lateral.querySelector(".menu-botao");
  botao.addEventListener("click", () => {
    const aberto = lateral.classList.toggle("aberto");
    botao.setAttribute("aria-expanded", aberto);
    botao.textContent = aberto ? "Fechar" : "Menu";
  });
}
const FOTOS = {
  "Praia dos Carneiros": "carneiros", "Passeio de Catamarã": "catamara", "City Tour Recife Antigo": "recife",
  "Olinda Histórica": "olinda", "Maracaípe e Cavalos-marinhos": "maracaipe", "Ilha de Itamaracá": "itamaraca",
  "Buggy Muro Alto": "muroalto", "Lancha Coroa do Avião": "coroa", "São Miguel dos Milagres": "milagres",
  "Pôr do sol no Capibaribe": "capibaribe"
};

function foto(nome) {
  return "img/" + (FOTOS[nome] || "login") + ".jpg";
}

function mapaAssentos(vendidos, capacidade) {
  const pct = Math.min(100, vendidos / Math.max(capacidade, 1) * 100);
  return '<span class="assentos' + (vendidos >= capacidade ? " cheio" : "") + '"><span class="barra"><i style="width:' + pct + '%"></i></span>' +
         vendidos + "/" + capacidade + "</span>";
}

function opcoes(lista, campoValor, textoFn, selecionado) {
  return lista.map(item =>
    '<option value="' + item[campoValor] + '"' + (item[campoValor] == selecionado ? " selected" : "") + ">" + textoFn(item) + "</option>"
  ).join("");
}
function rotularTabelas() {
  document.querySelectorAll("main table").forEach(tabela => {
    const nomes = [...tabela.querySelectorAll("thead th")].map(th => th.textContent.trim());
    tabela.querySelectorAll("tbody tr").forEach(tr => {
      [...tr.children].forEach((td, i) => {
        if (!td.hasAttribute("data-label")) td.setAttribute("data-label", td.colSpan > 1 ? "" : (nomes[i] || ""));
      });
    });
  });
}
document.addEventListener("DOMContentLoaded", () => {
  const principal = document.querySelector("main");
  if (!principal) return;
  rotularTabelas();
  new MutationObserver(rotularTabelas).observe(principal, { childList: true, subtree: true });
});
