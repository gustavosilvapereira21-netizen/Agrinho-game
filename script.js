const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Estado do Jogo
let pibGeral = 25; 
let nivelAtual = 1;
let gameRunning = false;
let sustentabilidade = 100; 
let degradacao = 0;
let techsColetadas = 0;

// Skins
let skinsDesbloqueadas = [true, false, false];
let skinEquipada = 0;
const coresSkins = ["#c62828", "#2e7d32", "#00b0ff"];

// Jogador
const player = { x: 425, y: 440, size: 24, speed: 5.2, angle: 0 };
const keys = {};
let tirosJogador = [];

// Inimigos e Tiros
let inimigos = [];
let tirosInimigos = [];

// Estrutura Dinâmica dos Chefes
const boss = { 
    x: 425, y: 120, width: 120, height: 120, 
    vidaMax: 200, vida: 200, speedX: 3.5, 
    ativo: false, cooldownAtaque: 0, tempoInvocacao: 0,
    tipo: "", texto: "", corPrincipal: "#4e342e", corOlhos: "#ff0000"
};

// Definição Completa das 10 Fases
const infoFases = {
    1: { nome: "Fase 1: O Despertar Tecnológico", corFundo: "#558b2f", desc: "Colete as 4 esferas de bio-tecnologia para iniciar a transição agrícola segura." },
    2: { nome: "Fase 2: Ameaça Nitrogênio", corFundo: "#4e7037", desc: "Pulverizadores químicos começam a patrulhar o solo despejando excessos de defensivos industriais." },
    3: { nome: "Fase 3: Erosão Mecânica", corFundo: "#5d5336", desc: "Retro-escavadeiras avançam gerando compactação do solo e destruição de matas ciliares. Desvie!" },
    4: { nome: "Fase 4: MINI-CHEFE - O Desertificador Hidrológico", corFundo: "#283593", desc: "PRIMEIRO CHEFE! Um super caminhão de drenagem abusiva está exaurindo os mananciais locais. Use ENTER para destruí-lo com bio-estabilizadores!" },
    5: { nome: "Fase 5: Avanço Industrial", corFundo: "#4a5d4e", desc: "A agricultura unconventional acelera o ritmo. Novos caminhões de desperdício de água potável se unem à patrulha." },
    6: { nome: "Fase 6: Monocultura Estéril", corFundo: "#424242", desc: "A velocidade e cadência das máquinas convencionais aumentou. Recupere as tecnologias essenciais antes do esgotamento." },
    7: { nome: "Fase 7: MINI-CHEFE - O Triturador Florestal", corFundo: "#3e2723", desc: "SEGUNDO CHEFE! Uma mega colheitadeira industrial que destrói a biodiversidade e atira estilhaços de desmatamento pesado. Acabe com ela!" },
    8: { nome: "Fase 8: Terras Inférteis", corFundo: "#2e2725", desc: "O solo está exausto. A perda passiva de integridade é maior nesta zona. Mova-se rápido e garanta os bio-reparadores." },
    9: { nome: "Fase 9: Véspera do Colapso", corFundo: "#1c1c24", desc: "Última fase de coleta antes do núcleo da poluição. Todas as frotas inimigas estão em capacidade máxima." },
    10: { nome: "Fase 10: CHEFE FINAL - O Fértil-Monstro N-P-K", corFundo: "#140f0d", desc: "CONFRONTO FINAL! O super-concentrado de contaminação química e erosão ganhou vida. Ele invoca todas as classes de máquinas ao mesmo tempo. Salve o bioma!" }
};

window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter' && gameRunning) {
        tirosJogador.push({ x: player.x, y: player.y - 15, speed: 9.5 });
    }
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

let elementosTerreno = [];

function atualizarInterfaceSkins() {
    for(let i = 0; i < skinsDesbloqueadas.length; i++) {
        const card = document.getElementById(`skin-${i}`);
        const btn = document.getElementById(`btn-skin-${i}`);
        card.classList.remove('selected');
        if(skinEquipada === i) card.classList.add('selected');

        if(i > 0) {
            if(skinsDesbloqueadas[i]) {
                btn.innerText = "Utilizar";
                btn.onclick = (function(idx) { return function() { selecionarSkin(idx); } })(i);
                btn.disabled = false;
            } else {
                btn.disabled = pibGeral < (i === 1 ? 50 : 90);
            }
        }
    }
}

