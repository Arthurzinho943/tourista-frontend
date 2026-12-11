montarMenu("notificacoes.html");

function passeioAtual() {
  return buscar("passeio", "id_passeio", document.getElementById("passeio").value);
}

function reservasAfetadas(idPasseio) {
  return db.reserva.filter(r => r.id_passeio == idPasseio && r.status == "CONFIRMADA");
}

function mostrar() {
  const p = passeioAtual();
  if (!p) {
    document.getElementById("afetadas").innerHTML = '<tr><td colspan="5">Nenhum passeio cancelado.</td></tr>';
    document.getElementById("botaoEnviar").disabled = true;
    return;
  }
  const afetadas = reservasAfetadas(p.id_passeio);
  document.getElementById("afetadas").innerHTML = afetadas.map(r => {
    const t = buscar("turista", "id_turista", r.id_turista);
    return "<tr><td>" + r.num_reserva + "</td><td>" + t.nome_completo + "</td><td>" + t.telefone + '</td><td class="numero">' +
           r.qtd_assentos + "</td><td>" + etiqueta(r.status) + "</td></tr>";
  }).join("") || '<tr><td colspan="5">Nenhuma reserva pendente neste passeio.</td></tr>';
  document.getElementById("botaoEnviar").disabled = afetadas.length == 0;
  document.getElementById("texto").value = "Olá! O passeio " + p.nome + " de " + dataBR(p.data) +
    " foi cancelado por condições de clima ou maré. Deseja remarcar para outra data ou prefere o cancelamento com reembolso?";

  const enviadas = filtrar("notificacao", "id_passeio", p.id_passeio).filter(n => n.tipo != "CONFIRMACAO");
  let html = "";
  enviadas.forEach(n => {
    html += "<p><b>" + n.tipo + "</b> · " + n.meio + " · enviada em " + dataHoraBR(n.data_hora_envio) + "</p><p class=\"origem\">" + n.mensagem + "</p>";
    html += '<div class="tabela-rolagem"><table><thead><tr><th>Turista</th><th>Resposta</th><th>Respondido em</th><th>Próximo passo</th></tr></thead><tbody>';
    filtrar("notificacao_turista", "id_notificacao", n.id_notificacao).forEach(nt => {
      const t = buscar("turista", "id_turista", nt.id_turista);
      const r = db.reserva.find(x => x.id_turista == nt.id_turista && x.id_passeio == p.id_passeio && x.status == "CONFIRMADA");
      let passo = "—";
      if (r && nt.resposta == "ACEITA_REMARCACAO") passo = '<a class="botao pequeno" href="reserva.html?remarcar=' + r.num_reserva + '">Remarcar reserva ' + r.num_reserva + "</a>";
      if (r && nt.resposta == "RECUSA_REMARCACAO") passo = '<a class="botao pequeno perigo" href="reserva.html?soCancelados=1">Cancelar reserva ' + r.num_reserva + "</a>";
      if (!r && nt.resposta) passo = "Resolvido";
      html += "<tr><td>" + t.nome_completo + "</td><td>" +
              '<select onchange="responder(' + n.id_notificacao + "," + nt.id_turista + ',this.value)">' +
              '<option value="">Aguardando</option>' +
              ["ACEITA_REMARCACAO", "RECUSA_REMARCACAO", "CIENTE"].map(o => '<option value="' + o + '"' + (nt.resposta == o ? " selected" : "") + ">" + o.replace("_", " ") + "</option>").join("") +
              "</select></td><td>" + dataHoraBR(nt.data_hora_resposta) + "</td><td>" + passo + "</td></tr>";
    });
    html += "</tbody></table></div>";
  });
  document.getElementById("enviadas").innerHTML = html || '<p class="origem">Nenhuma notificação enviada para este passeio ainda.</p>';
}

function enviar() {
  const p = passeioAtual();
  const texto = document.getElementById("texto").value.trim();
  if (!texto) { mensagem("Escreva a mensagem.", "erro"); return; }
  const id = proximoId("notificacao", "id_notificacao");
  db.notificacao.push({ id_notificacao: id, id_passeio: p.id_passeio, data_hora_envio: agora(),
                        meio: document.getElementById("meio").value, tipo: "CANCELAMENTO", mensagem: texto });
  const turistas = [];
  reservasAfetadas(p.id_passeio).forEach(r => { if (!turistas.includes(r.id_turista)) turistas.push(r.id_turista); });
  turistas.forEach(idT => db.notificacao_turista.push({ id_notificacao: id, id_turista: idT, resposta: null, data_hora_resposta: null }));
  salvarDados(db);
  mensagem("Notificação enviada para " + turistas.length + " turista(s) em uma única operação.");
  mostrar();
}

function responder(idNotificacao, idTurista, resposta) {
  const nt = db.notificacao_turista.find(x => x.id_notificacao == idNotificacao && x.id_turista == idTurista);
  nt.resposta = resposta || null;
  nt.data_hora_resposta = resposta ? agora() : null;
  salvarDados(db);
  mostrar();
}

const cancelados = db.passeio.filter(p => p.status == "CANCELADO");
document.getElementById("passeio").innerHTML = opcoes(cancelados, "id_passeio",
  p => p.id_passeio + " · " + p.nome + " · " + dataBR(p.data), parametro("passeio"));
document.getElementById("passeio").addEventListener("change", mostrar);
mostrar();
