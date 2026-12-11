montarMenu("comprovante.html");

function mostrar(num) {
  const r = buscar("reserva", "num_reserva", num);
  if (!r) { mensagem("Reserva não encontrada.", "erro"); return; }
  const p = buscar("passeio", "id_passeio", r.id_passeio);
  const t = buscar("turista", "id_turista", r.id_turista);
  const pp = buscar("passeio_parada", "id_parada", r.id_parada);
  const g = buscar("pagamento", "num_reserva", num);
  const vendedor = r.id_parceiro
    ? nomeUsuario(r.id_parceiro) + " (" + buscar("parceiro_revendedor", "id_usuario", r.id_parceiro).estabelecimento + ")"
    : nomeUsuario(r.id_atendente);
  const empresa = r.id_empresa_parceira ? buscar("empresa_parceira", "id_empresa", r.id_empresa_parceira).nome : null;

  document.getElementById("numero").value = num;
  const caixa = document.getElementById("comprovante");
  caixa.innerHTML =
    '<img src="' + foto(p.nome) + '" alt="">' +
    '<div class="dentro"><p class="area">TOURISTA · Comprovante de reserva</p>' +
    "<h1>Reserva nº " + r.num_reserva + " " + etiqueta(r.status) + "</h1>" +
    "<p>Emitido em " + dataHoraBR(r.data_hora_solicitacao) + "</p>" +
    "<dl>" +
    "<dt>Turista</dt><dd>" + t.nome_completo + " · documento " + t.documento + "</dd>" +
    "<dt>Contato</dt><dd>" + t.telefone + " · " + t.email + "</dd>" +
    "<dt>Passeio</dt><dd>" + p.nome + " (" + p.tipo.toLowerCase() + ")</dd>" +
    "<dt>Data</dt><dd>" + dataBR(p.data) + " das " + hora(p.horario_partida) + " às " + hora(p.horario_termino_previsto) + "</dd>" +
    "<dt>Embarque</dt><dd>" + (pp ? pp.local_parada + " às " + hora(pp.horario) : p.ponto_embarque) + "</dd>" +
    "<dt>Desembarque</dt><dd>" + p.ponto_desembarque + "</dd>" +
    "<dt>Assentos</dt><dd>" + r.qtd_assentos + "</dd>" +
    "<dt>Valor total</dt><dd>" + dinheiro(r.valor_total) + "</dd>" +
    "<dt>Pagamento</dt><dd>" + etiqueta(g.situacao_pagamento) + " · sinal " + dinheiro(g.valor_sinal) + " · saldo " + dinheiro(g.saldo) + "</dd>" +
    "<dt>Canal de venda</dt><dd>" + nomeCanal(r.canal_venda) + " · " + vendedor + "</dd>" +
    (empresa ? "<dt>Executado por</dt><dd>" + empresa + " (empresa parceira)</dd>" : "") +
    (r.observacoes ? "<dt>Observações</dt><dd>" + r.observacoes + "</dd>" : "") +
    "</dl>" +
    '<h2 style="margin-top:20px;">Regra de cancelamento e reembolso</h2><p>' + p.regra_cancelamento + "</p>" +
    '<p class="origem">Código de verificação: TOU-' + String(r.num_reserva).padStart(6, "0") + "-" + p.id_passeio + "</p></div>";
  caixa.style.display = "block";
}

if (parametro("num")) mostrar(Number(parametro("num")));
