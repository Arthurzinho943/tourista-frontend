montarMenu("cadastros.html");

const valor = id => document.getElementById(id).value.trim();
const limpar = ids => ids.forEach(id => document.getElementById(id).value = "");

document.querySelectorAll(".abas button").forEach(botao => {
  botao.addEventListener("click", () => {
    document.querySelectorAll(".abas button").forEach(b => b.classList.remove("ativa"));
    document.querySelectorAll(".aba").forEach(a => a.style.display = "none");
    botao.classList.add("ativa");
    document.getElementById(botao.dataset.aba).style.display = "block";
  });
});

function mostrarCamposDoPerfil() {
  const perfil = valor("uPerfil");
  document.getElementById("camposAtendente").style.display = perfil == "ATENDENTE" ? "flex" : "none";
  document.getElementById("camposCondutor").style.display = perfil == "CONDUTOR" ? "flex" : "none";
  document.getElementById("camposParceiro").style.display = perfil == "PARCEIRO_REVENDEDOR" ? "flex" : "none";
}

function detalheUsuario(u) {
  if (u.perfil == "ATENDENTE") {
    const a = buscar("atendente", "id_usuario", u.id_usuario);
    return a ? "Admissão " + dataBR(a.data_admissao) : "";
  }
  if (u.perfil == "CONDUTOR") {
    const c = buscar("condutor", "id_usuario", u.id_usuario);
    return c ? "CNH " + c.num_cnh + " (" + c.categoria_cnh + ") até " + dataBR(c.validade_cnh) : "";
  }
  const p = buscar("parceiro_revendedor", "id_usuario", u.id_usuario);
  return p ? p.estabelecimento + " · " + p.percentual_comissao + "%" : "";
}

function listarUsuarios() {
  const filtro = valor("filtroPerfil");
  let html = "";
  db.usuario.filter(u => filtro == "" || u.perfil == filtro).forEach(u => {
    html += "<tr><td>" + u.id_usuario + "</td><td>" + u.nome + "</td><td>" + u.email + "</td><td>" + u.perfil.replace("_", " ") +
            "</td><td>" + detalheUsuario(u) + "</td><td>" + (u.ativo ? "Ativo" : "Inativo") +
            '</td><td><button class="pequeno secundario" onclick="alternarAtivo(' + u.id_usuario + ')">' + (u.ativo ? "Desativar" : "Ativar") + "</button></td></tr>";
  });
  document.getElementById("listaUsuarios").innerHTML = html;
}

function alternarAtivo(id) {
  const u = buscar("usuario", "id_usuario", id);
  u.ativo = !u.ativo;
  salvarDados(db);
  listarUsuarios();
}

function salvarUsuario() {
  const nome = valor("uNome"), email = valor("uEmail"), telefone = valor("uTelefone"), perfil = valor("uPerfil");
  if (!nome || !email || !telefone) { mensagem("Preencha nome, e-mail e telefone.", "erro"); return; }
  if (buscar("usuario", "email", email)) { mensagem("Já existe um usuário com esse e-mail.", "erro"); return; }

  const id = proximoId("usuario", "id_usuario");
  if (perfil == "ATENDENTE") {
    if (!valor("uAdmissao")) { mensagem("Informe a data de admissão.", "erro"); return; }
    db.atendente.push({ id_usuario: id, data_admissao: valor("uAdmissao") });
  } else if (perfil == "CONDUTOR") {
    const cnh = valor("uCnh");
    if (!/^[0-9]{11}$/.test(cnh)) { mensagem("A CNH deve ter 11 dígitos.", "erro"); return; }
    if (buscar("condutor", "num_cnh", cnh)) { mensagem("Essa CNH já está cadastrada.", "erro"); return; }
    if (!valor("uValidade")) { mensagem("Informe a validade da CNH.", "erro"); return; }
    db.condutor.push({ num_cnh: cnh, id_usuario: id, categoria_cnh: valor("uCategoria"), validade_cnh: valor("uValidade") });
  } else {
    const comissao = Number(valor("uComissao"));
    if (!valor("uEstabelecimento")) { mensagem("Informe o estabelecimento.", "erro"); return; }
    if (valor("uComissao") == "" || comissao < 0 || comissao > 100) { mensagem("A comissão deve ficar entre 0 e 100%.", "erro"); return; }
    db.parceiro_revendedor.push({ id_usuario: id, estabelecimento: valor("uEstabelecimento"), percentual_comissao: comissao });
  }
  db.usuario.push({ id_usuario: id, nome: nome, email: email, telefone: telefone, perfil: perfil, ativo: true });
  salvarDados(db);
  limpar(["uNome", "uEmail", "uTelefone", "uAdmissao", "uCnh", "uValidade", "uEstabelecimento", "uComissao"]);
  mensagem("Usuário " + nome + " cadastrado.");
  listarUsuarios();
}

