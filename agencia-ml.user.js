// ==UserScript==
// @name         Bipador - Prateleira na bipagem do ML Places
// @namespace    https://saulosncm.github.io/bipador/
// @version      1.0.0
// @description  Ao bipar o pacote no site do ML Places, abre um campo para bipar a prateleira e salva na mesma planilha do Bipador.
// @match        https://places.mercadolivre.com.br/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @updateURL    https://raw.githubusercontent.com/saulosncm/bipador/main/agencia-ml.user.js
// @downloadURL  https://raw.githubusercontent.com/saulosncm/bipador/main/agencia-ml.user.js
// ==/UserScript==

/*
 * Como funciona:
 *  1. O leitor "digita" o codigo do pacote e termina com Enter. O ML processa normalmente
 *     (este script NAO bloqueia nem altera nada da pagina).
 *  2. Logo depois aparece o painel "Prateleira?" no canto da tela.
 *  3. Bipe o QR da prateleira: valida, salva em segundo plano (mesmo Apps Script do Bipador)
 *     e o painel fecha na hora, devolvendo o foco ao campo do ML.
 *  Esc = cancela (o pacote fica so no ML).
 */
(function () {
  'use strict';

  var URL_PADRAO = 'https://script.google.com/macros/s/AKfycbxdkNwsKkDTm6pPk-8mI2oirJ0Qtf-oDyeW-8d0rxnYDVWb8FG1F239wT0cfkejSAIO/exec';
  var OPERADORES = ['Saulo', 'Rafael', 'Rebecca', 'Caio', 'Rosimere'];
  var PRATELEIRAS = [];
  var i;
  for (i = 1; i <= 42; i++) PRATELEIRAS.push('(L2) Prat ' + i);
  for (i = 60; i <= 64; i++) PRATELEIRAS.push('(L1) Prat ' + i);
  PRATELEIRAS.push('(L2) Gond 1', '(L2) Gond 3', '(L2) Gond 2', '(L2) Gond 4', '(L2) Gond 5',
    '(L2) Gond 6', '(L2) Gond 7', '(L2) Chao', '(L1) Chao', '(L2) Parede', '(L2) Pre Triagem');

  var RE_PACOTE = /^\d{8,15}$/;   // codigo de pacote bipado (so digitos)
  var GAP_MAX_MS = 60;            // leitor digita muito mais rapido que uma pessoa
  var ATRASO_PAINEL_MS = 150;     // deixa o ML tratar o Enter primeiro

  function chave(s) { return String(s).trim().toLowerCase().replace(/\s+/g, ' '); }
  var MAPA = {};
  PRATELEIRAS.forEach(function (p) { MAPA[chave(p)] = p; });
  function canonica(v) { return MAPA[chave(v)] || null; }

  // ---------- armazenamento (Tampermonkey, com fallback para localStorage) ----------
  function getV(k, d) {
    try { if (typeof GM_getValue === 'function') return GM_getValue(k, d); } catch (e) {}
    var v = localStorage.getItem('bipador-ml-' + k); return v === null ? d : JSON.parse(v);
  }
  function setV(k, v) {
    try { if (typeof GM_setValue === 'function') return GM_setValue(k, v); } catch (e) {}
    localStorage.setItem('bipador-ml-' + k, JSON.stringify(v));
  }

  var ativo = getV('ativo', true);
  var operador = getV('operador', '');
  var urlScript = getV('url', URL_PADRAO);

  // ---------- som ----------
  var _ac = null;
  function beep(tipo) {
    try {
      _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
      var seq = tipo === 'ok' ? [[880, 0.07]] : tipo === 'warn' ? [[520, 0.12], [520, 0.12]] : [[220, 0.25]];
      var t = _ac.currentTime;
      seq.forEach(function (n, idx) {
        var o = _ac.createOscillator(), g = _ac.createGain();
        o.frequency.value = n[0]; o.connect(g); g.connect(_ac.destination);
        var ini = t + idx * (n[1] + 0.05);
        g.gain.setValueAtTime(0.15, ini); o.start(ini); o.stop(ini + n[1]);
      });
    } catch (e) {}
  }

  // ---------- interface ----------
  var css = document.createElement('style');
  css.textContent =
    '#bpd-painel{position:fixed;right:16px;bottom:16px;z-index:2147483647;width:300px;background:#fff;border:3px solid #3483fa;' +
    'border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);font-family:system-ui,Arial,sans-serif;padding:12px;display:none}' +
    '#bpd-painel .t{font-size:12px;color:#666}#bpd-painel .p{font-size:18px;font-weight:700;margin:2px 0 8px;word-break:break-all}' +
    '#bpd-painel .l{font-size:14px;font-weight:700;color:#2d3277;margin-bottom:4px}' +
    '#bpd-painel input{width:100%;box-sizing:border-box;font-size:18px;padding:10px;border:2px solid #3483fa;border-radius:8px;text-align:center}' +
    '#bpd-painel .e{color:#c92a2a;font-size:13px;min-height:16px;margin-top:6px;font-weight:600}' +
    '#bpd-painel .d{font-size:11px;color:#888;margin-top:4px}' +
    '#bpd-toasts{position:fixed;left:16px;bottom:16px;z-index:2147483647;display:flex;flex-direction:column;gap:6px;font-family:system-ui,Arial,sans-serif}' +
    '.bpd-toast{background:#2b8a3e;color:#fff;padding:8px 12px;border-radius:8px;font-size:13px;box-shadow:0 2px 10px rgba(0,0,0,.3);max-width:320px}' +
    '.bpd-toast.err{background:#c92a2a;cursor:pointer}.bpd-toast.env{background:#555}.bpd-toast.mov{background:#e8590c}';
  document.head.appendChild(css);

  var painel = document.createElement('div');
  painel.id = 'bpd-painel';
  painel.innerHTML = '<div class="t">Pacote bipado</div><div class="p" id="bpd-pac"></div>' +
    '<div class="l">📍 Bipe a prateleira</div><input id="bpd-in" type="text" readonly autocomplete="off">' +
    '<div class="e" id="bpd-err"></div><div class="d">Esc = cancelar (pacote fica só no ML)</div>';
  var toasts = document.createElement('div');
  toasts.id = 'bpd-toasts';
  document.body.appendChild(painel);
  document.body.appendChild(toasts);
  var elPac = painel.querySelector('#bpd-pac');
  var elIn = painel.querySelector('#bpd-in');
  var elErr = painel.querySelector('#bpd-err');

  // ---------- estado ----------
  var buf = '', ultimoTs = 0;
  var pendente = null;      // pacote aguardando prateleira
  var focoAnterior = null;

  function abrirPainel(pacote) {
    if (!operador) {
      var n = window.prompt('Quem esta operando? Digite exatamente um destes nomes:\n' + OPERADORES.join(', '), '');
      n = (n || '').trim();
      if (!n) return;
      operador = n; setV('operador', operador);
    }
    if (pendente && pendente !== pacote) toast('Pacote ' + pendente + ' ficou SEM prateleira', 'mov');
    pendente = pacote;
    focoAnterior = document.activeElement;
    elPac.textContent = pacote;
    elIn.value = ''; elErr.textContent = '';
    painel.style.display = 'block';
  }

  function fecharPainel() {
    pendente = null; painel.style.display = 'none';
    elIn.value = ''; elErr.textContent = '';
    try { if (focoAnterior && focoAnterior.focus) focoAnterior.focus(); } catch (e) {}
    focoAnterior = null;
  }

  function toast(txt, cls, onclick) {
    var d = document.createElement('div');
    d.className = 'bpd-toast ' + (cls || '');
    d.textContent = txt;
    if (onclick) d.addEventListener('click', onclick);
    toasts.appendChild(d);
    if (cls !== 'err') setTimeout(function () { d.remove(); }, 6000);
    return d;
  }

  // ---------- envio (segundo plano) ----------
  function post(payload, cb) {
    var corpo = JSON.stringify(payload);
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'POST', url: urlScript, data: corpo,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, timeout: 30000,
        onload: function (r) { try { cb(null, JSON.parse(r.responseText)); } catch (e) { cb('Resposta invalida'); } },
        onerror: function () { cb('Sem conexao'); }, ontimeout: function () { cb('Tempo esgotado'); }
      });
    } else {
      fetch(urlScript, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: corpo })
        .then(function (r) { return r.json(); }).then(function (j) { cb(null, j); })
        .catch(function (e) { cb(String(e)); });
    }
  }

  function enviar(pacote, prateleira, tentativa, t) {
    t = t || toast('⏳ ' + pacote + ' → ' + prateleira, 'env');
    post({ pacote: pacote, prateleira: prateleira, operador: operador }, function (err, j) {
      if (!err && j && j.ok) {
        t.className = 'bpd-toast' + (j.moved ? ' mov' : '');
        t.textContent = '✅ ' + pacote + ' → ' + prateleira + (j.moved && j.prateleiraAnterior ? ' (estava em ' + j.prateleiraAnterior + ')' : '');
        if (j.moved) beep('warn');
        setTimeout(function () { t.remove(); }, 6000);
        return;
      }
      var motivo = err || (j && j.erro) || 'erro';
      if ((tentativa || 1) < 3) {
        setTimeout(function () { enviar(pacote, prateleira, (tentativa || 1) + 1, t); }, 3000 * (tentativa || 1));
        return;
      }
      beep('err');
      t.className = 'bpd-toast err';
      t.textContent = '❌ ' + pacote + ' NÃO salvou (' + motivo + '). Clique para reenviar';
      t.onclick = function () { t.className = 'bpd-toast env'; enviar(pacote, prateleira, 1, t); };
    });
  }

  // ---------- teclado ----------
  function confirmarPrateleira() {
    var v = elIn.value.trim();
    if (!v) return;
    // Bipou outro pacote em vez da prateleira: troca o pacote pendente
    if (RE_PACOTE.test(v)) { var novo = v; fecharPainelSemFoco(); abrirPainel(novo); beep('warn'); return; }
    var p = canonica(v);
    if (!p) {
      elErr.textContent = 'Prateleira inválida: ' + v;
      elIn.value = ''; beep('err'); return;
    }
    var pac = pendente;
    beep('ok');
    fecharPainel();
    enviar(pac, p, 1);
  }
  function fecharPainelSemFoco() { pendente = null; painel.style.display = 'none'; elIn.value = ''; }

  document.addEventListener('keydown', function (e) {
    if (!ativo) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Painel aberto: este script assume o teclado (o foco do ML pode "roubar" as teclas)
    if (pendente) {
      if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); confirmarPrateleira(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fecharPainel(); }
      else if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); elIn.value = elIn.value.slice(0, -1); }
      else if (e.key.length === 1) { e.preventDefault(); e.stopImmediatePropagation(); elIn.value += e.key; elErr.textContent = ''; }
      return;
    }

    // Painel fechado: apenas observa a rajada do leitor (nao bloqueia nada)
    var agora = Date.now();
    if (e.key === 'Enter') {
      var cod = buf; buf = '';
      if (RE_PACOTE.test(cod)) setTimeout(function () { abrirPainel(cod); }, ATRASO_PAINEL_MS);
      return;
    }
    if (e.key.length !== 1) return;
    if (agora - ultimoTs > GAP_MAX_MS) buf = '';   // digitacao humana: recomeca
    buf += e.key; ultimoTs = agora;
  }, true);

  // ---------- menu do Tampermonkey ----------
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Trocar operador', function () {
      var n = window.prompt('Operador (' + OPERADORES.join(', ') + '):', operador);
      if (n && n.trim()) { operador = n.trim(); setV('operador', operador); }
    });
    GM_registerMenuCommand('Ligar/Desligar prateleira no ML', function () {
      ativo = !ativo; setV('ativo', ativo); toast(ativo ? 'Prateleira no ML: LIGADO' : 'Prateleira no ML: DESLIGADO');
    });
    GM_registerMenuCommand('Alterar URL do script', function () {
      var u = window.prompt('URL do Apps Script (/exec):', urlScript);
      if (u && u.trim()) { urlScript = u.trim(); setV('url', urlScript); }
    });
  }
})();
