montarMenu("passeios.html");

let novasParadas = [];

function listar() {
  const status = document.getElementById("filtroStatus").value;
  const tipo = document.getElementById("filtroTipo").value;
  const ordem = document.getElementById("ordem").value;

  let lista = db.passeio.filter(p => (status == "" || p.status == status) && (tipo == "" || p.tipo == tipo));
  if (ordem == "data") {
    lista.sort((a, b) => (a.data + a.horario_partida).localeCompare(b.data + b.horario_partida));
  } else {
    lista.sort((a, b) => taxaOcupacao(a.id_passeio) - taxaOcupacao(b.id_passeio));
  }

  let html = "";
  lista.forEach(p => {
    const vendidos = assentosVendidos(p.id_passeio);
    const taxa = taxaOcupacao(p.id_passeio);
    let acoes = '<button class="pequeno secundario" onclick="detalhar(' + p.id_passeio + ')">Ver</button> ';
    if (p.status == "PROGRAMADO") acoes += '<button class="pequeno" onclick="abrirVendas(' + p.id_passeio + ')">Abrir vendas</button> ';
    if (p.status == "ESCALADO") acoes += '<button class="pequeno" onclick="confirmar(' + p.id_passeio + ')">Confirmar</button> ';
    if (p.status != "REALIZADO" && p.status != "CANCELADO") acoes += '<button class="pequeno perigo" onclick="cancelar(' + p.id_passeio + ')">Cancelar</button>';
    html += "<tr><td>" + p.id_passeio + "</td><td><span class=\"com-foto\"><img src=\"" + foto(p.nome) + "\" alt=\"\">" + p.nome + "</span></td><td>" + dataBR(p.data) + "</td><td>" + hora(p.horario_partida) +
            "</td><td>" + etiqueta(p.status) + "</td><td>" + mapaAssentos(vendidos, p.capacidade) + '</td><td class="numero">' + dinheiro(p.preco) + "</td><td>" + acoes + "</td></tr>";
  });
  document.getElementById("lista").innerHTML = html || '<tr><td colspan="8">Nenhum passeio encontrado.</td></tr>';
}

function detalhar(id) {
  const p = buscar("passeio", "id_passeio", id);
  const guia = p.id_guia ? buscar("guia_turistico", "id_guia", p.id_guia).nome : "Sem guia";
  const paradas = filtrar("passeio_parada", "id_passeio", id).sort((a, b) => a.ordem - b.ordem);
  const historico = filtrar("historico_passeio", "id_passeio", id);

  let html = '<h2 id="detalheTitulo">' + p.nome + "</h2>";
  html += '<p class="dialog-description">' + dataBR(p.data) + " · " + hora(p.horario_partida) + " às " + hora(p.horario_termino_previsto) + " " + etiqueta(p.status) + "</p>";
  html += '<dl class="detail-list">' +
          "<div><dt>Embarque</dt><dd>" + p.ponto_embarque + "</dd></div>" +
          "<div><dt>Desembarque</dt><dd>" + p.ponto_desembarque + "</dd></div>" +
          "<div><dt>Ocupação</dt><dd>" + assentosVendidos(id) + " de " + p.capacidade + " lugares</dd></div>" +
          "<div><dt>Preço</dt><dd>" + dinheiro(p.preco) + " por assento</dd></div>" +
          "<div><dt>Guia</dt><dd>" + guia + "</dd></div>" +
          "<div><dt>Deslocamento</dt><dd>" + p.tempo_deslocamento_min + " min</dd></div></dl>";
  html += '<p class="eyebrow">Roteiro</p><ol>';
  paradas.forEach(pp => { html += "<li>" + hora(pp.horario) + " · " + pp.local_parada + "</li>"; });
  html += '</ol><p class="eyebrow">Histórico de status</p><ul>';
  historico.forEach(h => { html += "<li>" + dataHoraBR(h.data_hora) + " · " + etiqueta(h.status) + (h.localizacao ? " · " + h.localizacao : "") + "</li>"; });
  html += '</ul><p class="dialog-note"><b>Regra de cancelamento:</b> ' + p.regra_cancelamento + "</p>";

  document.getElementById("detalheConteudo").innerHTML = html;
  document.getElementById("detalhe").showModal();
}

function abrirVendas(id) {
  const p = buscar("passeio", "id_passeio", id);
  mudarStatusPasseio(p, "ABERTO");
  salvarDados(db);
  mensagem("Passeio aberto para vendas.");
  listar();
}

function confirmar(id) {
  const p = buscar("passeio", "id_passeio", id);
  if (!confirm("Confirmar o passeio " + p.nome + " de " + dataBR(p.data) + "? (clima, maré e ocupação avaliados)")) return;
  mudarStatusPasseio(p, "CONFIRMADO");
  salvarDados(db);
  mensagem("Passeio confirmado.");
  listar();
}

