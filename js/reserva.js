montarMenu("reserva.html");

const VENDAVEIS = ["ABERTO", "LOTADO", "ESCALADO", "CONFIRMADO"];
const val = id => document.getElementById(id).value.trim();
let reservaRemarcando = null;

function passeiosVendaveis() {
  return db.passeio.filter(p => VENDAVEIS.includes(p.status)).sort((a, b) => a.data.localeCompare(b.data));
}

function textoPasseio(p) {
  return p.id_passeio + " · " + p.nome + " · " + dataBR(p.data) + " " + hora(p.horario_partida) + " · " + assentosLivres(p.id_passeio) + " livres";
}

function opcoesParadas(idPasseio) {
  const paradas = filtrar("passeio_parada", "id_passeio", idPasseio).sort((a, b) => a.ordem - b.ordem);
  return opcoes(paradas, "id_parada", pp => pp.ordem + ". " + pp.local_parada + " · " + hora(pp.horario));
}

function aoTrocarPasseio() {
  document.getElementById("parada").innerHTML = opcoesParadas(val("passeio"));
  atualizarResumo();
}

function aoTrocarCanal() {
  const parceiro = val("canal") == "PARCEIRO_REVENDEDOR";
  document.getElementById("rotuloVendedor").firstChild.textContent = parceiro ? "Parceiro revendedor " : "Atendente ";
  const lista = parceiro ? db.parceiro_revendedor : db.atendente;
  const ativos = lista.filter(x => buscar("usuario", "id_usuario", x.id_usuario).ativo);
  document.getElementById("vendedor").innerHTML = opcoes(ativos, "id_usuario",
    x => nomeUsuario(x.id_usuario) + (parceiro ? " · " + x.estabelecimento : ""));

  const s = sessao();
  if (s && s.perfil != "OPERADOR") {
    document.getElementById("vendedor").value = s.id_usuario;
    document.getElementById("vendedor").disabled = true;
  }
}

function aplicarPerfil() {
  const s = sessao();
  const canal = document.getElementById("canal");
  if (s.perfil == "ATENDENTE") {
    canal.querySelector('option[value="PARCEIRO_REVENDEDOR"]').remove();
  }
  if (s.perfil == "PARCEIRO_REVENDEDOR") {
    canal.value = "PARCEIRO_REVENDEDOR";
    canal.disabled = true;
  }
}

function atualizarResumo() {
  const p = buscar("passeio", "id_passeio", val("passeio"));
  if (!p) return;
  const qtd = Number(val("qtd")) || 0;
  const livres = assentosLivres(p.id_passeio);
  document.getElementById("resumo").innerHTML = "Livres: <b>" + livres + "</b> · Valor total: <b>" + dinheiro(qtd * p.preco) +
    "</b> (" + qtd + " × " + dinheiro(p.preco) + ") · Regra: " + p.regra_cancelamento;

  document.getElementById("caixaRepasse").style.display = qtd > livres ? "block" : "none";
  if (qtd <= livres) document.getElementById("repassar").checked = false;
}

function buscarTurista() {
  const t = buscar("turista", "documento", val("documento"));
  if (t) {
    document.getElementById("nomeTurista").value = t.nome_completo;
    document.getElementById("telefone").value = t.telefone;
    document.getElementById("email").value = t.email;
    mensagem("Turista já cadastrado: dados preenchidos.");
  }
}

