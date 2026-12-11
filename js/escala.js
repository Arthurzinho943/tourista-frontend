montarMenu("escala.html");

const STATUS_ESCALAVEIS = ["ABERTO", "LOTADO", "ESCALADO", "CONFIRMADO"];

function passeioAtual() {
  return buscar("passeio", "id_passeio", document.getElementById("passeio").value);
}

function alocacaoVigente(idPasseio) {
  return db.alocacao_veiculo.find(a => a.id_passeio == idPasseio && !a.data_hora_liberacao);
}

function escalaVigente(idPasseio) {
  return db.escala_condutor.find(e => e.id_passeio == idPasseio && !e.data_hora_liberacao);
}

function motivoVeiculo(veiculo, passeio) {
  if (veiculo.qtd_assentos < assentosVendidos(passeio.id_passeio)) return "menos assentos que os já vendidos";
  const conflito = db.alocacao_veiculo.find(a => {
    if (a.placa != veiculo.placa || a.id_passeio == passeio.id_passeio || a.data_hora_liberacao) return false;
    return janelasSobrepostas(passeio, buscar("passeio", "id_passeio", a.id_passeio));
  });
  return conflito ? "ocupado no passeio " + conflito.id_passeio : "";
}

function motivoCondutor(condutor, passeio) {
  if (condutor.validade_cnh < passeio.data) return "CNH vencida";
  if (!buscar("usuario", "id_usuario", condutor.id_usuario).ativo) return "usuário inativo";
  const conflito = db.escala_condutor.find(e => {
    if (e.num_cnh != condutor.num_cnh || e.id_passeio == passeio.id_passeio || e.data_hora_liberacao) return false;
    return janelasSobrepostas(passeio, buscar("passeio", "id_passeio", e.id_passeio));
  });
  return conflito ? "escalado no passeio " + conflito.id_passeio : "";
}

function mostrar() {
  const p = passeioAtual();
  const aloc = alocacaoVigente(p.id_passeio);
  const esc = escalaVigente(p.id_passeio);
  document.getElementById("situacao").innerHTML =
    "<p>" + etiqueta(p.status) + " · " + dataBR(p.data) + " das " + hora(p.horario_partida) + " às " + hora(p.horario_termino_previsto) +
    " · deslocamento " + p.tempo_deslocamento_min + " min · assentos vendidos: <b>" + assentosVendidos(p.id_passeio) + "</b> de " + p.capacidade + "</p>" +
    "<p>Veículo atual: <b>" + (aloc ? aloc.placa : "nenhum") + "</b> · Condutor atual: <b>" + (esc ? nomeCondutor(esc.num_cnh) : "nenhum") + "</b></p>";

  document.getElementById("veiculo").innerHTML = db.veiculo.map(v => {
    const motivo = motivoVeiculo(v, p);
    return '<option value="' + v.placa + '"' + (motivo ? " disabled" : "") + ">" + v.placa + " · " + v.modelo + " (" + v.qtd_assentos +
           " lugares)" + (motivo ? " — indisponível: " + motivo : "") + "</option>";
  }).join("");
  document.getElementById("condutor").innerHTML = db.condutor.map(c => {
    const motivo = motivoCondutor(c, p);
    return '<option value="' + c.num_cnh + '"' + (motivo ? " disabled" : "") + ">" + nomeUsuario(c.id_usuario) + " · CNH até " +
           dataBR(c.validade_cnh) + (motivo ? " — indisponível: " + motivo : "") + "</option>";
  }).join("");

  ["veiculo", "condutor"].forEach(id => {
    const sel = document.getElementById(id);
    const livre = Array.from(sel.options).find(o => !o.disabled);
    if (livre) sel.value = livre.value;
  });

  let html = "";
  filtrar("alocacao_veiculo", "id_passeio", p.id_passeio).forEach(a => {
    html += "<tr><td>Veículo</td><td>" + a.placa + "</td><td>" + dataHoraBR(a.data_hora_alocacao) + "</td><td>" + (a.data_hora_liberacao ? dataHoraBR(a.data_hora_liberacao) : "vigente") + "</td></tr>";
  });
  filtrar("escala_condutor", "id_passeio", p.id_passeio).forEach(e => {
    html += "<tr><td>Condutor</td><td>" + nomeCondutor(e.num_cnh) + "</td><td>" + dataHoraBR(e.data_hora_escala) + "</td><td>" + (e.data_hora_liberacao ? dataHoraBR(e.data_hora_liberacao) : "vigente") + "</td></tr>";
  });
  document.getElementById("historico").innerHTML = html || '<tr><td colspan="4">Nenhuma alocação ainda.</td></tr>';
}

function escalar() {
  const p = passeioAtual();
  const placa = document.getElementById("veiculo").value;
  const cnh = document.getElementById("condutor").value;
  const veiculo = buscar("veiculo", "placa", placa);
  const condutor = buscar("condutor", "num_cnh", cnh);
  if (!veiculo || !condutor || motivoVeiculo(veiculo, p) || motivoCondutor(condutor, p)) {
    mensagem("Escolha um veículo e um condutor disponíveis.", "erro"); return;
  }

  const agoraTexto = agora();
  const aloc = alocacaoVigente(p.id_passeio);
  const esc = escalaVigente(p.id_passeio);
  if (aloc) aloc.data_hora_liberacao = agoraTexto;
  if (esc) esc.data_hora_liberacao = agoraTexto;

  db.alocacao_veiculo.push({ id_alocacao: proximoId("alocacao_veiculo", "id_alocacao"), id_passeio: p.id_passeio, placa: placa,
                             data_hora_alocacao: agoraTexto, data_hora_liberacao: null });
  db.escala_condutor.push({ id_escala: proximoId("escala_condutor", "id_escala"), id_passeio: p.id_passeio, num_cnh: cnh,
                            data_hora_escala: agoraTexto, data_hora_liberacao: null });
  p.capacidade = veiculo.qtd_assentos;
  if (p.status == "ABERTO" || p.status == "LOTADO") mudarStatusPasseio(p, "ESCALADO");
  salvarDados(db);
  mensagem("Escalado: " + placa + " com " + nomeUsuario(condutor.id_usuario) + ".");
  mostrar();
}

const lista = db.passeio.filter(p => STATUS_ESCALAVEIS.includes(p.status))
  .sort((a, b) => a.data.localeCompare(b.data));
document.getElementById("passeio").innerHTML = opcoes(lista, "id_passeio",
  p => p.id_passeio + " · " + p.nome + " · " + dataBR(p.data) + " · " + p.status, parametro("passeio"));
document.getElementById("passeio").addEventListener("change", mostrar);
mostrar();