function cancelar(id) {
  const p = buscar("passeio", "id_passeio", id);
  if (!confirm("Cancelar o passeio " + p.nome + " de " + dataBR(p.data) + "? Os turistas afetados serão notificados.")) return;
  mudarStatusPasseio(p, "CANCELADO");

  db.alocacao_veiculo.forEach(a => { if (a.id_passeio == id && !a.data_hora_liberacao) a.data_hora_liberacao = agora(); });
  db.escala_condutor.forEach(e => { if (e.id_passeio == id && !e.data_hora_liberacao) e.data_hora_liberacao = agora(); });
  salvarDados(db);
  location.href = "notificacoes.html?passeio=" + id;
}

function mostrarParadas() {
  let html = "";
  novasParadas.forEach((pp, i) => {
    html += "<tr><td>" + (i + 1) + "</td><td>" + pp.local + "</td><td>" + pp.horario +
            '</td><td><button class="pequeno secundario" onclick="removerParada(' + i + ')">Remover</button></td></tr>';
  });
  document.getElementById("paradas").innerHTML = html || '<tr><td colspan="4">Nenhuma parada ainda.</td></tr>';
}

function adicionarParada() {
  const local = document.getElementById("paradaLocal").value.trim();
  const horario = document.getElementById("paradaHorario").value;
  if (!local || !horario) { mensagem("Informe o local e o horário da parada.", "erro"); return; }
  novasParadas.push({ local: local, horario: horario });
  document.getElementById("paradaLocal").value = "";
  document.getElementById("paradaHorario").value = "";
  mostrarParadas();
}

function removerParada(i) {
  novasParadas.splice(i, 1);
  mostrarParadas();
}

function salvarPasseio() {
  const campo = id => document.getElementById(id).value.trim();
  const dados = {
    nome: campo("nome"), tipo: campo("tipo"), data: campo("data"), partida: campo("partida"), termino: campo("termino"),
    capacidade: Number(campo("capacidade")), preco: Number(campo("preco")), embarque: campo("embarque"),
    desembarque: campo("desembarque"), regra: campo("regra"), deslocamento: Number(campo("deslocamento")), guia: campo("guia")
  };

  if (!dados.nome || !dados.data || !dados.partida || !dados.termino || !dados.embarque || !dados.desembarque || !dados.regra) {
    mensagem("Preencha todos os campos obrigatórios.", "erro"); return;
  }
  if (dados.termino <= dados.partida) { mensagem("O término previsto deve ser depois da partida.", "erro"); return; }
  if (!(dados.capacidade > 0)) { mensagem("A capacidade deve ser maior que 0.", "erro"); return; }
  if (dados.preco < 0) { mensagem("O preço não pode ser negativo.", "erro"); return; }
  if (novasParadas.length == 0) { mensagem("Informe ao menos uma parada do roteiro.", "erro"); return; }

  const id = proximoId("passeio", "id_passeio");
  const passeio = {
    id_passeio: id, nome: dados.nome, tipo: dados.tipo, data: dados.data,
    horario_partida: dados.partida + ":00", horario_termino_previsto: dados.termino + ":00",
    capacidade: dados.capacidade, preco: dados.preco, ponto_embarque: dados.embarque, ponto_desembarque: dados.desembarque,
    status: "PROGRAMADO", regra_cancelamento: dados.regra, tempo_deslocamento_min: dados.deslocamento,
    id_guia: dados.guia ? Number(dados.guia) : null
  };
  db.passeio.push(passeio);
  novasParadas.forEach((pp, i) => {
    db.passeio_parada.push({ id_parada: proximoId("passeio_parada", "id_parada"), id_passeio: id, ordem: i + 1,
                             local_parada: pp.local, horario: pp.horario + ":00" });
  });
  db.historico_passeio.push({ id_passeio: id, data_hora: agora(), status: "PROGRAMADO", localizacao: "Sistema TOURISTA" });
  salvarDados(db);

  novasParadas = [];
  mostrarParadas();
  ["nome", "data", "partida", "termino", "capacidade", "preco", "embarque", "desembarque"].forEach(c => document.getElementById(c).value = "");
  mensagem("Passeio " + id + " cadastrado como PROGRAMADO. Use \"Abrir vendas\" para liberar.");
  listar();
}

document.getElementById("guia").innerHTML = '<option value="">Sem guia</option>' +
  opcoes(db.guia_turistico, "id_guia", g => g.nome + " (" + g.idioma + ")");
["filtroStatus", "filtroTipo", "ordem"].forEach(id => document.getElementById(id).addEventListener("change", listar));
mostrarParadas();
listar();
