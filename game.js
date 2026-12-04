// ============================================================
// Galinha Frita - Jogo educacional
// Disciplina: Educação Digital (conteúdo de Ciências)
// Tema: o que o calor faz com os alimentos
// A galinha anda sozinha para a direita; o jogador pula.
// ============================================================

// ---------- Configurações gerais ----------
const TOTAL_FASES = 5;
const ALTURA_AREA = () => document.getElementById("area-jogo").clientHeight;
const LARGURA_AREA = () => document.getElementById("area-jogo").clientWidth;

const OLEO_PARA_FRITAR = 3;
const VELOCIDADE_CARRO_BASE = 90;

// Velocidade com que a galinha anda sozinha (px por segundo)
const VELOCIDADE_GALINHA_BASE = 70;

const GRAVIDADE = 1600;
const FORCA_PULO = 620;

// ---------- Estado do jogo ----------
let faseAtual = 1;
let oleoColetado = 0;
let oleoTotalFase = 0;
let pontos = 0;
let maxPontos = 0;
let tempoInicio = 0;

const telaInicio = document.getElementById("tela-inicio");
const telaJogo = document.getElementById("tela-jogo");
const telaFaseConcluida = document.getElementById("tela-fase-concluida");
const telaDerrota = document.getElementById("tela-derrota");
const telaFinal = document.getElementById("tela-final");

const areaJogo = document.getElementById("area-jogo");
const hudFase = document.getElementById("hud-fase");
const hudOleo = document.getElementById("hud-oleo");
const hudFrito = document.getElementById("hud-frito");
const mensagem = document.getElementById("mensagem");

const botaoComecar = document.getElementById("botao-comecar");
const botaoPular = document.getElementById("botao-pular");
const botaoProximaFase = document.getElementById("botao-proxima-fase");
const botaoTentarDeNovo = document.getElementById("botao-tentar-de-novo");
const botaoReiniciar = document.getElementById("botao-reiniciar");
const faseConcluidaTexto = document.getElementById("fase-concluida-texto");
const derrotaTexto = document.getElementById("derrota-texto");
const finalTexto = document.getElementById("final-texto");

// ---------- Estado da galinha ----------
const galinha = {
  x: 40,
  y: 0,
  vy: 0,
  noChao: true,
  largura: 40,
  altura: 40,
  frita: false,
  velocidadeX: VELOCIDADE_GALINHA_BASE,
};

let carros = [];
let oleos = [];
let galo = null;

let ultimoTempo = 0;
let rodando = false;
let animationId = null;
let tempoInicioFase = 0;

let elementoGalinha = null;
let elementoGalo = null;

// Posição do galo no mundo (à frente da galinha)
const DISTANCIA_ATE_GALO = 900;

// ---------- Portal ----------
window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;
  if (dados.type === "vrgame:theme") {
    const tema = dados.theme || dados.value || "light";
    if (tema === "dark") document.body.classList.add("tema-escuro");
    else document.body.classList.remove("tema-escuro");
  }
  if (dados.type === "vrgame:fullscreen") {
    console.log("Portal pediu tela cheia:", dados);
  }
});

window.parent.postMessage({ type: "vrgame:ready" }, "*");

function enviarAltura() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}
window.addEventListener("resize", enviarAltura);
window.addEventListener("load", enviarAltura);

// ---------- Telas ----------
function mostrarTela(tela) {
  [telaInicio, telaJogo, telaFaseConcluida, telaDerrota, telaFinal].forEach((t) => {
    t.classList.remove("ativa");
  });
  tela.classList.add("ativa");
  enviarAltura();
}

// ---------- Elementos visuais ----------
function criarElementoGalinha() {
  if (elementoGalinha) return;
  elementoGalinha = document.createElement("div");
  elementoGalinha.className = "galinha";
  elementoGalinha.textContent = "🐔";
  elementoGalinha.setAttribute("aria-label", "Galinha");
  areaJogo.appendChild(elementoGalinha);
}