function comprarSkin(id, custo) {
    if(pibGeral >= custo && !skinsDesbloqueadas[id]) {
        pibGeral -= custo;
        skinsDesbloqueadas[id] = true;
        skinEquipada = id;
        atualizarHUD();
        atualizarInterfaceSkins();
    }
}

function selecionarSkin(id) {
    if(skinsDesbloqueadas[id]) {
        skinEquipada = id;
        atualizarInterfaceSkins();
    }
}

function gerarFase(nivel) {
    player.x = 425; player.y = 440;
    tirosJogador = []; tirosInimigos = []; inimigos = [];
    boss.ativo = false; boss.tempoInvocacao = 0;
    document.getElementById('boss-bar-container').style.display = 'none';

    if (nivel === 1 || nivel === 2 || nivel === 3 || nivel === 5 || nivel === 6 || nivel === 8 || nivel === 9) {
        if (nivel >= 2) {
            inimigos.push({ x: 150, y: 160, vx: 2.2 + nivel*0.3, vy: 0, tipo: "quimico", cooldown: 0, cor: "#ab47bc", texto: "Pulverizador Químico", vida: 1 });
            inimigos.push({ x: 700, y: 220, vx: -(2.2 + nivel*0.3), vy: 0, tipo: "quimico", cooldown: 25, cor: "#ab47bc", texto: "Pulverizador Químico", vida: 1 });
        }
        if (nivel >= 3) {
            inimigos.push({ x: 250, y: 100, vx: 0, vy: 2 + nivel*0.3, tipo: "predador", cooldown: 15, cor: "#d84315", texto: "Escavadeira Solo", vida: 1 });
        }
        if (nivel >= 5) {
            inimigos.push({ x: 600, y: 280, vx: -(1.8 + nivel*0.3), vy: 0, tipo: "hidrico", cooldown: 40, cor: "#0288d1", texto: "Dreno Hídrico Abusivo", vida: 1 });
        }

        elementosTerreno = [
            { x: 180, y: 150, tipo: 'acidificacao', text: 'Zonas Ácidas', cor: '#8d6e63', tamanho: 65 },
            { x: 680, y: 190, tipo: 'poluicao', text: 'Eutrofização Hídrica', cor: '#37474f', tamanho: 70 },
            
            { x: 120, y: 80, tipo: 'tech', coletado: false, cor: '#00ffff' },
            { x: 730, y: 120, tipo: 'tech', coletado: false, cor: '#00ff00' },
            { x: 140, y: 290, tipo: 'tech', coletado: false, cor: '#ff4081' },
            { x: 450, y: 320, tipo: 'tech', coletado: false, cor: '#ff9100' }
        ];
    } 
    else {
        elementosTerreno = [];
        boss.ativo = true;
        document.getElementById('boss-bar-container').style.display = 'block';

        if (nivel === 4) {
            boss.tipo = "hidrico";
            boss.texto = "DESERTIFICADOR HIDROLÓGICO";
            boss.vidaMax = 180;
            boss.speedX = 3.2;
            boss.corPrincipal = "#1a237e";
            boss.corOlhos = "#00e5ff";
            document.getElementById('boss-title-text').innerText = `⚠️ ALERTA: ${boss.texto}`;
            invocarCapangaEspecifico("hidrico");
        } 
        else if (nivel === 7) {
            boss.tipo = "predador";
            boss.texto = "TRITURADOR FLORESTAL";
            boss.vidaMax = 250;
            boss.speedX = 4.0;
            boss.corPrincipal = "#3e2723";
            boss.corOlhos = "#ff6d00";
            document.getElementById('boss-title-text').innerText = `⚠️ ALERTA: ${boss.texto}`;
            invocarCapangaEspecifico("predador");
            invocarCapangaEspecifico("quimico");
        } 
        else if (nivel === 10) {
            boss.tipo = "supremo";
            boss.texto = "FÉRTIL-MONSTRO N-P-K";
            boss.vidaMax = 350;
            boss.speedX = 4.5;
            boss.corPrincipal = "#212121";
            boss.corOlhos = "#ff1744";
            document.getElementById('boss-title-text').innerText = `🔥 SUPREMO: ${boss.texto}`;
            invocarCapangaEspecifico("hidrico");
            invocarCapangaEspecifico("predador");
            invocarCapangaEspecifico("quimico");
        }
        
        boss.vida = boss.vidaMax;
        document.getElementById('boss-bar').style.width = '100%';
    }
}

