// ============================================================
// Galinha Frita - Jogo educacional
// Disciplina: Educação Digital (conteúdo de Ciências)
// Tema: o que o calor faz com os alimentos
// ============================================================

// ---------- Configurações gerais ----------
const TOTAL_FASES = 5;
const ALTURA_AREA = () => document.getElementById("area-jogo").clientHeight;
const LARGURA_AREA = () => document.getElementById("area-jogo").clientWidth;

// Quantidade de óleo necessária para a galinha ficar "frita" (bônus)
const OLEO_PARA_FRITAR = 3;

// Velocidade base dos carros (px por segundo)
const VELOCIDADE_CARRO_BASE = 90;

// Gravidade do pulo da galinha
const GRAVIDADE = 1600;
const FORCA_PULO = 620;

// ---------- Estado do jogo ----------
let faseAtual = 1;
let oleoColetado = 0;
let oleoTotalFase = 0;
let pontos = 0;
let maxPontos = 0;
let tempoInicio = 0;

// Elementos do DOM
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
  y: 0,          // posição vertical (base = 0)
  vy: 0,         // velocidade vertical
  noChao: true,
  largura: 40,
  altura: 40,
  frita: false,
};

// Listas de objetos
let carros = [];
let oleos = [];
let galo = null;

// Loop do jogo
let ultimoTempo = 0;
let rodando = false;
let animationId = null;
let tempoInicioFase = 0;

// ---------- Elementos criados dinamicamente ----------
let elementoGalinha = null;
let elementoGalo = null;

// ---------- Controle de tema (portal) ----------
// Recebe mensagens do portal para tema e tela cheia
window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    const tema = dados.theme || dados.value || "light";
    if (tema === "dark") {
      document.body.classList.add("tema-escuro");
    } else {
      document.body.classList.remove("tema-escuro");
    }
  }

  if (dados.type === "vrgame:fullscreen") {
    // O portal cuida da tela cheia; aqui só registramos
    console.log("Portal pediu tela cheia:", dados);
  }
});

// Avisa o portal que o jogo carregou
window.parent.postMessage({ type: "vrgame:ready" }, "*");

// Envia altura do documento quando a tela muda
function enviarAltura() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}
window.addEventListener("resize", enviarAltura);
window.addEventListener("load", enviarAltura);

// ---------- Funções de tela ----------
function mostrarTela(tela) {
  [telaInicio, telaJogo, telaFaseConcluida, telaDerrota, telaFinal].forEach((t) => {
    t.classList.remove("ativa");
  });
  tela.classList.add("ativa");
  enviarAltura();
}

// ---------- Criação dos elementos visuais ----------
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

// ---------- Configuração de cada fase ----------
function configurarFase(numeroFase) {
  // Limpa carros e óleos antigos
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

  const altura = ALTURA_AREA();
  const largura = LARGURA_AREA();

  // Altura da estrada: fica na parte de baixo da área
  const alturaEstrada = 140;
  const topoEstrada = altura - alturaEstrada - 40;

  // Desenha faixas da estrada (visuais)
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

  // Posição do galo (lado direito, no topo da estrada)
  criarElementoGalo();
  elementoGalo.style.right = "16px";
  elementoGalo.style.bottom = alturaEstrada + 20 + "px";

  // Posição inicial da galinha
  criarElementoGalinha();
  galinha.x = 40;
  atualizarPosicaoGalinha();

  // Quantidade de carros e óleos por fase (aumenta aos poucos)
  const qtdCarros = 2 + numeroFase;       // fase 1: 3 carros ... fase 5: 7 carros
  const qtdOleos = 2 + numeroFase;        // fase 1: 3 óleos ... fase 5: 7 óleos

  const velocidade = VELOCIDADE_CARRO_BASE + (numeroFase - 1) * 25;

  // Cria carros em faixas diferentes
  for (let i = 0; i < qtdCarros; i++) {
    const carro = document.createElement("div");
    carro.className = "carro";
    // Escolhe uma cor entre as 3 disponíveis
    const cores = ["var(--carro-1)", "var(--carro-2)", "var(--carro-3)"];
    carro.style.background = cores[i % cores.length];

    // Faixa (linha) dentro da estrada
    const faixas = 3;
    const indiceFaixa = i % faixas;
    const alturaFaixa = alturaEstrada / faixas;
    const topo = topoEstrada + indiceFaixa * alturaFaixa + 6;

    carro.style.top = topo + "px";
    carro.style.left = Math.random() * largura + "px";

    areaJogo.appendChild(carro);
    carros.push({
      el: carro,
      x: parseFloat(carro.style.left),
      y: topo,
      largura: 56,
      altura: 32,
      velocidade: velocidade * (0.8 + Math.random() * 0.4),
      direcao: Math.random() < 0.5 ? 1 : -1, // 1 = direita, -1 = esquerda
    });
  }

  // Cria óleos espalhados pela estrada
  for (let i = 0; i < qtdOleos; i++) {
    const oleo = document.createElement("div");
    oleo.className = "oleo";
    oleo.textContent = "🛢️";

    const topo = topoEstrada + 8 + Math.random() * (alturaEstrada - 40);
    const esquerda = 60 + Math.random() * (largura - 120);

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
    });
  }

  oleoTotalFase = qtdOleos;
  hudFase.textContent = numeroFase;
  hudOleo.textContent = oleoColetado;
  hudFrito.textContent = "Não";
  mensagem.textContent = "";

  tempoInicioFase = performance.now();
}