function criarElementoGalo() {
  if (elementoGalo) return;
  elementoGalo = document.createElement("div");
  elementoGalo.className = "galo";
  elementoGalo.textContent = "🐓";
  elementoGalo.setAttribute("aria-label", "Galo");
  areaJogo.appendChild(elementoGalo);
}

// ---------- Configuração da fase ----------
function configurarFase(numeroFase) {
  carros.forEach((c) => c.el.remove());
  oleos.forEach((o) => o.el.remove());
  carros = [];
  oleos = [];

  oleoColetado = 0;
  oleoTotalFase = 0;
  galinha.frita = false;
  galinha.y = 0;
  galinha.vy = 0;
  galinha.noChao = true;
  galinha.x = 40;
  galinha.velocidadeX = VELOCIDADE_GALINHA_BASE + (numeroFase - 1) * 10;

  const altura = ALTURA_AREA();
  const largura = LARGURA_AREA();

  const alturaEstrada = 140;
  const topoEstrada = altura - alturaEstrada - 40;

  areaJogo.querySelectorAll(".faixa-estrada, .faixa-centro").forEach((f) => f.remove());

  const faixa = document.createElement("div");
  faixa.className = "faixa-estrada";
  faixa.style.top = topoEstrada + "px";
  faixa.style.height = alturaEstrada + "px";
  areaJogo.appendChild(faixa);

  const faixaCentro = document.createElement("div");
  faixaCentro.className = "faixa-centro";
  faixaCentro.style.top = topoEstrada + alturaEstrada / 2 - 2 + "px";
  areaJogo.appendChild(faixaCentro);

  criarElementoGalo();
  elementoGalo.style.right = "16px";
  elementoGalo.style.bottom = alturaEstrada + 20 + "px";

  criarElementoGalinha();
  atualizarPosicaoGalinha();

  const qtdCarros = 2 + numeroFase;
  const qtdOleos = 2 + numeroFase;
  const velocidade = VELOCIDADE_CARRO_BASE + (numeroFase - 1) * 25;

  for (let i = 0; i < qtdCarros; i++) {
    const carro = document.createElement("div");
    carro.className = "carro";
    const cores = ["var(--carro-1)", "var(--carro-2)", "var(--carro-3)"];
    carro.style.background = cores[i % cores.length];

    const faixas = 3;
    const indiceFaixa = i % faixas;
    const alturaFaixa = alturaEstrada / faixas;
    const topo = topoEstrada + indiceFaixa * alturaFaixa + 6;

    carro.style.top = topo + "px";

    // Carros aparecem espalhados à frente da galinha
    const xInicial = 200 + Math.random() * (DISTANCIA_ATE_GALO - 200);
    carro.style.left = xInicial + "px";

    areaJogo.appendChild(carro);
    carros.push({
      el: carro,
      x: xInicial,
      y: topo,
      largura: 56,
      altura: 32,
      velocidade: velocidade * (0.8 + Math.random() * 0.4),
      direcao: Math.random() < 0.5 ? 1 : -1,
      mundoX: xInicial,
    });
  }

  for (let i = 0; i < qtdOleos; i++) {
    const oleo = document.createElement("div");
    oleo.className = "oleo";
    oleo.textContent = "🛢️";

    const topo = topoEstrada + 8 + Math.random() * (alturaEstrada - 40);
    const esquerda = 150 + Math.random() * (DISTANCIA_ATE_GALO - 300);

    oleo.style.top = topo + "px";
    oleo.style.left = esquerda + "px";

    areaJogo.appendChild(oleo);
    oleos.push({
      el: oleo,
      x: esquerda,
      y: topo,
      largura: 28,
      altura: 28,
      coletado: false,
      mundoX: esquerda,
    });
  }

  oleoTotalFase = qtdOleos;
  hudFase.textContent = numeroFase;
  hudOleo.textContent = oleoColetado;
  hudFrito.textContent = "Não";
  mensagem.textContent = "";
  if (elementoGalinha) elementoGalinha.classList.remove("frita");

  tempoInicioFase = performance.now();
}

// ---------- Galinha ----------
function atualizarPosicaoGalinha() {
  if (!elementoGalinha) return;
  elementoGalinha.style.left = galinha.x + "px";
  elementoGalinha.style.bottom = galinha.y + 50 + "px";
}