function invocarCapangaEspecifico(tipo) {
    if (inimigos.length >= 6) return;
    let novoInim = {
        x: Math.random() * 650 + 100,
        y: 200 + Math.random() * 100,
        vx: (Math.random() > 0.5 ? 2.5 : -2.5),
        vy: (tipo === "predador" ? 1.5 : 0),
        tipo: tipo,
        cooldown: Math.random() * 25,
        vida: 20
    };

    if (tipo === "quimico") { novoInim.cor = "#ab47bc"; novoInim.texto = "Frota Química"; }
    else if (tipo === "predador") { novoInim.cor = "#d84315"; novoInim.texto = "Frota Compactadora"; }
    else { novoInim.cor = "#0288d1"; novoInim.texto = "Frota Desperdício"; }

    inimigos.push(novoInim);
}

function abrirMenu() {
    gameRunning = false;
    const modal = document.getElementById('menu-modal');
    const title = document.getElementById('menu-title');
    const text = document.getElementById('menu-text');
    const btn = document.getElementById('start-btn');

    modal.classList.remove('hidden');
    atualizarInterfaceSkins();

    if (nivelAtual <= 10) {
        title.innerText = infoFases[nivelAtual].nome;
        text.innerText = infoFases[nivelAtual].desc;
        btn.innerText = (nivelAtual===4||nivelAtual===7||nivelAtual===10) ? "INICIAR BATALHA DE CHEFE" : `Entrar na Fase ${nivelAtual}`;
    } else {
        title.innerText = "🏆 Hegemonia e Sustentabilidade Total!";
        text.innerText = `Épico! Você superou as 10 fases, derrotou os 3 grandes chefes mecânicos e implementou a agricultura regenerativa perfeita! PIB Verde Final: $${pibGeral.toFixed(1)}B.`;
        btn.innerText = "Reiniciar Campanha";
        nivelAtual = 1; pibGeral = 25;
    }
}

function iniciarNivel() {
    document.getElementById('menu-modal').classList.add('hidden');
    gerarFase(nivelAtual);
    techsColetadas = 0;
    sustentabilidade = 100; 
    degradacao = 0;
    gameRunning = true;
    atualizarHUD();
    gameLoop();
}

function reiniciarJogoTodo() {
    nivelAtual = 1; pibGeral = 25;
    document.getElementById('lose-modal').classList.add('hidden');
    abrirMenu();
}

function atualizarHUD() {
    document.getElementById('level-val').innerText = nivelAtual;
    document.getElementById('pib-val').innerText = pibGeral.toFixed(1);
    document.getElementById('sust-val').innerText = Math.max(0, sustentabilidade).toFixed(0);
    document.getElementById('deg-val').innerText = Math.min(100, degradacao).toFixed(0);
    document.getElementById('tech-val').innerText = boss.ativo ? "Chefe!" : `${techsColetadas}/4`;
    document.getElementById('player-life-bar').style.width = `${Math.max(0, sustentabilidade)}%`;
}