function salvarReserva() {
  const p = buscar("passeio", "id_passeio", val("passeio"));
  const qtd = Number(val("qtd"));
  const livres = assentosLivres(p.id_passeio);
  const repasse = document.getElementById("repassar").checked;

  if (!(qtd > 0)) { mensagem("Informe a quantidade de assentos.", "erro"); return; }
  if (!val("documento") || !val("nomeTurista") || !val("telefone") || !val("email")) {
    mensagem("Nome completo, documento, telefone e e-mail do turista são obrigatórios.", "erro"); return;
  }
  if (!val("vendedor")) { mensagem("Escolha quem está registrando a reserva.", "erro"); return; }
  if (qtd > livres && !repasse) {
    mensagem("Só há " + livres + " assento(s) livre(s). Marque o repasse para a empresa parceira ou reduza a quantidade.", "erro"); return;
  }
  if (repasse && (!val("empresa") || val("custo") === "" || Number(val("custo")) < 0)) {
    mensagem("No repasse, informe a empresa parceira e o custo.", "erro"); return;
  }

  let turista = buscar("turista", "documento", val("documento"));
  if (!turista) {
    turista = { id_turista: proximoId("turista", "id_turista"), nome_completo: val("nomeTurista"), documento: val("documento"),
                telefone: val("telefone"), email: val("email") };
    db.turista.push(turista);
  }

  const parceiro = val("canal") == "PARCEIRO_REVENDEDOR";
  const num = proximoId("reserva", "num_reserva");
  const valor = qtd * p.preco;
  const reserva = {
    num_reserva: num, data_hora_solicitacao: agora(), canal_venda: val("canal"), qtd_assentos: qtd, valor_total: valor,
    status: "CONFIRMADA", observacoes: val("observacoes") || null, id_turista: turista.id_turista, id_passeio: p.id_passeio,
    id_parada: Number(val("parada")), id_atendente: parceiro ? null : Number(val("vendedor")),
    id_parceiro: parceiro ? Number(val("vendedor")) : null,
    id_empresa_parceira: repasse ? Number(val("empresa")) : null, custo_repasse: repasse ? Number(val("custo")) : null
  };
  db.reserva.push(reserva);

  db.pagamento.push({ id_pagamento: proximoId("pagamento", "id_pagamento"), num_reserva: num, tipo_sinal: "FIXO", valor_sinal: 0,
                      saldo: valor, situacao_pagamento: "PENDENTE", data_hora_registro: null, id_condutor_registro: null });

  const idNot = proximoId("notificacao", "id_notificacao");
  db.notificacao.push({ id_notificacao: idNot, id_passeio: p.id_passeio, data_hora_envio: agora(), meio: "WHATSAPP", tipo: "CONFIRMACAO",
                        mensagem: "Reserva nº " + num + " confirmada. Guarde este comprovante." });
  db.notificacao_turista.push({ id_notificacao: idNot, id_turista: turista.id_turista, resposta: null, data_hora_resposta: null });

  if (!repasse && assentosLivres(p.id_passeio) == 0 && p.status == "ABERTO") mudarStatusPasseio(p, "LOTADO");

  salvarDados(db);
  location.href = "comprovante.html?num=" + num;
}

function situacaoPagamento(num) {
  const g = buscar("pagamento", "num_reserva", num);
  return g ? etiqueta(g.situacao_pagamento) : "—";
}

function listar() {
  const busca = val("busca").toLowerCase();
  const status = val("filtroStatus");
  const soCancelados = document.getElementById("soCancelados").checked;

  const lista = db.reserva.filter(r => {
    const p = buscar("passeio", "id_passeio", r.id_passeio);
    const t = buscar("turista", "id_turista", r.id_turista);
    const texto = (r.num_reserva + " " + t.nome_completo + " " + p.nome).toLowerCase();
    const s = sessao();
    if (s.perfil == "PARCEIRO_REVENDEDOR" && r.id_parceiro != s.id_usuario) return false;
    return texto.includes(busca) && (status == "" || r.status == status) && (!soCancelados || p.status == "CANCELADO");
  }).sort((a, b) => b.num_reserva - a.num_reserva);

  document.getElementById("lista").innerHTML = lista.map(r => {
    const p = buscar("passeio", "id_passeio", r.id_passeio);
    const t = buscar("turista", "id_turista", r.id_turista);
    let acoes = '<a class="botao pequeno secundario" href="comprovante.html?num=' + r.num_reserva + '">Comprovante</a> ';
    if (PERMISSOES[sessao().perfil].paginas.includes("pagamento.html")) {
      acoes += '<a class="botao pequeno secundario" href="pagamento.html?num=' + r.num_reserva + '">Pagamento</a> ';
    }
    if (sessao().perfil == "OPERADOR" && p.status == "CANCELADO" && r.status == "CONFIRMADA") {
      acoes += '<button class="pequeno" onclick="abrirRemarcacao(' + r.num_reserva + ')">Remarcar</button> ' +
               '<button class="pequeno perigo" onclick="cancelarReserva(' + r.num_reserva + ')">Cancelar</button>';
    }
    return "<tr><td>" + r.num_reserva + "</td><td>" + t.nome_completo + "</td><td>" + p.nome + " · " + dataBR(p.data) +
           (p.status == "CANCELADO" ? " " + etiqueta(p.status) : "") + "</td><td>" + nomeCanal(r.canal_venda) +
           (r.id_empresa_parceira ? " (repassada)" : "") + '</td><td class="numero">' + r.qtd_assentos + '</td><td class="numero">' +
           dinheiro(r.valor_total) + "</td><td>" + etiqueta(r.status) + "</td><td>" + situacaoPagamento(r.num_reserva) + "</td><td>" + acoes + "</td></tr>";
  }).join("") || '<tr><td colspan="9">Nenhuma reserva encontrada.</td></tr>';
}

