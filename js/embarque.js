montarMenu("embarque.html");

const CHAVE_PENDENTES = "tourista_pendentes_sync";
const STATUS_NA_LISTA = ["CONFIRMADA", "REMARCADA", "EMBARCADA", "NAO_COMPARECEU"];

function pendentes() {
  return Number(localStorage.getItem(CHAVE_PENDENTES) || 0);
}

function marcarPendente() {
  localStorage.setItem(CHAVE_PENDENTES, pendentes() + 1);
}

function passeiosDoCondutor(cnh) {
  return db.escala_condutor
    .filter(e => e.num_cnh == cnh && !e.data_hora_liberacao)
    .map(e => buscar("passeio", "id_passeio", e.id_passeio))
    .filter(p => p.status == "ESCALADO" || p.status == "CONFIRMADO")
    .sort((a, b) => a.data.localeCompare(b.data));
}

function mostrarConexao() {
  const caixa = document.getElementById("conexao");
  const online = navigator.onLine;
  caixa.className = "conexao " + (online ? "online" : "offline");
  caixa.textContent = (online ? "Conectado." : "Sem internet: a conferência continua com os dados salvos no celular.") +
                      " Registros a sincronizar: " + pendentes();
}

function trocarCondutor() {
  const lista = passeiosDoCondutor(document.getElementById("condutor").value);
  document.getElementById("passeio").innerHTML = lista.length
    ? opcoes(lista, "id_passeio", p => p.nome + " · " + dataBR(p.data) + " " + hora(p.horario_partida))
    : '<option value="">Nenhum passeio escalado</option>';
  mostrarLista();
}

function mostrarLista() {
  const p = buscar("passeio", "id_passeio", document.getElementById("passeio").value);
  if (!p) {
    document.getElementById("lista").innerHTML = "<p class=\"vazio\">Este condutor não tem passeio escalado.</p>";
    document.getElementById("infoPasseio").textContent = "";
    document.getElementById("contagem").textContent = "";
    document.getElementById("botaoFinalizar").disabled = true;
    return;
  }
  document.getElementById("fotoPasseio").src = foto(p.nome);
  document.getElementById("infoPasseio").innerHTML = etiqueta(p.status) + " · " + dataBR(p.data) + " às " + hora(p.horario_partida) + " · desembarque: " + p.ponto_desembarque;

  const reservas = db.reserva.filter(r => r.id_passeio == p.id_passeio && STATUS_NA_LISTA.includes(r.status) && !r.id_empresa_parceira);
  const paradas = filtrar("passeio_parada", "id_passeio", p.id_passeio).sort((a, b) => a.ordem - b.ordem);
  let html = "";
  paradas.forEach(pp => {
    const daParada = reservas.filter(r => r.id_parada == pp.id_parada);
    html += "<h2>" + pp.ordem + ". " + pp.local_parada + " · " + hora(pp.horario) + "</h2>";
    if (daParada.length == 0) html += '<p class="origem">Ninguém embarca aqui.</p>';
    daParada.forEach(r => {
      const t = buscar("turista", "id_turista", r.id_turista);
      const g = buscar("pagamento", "num_reserva", r.num_reserva);
      let acoes = "";
      if (r.status == "CONFIRMADA" || r.status == "REMARCADA") {
        acoes = '<button class="pequeno" onclick="conferir(' + r.num_reserva + ',true)">Embarcou</button>' +
                '<button class="pequeno perigo" onclick="conferir(' + r.num_reserva + ',false)">Faltou</button>';
      } else {
        acoes = etiqueta(r.status) + ' <button class="pequeno secundario" onclick="desfazer(' + r.num_reserva + ')">Desfazer</button>';
      }
      if (g.saldo > 0 && r.status != "NAO_COMPARECEU") {
        acoes += '<button class="pequeno secundario" onclick="receber(' + r.num_reserva + ')">Receber ' + dinheiro(g.saldo) + "</button>";
      }
      html += '<div class="passageiro"><div><b>' + t.nome_completo + "</b><br><span class=\"origem\">" + r.qtd_assentos + " assento(s) · reserva " +
              r.num_reserva + (r.observacoes ? " · " + r.observacoes : "") + '</span></div><div class="acoes">' + acoes + "</div></div>";
    });
  });
  document.getElementById("lista").innerHTML = html;

  const conferidas = reservas.filter(r => r.status == "EMBARCADA" || r.status == "NAO_COMPARECEU").length;
  document.getElementById("contagem").innerHTML = "Conferidas: <b>" + conferidas + "</b> de " + reservas.length;
  document.getElementById("botaoFinalizar").disabled = conferidas < reservas.length;
  mostrarConexao();
}

function conferir(num, embarcou) {
  buscar("reserva", "num_reserva", num).status = embarcou ? "EMBARCADA" : "NAO_COMPARECEU";
  salvarDados(db);
  marcarPendente();
  mostrarLista();
}

function desfazer(num) {
  const r = buscar("reserva", "num_reserva", num);
  r.status = "CONFIRMADA";
  salvarDados(db);
  marcarPendente();
  mostrarLista();
}

function receber(num) {
  const r = buscar("reserva", "num_reserva", num);
  const g = buscar("pagamento", "num_reserva", num);
  if (!confirm("Confirmar o recebimento de " + dinheiro(g.saldo) + "?")) return;
  g.saldo = 0;
  g.data_hora_registro = agora();
  g.id_condutor_registro = document.getElementById("condutor").value;
  atualizarSituacao(g, r.valor_total);
  salvarDados(db);
  marcarPendente();
  mostrarLista();
}

function sincronizar() {
  if (!navigator.onLine) { mensagem("Sem internet. Os registros continuam salvos e serão enviados depois.", "erro"); return; }
  const total = pendentes();
  localStorage.setItem(CHAVE_PENDENTES, 0);
  mensagem(total + " registro(s) sincronizado(s).");
  mostrarConexao();
}

function finalizar() {
  const p = buscar("passeio", "id_passeio", document.getElementById("passeio").value);
  if (!confirm("Finalizar o passeio " + p.nome + "?")) return;
  mudarStatusPasseio(p, "REALIZADO", p.ponto_desembarque);
  db.alocacao_veiculo.forEach(a => { if (a.id_passeio == p.id_passeio && !a.data_hora_liberacao) a.data_hora_liberacao = agora(); });
  db.escala_condutor.forEach(e => { if (e.id_passeio == p.id_passeio && !e.data_hora_liberacao) e.data_hora_liberacao = agora(); });
  salvarDados(db);
  marcarPendente();
  mensagem("Passeio finalizado como REALIZADO.");
  trocarCondutor();
}

const logado = sessao();
const comPasseio = db.condutor.filter(c => passeiosDoCondutor(c.num_cnh).length > 0 &&
                                           (logado.perfil != "CONDUTOR" || c.num_cnh == logado.num_cnh));
document.getElementById("condutor").innerHTML = opcoes(comPasseio, "num_cnh", c => nomeUsuario(c.id_usuario));
document.getElementById("condutor").addEventListener("change", trocarCondutor);
document.getElementById("passeio").addEventListener("change", mostrarLista);
window.addEventListener("online", mostrarConexao);
window.addEventListener("offline", mostrarConexao);
trocarCondutor();