function update() {
    if (!gameRunning) return;

    if (keys['arrowup'] || keys['w']) { player.y -= player.speed; player.angle = Math.PI * 1.5; }
    if (keys['arrowdown'] || keys['s']) { player.y += player.speed; player.angle = Math.PI * 0.5; }
    if (keys['arrowleft'] || keys['a']) { player.x -= player.speed; player.angle = Math.PI; }
    if (keys['arrowright'] || keys['d']) { player.x += player.speed; player.angle = 0; }

    if (player.x < 15) player.x = 15; if (player.x > canvas.width - 15) player.x = canvas.width - 15;
    if (player.y < 15) player.y = 15; if (player.y > canvas.height - 15) player.y = canvas.height - 15;

    degradacao += boss.ativo ? 0.09 : 0.02 + (nivelAtual * 0.01);
    if (degradacao > 100) degradacao = 100;

    inimigos.forEach(inimigo => {
        inimigo.x += inimigo.vx;
        inimigo.y += inimigo.vy;

        if (inimigo.vx !== 0 && (inimigo.x < 40 || inimigo.x > canvas.width - 40)) inimigo.vx *= -1;
        
        let limiteInferior = boss.ativo ? 400 : canvas.height - 180;
        let limiteSuperior = boss.ativo ? 210 : 50;
        if (inimigo.vy !== 0 && (inimigo.y < limiteSuperior || inimigo.y > limiteInferior)) inimigo.vy *= -1;

        inimigo.cooldown++;
        if (inimigo.cooldown >= 75 - (nivelAtual * 3.5)) {
            inimigo.cooldown = 0;
            
            if (inimigo.tipo === "quimico") {
                tirosInimigos.push({ x: inimigo.x, y: inimigo.y + 15, vy: 4.8, vx: 0, cor: "#d500f9" });
            } else if (inimigo.tipo === "predador") {
                let angulo = Math.atan2(player.y - inimigo.y, player.x - inimigo.x);
                tirosInimigos.push({ x: inimigo.x, y: inimigo.y, vx: Math.cos(angulo) * 4.6, vy: Math.sin(angulo) * 4.6, cor: "#ff6d00" });
            } else if (inimigo.tipo === "hidrico") {
                tirosInimigos.push({ x: inimigo.x, y: inimigo.y + 10, vy: 4, vx: -1.2, cor: "#00b0ff" });
                tirosInimigos.push({ x: inimigo.x, y: inimigo.y + 10, vy: 4, vx: 1.2, cor: "#00b0ff" });
            }
        }
    });

    for (let i = tirosInimigos.length - 1; i >= 0; i--) {
        let t = tirosInimigos[i];
        t.x += t.vx || 0;
        t.y += t.vy;

        let distPlayer = Math.hypot(player.x - t.x, player.y - t.y);
        if (distPlayer < player.size / 2 + 6) {
            sustentabilidade -= boss.ativo ? 5 : 9; 
            tirosInimigos.splice(i, 1);
            continue;
        }

        if (t.y > canvas.height || t.y < 0 || t.x > canvas.width || t.x < 0) {
            tirosInimigos.splice(i, 1);
        }
    }

    for (let i = tirosJogador.length - 1; i >= 0; i--) {
        let tj = tirosJogador[i];
        tj.y -= tj.speed;
        let tiroUsado = false;

        for (let j = inimigos.length - 1; j >= 0; j--) {
            let inim = inimigos[j];
            if (Math.hypot(tj.x - inim.x, tj.y - inim.y) < 22) {
                inim.vida -= 5;
                pibGeral += 0.7;
                tirosJogador.splice(i, 1);
                tiroUsado = true;

                if (inim.vida <= 0) {
                    inimigos.splice(j, 1);
                    sustentabilidade = Math.min(100, sustentabilidade + 5); 
                }
                break;
            }
        }

        if (tiroUsado) continue;

        if (boss.ativo && tj.x > boss.x - boss.width/2 && tj.x < boss.x + boss.width/2 &&
            tj.y > boss.y - boss.height/2 && tj.y < boss.y + boss.height/2) {
            
            boss.vida -= 5;
            pibGeral += 2.2; 
            document.getElementById('boss-bar').style.width = `${(boss.vida / boss.vidaMax) * 100}%`;
            tirosJogador.splice(i, 1);
            continue;
        }

        if (tj.y < 0) tirosJogador.splice(i, 1);
    }

    if (!boss.ativo) {
        elementosTerreno.forEach(el => {
            let dist = Math.hypot(player.x - el.x, player.y - el.y);
            if (el.tipo === 'tech' && !el.coletado) {
                if (dist < player.size + 12) {
                    el.coletado = true;
                    techsColetadas++;
                    pibGeral += 15;
                    sustentabilidade = Math.min(100, sustentabilidade + 15);
                }
            } else if (el.tipo !== 'tech') {
                if (dist < el.tamanho) sustentabilidade -= 0.18; 
            }
        });

        if (techsColetadas === 4) {
            gameRunning = false;
            nivelAtual++;
            abrirMenu();
        }
    } 
    else {
        boss.x += boss.speedX;
        if (boss.x - boss.width/2 < 40 || boss.x + boss.width/2 > canvas.width - 40) boss.speedX *= -1;

        boss.cooldownAtaque++;
        
        if (boss.tipo === "hidrico" && boss.cooldownAtaque % 50 === 0) {
            tirosInimigos.push({ x: boss.x - 30, y: boss.y + 40, vy: 4.5, vx: -1.5, cor: "#00b0ff" });
            tirosInimigos.push({ x: boss.x + 30, y: boss.y + 40, vy: 4.5, vx: 1.5, cor: "#00b0ff" });
        } 
        else if (boss.tipo === "predador" && boss.cooldownAtaque % 45 === 0) {
            let angulo = Math.atan2(player.y - boss.y, player.x - boss.x);
            tirosInimigos.push({ x: boss.x, y: boss.y + 30, vx: Math.cos(angulo) * 5, vy: Math.sin(angulo) * 5, cor: "#ff6d00" });
        } 
        else if (boss.tipo === "supremo" && boss.cooldownAtaque % 35 === 0) {
            tirosInimigos.push({ x: boss.x - 45, y: boss.y + 45, vy: 4.8, vx: -1.2, cor: "#e65100" });
            tirosInimigos.push({ x: boss.x, y: boss.y + 45, vy: 5.5, vx: 0, cor: "#ff1744" });
            tirosInimigos.push({ x: boss.x + 45, y: boss.y + 45, vy: 4.8, vx: 1.2, cor: "#d500f9" });
        }

        boss.tempoInvocacao++;
        let cadenciaInvocacao = boss.tipo === "supremo" ? 220 : 320;
        if (boss.tempoInvocacao >= cadenciaInvocacao) {
            boss.tempoInvocacao = 0;
            let listaCapangas = ["quimico", "predador", "hidrico"];
            let aleatorio = listaCapangas[Math.floor(Math.random() * listaCapangas.length)];
            invocarCapangaEspecifico(aleatorio);
        }

        if (boss.vida <= 0) {
            gameRunning = false;
            nivelAtual++;
            abrirMenu();
        }
    }

    atualizarHUD();

    if (sustentabilidade <= 0 || degradacao >= 100) {
        gameRunning = false;
        document.getElementById('lose-reason').innerText = boss.ativo 
            ? `Você foi derrotado sob a pressão do chefe: ${boss.texto}.` 
            : "Os impactos acumulados destruíram a integridade estrutural do seu trator eco-friendly.";
        document.getElementById('lose-modal').classList.remove('hidden');
    }
}