// ---------- Movimento da galinha ----------
function atualizarPosicaoGalinha() {
  if (!elementoGalinha) return;
  elementoGalinha.style.left = galinha.x + "px";
  elementoGalinha.style.bottom = galinha.y + 50 + "px"; // base acima da estrada
}

function pular() {
  if (!rodando) return;
  if (galinha.noChao) {
    galinha.vy = FORCA_PULO;
    galinha.noChao = false;
  }
}

// ---------- Atualização do jogo ----------
function atualizarJogo(deltaSegundos) {
  const altura = ALTURA_AREA();
  const largura = LARGURA_AREA();

  // Física do pulo
  if (!galinha.noChao) {
    galinha.vy -= GRAVIDADE * deltaSegundos;
    galinha.y += galinha.vy * deltaSegundos;
    if (galinha.y <= 0) {
      galinha.y = 0;
      galinha.vy = 0;
      galinha.noChao = true;
    }
    atualizarPosicaoGalinha();
  }

  // Movimento dos carros
  carros.forEach((carro) => {
    carro.x += carro.velocidade * carro.direcao * deltaSegundos;
    // Se sair da tela, reposiciona do outro lado
    if (carro.direcao === 1 && carro.x > largura) {
      carro.x = -carro.largura;
    } else if (carro.direcao === -1 && carro.x < -carro.largura) {
      carro.x = largura;
    }
    carro.el.style.left = carro.x + "px";
  });

  // Verifica coleta de óleo
  oleos.forEach((oleo) => {
    if (oleo.coletado) return;
    // Calcula distância entre centro dos objetos
    const galinhaCentroX = galinha.x + galinha.largura / 2;
    const galinhaCentroY = altura - 50 - galinha.y - galinha.altura / 2;
    const oleoCentroX = oleo.x + oleo.largura / 2;
    const oleoCentroY = oleo.y + oleo.altura / 2;

    const dx = Math.abs(galinhaCentroX - oleoCentroX);
    const dy = Math.abs(galinhaCentroY - oleoCentroY);

    if (dx < 30 && dy < 30) {
      oleo.coletado = true;
      oleo.el.remove();
      oleoColetado++;
      hudOleo.textContent = oleoColetado;

      // Fica "frita" ao juntar óleo suficiente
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

  // Verifica colisão com carros
  const galinhaCentroX = galinha.x + galinha.largura / 2;
  const galinhaCentroY = altura - 50 - galinha.y - galinha.altura / 2;

  for (const carro of carros) {
    const carroCentroX = carro.x + carro.largura / 2;
    const carroCentroY = carro.y + carro.altura / 2;

    const dx = Math.abs(galinhaCentroX - carroCentroX);
    const dy = Math.abs(galinhaCentroY - carroCentroY);

    // Colisão simples por caixa
    if (dx < (galinha.largura + carro.largura) / 2 - 6 &&
        dy < (galinha.altura + carro.altura) / 2 - 6) {
      perderFase();
      return;
    }
  }

  // Verifica se chegou ao galo (lado direito)
  const distanciaGalo = Math.abs(galinha.x - (largura - 60));
  if (distanciaGalo < 40) {
    concluirFase();
    return;
  }
}

// ---------- Loop principal ----------
function loop(tempoAgora) {
  if (!rodando) return;

  if (!ultimoTempo) ultimoTempo = tempoAgora;
  let delta = (tempoAgora - ultimoTempo) / 1000;
  // Limita o delta para evitar saltos grandes (ex: ao trocar de aba)
  if (delta > 0.1) delta = 0.1;
  ultimoTempo = tempoAgora;

  atualizarJogo(delta);

  animationId = requestAnimationFrame(loop);
}

// ---------- Início / fim de fase ----------
function iniciarFase() {
  mostrarTela(telaJogo);

  // Pequeno atraso para garantir que a área tenha tamanho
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

  // Pontuação: cada óleo vale 10 pontos, bônus de fritura vale 30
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

  // Avisa o portal que o jogo terminou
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

  // Limpa elementos
  carros.forEach((c) => c.el.remove());
  oleos.forEach((o) => o.el.remove());
  carros = [];
  oleos = [];

  iniciarFase();
}

// ---------- Eventos de entrada ----------
// Botão de pular
botaoPular.addEventListener("click", pular);

// Tocar/clicar na área do jogo também pula (para celular e desktop)
areaJogo.addEventListener("pointerdown", (evento) => {
  evento.preventDefault();
  pular();
});

// Tecla espaço também pula (acessibilidade no computador)
window.addEventListener("keydown", (evento) => {
  if (evento.code === "Space" || evento.key === " ") {
    evento.preventDefault();
    pular();
  }
});

// Botões das telas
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

// ---------- Ajuste ao redimensionar ----------
// Reposiciona a galinha e o galo se a tela mudar de tamanho
window.addEventListener("resize", () => {
  if (!rodando) return;
  const altura = ALTURA_AREA();
  const largura = LARGURA_AREA();
  atualizarPosicaoGalinha();
  if (elementoGalo) {
    elementoGalo.style.right = "16px";
    elementoGalo.style.bottom = "160px";
  }
  // Reposiciona carros que ficaram fora da tela
  carros.forEach((carro) => {
    if (carro.x > largura) carro.x = -carro.largura;
    if (carro.x < -carro.largura) carro.x = largura;
  });
});