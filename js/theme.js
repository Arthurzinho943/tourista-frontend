const temaSalvo = localStorage.getItem("tourista-theme");
const temaSistema = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
document.documentElement.dataset.theme = temaSalvo || temaSistema;

function atualizarBotaoTema() {
  const botao = document.getElementById("theme-toggle");
  if (botao) botao.textContent = document.documentElement.dataset.theme == "dark" ? "Modo claro" : "Modo escuro";
}

document.addEventListener("click", evento => {
  if (evento.target.id != "theme-toggle") return;
  const novo = document.documentElement.dataset.theme == "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = novo;
  localStorage.setItem("tourista-theme", novo);
  atualizarBotaoTema();
});

document.addEventListener("DOMContentLoaded", atualizarBotaoTema);
