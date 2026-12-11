montarMenu("disponibilidade.html");

const VENDAVEIS = ["ABERTO", "LOTADO", "ESCALADO", "CONFIRMADO"];
const TIPOS = { TERRESTRE: "Terrestre", NAUTICO: "Náutico", MISTO: "Misto" };

function cartao(p) {
  const livres = assentosLivres(p.id_passeio);
  const acao = livres > 0
    ? '<a class="botao" href="reserva.html?passeio=' + p.id_passeio + '">Reservar</a>'
    : '<a class="botao secundario" href="reserva.html?passeio=' + p.id_passeio + '&repasse=1">Repassar</a>';
  return '<div class="partida"><img src="' + foto(p.nome) + '" alt="' + p.nome + '" loading="lazy"><div class="corpo">' +
    '<h3 class="nome">' + p.nome + "</h3>" +
    "<p><b>Data:</b> " + dataBR(p.data) + ", das " + hora(p.horario_partida) + " às " + hora(p.horario_termino_previsto) + "</p>" +
    "<p><b>Tipo:</b> " + TIPOS[p.tipo] + "</p>" +
    "<p><b>Saída:</b> " + p.ponto_embarque + "</p>" +
    "<p><b>Ocupação:</b> " + mapaAssentos(assentosVendidos(p.id_passeio), p.capacidade) + "</p>" +
    '<p class="vagas-livres' + (livres > 0 ? "" : " zero") + '">' +
    (livres > 0 ? livres + (livres == 1 ? " vaga livre" : " vagas livres") : "Lotado: repasse à parceira") + "</p>" +
    '<p class="preco">' + dinheiro(p.preco) + " por pessoa</p>" +
    "<p>" + acao + "</p></div></div>";
}

function listar() {
  db = carregarDados();
  const busca = document.getElementById("busca").value.toLowerCase();
  const aPartir = document.getElementById("aPartir").value;
  const vagas = document.getElementById("filtroVagas").value;

  const lista = db.passeio
    .filter(p => VENDAVEIS.includes(p.status))
    .filter(p => p.nome.toLowerCase().includes(busca) && (!aPartir || p.data >= aPartir))
    .filter(p => vagas == "" || (vagas == "vagas" ? assentosLivres(p.id_passeio) > 0 : assentosLivres(p.id_passeio) <= 0))
    .sort((a, b) => (a.data + a.horario_partida).localeCompare(b.data + b.horario_partida));

  document.getElementById("lista").innerHTML = lista.map(cartao).join("") || '<p class="vazio">Nenhum passeio com esses filtros.</p>';
  document.getElementById("contagem").textContent = lista.length + (lista.length == 1 ? " passeio à venda" : " passeios à venda");
  document.getElementById("atualizado").textContent = "atualizado às " + new Date().toLocaleTimeString("pt-BR");
}

document.getElementById("busca").addEventListener("input", listar);
document.getElementById("aPartir").addEventListener("change", listar);
document.getElementById("filtroVagas").addEventListener("change", listar);
window.addEventListener("storage", listar);
setInterval(listar, 5000);
listar();