function draw() {
    ctx.clearRect(0,0, canvas.width, canvas.height);
    ctx.fillStyle = infoFases[nivelAtual > 10 ? 10 : nivelAtual].corFundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    elementosTerreno.forEach(el => {
        if (el.tipo === 'tech' && !el.coletado) {
            ctx.fillStyle = el.cor;
            ctx.beginPath(); ctx.arc(el.x, el.y, 14, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        } else if (el.tipo !== 'tech') {
            ctx.fillStyle = el.cor; ctx.globalAlpha = 0.45;
            ctx.beginPath(); ctx.arc(el.x, el.y, el.tamanho, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1.0; ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "11px Arial"; ctx.textAlign = "center";
            ctx.fillText(el.text, el.x, el.y);
        }
    });

    inimigos.forEach(m => {
        ctx.fillStyle = m.cor;
        ctx.fillRect(m.x - 18, m.y - 12, 36, 24);
        ctx.fillStyle = "#111";
        ctx.fillRect(m.x - 6, m.y - 6, 12, 12);
        
        if (boss.ativo) {
            ctx.fillStyle = "#333"; ctx.fillRect(m.x - 15, m.y - 20, 30, 4);
            ctx.fillStyle = "#ff5252"; ctx.fillRect(m.x - 15, m.y - 20, (m.vida / 20) * 30, 4);
        }
    });

    tirosInimigos.forEach(t => {
        ctx.fillStyle = t.cor;
        ctx.beginPath(); ctx.arc(t.x, t.y, 6, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = "#00e5ff";
    tirosJogador.forEach(t => {
        ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI * 2); ctx.fill();
    });

    if (boss.ativo) {
        ctx.fillStyle = boss.corPrincipal; 
        ctx.fillRect(boss.x - boss.width/2, boss.y - boss.height/2, boss.width, boss.height);
        
        ctx.fillStyle = boss.corOlhos;
        ctx.fillRect(boss.x - 38, boss.y - 25, 22, 22);
        ctx.fillRect(boss.x + 16, boss.y - 25, 22, 22);
        
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Arial"; ctx.textAlign = "center";
        ctx.fillText(boss.texto, boss.x, boss.y + 30);
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = coresSkins[skinEquipada];
    ctx.fillRect(-18, -12, 30, 24);
    ctx.fillStyle = "#e0f7fa"; ctx.fillRect(-3, -7, 10, 14); 
    ctx.fillStyle = "#111"; 
    ctx.fillRect(-15, -15, 9, 4); ctx.fillRect(-15, 11, 9, 4);
    ctx.restore();
}

function gameLoop() {
    if (!gameRunning) return;
    update();
    draw();
    requestAnimationFrame(gameLoop);
}