function abrirRemarcacao(num) {
  reservaRemarcando = buscar("reserva", "num_reserva", num);
  const destinos = db.passeio.filter(p => ["ABERTO", "ESCALADO", "CONFIRMADO"].includes(p.status) &&
                                         assentosLivres(p.id_passeio) >= reservaRemarcando.qtd_assentos);
  document.getElementById("remarcarNum").textContent = "nº " + num;
  document.getElementById("novoPasseio").innerHTML = opcoes(destinos, "id_passeio", textoPasseio);
  document.getElementById("novaParada").innerHTML = destinos.length ? opcoesParadas(destinos[0].id_passeio) : "";
  document.getElementById("caixaRemarcar").style.display = "block";
  document.getElementById("caixaRemarcar").scrollIntoView();
}

function confirmarRemarcacao() {
  if (!val("novoPasseio")) { mensagem("Nenhum passeio com assentos suficientes.", "erro"); return; }
  reservaRemarcando.id_passeio = Number(val("novoPasseio"));
  reservaRemarcando.id_parada = Number(val("novaParada"));
  reservaRemarcando.status = "REMARCADA";
  salvarDados(db);
  document.getElementById("caixaRemarcar").style.display = "none";
  mensagem("Reserva " + reservaRemarcando.num_reserva + " remarcada.");
  listar();
}

function cancelarReserva(num) {
  const r = buscar("reserva", "num_reserva", num);
  const p = buscar("passeio", "id_passeio", r.id_passeio);
  const g = buscar("pagamento", "num_reserva", num);
  const pago = r.valor_total - g.saldo;
  if (!confirm("Cancelar a reserva " + num + "?\nRegra: " + p.regra_cancelamento + (pago > 0 ? "\nValor pago a reembolsar: " + dinheiro(pago) : ""))) return;
  r.status = "CANCELADA";
  if (pago > 0) g.situacao_pagamento = "REEMBOLSADA";
  salvarDados(db);
  mensagem("Reserva " + num + " cancelada" + (pago > 0 ? " e marcada como REEMBOLSADA." : "."));
  listar();
}

document.getElementById("passeio").innerHTML = opcoes(passeiosVendaveis(), "id_passeio", textoPasseio, parametro("passeio"));
document.getElementById("empresa").innerHTML = opcoes(db.empresa_parceira, "id_empresa", e => e.nome);
document.getElementById("passeio").addEventListener("change", aoTrocarPasseio);
document.getElementById("canal").addEventListener("change", aoTrocarCanal);
document.getElementById("qtd").addEventListener("input", atualizarResumo);
document.getElementById("documento").addEventListener("change", buscarTurista);
document.getElementById("novoPasseio").addEventListener("change", () => {
  document.getElementById("novaParada").innerHTML = opcoesParadas(val("novoPasseio"));
});
["busca", "filtroStatus", "soCancelados"].forEach(id => document.getElementById(id).addEventListener("input", listar));
document.getElementById("soCancelados").addEventListener("change", listar);
aoTrocarPasseio();
aplicarPerfil();
aoTrocarCanal();
if (parametro("repasse")) document.getElementById("repassar").checked = true;
if (parametro("remarcar")) abrirRemarcacao(Number(parametro("remarcar")));
if (parametro("soCancelados")) document.getElementById("soCancelados").checked = true;
listar();
