const atual = sessao();
if (atual) location.replace(PERMISSOES[atual.perfil].inicio);

function contasDemo() {
  const ativo = perfil => db.usuario.find(u => u.perfil == perfil && u.ativo);
  const escalados = db.escala_condutor.filter(e => !e.data_hora_liberacao).map(e => e.num_cnh);
  const condutor = db.condutor.find(c => escalados.includes(c.num_cnh) && buscar("usuario", "id_usuario", c.id_usuario).ativo);
  return [
    ["Operador", "Todas as telas", OPERADOR.email],
    ["Atendente", "Venda e pagamento", ativo("ATENDENTE").email],
    ["Parceiro revendedor", "Venda com comissão", ativo("PARCEIRO_REVENDEDOR").email],
    ["Condutor", "Embarque no celular", buscar("usuario", "id_usuario", condutor.id_usuario).email]
  ];
}

document.getElementById("contas").innerHTML = contasDemo().map(c =>
  '<li><button type="button" class="conta" data-email="' + c[2] + '">' + c[0] + "</button> (" + c[1] + "): " + c[2] + "</li>").join("");

document.querySelectorAll(".conta").forEach(b => b.addEventListener("click", () => {
  document.getElementById("email").value = b.dataset.email;
  document.getElementById("senha").value = SENHA_DEMO;
  document.getElementById("senha").focus();
}));

document.getElementById("formLogin").addEventListener("submit", evento => {
  evento.preventDefault();
  const caixaErro = document.getElementById("erro");
  const email = document.getElementById("email").value;
  const senha = document.getElementById("senha").value;
  if (!email || !senha) {
    caixaErro.textContent = "Informe o e-mail e a senha.";
    caixaErro.hidden = false;
    return;
  }
  const resultado = entrar(email, senha);
  if (resultado.erro) {
    caixaErro.textContent = resultado.erro;
    caixaErro.hidden = false;
    return;
  }
  location.href = PERMISSOES[resultado.sessao.perfil].inicio;
});