function listarGuias() {
  document.getElementById("listaGuias").innerHTML = db.guia_turistico.map(g =>
    "<tr><td>" + g.id_guia + "</td><td>" + g.nome + "</td><td>" + g.telefone + "</td><td>" + g.idioma +
    '</td><td class="numero">' + filtrar("passeio", "id_guia", g.id_guia).length + "</td></tr>").join("");
}

function salvarGuia() {
  if (!valor("gNome") || !valor("gTelefone") || !valor("gIdioma")) { mensagem("Preencha nome, telefone e idioma.", "erro"); return; }
  db.guia_turistico.push({ id_guia: proximoId("guia_turistico", "id_guia"), nome: valor("gNome"), telefone: valor("gTelefone"), idioma: valor("gIdioma") });
  salvarDados(db);
  limpar(["gNome", "gTelefone"]);
  mensagem("Guia cadastrado.");
  listarGuias();
}

function listarVeiculos() {
  document.getElementById("listaVeiculos").innerHTML = db.veiculo.map(v =>
    "<tr><td>" + v.placa + "</td><td>" + v.modelo + "</td><td>" + v.tipo + '</td><td class="numero">' + v.qtd_assentos + "</td></tr>").join("");
}

function salvarVeiculo() {
  const placa = valor("vPlaca").toUpperCase();
  const assentos = Number(valor("vAssentos"));
  if (placa.length != 7) { mensagem("A placa deve ter 7 caracteres.", "erro"); return; }
  if (buscar("veiculo", "placa", placa)) { mensagem("Essa placa já está cadastrada.", "erro"); return; }
  if (!valor("vModelo")) { mensagem("Informe o modelo.", "erro"); return; }
  if (!(assentos > 0)) { mensagem("A quantidade de assentos deve ser maior que 0.", "erro"); return; }
  db.veiculo.push({ placa: placa, modelo: valor("vModelo"), tipo: valor("vTipo"), qtd_assentos: assentos });
  salvarDados(db);
  limpar(["vPlaca", "vModelo", "vAssentos"]);
  mensagem("Veículo " + placa + " cadastrado.");
  listarVeiculos();
}

function listarEmpresas() {
  document.getElementById("listaEmpresas").innerHTML = db.empresa_parceira.map(e =>
    "<tr><td>" + e.id_empresa + "</td><td>" + e.nome + "</td><td>" + e.cnpj + "</td><td>" + e.telefone + "</td></tr>").join("");
}

function salvarEmpresa() {
  const cnpj = valor("eCnpj");
  if (!valor("eNome") || !valor("eTelefone")) { mensagem("Preencha nome e telefone.", "erro"); return; }
  if (!/^[0-9]{14}$/.test(cnpj)) { mensagem("O CNPJ deve ter 14 dígitos.", "erro"); return; }
  if (buscar("empresa_parceira", "cnpj", cnpj)) { mensagem("Esse CNPJ já está cadastrado.", "erro"); return; }
  db.empresa_parceira.push({ id_empresa: proximoId("empresa_parceira", "id_empresa"), nome: valor("eNome"), cnpj: cnpj, telefone: valor("eTelefone") });
  salvarDados(db);
  limpar(["eNome", "eCnpj", "eTelefone"]);
  mensagem("Empresa cadastrada.");
  listarEmpresas();
}

document.getElementById("uPerfil").addEventListener("change", mostrarCamposDoPerfil);
document.getElementById("filtroPerfil").addEventListener("change", listarUsuarios);
listarUsuarios();
listarGuias();
listarVeiculos();
listarEmpresas();