function pular() {
  if (!rodando) return;
  if (galinha.noChao) {
    galinha.vy = FORCA_PULO;
    galinha.noChao = false;
  }
}

// ---------- Atualização ----------
function atualizarJogo(deltaSegundos) {
  const altura = ALTURA_AREA();
  const largura = LARGURA_AREA();

  // Galinha anda sozinha para a direita
  galinha.x += galinha.velocidadeX * deltaSegundos;

  // Limita a galinha ao fim da estrada (onde está o galo)
  const limiteX = largura - 80;
  if (galinha.x > limiteX) galinha.x = limiteX;

  // Física do pulo
  if (!galinha.noChao) {
    galinha.vy -= GRAVIDADE * deltaSegundos;
    galinha.y += galinha.vy * deltaSegundos;
    if (galinha.y <= 0) {
      galinha.y = 0;
      galinha.vy = 0;
      galinha.noChao = true;
    }
  }
  atualizarPosicaoGalinha();

  // Carros: sobem na tela conforme a galinha avança (scroll horizontal)
  carros.forEach((carro) => {
    carro.mundoX += carro.velocidade * carro.direcao * deltaSegundos;
    // Reposiciona o carro no "mundo" se sair muito longe
    if (carro.mundoX < galinha.x - 100) carro.mundoX = galinha.x + DISTANCIA_ATE_GALO;
    if (carro.mundoX > galinha.x + DISTANCIA_ATE_GALO + 100) carro.mundoX = galinha.x - 100;

    // Converte posição do mundo para posição na tela
    const telaX = carro.mundoX - galinha.x + 40;
    carro.x = telaX;
    carro.el.style.left = telaX + "px";
    // Esconde carros muito à frente ou atrás
    carro.el.style.display = (telaX > -100 && telaX < largura + 100) ? "flex" : "none";
  });

  // Óleos: mesma lógica de scroll
  oleos.forEach((oleo) => {
    if (oleo.coletado) return;
    const telaX = oleo.mundoX - galinha.x + 40;
    oleo.x = telaX;
    oleo.el.style.left = telaX + "px";
    oleo.el.style.display = (telaX > -60 && telaX < largura + 60) ? "flex" : "none";

    // Distância em "mundo" para coleta
    const dxMundo = Math.abs(galinha.x + galinha.largura / 2 - (oleo.mundoX + oleo.largura / 2));
    const galinhaCentroY = altura - 50 - galinha.y - galinha.altura / 2;
    const oleoCentroY = oleo.y + oleo.altura / 2;
    const dy = Math.abs(galinhaCentroY - oleoCentroY);

    if (dxMundo < 30 && dy < 30) {
      oleo.coletado = true;
      oleo.el.remove();
      oleoColetado++;
      hudOleo.textContent = oleoColetado;

      if (oleoColetado >= OLEO_PARA_FRITAR && !galinha.frita) {
        galinha.frita = true;
        hudFrito.textContent = "Sim";
        if (elementoGalinha) elementoGalinha.classList.add("frita");
        mensagem.textContent = "🍳 A galinha ficou frita! O calor transformou o óleo. Bônus ativado!";
      } else {
        mensagem.textContent = "🛢️ Óleo coletado!";
      }
    }
  });

  // Colisão com carros (compara em mundo)
  const galinhaCentroXmundo = galinha.x + galinha.largura / 2;
  const galinhaCentroY = altura - 50 - galinha.y - galinha.altura / 2;

  for (const carro of carros) {
    const carroCentroXmundo = carro.mundoX + carro.largura / 2;
    const carroCentroY = carro.y + carro.altura / 2;

    const dxMundo = Math.abs(galinhaCentroXmundo - carroCentroXmundo);
    const dy = Math.abs(galinhaCentroY - carroCentroY);

    if (dxMundo < (galinha.largura + carro.largura) / 2 - 6 &&
        dy < (galinha.altura + carro.altura) / 2 - 6) {
      perderFase();
      return;
    }
  }

  // Chegou ao galo?
  if (galinha.x >= largura - 80) {
    concluirFase();
    return;
  }
}

