montarMenu("relatorios.html");

function noPeriodo(passeio) {
  const de = document.getElementById("de").value;
  const ate = document.getElementById("ate").value;
  return (!de || passeio.data >= de) && (!ate || passeio.data <= ate);
}

function reservasDoPeriodo() {
  return db.reserva.filter(r => noPeriodo(buscar("passeio", "id_passeio", r.id_passeio)));
}

function comissaoDaReserva(r) {
  if (!r.id_parceiro || r.status == "CANCELADA") return 0;
  const parceiro = buscar("parceiro_revendedor", "id_usuario", r.id_parceiro);
  return r.valor_total * parceiro.percentual_comissao / 100;
}

function atualizar() {
  const reservas = reservasDoPeriodo();
  const validas = reservas.filter(r => r.status != "CANCELADA");

  let vendido = 0, comissoes = 0, repasses = 0;
  validas.forEach(r => {
    vendido += r.valor_total;
    comissoes += comissaoDaReserva(r);
    if (r.id_empresa_parceira) repasses += r.custo_repasse;
  });
  const blocos = [["Total vendido", vendido], ["Comissões dos parceiros", comissoes], ["Repasses às empresas", repasses],
                  ["Líquido do operador", vendido - comissoes - repasses]];
  document.getElementById("demonstrativo").innerHTML = blocos.map(b =>
    '<div class="indicador"><div class="origem">' + b[0] + '</div><div class="numero-grande">' + dinheiro(b[1]) + "</div></div>").join("");

  const passeios = db.passeio.filter(noPeriodo).sort((a, b) => a.data.localeCompare(b.data));
  document.getElementById("ocupacao").innerHTML = passeios.map(p => {
    const taxa = taxaOcupacao(p.id_passeio);
    let receita = 0;
    validas.forEach(r => { if (r.id_passeio == p.id_passeio) receita += r.valor_total; });
    return "<tr><td>" + p.nome + " " + etiqueta(p.status) + "</td><td>" + dataBR(p.data) + '</td><td>' + mapaAssentos(assentosVendidos(p.id_passeio), p.capacidade) + " <span class='origem'>" + Math.round(taxa) + "%</span></td>" + '<td class="numero">' + dinheiro(receita) + "</td></tr>";
  }).join("") || '<tr><td colspan="4">Nenhum passeio no período.</td></tr>';

  const porCanal = {};
  reservas.forEach(r => {
    const p = buscar("passeio", "id_passeio", r.id_passeio);
    if (p.status != "REALIZADO") return;
    if (!porCanal[r.canal_venda]) porCanal[r.canal_venda] = { total: 0, faltas: 0 };
    porCanal[r.canal_venda].total++;
    if (r.status == "NAO_COMPARECEU") porCanal[r.canal_venda].faltas++;
  });
  document.getElementById("faltas").innerHTML = Object.keys(porCanal).map(c => {
    const x = porCanal[c];
    return "<tr><td>" + nomeCanal(c) + '</td><td class="numero">' + x.total + '</td><td class="numero">' + x.faltas +
           '</td><td class="numero">' + porcentagem(x.faltas / x.total * 100) + "</td></tr>";
  }).join("") || '<tr><td colspan="4">Nenhum passeio realizado no período.</td></tr>';

  const filtroParceiro = document.getElementById("parceiro").value;
  const linhas = [];
  db.parceiro_revendedor.forEach(pr => {
    if (filtroParceiro && pr.id_usuario != filtroParceiro) return;
    const dele = validas.filter(r => r.id_parceiro == pr.id_usuario);
    if (dele.length == 0 && !filtroParceiro) return;
    let total = 0, comissao = 0;
    dele.forEach(r => { total += r.valor_total; comissao += comissaoDaReserva(r); });
    linhas.push({ pr: pr, qtd: dele.length, total: total, comissao: comissao });
  });
  linhas.sort((a, b) => b.comissao - a.comissao);
  document.getElementById("comissoes").innerHTML = linhas.map(l =>
    "<tr><td>" + nomeUsuario(l.pr.id_usuario) + "</td><td>" + l.pr.estabelecimento + '</td><td class="numero">' + l.pr.percentual_comissao +
    '</td><td class="numero">' + l.qtd + '</td><td class="numero">' + dinheiro(l.total) + '</td><td class="numero"><b>' + dinheiro(l.comissao) + "</b></td></tr>"
  ).join("") || '<tr><td colspan="6">Sem vendas no período.</td></tr>';
}

document.getElementById("parceiro").innerHTML = '<option value="">Todos (visão do operador)</option>' +
  opcoes(db.parceiro_revendedor, "id_usuario", pr => nomeUsuario(pr.id_usuario) + " · " + pr.estabelecimento);
["de", "ate", "parceiro"].forEach(id => document.getElementById(id).addEventListener("change", atualizar));
atualizar();
