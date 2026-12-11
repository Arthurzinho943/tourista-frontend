montarMenu("pagamento.html");

let reservaAtual = null;
let pagamentoAtual = null;

function abrir(num) {
  reservaAtual = buscar("reserva", "num_reserva", num);
  if (!reservaAtual) { mensagem("Reserva não encontrada.", "erro"); return; }
  pagamentoAtual = buscar("pagamento", "num_reserva", num);
  document.getElementById("numero").value = num;
  mostrar();
}

function mostrar() {
  const r = reservaAtual, g = pagamentoAtual;
  const p = buscar("passeio", "id_passeio", r.id_passeio);
  const t = buscar("turista", "id_turista", r.id_turista);
  const pago = r.valor_total - g.saldo;
  document.getElementById("resumo").innerHTML =
    "<h2>Reserva nº " + r.num_reserva + " · " + t.nome_completo + " " + etiqueta(r.status) + "</h2>" +
    "<p>" + p.nome + " · " + dataBR(p.data) + " · " + r.qtd_assentos + " assento(s)</p>" +
    '<div class="grade">' +
    '<div class="indicador"><div class="origem">Valor total</div><div class="numero-grande">' + dinheiro(r.valor_total) + "</div></div>" +
    '<div class="indicador"><div class="origem">Sinal (' + g.tipo_sinal.toLowerCase() + ')</div><div class="numero-grande">' + dinheiro(g.valor_sinal) + "</div></div>" +
    '<div class="indicador"><div class="origem">Já pago</div><div class="numero-grande">' + dinheiro(pago) + "</div></div>" +
    '<div class="indicador"><div class="origem">Saldo a liquidar</div><div class="numero-grande">' + dinheiro(g.saldo) + "</div></div></div>" +
    "<p>Situação: " + etiqueta(g.situacao_pagamento) + (g.data_hora_registro ? " · último registro em " + dataHoraBR(g.data_hora_registro) : "") +
    (g.id_condutor_registro ? " · recebido no embarque por " + nomeCondutor(g.id_condutor_registro) : "") + "</p>";
  document.getElementById("detalhe").style.display = "block";
  const bloqueado = g.situacao_pagamento == "REEMBOLSADA" || g.situacao_pagamento == "QUITADA" || r.status == "CANCELADA";
  document.querySelectorAll("#detalhe button").forEach(b => b.disabled = bloqueado);
  listarPendentes();
}

function registrarSinal() {
  const tipo = document.getElementById("tipoSinal").value;
  const informado = Number(document.getElementById("valorSinal").value);
  const sinal = tipo == "PERCENTUAL" ? reservaAtual.valor_total * informado / 100 : informado;
  const jaPago = reservaAtual.valor_total - pagamentoAtual.saldo;
  if (!(sinal > 0) || (tipo == "PERCENTUAL" && informado > 100)) { mensagem("Informe um sinal válido.", "erro"); return; }
  if (jaPago > 0) { mensagem("Esta reserva já tem pagamento registrado; use Registrar pagamento.", "erro"); return; }
  if (sinal > reservaAtual.valor_total) { mensagem("O sinal não pode passar do valor total.", "erro"); return; }
  pagamentoAtual.tipo_sinal = tipo;
  pagamentoAtual.valor_sinal = Math.round(sinal * 100) / 100;
  pagamentoAtual.saldo = Math.round((reservaAtual.valor_total - sinal) * 100) / 100;
  pagamentoAtual.data_hora_registro = agora();
  atualizarSituacao(pagamentoAtual, reservaAtual.valor_total);
  salvarDados(db);
  mensagem("Sinal de " + dinheiro(sinal) + " registrado.");
  mostrar();
}

function registrarPagamento() {
  const valor = Number(document.getElementById("valorPago").value);
  if (!(valor > 0)) { mensagem("Informe o valor pago.", "erro"); return; }
  if (valor > pagamentoAtual.saldo + 0.001) { mensagem("O valor passa do saldo de " + dinheiro(pagamentoAtual.saldo) + ".", "erro"); return; }
  pagamentoAtual.saldo = Math.round((pagamentoAtual.saldo - valor) * 100) / 100;
  pagamentoAtual.data_hora_registro = agora();
  atualizarSituacao(pagamentoAtual, reservaAtual.valor_total);
  salvarDados(db);
  document.getElementById("valorPago").value = "";
  mensagem("Pagamento de " + dinheiro(valor) + " registrado.");
  mostrar();
}

function listarPendentes() {
  const lista = db.pagamento.filter(g => {
    const r = buscar("reserva", "num_reserva", g.num_reserva);
    return g.saldo > 0 && r.status != "CANCELADA" && g.situacao_pagamento != "REEMBOLSADA";
  });
  document.getElementById("pendentes").innerHTML = lista.map(g => {
    const r = buscar("reserva", "num_reserva", g.num_reserva);
    const p = buscar("passeio", "id_passeio", r.id_passeio);
    const t = buscar("turista", "id_turista", r.id_turista);
    return "<tr><td>" + r.num_reserva + "</td><td>" + t.nome_completo + "</td><td>" + p.nome + " · " + dataBR(p.data) +
           '</td><td class="numero">' + dinheiro(r.valor_total) + '</td><td class="numero">' + dinheiro(r.valor_total - g.saldo) +
           '</td><td class="numero">' + dinheiro(g.saldo) + "</td><td>" + etiqueta(g.situacao_pagamento) +
           '</td><td><button class="pequeno secundario" onclick="abrir(' + r.num_reserva + ')">Abrir</button></td></tr>';
  }).join("") || '<tr><td colspan="8">Nenhum saldo a receber.</td></tr>';
}

if (parametro("num")) abrir(Number(parametro("num")));
listarPendentes();