// ---------- Loop ----------
function loop(tempoAgora) {
  if (!rodando) return;
  if (!ultimoTempo) ultimoTempo = tempoAgora;
  let delta = (tempoAgora - ultimoTempo) / 1000;
  if (delta > 0.1) delta = 0.1;
  ultimoTempo = tempoAgora;

  atualizarJogo(delta);
  animationId = requestAnimationFrame(loop);
}

// ---------- Início / fim ----------
function iniciarFase() {
  mostrarTela(telaJogo);
  setTimeout(() => {
    configurarFase(faseAtual);
    rodando = true;
    ultimoTempo = 0;
    if (animationId) cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(loop);
    if (tempoInicio === 0) tempoInicio = performance.now();
  }, 50);
}

function concluirFase() {
  rodando = false;
  if (animationId) cancelAnimationFrame(animationId);

  let pontosFase = oleoColetado * 10;
  if (galinha.frita) pontosFase += 30;
  pontos += pontosFase;

  const explicacao = galinha.frita
    ? "Você coletou óleo suficiente e viu o calor transformar o óleo! Cada fase vale pontos extras por isso."
    : "Você atravessou a rua, mas poderia ter coletado mais óleo. O calor é importante para cozinhar alimentos!";

  faseConcluidaTexto.textContent =
    `Você ganhou ${pontosFase} pontos nesta fase. ${explicacao}`;

  if (faseAtual < TOTAL_FASES) {
    mostrarTela(telaFaseConcluida);
  } else {
    finalizarJogo();
  }
}

function perderFase() {
  rodando = false;
  if (animationId) cancelAnimationFrame(animationId);

  derrotaTexto.textContent =
    "A galinha foi atingida por um carro. Use o botão Pular para desviar dos carros e tente de novo! Dica: o óleo ajuda a galinha a ficar frita e ganhar bônus.";
  mostrarTela(telaDerrota);
}

function finalizarJogo() {
  rodando = false;
  if (animationId) cancelAnimationFrame(animationId);

  maxPontos = TOTAL_FASES * (OLEO_PARA_FRITAR * 10 + 30);
  const tempoTotal = performance.now() - tempoInicio;

  finalTexto.textContent =
    `Você terminou as ${TOTAL_FASES} fases com ${pontos} pontos de ${maxPontos} possíveis! ` +
    `Lembre-se: o calor transforma os alimentos — é por isso que a galinha fica "frita" ao absorver óleo quente.`;

  mostrarTela(telaFinal);

  window.parent.postMessage({
    type: "vrgame:finish",
    score: pontos,
    maxScore: maxPontos,
    timeMs: Math.round(tempoTotal),
    detail: { jogo: "galinha-frita" },
  }, "*");
}

// ---------- Reinício ----------
function reiniciarJogo() {
  faseAtual = 1;
  oleoColetado = 0;
  oleoTotalFase = 0;
  pontos = 0;
  maxPontos = 0;
  tempoInicio = 0;
  galinha.frita = false;
  if (elementoGalinha) elementoGalinha.classList.remove("frita");

  carros.forEach((c) => c.el.remove());
  oleos.forEach((o) => o.el.remove());
  carros = [];
  oleos = [];

  iniciarFase();
}

// ---------- Entrada ----------
botaoPular.addEventListener("click", pular);
areaJogo.addEventListener("pointerdown", (evento) => {
  evento.preventDefault();
  pular();
});
window.addEventListener("keydown", (evento) => {
  if (evento.code === "Space" || evento.key === " ") {
    evento.preventDefault();
    pular();
  }
});

botaoComecar.addEventListener("click", () => {
  faseAtual = 1;
  oleoColetado = 0;
  pontos = 0;
  tempoInicio = 0;
  iniciarFase();
});

botaoProximaFase.addEventListener("click", () => {
  faseAtual++;
  iniciarFase();
});

botaoTentarDeNovo.addEventListener("click", () => {
  iniciarFase();
});

botaoReiniciar.addEventListener("click", reiniciarJogo);