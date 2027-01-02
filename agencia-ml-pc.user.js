// ==UserScript==
// @name         Bipador PC - Prateleira na bipagem do ML Places (computador)
// @namespace    https://saulosncm.github.io/bipador/pc
// @version      1.52.0
// @description  Versao para COMPUTADOR (Chrome + leitor Bluetooth/USB): bipe a prateleira para fixa-la e depois os pacotes no ML Places; salva na planilha do Bipador.
// @match        https://places.mercadolivre.com.br/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @updateURL    https://raw.githubusercontent.com/saulosncm/bipador/main/agencia-ml-pc.user.js
// @downloadURL  https://raw.githubusercontent.com/saulosncm/bipador/main/agencia-ml-pc.user.js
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
    '(L2) Gond 6', '(L2) Gond 7', '(L2) Chao', '(L1) Chao', '(L2) Parede', '(L2) Pre Triagem', '(L2) Drop / Vencidos');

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
  var VERSAO = ''; try { VERSAO = String(GM_info.script.version || ''); } catch (e) {}   // vem do cabecalho do script (atualiza sozinha a cada versao)
  var operador = getV('operador', '') || 'ML Places';   // sem pedir nome; troque pelo menu se quiser
  var urlScript = getV('url', URL_PADRAO);
  var modo = getV('modo', 'fixa') === 'alternado' ? 'alternado' : 'fixa';   // fixa: escolhe a prateleira e bipa varios pacotes | alternado: pacote, prateleira, pacote, prateleira
  var dropTipo = getV('dropTipo', 'drop'); if (!/^(drop|dropoff|devolucao|troca)$/.test(dropTipo)) dropTipo = 'drop';   // qual dos 3 processos (Drop off | Devolucao | Troca); por enquanto os 3 so abrem a camera
  var drop = getV('drop', false) === true;   // modo DROP OFF / DEVOLUCAO / TROCA: so abre a camera do ML; o script nao grava nada
  var funcao = getV('funcao', 'armazenagem') === 'retirada' ? 'retirada' : 'armazenagem';   // armazenagem: guarda o pacote na prateleira | retirada: mostra a prateleira do pacote
  var _extra = false; try { _extra = sessionStorage.getItem('bpd-extra') === '1'; } catch (e) {}   // esta guia foi aberta pelo botao "Bipar + 1"
  (function () {   // modo pelo endereco (pagina de escolha de modo): ...#bpd-modo=retirada|fixa|manual|drop  [&bpd-extra=1]
    var m = /[#&]bpd-modo=(retirada|fixa|manual|dropoff|devolucao|troca|drop)/.exec(location.hash), x = /[#&]bpd-extra=1/.test(location.hash);
    if (!m && !x) return;
    if (x) { _extra = true; try { sessionStorage.setItem('bpd-extra', '1'); } catch (e) {} }
    if (m) { var k = m[1]; drop = /^(drop|dropoff|devolucao|troca)$/.test(k); setV('drop', drop); if (drop) { dropTipo = k; setV('dropTipo', k); }
      if (k === 'retirada') funcao = 'retirada'; else { funcao = 'armazenagem'; if (!drop) { modo = k === 'fixa' ? 'fixa' : 'alternado'; setV('modo', modo); } }
      setV('funcao', funcao); }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  })();
  var URL_CONSULTA_PADRAO = 'https://script.google.com/macros/s/AKfycby4eSXUHzaQYzqqzMQEsntzgyBujUF6o2ZGd_6-3pgiN2gCaO0ycC4-zvZ4ODr5UWZxsw/exec';   // script SO DE LEITURA (consulta)
  var urlConsulta = getV('urlConsulta', URL_CONSULTA_PADRAO);
  var HIST = (function () { var h = getV('hist', []); return Array.isArray(h) ? h : []; })();   // ultimos pacotes (so para consulta na tela)
  function salvarHist() { try { if (HIST.length > 40) HIST = HIST.slice(-40); setV('hist', HIST); } catch (e) {} if (typeof lista !== 'undefined' && lista.style.display === 'block') desenharLista(); }
  function addHist(o) { o.t = Date.now(); HIST.push(o); salvarHist(); }
  function setHist(id, ch) { for (var i = HIST.length - 1; i >= 0; i--) if (HIST[i].id === id) { for (var k in ch) HIST[i][k] = ch[k]; break; } salvarHist(); }
  // QR DO CLIENTE (so na Retirada): guarda o codigo lido (ex.: LONA.946191) para saber quais retiradas ficaram sem finalizar no ML.
  var RE_CLIENTE = /(?:^|[^A-Za-z0-9])([A-Z]{3,6}\.\d{4,8})(?![A-Za-z0-9])/;
  var RETS = (function () { var r = getV('rets', []); return Array.isArray(r) ? r : []; })();   // {q,t,pk,pr,st:'aberta'|'ok'|'recusada'|'dispensada',f}
  var RAWS = (function () { var r = getV('raws', []); return Array.isArray(r) ? r : []; })();   // ultimas leituras da camera que NAO casaram (diagnostico)
  var REQS = [];   // ultimas chamadas de rede do ML na Retirada (so na memoria, diagnostico)
  var _qAtual = '', _qAtualTs = 0;
  function syncRets() {   // varias abas abertas: cada uma tem sua copia em memoria; relê do aparelho antes de usar/gravar
    try { var r = getV('rets', null); if (Array.isArray(r)) RETS = r; } catch (e) {}
  }
  function abertas() { syncRets(); return RETS.filter(function (r) { return r.st === 'aberta'; }); }
  function desenharBadge() {
    if (typeof chipL === 'undefined' || !chipL || !chipL.style) return;
    var n = abertas().length;
    chipL.textContent = n ? '📋 ' + n : '📋';
    chipL.style.background = n ? '#e8590c' : 'transparent'; chipL.style.borderRadius = '10px'; chipL.style.padding = n ? '0 7px' : '0 4px';
  }
  function salvarRets() {
    try { var lim = Date.now() - 7 * 86400000; RETS = RETS.filter(function (r) { return r.t > lim; }); if (RETS.length > 80) RETS = RETS.slice(-80); setV('rets', RETS); } catch (e) {}
    desenharBadge(); if (typeof lista !== 'undefined' && lista.style.display === 'block') desenharLista();
  }
  function regCliente(txt, fonte) {
    if (funcao !== 'retirada' || !ativo) return false;
    var m = String(txt || '').match(RE_CLIENTE); if (!m) return false;
    var q = m[1], agora = Date.now(); syncRets();
    // o QR de cada pacote e unico: se este QR ja esta ligado a um pacote (nesta ou em outra guia), NAO abre entrada nova nem vira "QR atual" (evitava gravar o mesmo QR no pacote seguinte)
    for (var j = RETS.length - 1; j >= 0; j--) if (RETS[j].q === q && RETS[j].pk && (RETS[j].st === 'aberta' || RETS[j].st === 'ok') && agora - RETS[j].t < 6 * 3600 * 1000) return true;
    _qAtual = q; _qAtualTs = agora;
    // mesma leitura repetida (camera + chamada de rede da mesma leitura, ou ainda sem pacote ligado). Mesmo QR lido de novo lido de novo pela camera/leitor depois de ligado a um pacote = outro pacote do mesmo cliente: nova entrada (a chamada de rede da mesma leitura, em ate 25 s, nao conta)
    for (var i = RETS.length - 1; i >= 0; i--) if (RETS[i].q === q && RETS[i].st === 'aberta' && ((!RETS[i].pk && agora - RETS[i].t < 30 * 60 * 1000) || (fonte === 'rede' && agora - RETS[i].t < 25 * 1000))) return true;
    RETS.push({ q: q, t: agora, st: 'aberta', f: fonte }); salvarRets();
    toast('📥 QR do cliente guardado: ' + q, 'mov');
    return true;
  }
  function rawLog(txt) {
    if (funcao !== 'retirada') return; txt = String(txt || '').slice(0, 80);
    if (!txt || /^\d{11}$/.test(txt) || RAWS[RAWS.length - 1] === txt) return;
    RAWS.push(txt); if (RAWS.length > 8) RAWS = RAWS.slice(-8); setV('raws', RAWS);
  }
  function vincularRet(pk, pr) {   // liga o pacote (11 digitos) a leitura do QR do cliente mais recente ainda sem pacote
    var agora = Date.now(); syncRets();
    for (var i = RETS.length - 1; i >= 0; i--) { var r = RETS[i];
      if (r.st === 'aberta' && (r.pk === pk || (!r.pk && agora - r.t < 5 * 60 * 1000))) { r.pk = pk; if (pr) r.pr = pr; salvarRets(); return; } }
  }
  function fecharRet(st) {   // a entrega terminou (ou o comprador recusou): tira da lista de abertas
    if (funcao !== 'retirada') return; syncRets(); if (!RETS.length) return;
    var agora = Date.now(), ab = abertas(), alvo = [];
    if (_qAtual && agora - _qAtualTs < 15 * 60 * 1000) alvo = ab.filter(function (r) { return r.q === _qAtual; });
    if (!alvo.length && typeof _ultInfo !== 'undefined' && _ultInfo) alvo = ab.filter(function (r) { return r.pk === _ultInfo.cod; });
    if (!alvo.length) { var u = ab[ab.length - 1]; if (u && agora - u.t < 10 * 60 * 1000) alvo = [u]; }
    if (!alvo.length) return;
    alvo.forEach(function (r) { r.st = st; r.tf = agora; }); salvarRets();
  }
  var FILA = (function () { var f = getV('fila', []); return Array.isArray(f) ? f : []; })();   // envios ainda nao confirmados (guardados no aparelho)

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
    '#bpd-painel{position:fixed;right:8px;bottom:8px;z-index:2147483647;width:min(300px,94vw);background:#fff;border:3px solid #3483fa;' +
    'border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);font-family:system-ui,Arial,sans-serif;padding:12px;display:none}' +
    '#bpd-painel .t{font-size:12px;color:#666}#bpd-painel .p{font-size:18px;font-weight:700;margin:2px 0 8px;word-break:break-all}' +
    '#bpd-painel .l{font-size:14px;font-weight:700;color:#2d3277;margin-bottom:4px}' +
    '#bpd-painel input{width:100%;box-sizing:border-box;font-size:18px;padding:10px;border:2px solid #3483fa;border-radius:8px;text-align:center}' +
    '#bpd-painel select{width:100%;box-sizing:border-box;font-size:16px;padding:10px;margin-top:6px;border:2px solid #3483fa;border-radius:8px;background:#fff}' +
    '#bpd-painel .e{color:#c92a2a;font-size:13px;min-height:16px;margin-top:6px;font-weight:600}' +
    '#bpd-painel .d{font-size:11px;color:#888;margin-top:4px}' +
    '#bpd-toasts{position:fixed;left:16px;bottom:16px;z-index:2147483647;display:flex;flex-direction:column;gap:6px;font-family:system-ui,Arial,sans-serif}' +
    '.bpd-toast{background:#2b8a3e;color:#fff;padding:8px 12px;border-radius:8px;font-size:13px;box-shadow:0 2px 10px rgba(0,0,0,.3);max-width:320px}' +
    '.bpd-toast.err{background:#c92a2a;cursor:pointer}.bpd-toast.env{background:#555}.bpd-toast.mov{background:#e8590c}';
  document.head.appendChild(css);

  var painel = document.createElement('div');
  painel.id = 'bpd-painel';
  painel.innerHTML = '<div class="t">Pacote bipado</div><div class="p" id="bpd-pac"></div>' +
    '<div id="bpd-ops" style="display:none"><div class="l">👤 Quem está operando?</div><div id="bpd-opsb" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div></div>' +
    '<div class="l">📍 Bipe a prateleira</div><div style="display:none"><input id="bpd-in" type="text" readonly tabindex="-1" autocomplete="off"><button id="bpd-ok" type="button" style="padding:0 14px;font-size:16px;font-weight:700;border:0;border-radius:8px;background:#3483fa;color:#fff">OK</button></div>' +
    '<select id="bpd-sel"><option value="">ou toque para escolher…</option></select>' +
    '<div class="e" id="bpd-err"></div><button id="bpd-x" type="button" style="margin-top:8px;width:100%;padding:10px;font-size:15px;font-weight:700;border:2px solid #999;border-radius:8px;background:#f1f3f5;color:#333">✕ Fechar (sem escolher)</button>';
  var toasts = document.createElement('div');
  toasts.id = 'bpd-toasts';
  document.body.appendChild(painel);
  document.body.appendChild(toasts);
  var elPac = painel.querySelector('#bpd-pac');
  var elT = painel.querySelector('.t');
  var chip = document.createElement('div');
  chip.style.cssText = 'position:fixed;top:52px;right:8px;z-index:2147483646;background:#2d3277;color:#fff;border-radius:18px;padding:7px 12px;font:700 13px system-ui,Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;justify-content:flex-end;max-width:94vw';
  var chipTxt = document.createElement('span'), chipX = document.createElement('span'), chipF = document.createElement('span'), chipM = document.createElement('span'), chipFn = document.createElement('span'), chipL = document.createElement('span');
  chipFn.style.cssText = 'background:rgba(255,255,255,.22);border-radius:10px;padding:2px 8px';
  chipM.style.cssText = 'background:rgba(255,255,255,.22);border-radius:10px;padding:2px 8px';
  chipF.style.cssText = 'background:#e8590c;border-radius:10px;padding:2px 8px;display:none';
  chipX.textContent = '✕'; chipX.style.cssText = 'padding:0 4px;opacity:.8';
  // BARRA LATERAL: so o botao 'Voltar ao menu de modos' (SEGURAR 1,5 s; toque rapido nao faz nada). O modo e escolhido na pagina modos.html
  var barra = document.createElement('div'), chipBtn = {};
  barra.style.cssText = 'position:fixed;right:0;top:calc(50% + 50px);z-index:2147483645;display:flex;flex-direction:column;gap:6px;padding:6px 4px 6px 6px;background:rgba(255,255,255,.88);border:1px solid #ccc;border-right:0;border-radius:14px 0 0 14px;box-shadow:0 2px 10px rgba(0,0,0,.3);width:112px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none';
  barra.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  var HOLD_MS = 1500, URL_MENU = 'https://saulosncm.github.io/bipador/modos.html';   // unico botao da barra: volta para a pagina de escolha de modo (segurar 1,5 s)
  [['menu', '🏠', 'Voltar ao menu de modos']].forEach(function (b) {
    var e = document.createElement('div'); e.setAttribute('data-modo', b[0]);
    e.style.cssText = 'position:relative;overflow:hidden;border-radius:10px;border:2px solid #aaa;padding:6px 6px;font:700 11px/1.2 system-ui,Arial,sans-serif;text-align:center;min-height:40px;display:flex;align-items:center;justify-content:center;gap:4px';
    var fill = document.createElement('div'); fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,152,0,.55);pointer-events:none';
    var tx = document.createElement('span'); tx.style.cssText = 'position:relative;pointer-events:none'; tx.textContent = b[1] + ' ' + b[2];
    e.appendChild(fill); e.appendChild(tx);
    var tm = null;
    function parar(curto) { if (tm) { clearTimeout(tm); tm = null; fill.style.transition = 'none'; fill.style.width = '0'; if (curto) toast('Segure ' + (HOLD_MS / 1000).toString().replace('.', ',') + ' s para voltar ao menu', 'mov'); } }
    function iniciar(ev) { ev.preventDefault(); ev.stopPropagation(); if (tm) return; fill.style.transition = 'none'; fill.style.width = '0'; void fill.offsetWidth; fill.style.transition = 'width ' + HOLD_MS + 'ms linear'; fill.style.width = '100%'; tm = setTimeout(function () { tm = null; fill.style.transition = 'none'; fill.style.width = '0'; if (b[0] === 'menu') { location.href = URL_MENU; return; } setModoUso(b[0]); }, HOLD_MS); }
    e.addEventListener('pointerdown', iniciar);
    e.addEventListener('pointerup', function (ev) { ev.stopPropagation(); parar(true); });
    e.addEventListener('pointercancel', function () { parar(false); });
    e.addEventListener('pointerleave', function () { parar(false); });
    chipBtn[b[0]] = e; barra.appendChild(e);
  });
  document.body.appendChild(barra);
  // botao "Bipar + 1": aparece na Retirada depois de ler o QR do cliente; abre uma NOVA guia (na frente) no scanner para ler mais um pacote
  var btnMais = document.createElement('div'), _maisTs = 0;
  btnMais.setAttribute('data-mais', '1'); btnMais.textContent = '➕ Bipar + 1';
  btnMais.style.cssText = 'position:fixed;right:0;top:calc(50% - 10px);z-index:2147483645;display:none;width:112px;box-sizing:border-box;padding:10px 6px;background:#e8590c;color:#fff;border:2px solid #fff;border-right:0;border-radius:14px 0 0 14px;box-shadow:0 2px 10px rgba(0,0,0,.4);font:700 14px/1.2 system-ui,Arial,sans-serif;text-align:center;-webkit-user-select:none;user-select:none';
  function abrirMais() {
    var u = location.origin + '/operations/scanner?external_device=false#bpd-modo=retirada&bpd-extra=1';
    try { if (typeof GM_openInTab === 'function') { GM_openInTab(u, { active: true, insert: true, setParent: true }); toast('Nova guia aberta: bipe o QR do cliente e o próximo pacote', 'env'); return; } } catch (e) {}
    try { window.open(u, '_blank'); } catch (e) {}
  }
  btnMais.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); var a = Date.now(); if (a - _maisTs < 1500) return; _maisTs = a; abrirMais(); });
  document.body.appendChild(btnMais);
  function atualizarMais() {   // aparece na Retirada com QR do cliente lido OU com pacote ja identificado (mesmo se o script nao pegou o QR)
    try { var p = null; try { p = getV('pend', null); } catch (e) {}
      var tem = abertas().length > 0 || !!(p && p.cod && Date.now() - p.ts < 30 * 60 * 1000);
      btnMais.style.display = (funcao === 'retirada' && !drop && tem) ? 'block' : 'none'; } catch (e) {} }
  setInterval(atualizarMais, 1000);
  // guia extra: fecha sozinha 3 s depois de gravar a retirada
  function agendarFecharExtra() { if (!_extra) return; toast('Esta guia extra fecha em 3 s', 'mov'); setTimeout(function () { try { window.close(); } catch (e) {} }, 3000); }
  chipFn.style.display = 'none';
  chip.appendChild(chipFn); chip.appendChild(chipM); chip.appendChild(chipTxt); chipL.textContent = '📋'; chipL.style.cssText = 'padding:0 4px;font-size:15px'; chip.appendChild(chipF); chip.appendChild(chipL); chip.appendChild(chipX); document.body.appendChild(chip);
  // lista dos ultimos pacotes (so aparece ao tocar no 📋; nao pesa: guarda no maximo 40 e so desenha ao abrir)
  var lista = document.createElement('div');
  lista.style.cssText = 'position:fixed;top:130px;right:8px;width:min(360px,94vw);max-height:60vh;overflow:auto;z-index:2147483646;background:#fff;color:#222;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.4);font:13px system-ui,Arial,sans-serif;display:none';
  document.body.appendChild(lista);
  function desenharLista() {
    var h = '<div style="position:sticky;top:0;background:#2d3277;color:#fff;padding:9px 12px;font-weight:700;display:flex;justify-content:space-between;border-radius:12px 12px 0 0"><span>📋 Últimos pacotes <small style="font-weight:400;opacity:.75;font-size:11px">v' + VERSAO + '</small></span><span id="bpd-lx" style="padding:0 6px">✕</span></div>';
    var ab = abertas();
    if (ab.length || funcao === 'retirada') {
      h += '<div style="padding:7px 12px;background:#fff4e6;color:#a84300;font-weight:700">⚠ Retiradas não finalizadas (' + ab.length + ')</div>';
      if (!ab.length) h += '<div style="padding:8px 12px;color:#666">Nenhuma. Quando você ler o QR do cliente e não finalizar, ele aparece aqui.</div>';
      for (var k = ab.length - 1; k >= 0; k--) {
        var r = ab[k], dr = new Date(r.t), hr = ('0' + dr.getHours()).slice(-2) + ':' + ('0' + dr.getMinutes()).slice(-2) + ' ' + ('0' + dr.getDate()).slice(-2) + '/' + ('0' + (dr.getMonth() + 1)).slice(-2);
        h += '<div style="padding:7px 12px;border-top:1px solid #eee;display:flex;justify-content:space-between;gap:8px"><span><b>' + r.q + '</b><br><span style="color:#555">' + (r.pk ? 'pacote ' + r.pk : 'pacote ?') + (r.pr ? ' · ' + r.pr : '') + '</span></span><span style="text-align:right;white-space:nowrap"><span style="color:#888">' + hr + '</span><br><span data-rq="' + r.t + '" style="color:#2b8a3e;font-weight:700;padding:4px 0;display:inline-block">✓ resolvido</span></span></div>';
      }
      if (funcao === 'retirada' && (RAWS.length || REQS.length)) {
        h += '<div style="padding:6px 12px;background:#f1f3f5;color:#555;font-size:11px;border-top:1px solid #eee"><b>Diagnóstico</b>' + (RAWS.length ? '<br>Leituras da câmera: ' + RAWS.slice(-5).join(' | ').replace(/</g, '&lt;') : '') + (REQS.length ? '<br>Chamadas: ' + REQS.slice(-5).join(' | ').replace(/</g, '&lt;') : '') + '</div>';
      }
      var dg = null; try { dg = getV('diagSem', null); } catch (e) {}
      if (dg && Date.now() - dg.t < 6 * 3600 * 1000) h += '<div style="padding:6px 12px;background:#fff0f0;color:#862e2e;font-size:11px;border-top:1px solid #eee"><b>Diagnóstico: QR não encontrado</b> (' + new Date(dg.t).toLocaleTimeString().slice(0, 5) + ')<br>página: ' + String(dg.p).replace(/</g, '&lt;') + '<br>veio de: ' + String(dg.ref || '-').replace(/</g, '&lt;') + '<br>chamadas: ' + (dg.res || []).join(' | ').replace(/</g, '&lt;') + '<br>armazenamento com QR: ' + ((dg.st || []).join(', ') || 'nenhum') + '</div>';
      h += '<div style="padding:7px 12px;background:#e7f5ff;color:#1864ab;font-weight:700;border-top:1px solid #eee">Últimos pacotes</div>';
    }
    if (!HIST.length) h += '<div style="padding:14px;color:#666">Nenhum pacote ainda.</div>';
    for (var i = HIST.length - 1; i >= 0; i--) {
      var e = HIST[i], d = new Date(e.t), hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      var st = e.s === 'ok' ? '✅' : e.s === 'fila' ? '⏳' : e.s === 'erro' ? '❌' : e.s === 'ret' ? '🧑 retirado' : e.s === 'desf' ? '↩ desfeito' : '';
      h += '<div style="padding:7px 12px;border-top:1px solid #eee;display:flex;justify-content:space-between;gap:8px"><span><b>' + e.c + '</b><br><span style="color:#555">' + (e.p || '') + (e.mv ? ' (estava em ' + e.mv + ')' : '') + '</span></span><span style="text-align:right;white-space:nowrap">' + st + '<br><span style="color:#888">' + hh + '</span></span></div>';
    }
    lista.innerHTML = h;
    var lx = lista.querySelector('#bpd-lx'); if (lx) lx.onclick = function () { lista.style.display = 'none'; };
  }
  lista.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-rq]') : null; if (!b) return;
    var t = +b.getAttribute('data-rq');
    RETS.forEach(function (r) { if (r.t === t && r.st === 'aberta') { r.st = 'dispensada'; r.tf = Date.now(); } }); salvarRets();
  });
  chipL.addEventListener('click', function () { if (lista.style.display === 'block') lista.style.display = 'none'; else { card.style.display = 'none'; desenharLista(); lista.style.display = 'block'; } });
  function setShelf(p) { shelfAtual = p || ''; setV('shelf', p ? { p: p, ts: Date.now() } : null); desenharChip(); }
  // ---------- TRATAMENTO DO QR DO PACOTE ----------
  // O QR do pacote vem como {"id":"48828865785","t":"lm"} (ou com caracteres a mais quando o leitor esta em outro layout de teclado).
  // normPac devolve SO os 11 digitos do pacote (ou '' se a leitura nao traz um codigo de pacote valido). Prateleira nunca vira pacote.
  function normPac(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (/^\d{11}$/.test(s)) return s;
    if (!s || canonica(s)) return '';
    var m = s.match(/"id"\s*:\s*"?(\d{11})(?!\d)/); if (m) return m[1];
    var re = /(?:^|\D)(\d{11})(?!\d)/g, achados = [], x;
    while ((x = re.exec(s)) !== null) { if (achados.indexOf(x[1]) < 0) achados.push(x[1]); }
    return achados.length === 1 ? achados[0] : '';
  }
  // leitura que parece tentativa de pacote (tem 8+ digitos ou "id") mas nao rendeu um codigo valido: avisa e NAO envia
  function leituraRuim(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s || canonica(s) || normPac(s)) return false;
    return (s.replace(/\D/g, '').length >= 8) || (/\bid\b/i.test(s) && /\d/.test(s));
  }
  function leituraInvalida(raw) {
    var t = String(raw).replace(/[^\x20-\x7e -ɏ]/g, '?').slice(0, 34);
    beep('err'); toast('⚠ Leitura inválida, NÃO enviei: ' + t + ' · bipe de novo (código de barras)', 'err');
  }
  function ehManual() { return !drop && funcao === 'armazenagem' && modo === 'alternado'; }   // modo MANUAL: bipa pacote e depois prateleira, sem depender da tela do ML
  function desenharChip() {
    try { atualizarMais(); } catch (e) {}
    try { atualizarGrande(); } catch (e) {}
    var uso = drop ? 'drop' : funcao === 'retirada' ? 'retirada' : (modo === 'alternado' ? 'manual' : 'fixa');
    Object.keys(chipBtn).forEach(function (k) { var on = k === uso; chipBtn[k].style.background = on ? '#2d3277' : '#fff'; chipBtn[k].style.color = on ? '#fff' : '#2d3277'; chipBtn[k].style.borderColor = on ? '#2d3277' : '#aaa'; });
    chipM.style.display = 'none';
    if (drop) { chipTxt.textContent = dropTipo === 'devolucao' ? '📦 DEVOLUÇÃO → grava a etiqueta na Drop / Vencidos' : dropTipo === 'dropoff' ? '📦 DROP OFF → grava os pacotes na Drop / Vencidos' : '📦 ' + ({ troca: 'TROCA' }[dropTipo] || 'DROP OFF / DEVOLUÇÃO / TROCA') + ' (sem gravar)'; chipX.style.display = 'none'; chip.style.background = '#e8590c'; }
    else if (funcao === 'retirada') { chipTxt.textContent = 'bipe o pacote → vê a prateleira'; chipX.style.display = 'none'; chip.style.background = '#6f42c1'; }
    else if (modo === 'alternado') { chipTxt.textContent = 'bipe o pacote → bipe a prateleira'; chipX.style.display = 'none'; chip.style.background = '#1864ab'; }
    else { chipTxt.textContent = shelfAtual ? '📍 ' + shelfAtual + ' · trocar' : '📍 Escolher prateleira'; chipTxt.style.fontSize = shelfAtual ? '19px' : '';
      chipX.style.display = shelfAtual ? 'inline' : 'none'; chip.style.background = shelfAtual ? '#2b8a3e' : '#2d3277'; }
    var nf = FILA.length, falhou = FILA.some(function (i) { return i.falhou; });
    chipF.style.display = nf ? 'inline' : 'none';
    chipF.textContent = (falhou ? '❌ ' : '⏳ ') + nf + ' na fila ↻';
    chipF.style.background = falhou ? '#c92a2a' : '#e8590c';
  }
  // endereco da tela de bipagem: guarda o real quando voce abre a tela; se ainda nao tiver, usa o padrao
  function lembrarScanner() { try { if (/^\/operations\/scanner/.test(location.pathname)) setV('urlScanner', location.pathname + location.search); } catch (e) {} }
  lembrarScanner(); setInterval(lembrarScanner, 1500);
  function irParaBipagem() {
    if (drop) { if (location.pathname === '/operations/scanner' && /[?&]external_device=false/.test(location.search)) return; setTimeout(function () { location.href = location.origin + '/operations/scanner?external_device=false'; }, 250); return; }   // DROP OFF: sempre a tela da camera
    if (/^\/operations\/scanner/.test(location.pathname)) return;   // ja esta na bipagem
    var quer = (funcao === 'armazenagem' && !drop) ? 'true' : 'false', alvo = '';
    try { alvo = String(getV('urlScanner', '') || ''); } catch (e) {}
    if (!/^\/operations\/scanner/.test(alvo)) alvo = '/operations/scanner?external_device=' + quer;
    else if (/([?&]external_device=)(true|false)/.test(alvo)) alvo = alvo.replace(/([?&]external_device=)(true|false)/, '$1' + quer);
    setTimeout(function () { location.href = location.origin + alvo; }, 250);
  }
  function setModoUso(k) {   // os 3 botoes: retirada | armazenar fixa (usa a tela do ML) | manual (so o script, sem a tela do ML)
    drop = k === 'drop'; setV('drop', drop);
    if (k === 'retirada') { funcao = 'retirada'; } else { funcao = 'armazenagem'; if (k !== 'drop') { modo = k === 'fixa' ? 'fixa' : 'alternado'; setV('modo', modo); } }
    setV('funcao', funcao);
    if (modoEscolha || pendente) fecharPainel();
    card.style.display = 'none'; _consSeq++; _leitorVisto = []; _leitorUrlTs = 0; desenharChip();
    toast(k === 'retirada' ? 'RETIRAR PARA CLIENTE: bipe o pacote para ver a prateleira' : k === 'drop' ? 'DROP OFF / DEVOLUÇÃO / TROCA: câmera aberta (o script não grava nada)' : k === 'fixa' ? 'RECEBER PRATELEIRA FIXA: escolha a prateleira e bipe os pacotes' : 'RECEBER PRATELEIRA MANUAL: bipe o pacote e depois a prateleira', 'env');
    if (k === 'retirada') getJson(urlConsulta + (urlConsulta.indexOf('?') >= 0 ? '&' : '?') + 'ping=1', function () {});   // acorda o script
    if (k !== 'manual') irParaBipagem();   // manual nao precisa da tela de bipagem do ML
  }
  chipF.addEventListener('click', function () { reenviarFila(true); });
  function trocarModo() {
    modo = modo === 'fixa' ? 'alternado' : 'fixa'; setV('modo', modo);
    if (modoEscolha || pendente) fecharPainel();
    desenharChip(); toast(modo === 'fixa' ? 'Modo FIXA: escolha a prateleira e bipe os pacotes' : 'Modo ALTERNADO: bipe pacote, depois prateleira');
  }
  chipM.addEventListener('click', trocarModo);
  chipTxt.addEventListener('click', function () { if (funcao === 'retirada' || modo === 'alternado') return; if (modoEscolha && painel.style.display === 'block') fecharPainel(); else abrirEscolha(); });
  chipX.addEventListener('click', function () { setShelf(''); if (modoEscolha) fecharPainel(); toast('Prateleira fixa removida'); });
  desenharChip();
  // Na tela de bipagem do ML (/operations/scanner) o botao de digitar o codigo (teclado) fica no canto superior direito:
  // o chip desce para nao cobrir. Nas outras telas fica no alto. Cartao e lista acompanham.
  var _chipBase = 0;
  function posicionarChip() {
    var base = /^\/operations\/scanner/.test(location.pathname) ? 188 : 52;
    _chipBase = base; chip.style.top = base + 'px';   // idempotente: tambem ajusta o cartao/lista quando eles passam a existir
    if (typeof card !== 'undefined' && card && card.style) card.style.top = (base + 84) + 'px';
    if (typeof lista !== 'undefined' && lista && lista.style) lista.style.top = (base + 78) + 'px';
  }
  posicionarChip(); setInterval(posicionarChip, 600);
  var elIn = painel.querySelector('#bpd-in');
  var elErr = painel.querySelector('#bpd-err');
  var elSel = painel.querySelector('#bpd-sel');
  var elOps = painel.querySelector('#bpd-ops'), elOpsB = painel.querySelector('#bpd-opsb');
  OPERADORES.forEach(function (n) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = n;
    b.style.cssText = 'flex:1 1 40%;padding:10px;font-size:15px;border:2px solid #3483fa;border-radius:8px;background:#fff;color:#2d3277;font-weight:700';
    b.addEventListener('click', function () { operador = n; setV('operador', n); elOps.style.display = 'none'; });
    elOpsB.appendChild(b);
  });
  PRATELEIRAS.forEach(function (p) { var o = document.createElement('option'); o.value = p; o.textContent = p; elSel.appendChild(o); });
  painel.querySelector('#bpd-ok').addEventListener('click', function () { confirmarPrateleira(); });
  // ---------- TELA GRANDE de escolha da prateleira (modo FIXA sem prateleira escolhida): para ninguem esquecer ----------
  var grande = document.createElement('div');
  grande.id = 'bpd-grande';
  grande.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483644;display:none;background:#fff;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:100px 124px 24px 12px;font-family:system-ui,Arial,sans-serif';
  var gTit = document.createElement('div'); gTit.style.cssText = 'font:800 26px/1.15 system-ui,Arial,sans-serif;color:#2d3277;text-align:center';
  var gSub = document.createElement('div'); gSub.style.cssText = 'font:600 15px/1.3 system-ui,Arial,sans-serif;color:#555;text-align:center;margin:4px 0 12px';
  var gGrade = document.createElement('div'); gGrade.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:10px';
  grande.appendChild(gTit); grande.appendChild(gSub); grande.appendChild(gGrade);
  PRATELEIRAS.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = p;
    b.style.cssText = 'min-height:64px;padding:8px;font:800 19px/1.1 system-ui,Arial,sans-serif;border:3px solid #3483fa;border-radius:14px;background:#e7f0ff;color:#1b3a8a;touch-action:manipulation';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (!pendente) modoEscolha = true;
      elIn.value = p; confirmarPrateleira();
    });
    gGrade.appendChild(b);
  });
  document.body.appendChild(grande);
  function atualizarGrande() {
    var okBase = !!ativo && !drop && funcao === 'armazenagem';
    var deveFixa = okBase && modo === 'fixa' && !shelfAtual;
    var deveManual = okBase && modo === 'alternado' && !!pendente && !modoEscolha;   // MANUAL: depois de cada pacote, tela grande pedindo a prateleira
    var deve = deveFixa || deveManual;   // fica na frente MESMO nas telas PICK UP / ja escaneou do ML (o alerta aparece por cima, mais fraco)
    try { if (_alertaOv) _alertaOv.style.background = deve ? 'rgba(220,0,0,.22)' : 'rgba(220,0,0,.55)'; } catch (e) {}
    grande.style.display = deve ? 'block' : 'none';
    painel.style.zIndex = deve ? '2147483642' : ''; chipTxt.style.display = deve ? 'none' : '';
    if (deve) {
      if (deveManual) { gTit.textContent = '📍 BIPE A PRATELEIRA'; gSub.textContent = 'Pacote ' + pendente + ' · bipe a prateleira ou toque numa abaixo'; }
      else { gTit.textContent = '📍 ESCOLHA A PRATELEIRA'; gSub.textContent = pendente ? 'Pacote ' + pendente + ' aguardando prateleira' : 'Antes de bipar os pacotes'; }
    }
  }
  setInterval(function () { try { atualizarGrande(); } catch (e) {} }, 300);
  elIn.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); confirmarPrateleira(); } });
  function aoEscolherSelect() { var v = elSel.value; if (v) { elIn.value = v; try { elSel.blur(); } catch (e) {} confirmarPrateleira(); elSel.value = ''; } }
  elSel.addEventListener('change', aoEscolherSelect);
  elSel.addEventListener('input', aoEscolherSelect);
  painel.querySelector('#bpd-x').addEventListener('click', function () { fecharPainel(); });

  // ---------- estado ----------
  var buf = '', ultimoTs = 0;
  var pendente = null;      // pacote aguardando prateleira
  var modoEscolha = false;  // painel aberto so para escolher a prateleira fixa
  var shelfAtual = (function () { var o = getV('shelf', null); return o && o.p && Date.now() - o.ts < 4 * 3600 * 1000 ? o.p : ''; })();
  var _feitos = {};         // pacotes ja tratados (evita reabrir o painel por leituras repetidas)
  var focoAnterior = null;

  function abrirPainel(pacote) {
    if (modo === 'fixa' && shelfAtual && pacote) {   // prateleira fixa: envia direto, sem painel
      _feitos[pacote] = { ts: Date.now(), p: shelfAtual }; beep('ok'); enviar(pacote, shelfAtual, 1); return;
    }
    if (pendente && pendente !== pacote) toast('Pacote ' + pendente + ' ficou SEM prateleira', 'mov');
    modoEscolha = false; elT.textContent = 'Pacote bipado';
    pendente = pacote; _feitos[pacote] = { ts: Date.now(), p: '' };
    try { if (modo === 'alternado') sessionStorage.setItem('bpd_pend', JSON.stringify({ p: pacote, ts: Date.now() })); } catch (e) {}   // o ML troca de pagina (PICK UP): lembra o pacote ate a prateleira ser gravada
    focoAnterior = painel.contains(document.activeElement) ? focoAnterior : document.activeElement;
    elPac.textContent = pacote;
    elIn.value = ''; elErr.textContent = '';
    painel.style.display = 'block';
    try { elIn.focus(); } catch (e) {}
    try { atualizarGrande(); } catch (e) {}
  }

  function abrirEscolha() {
    pendente = null; modoEscolha = true; focoAnterior = painel.contains(document.activeElement) ? focoAnterior : document.activeElement;
    elT.textContent = 'Prateleira fixa (vale para os próximos pacotes)'; elPac.textContent = shelfAtual || '(nenhuma)';
    elIn.value = ''; elErr.textContent = ''; elOps.style.display = 'none'; painel.style.display = 'block';
    try { elIn.focus(); } catch (e) {}
  }
  function fecharPainel() {
    try { sessionStorage.removeItem('bpd_pend'); } catch (e) {}
    modoEscolha = false; pendente = null; painel.style.display = 'none';
    elIn.value = ''; elErr.textContent = '';
    try { elIn.blur(); elSel.blur(); } catch (e) {}
    try { if (focoAnterior && focoAnterior.focus) focoAnterior.focus(); } catch (e) {}
    focoAnterior = null;
    try { atualizarGrande(); } catch (e) {}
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

  // Fila guardada no aparelho: cada envio so sai da fila quando o servidor confirma.
  // Se a pagina fechar antes, ele continua na fila e e reenviado na proxima vez que o ML abrir.
  function salvarFila() { try { setV('fila', FILA.map(function (i) { return { id: i.id, pacote: i.pacote, prateleira: i.prateleira, operador: i.operador, ts: i.ts, tent: i.tent || 0, falhou: !!i.falhou }; })); } catch (e) {} }
  function tirarDaFila(it) { FILA = FILA.filter(function (x) { return x !== it; }); salvarFila(); desenharChip(); }

  function enviar(pacote, prateleira) {
    var it = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), pacote: pacote, prateleira: prateleira, operador: operador, ts: Date.now(), tent: 0 };
    FILA.push(it); salvarFila(); desenharChip(); addHist({ id: it.id, c: pacote, p: prateleira, s: 'fila', k: 'arm' });
    processar(it, toast('⏳ ' + pacote + ' → ' + prateleira, 'env'));
  }

  function processar(it, t) {
    if (it.__busy) return;
    it.__busy = true; it.busy = true; it.tent = (it.tent || 0) + 1; it.falhou = false;
    var tt = function () { return t && t.isConnected ? t : (t = toast('', 'env')); };
    post({ pacote: it.pacote, prateleira: it.prateleira, operador: it.operador }, function (err, j) {
      it.__busy = false; it.busy = false;
      if (!err && j && j.ok) {
        tirarDaFila(it); setHist(it.id, { s: 'ok', mv: (j.moved && j.prateleiraAnterior) ? j.prateleiraAnterior : '' });
        var x = tt(); x.className = 'bpd-toast' + (j.moved ? ' mov' : '');
        x.textContent = '✅ ' + it.pacote + ' → ' + it.prateleira + (j.moved && j.prateleiraAnterior ? ' (estava em ' + j.prateleiraAnterior + ')' : '');
        if (j.moved) beep('warn');
        setTimeout(function () { x.remove(); }, 6000);
        return;
      }
      var motivo = err || (j && j.erro) || 'erro';
      if (it.tent < 6) {   // tenta de novo sozinho (3s, 6s, 12s, 24s, 48s)
        if (t && t.isConnected) t.textContent = '↻ ' + it.pacote + ' tentando de novo (' + it.tent + ')…';
        setTimeout(function () { if (FILA.indexOf(it) >= 0) processar(it, t); }, Math.min(3000 * Math.pow(2, it.tent - 1), 60000));
        return;
      }
      it.falhou = true; salvarFila(); desenharChip(); setHist(it.id, { s: 'erro' }); beep('err');
      var e = tt(); e.className = 'bpd-toast err';
      e.textContent = '❌ ' + it.pacote + ' NÃO salvou (' + motivo + '). Fica na fila. Toque para reenviar';
      e.onclick = function () { e.remove(); it.tent = 0; processar(it, toast('⏳ ' + it.pacote + ' → ' + it.prateleira, 'env')); };
    });
  }

  function reenviarFila(manual) {
    var lista = FILA.slice();
    if (manual && !lista.length) { toast('Fila vazia'); return; }
    lista.forEach(function (it, n) {
      if (it.__busy) return;
      if (Date.now() - it.ts > 24 * 3600 * 1000) { tirarDaFila(it); toast('Descartado (mais de 24h): ' + it.pacote, 'mov'); return; }
      if (manual) it.tent = 0;
      setTimeout(function () { if (FILA.indexOf(it) >= 0) processar(it, toast('⏳ ' + it.pacote + ' → ' + it.prateleira + ' (fila)', 'env')); }, 600 * n);
    });
  }

  // ---------- teclado ----------
  function confirmarPrateleira() {
    var v = elIn.value.trim();
    if (!v) return;
    // Bipou outro pacote em vez da prateleira: troca o pacote pendente
    var vn = normPac(v);
    if (!modoEscolha && modo === 'alternado' && pendente && (vn || RE_PACOTE.test(v)) && (vn || v) !== pendente) { elIn.value = ''; pedirPrateleira(); return; }   // MANUAL: nao troca o pacote
    if (!modoEscolha && (vn || RE_PACOTE.test(v))) { var novo = vn || v; fecharPainelSemFoco(); abrirPainel(novo); beep('warn'); return; }
    var p = canonica(v);
    if (!p) {
      elErr.textContent = 'Prateleira inválida: ' + v;
      elIn.value = ''; beep('err'); return;
    }
    if (modoEscolha) { setShelf(p); beep('ok'); fecharPainel(); toast('📍 Prateleira fixa: ' + p); return; }
    var pac = pendente;
    if (modo === 'fixa') setShelf(p);   // no modo fixa, a prateleira escolhida vale para os proximos pacotes
    _feitos[pac] = { ts: Date.now(), p: p };
    beep('ok');
    fecharPainel();
    enviar(pac, p, 1);
  }
  function pedirPrateleira() {
    beep('err'); try { elErr.textContent = '⚠ BIPE A PRATELEIRA do pacote ' + pendente; } catch (e) {}
    toast('⚠ Bipe a PRATELEIRA do pacote ' + pendente + ' antes de bipar outro', 'err');
  }
  function tratarManual(cod) {
    cod = String(cod || '').trim(); if (!cod) return;
    var npM = normPac(cod); if (npM) cod = npM;
    if (RE_PACOTE.test(cod)) {
      var f = _feitos[cod];
      if (f && f.p && Date.now() - f.ts < 20000) { beep('warn'); toast('Pacote ' + cod + ' já foi gravado em ' + f.p + ' agora há pouco', 'mov'); return; }
      beep('ok'); abrirPainel(cod); return;
    }
    if (canonica(cod)) { beep('err'); toast('Bipe o pacote primeiro', 'mov'); return; }
    if (leituraRuim(cod)) { leituraInvalida(cod); return; }
    beep('err'); toast('Código não reconhecido: ' + cod.slice(0, 30), 'mov');
  }
  function fecharPainelSemFoco() { pendente = null; painel.style.display = 'none'; elIn.value = ''; }

  document.addEventListener('keydown', function (e) {
    if (!ativo || (drop && dropTipo !== 'dropoff')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (drop) {   // DROP OFF: so observa a rajada do leitor (o ML recebe as teclas normalmente)
      if (e.key === 'Enter') { var cd = buf, pd = normPac(cd); buf = ''; if (pd) onCodigo(pd, 'teclado'); else if (leituraRuim(cd)) leituraInvalida(cd); return; }
      if (e.key.length !== 1) return;
      var ad = Date.now(); if (ad - ultimoTs > GAP_MAX_MS) buf = ''; buf += e.key; ultimoTs = ad; return;
    }
    if (e.key === 'Enter' && _alertaEstado === 'pick' && continuarPick('teclado') && !pendente && !modoEscolha) { e.preventDefault(); e.stopImmediatePropagation(); buf = ''; return; }   // leitura na tela PICK UP = Continuar (a leitura nao vira pacote)

    // Painel aberto: este script assume o teclado (o foco do ML pode "roubar" as teclas)
    if (pendente || modoEscolha) {
      if (e.target === elIn || e.target === elSel) {   // digitando no proprio campo (teclado do celular): deixa digitar normal
        if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); confirmarPrateleira(); }
        return;
      }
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
      // PC: leitor bipou o QR de uma prateleira (nome valido) fora do painel -> vira a prateleira fixa
      var pr0 = canonica(cod);
      if (pr0 && cod.length >= 5 && funcao === 'armazenagem') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (modo === 'alternado') { try { var el2 = e.target; if (el2 && 'value' in el2) { var nv2 = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el2), 'value'); nv2 && nv2.set && nv2.set.call(el2, ''); el2.dispatchEvent(new Event('input', { bubbles: true })); } } catch (x2) {} beep('err'); toast('Bipe o pacote primeiro', 'mov'); return; }      // o ML nao recebe esse Enter
        try { var el = e.target; if (el && 'value' in el) { var nv = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); nv && nv.set && nv.set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); } } catch (x) {}
        setShelf(pr0); beep('ok'); toast('📍 Prateleira fixa: ' + pr0);
        return;
      }
      if (funcao === 'retirada' && regCliente(cod, 'leitor')) return;
      var npK = normPac(cod), codK = npK || cod;
      if (npK || RE_PACOTE.test(cod)) setTimeout(function () { onCodigo(codK, 'teclado'); }, ATRASO_PAINEL_MS);
      else if (funcao !== 'retirada' && leituraRuim(cod)) leituraInvalida(cod);
      return;
    }
    if (e.key.length !== 1) return;
    if (agora - ultimoTs > GAP_MAX_MS) buf = '';   // digitacao humana: recomeca
    buf += e.key; ultimoTs = agora;
  }, true);

  // ---------- camera do celular (sem teclado) ----------
  // O leitor por camera do ML nao gera teclas. Captamos o codigo lido por:
  //  (a) BarcodeDetector.detect (se a pagina usa a API nativa do navegador)
  //  (b) mudanca de URL / texto novo na tela contendo o codigo, so em pagina com <video>
  var ultimoCod = '', ultimoCodTs = 0, diag = !!getV('diag2', true);
  function onCodigo(cod, fonte) {
    cod = String(cod || '').trim();
    if (!ativo || !cod) return;
    if (drop && dropTipo !== 'dropoff') return;   // Troca/Devolucao/modo antigo: o script nao le pacotes
    var npC = normPac(cod); if (npC) cod = npC;   // QR do pacote -> so os 11 digitos
    if (drop) { dropOffCodigo(cod); return; }   // DROP OFF: cada pacote lido vai direto para a prateleira Drop / Vencidos
    if (_alertaEstado === 'pick' && !pendente && !modoEscolha && continuarPick('camera')) return;   // tela PICK UP: qualquer leitura aciona Continuar
    if (funcao === 'retirada') { if (regCliente(cod, fonte)) return; if (fonte === 'camera') rawLog(cod); }
    var agora = Date.now();
    var chave = cod + '|' + shelfAtual;
    if (chave === ultimoCod && agora - ultimoCodTs < 5000) return;   // camera repete a mesma leitura
    var ehPac = RE_PACOTE.test(cod), pr = canonica(cod);
    if (!ehPac && !((pendente || modoEscolha) && pr)) return;
    if (modo === 'alternado' && pendente && ehPac && cod !== pendente) { pedirPrateleira(); return; }   // MANUAL: 2o pacote antes da prateleira = erro, continua pedindo a prateleira
    if (funcao === 'retirada') {   // retirada: so consulta e mostra a prateleira (nao grava nada)
      if (!/^\d{11}$/.test(cod) || (cod === _ultCons && agora - _ultConsTs < 15000)) return;   // so o numero de 11 digitos (ignora o id curto da etiqueta)
      _ultCons = cod; _ultConsTs = agora;
      consultar(cod); return;
    }
    // mesmo pacote de novo: so reenvia se a prateleira fixa mudou (assim o pacote troca de prateleira)
    if (ehPac && (pendente === cod || (_feitos[cod] && (modo === 'alternado' ? agora - _feitos[cod].ts < 20000 : agora - _feitos[cod].ts < 180000 && _feitos[cod].p === shelfAtual)))) return;
    ultimoCod = chave; ultimoCodTs = agora;
    if (diag) toast('🔎 ' + fonte + ': ' + cod, 'env');
    if ((pendente || modoEscolha) && pr) { elIn.value = cod; confirmarPrateleira(); return; }
    if (ehPac) abrirPainel(cod);
  }
  window.addEventListener('bpd-rede', function (e) {
    var d = {}; try { d = JSON.parse(e.detail); } catch (x) {}
    if (funcao === 'retirada') { if (d.q) regCliente(d.q, 'rede'); if (d.u && REQS[REQS.length - 1] !== d.u) { REQS.push(d.u); if (REQS.length > 12) REQS.shift(); } }
    if (d.c && document.querySelector('video')) onCodigo(d.c, 'rede');
  });
  window.addEventListener('bpd-codigo', function (e) { onCodigo(e.detail, 'camera'); });
  function hookBarcode(w) {
    try {
      var BD = w.BarcodeDetector;
      if (!BD || BD.prototype.__bpd) return;
      var orig = BD.prototype.detect;
      BD.prototype.detect = function () {
        return orig.apply(this, arguments).then(function (r) {
          try { (r || []).forEach(function (b) { w.dispatchEvent(new w.CustomEvent('bpd-codigo', { detail: String(b.rawValue || '') })); }); } catch (e) {}
          return r;
        });
      };
      BD.prototype.__bpd = true;
    } catch (e) {}
  }
  try { hookBarcode(typeof unsafeWindow !== 'undefined' ? unsafeWindow : window); } catch (e) {}
  try {   // tambem no contexto da pagina (navegadores que isolam o script)
    var sc = document.createElement('script');
    sc.textContent = '(' + function () {
      var BD = window.BarcodeDetector; if (!BD || BD.prototype.__bpd) return;
      var o = BD.prototype.detect;
      BD.prototype.detect = function () { return o.apply(this, arguments).then(function (r) {
        (r || []).forEach(function (b) { window.dispatchEvent(new CustomEvent('bpd-codigo', { detail: String(b.rawValue || '') })); }); return r; }); };
      BD.prototype.__bpd = true;
    } + ')();(' + function () {   // rede: acha codigo de pacote (11 digitos) em chamadas ao proprio ML Places
      function txtBody(b) { try { if (typeof b === 'string') return b; if (b instanceof URLSearchParams) return b.toString(); if (b instanceof FormData) { var o = []; b.forEach(function (v, k) { if (typeof v === 'string') o.push(k + '=' + v); }); return o.join('&'); } } catch (e) {} return ''; }
      function acha(url, body) {
        try {
          url = String(url && url.url ? url.url : url); body = txtBody(body);
          if (/melidata|metrics|analytics|\.(js|css|png|svg|woff2?)(\?|$)/i.test(url)) return;
          var txt = url.split('?')[0] + ' ' + (typeof body === 'string' ? body : '');
          var m = txt.match(/(?:^|\D)(\d{11})(?!\d)/);
          var full = url + ' ' + body; try { full = decodeURIComponent(full); } catch (e) {}
          var q = full.match(/(?:^|[^A-Za-z0-9])([A-Z]{3,6}\.\d{4,8})(?![A-Za-z0-9])/);
          window.dispatchEvent(new CustomEvent('bpd-rede', { detail: JSON.stringify({ u: url.split('?')[0].slice(-70), c: m ? m[1] : '', q: q ? q[1] : '' }) }));
        } catch (e) {}
      }
      try { var wsS = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { acha('ws', d); return wsS.apply(this, arguments); }; } catch (e) {}
      try { var sb = navigator.sendBeacon; if (sb) navigator.sendBeacon = function (u, d) { acha(u, d); return sb.apply(this, arguments); }; } catch (e) {}
      var f = window.fetch; if (f) window.fetch = function (a, o) { acha(a, o && o.body); return f.apply(this, arguments); };
      var op = XMLHttpRequest.prototype.open, sd = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__bu = u; return op.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function (b) { acha(this.__bu, b); return sd.apply(this, arguments); };
    } + ')()';
    document.documentElement.appendChild(sc); sc.remove();
  } catch (e) {}

  // ---- QR do cliente por OUTROS caminhos (nao dependem da camera nem da injecao na pagina) ----
  function decTxt(t) { t = String(t || ''); try { t = decodeURIComponent(t); } catch (e) {} return t; }
  function acharQrEm(t) { if (/script\.google(usercontent)?\.com/.test(String(t))) return ''; var m = decTxt(t).match(RE_CLIENTE); return m ? m[1] : ''; }   // ignora as chamadas do proprio script (Apps Script)
  function varrerFora() {   // endereco da pagina, pagina anterior e chamadas feitas pela pagina (so as recentes) -> {q, ts} ou null
    if (funcao !== 'retirada' || !ativo) return null;
    var t0 = 0; try { t0 = performance.timeOrigin || 0; } catch (e) {}
    var q = acharQrEm(location.href) || acharQrEm(document.referrer); if (q) return { q: q, ts: t0 };
    try { var es = performance.getEntriesByType('resource'), n = performance.now();
      for (var i = es.length - 1; i >= 0 && i > es.length - 80; i--) { if (n - es[i].startTime > 90000) break; q = acharQrEm(es[i].name); if (q) return { q: q, ts: t0 + es[i].startTime }; } } catch (e) {}
    return null;
  }
  function capturaFora(orig) {   // so registra se a leitura e MAIS NOVA que o ultimo registro desse mesmo QR (evita duplicar)
    var r = varrerFora(); if (!r) return; syncRets();
    var ult = 0; RETS.forEach(function (x) { if (x.q === r.q && x.t > ult) ult = x.t; });
    if (r.ts && r.ts <= ult + 500) return;
    regCliente(r.q, orig || 'url');
  }
  try { new PerformanceObserver(function (l) { if (funcao !== 'retirada' || !ativo) return; l.getEntries().forEach(function (e) { var q = acharQrEm(e.name); if (q) regCliente(q, 'rede'); }); }).observe({ type: 'resource' }); } catch (e) {}
  setTimeout(function () { capturaFora('url'); }, 900); setTimeout(function () { capturaFora('url'); }, 3000);
  function diagSemQr() {   // guarda o que a pagina mostrava quando nao achou o QR (aparece no 📋)
    try {
      var nomes = []; try { var es = performance.getEntriesByType('resource'); es.slice(-8).forEach(function (e) { nomes.push(String(e.name).replace(/^https?:\/\/[^/]+/, '').slice(0, 70)); }); } catch (e) {}
      var st = []; try { [sessionStorage, localStorage].forEach(function (S, ix) { for (var i = 0; i < S.length; i++) { var k = S.key(i); if (/^bipador-ml-/.test(k)) continue; var v = S.getItem(k) || ''; if (RE_CLIENTE.test(decTxt(v))) st.push((ix ? 'L:' : 'S:') + k.slice(0, 30)); } }); } catch (e) {}
      setV('diagSem', { t: Date.now(), p: location.pathname + location.search.slice(0, 50), ref: String(document.referrer).replace(/^https?:\/\/[^/]+/, '').slice(0, 50), res: nomes, st: st, raws: RAWS.slice(-3) });
    } catch (e) {}
  }
  function acharCodigoNaTela() {
    if (!document.querySelector('video')) return;
    var m = (location.href.match(/\d{8,15}/) || [])[0];
    if (m) onCodigo(m, 'url');
  }
  var _ultUrl = location.href;
  setInterval(function () { if (location.href !== _ultUrl) { _ultUrl = location.href; acharCodigoNaTela(); capturaFora('url'); } }, 400);
  new MutationObserver(function (muts) {
    if (!document.querySelector('video')) return;
    for (var i = 0; i < muts.length; i++) for (var j = 0; j < muts[i].addedNodes.length; j++) {
      var n = muts[i].addedNodes[j];
      if (n.id === 'bpd-painel' || (n.closest && n.closest('#bpd-painel,#bpd-toasts'))) continue;
      var txt = (n.textContent || '').trim();
      if (RE_PACOTE.test(txt)) { onCodigo(txt, 'tela'); return; }
    }
  }).observe(document.body, { childList: true, subtree: true });

  // (c) Contador "N pacote(s) recebido(s)" do ML: quando sobe, pega o codigo novo que apareceu na tela
  var _vistos = {}, _ultN = null, _deb = null;
  function numerosDaTela() {
    var t = (document.body.innerText || ''), r = [], m, re = /\b\d{8,15}\b/g;
    while ((m = re.exec(t))) r.push(m[0]);
    return { txt: t, nums: r };
  }
  function checarContador() {
    var d = numerosDaTela();
    var esc = /\bpacotes?\s+escaneados?/i.test(d.txt);
    if (!document.querySelector('video') && !esc) { _ultN = null; return; }
    var c = d.txt.match(/(\d+)\s+pacotes?\s+recebidos?/i);
    var novos = d.nums.filter(function (n) { return !_vistos[n]; });
    d.nums.forEach(function (n) { _vistos[n] = 1; });
    if (esc && novos.length) { onCodigo(novos[novos.length - 1], 'lista'); return; }
    if (!c) { if (_ultN === null) _ultN = 0; return; }
    var n = parseInt(c[1], 10);
    if (_ultN !== null && n > _ultN) {
      if (novos.length) onCodigo(novos[novos.length - 1], 'lista');
      else if (diag) toast('⚠ contador subiu para ' + n + ' mas nao achei codigo na tela', 'mov');
    }
    _ultN = n;
  }
  new MutationObserver(function () {
    clearTimeout(_deb); _deb = setTimeout(checarContador, 400);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  setTimeout(function () { checarContador(); if (_ultN === null) _ultN = 0; }, 1500);
  setTimeout(function () { if (FILA.length) reenviarFila(false); }, 2500);   // reenvia o que ficou pendente de antes

  // TELAS DE ALERTA DO ML.
  //  - "Voce esta recebendo pacotes de ... PICK UP": tela piscando em vermelho + som ALTO e fixo ate a tela sair (manualmente). Sem clique automatico: a LEITURA do leitor/camera (qualquer codigo) aciona o Continuar.
  //  - "Voce ja escaneou este pacote" (laranja): alarme ALTO (igual ao PICK UP) e, depois de ~2,5 s, o script clica em Entendi sozinho; o aviso dura ate a tela sair.
  var _alertaEstado = '', _alertaTimer = null, _alertaPisca = null, _alertaOv = null, _dupDesde = 0, _dupClicado = false, _pickDesde = 0;
  function continuarPick(fonte) {   // tela PICK UP: a leitura do leitor (ou da camera) clica em Continuar (so depois de 0,5 s de tela, para nao contar a leitura que abriu a tela)
    if (_alertaEstado !== 'pick' || Date.now() - _pickDesde < 500) return false;
    var bts = document.querySelectorAll('button,a,[role=button]');
    for (var i = 0; i < bts.length; i++) if (/^\s*Continuar\s*$/i.test(bts[i].textContent || '')) { try { bts[i].click(); } catch (e) {} toast('▶ Continuar acionado pelo leitor', 'mov'); return true; }
    return false;
  }
  function tomAlarme(forte) {
    try {
      _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = _ac.currentTime, o = _ac.createOscillator(), g = _ac.createGain();
      o.type = forte ? 'square' : 'sine'; o.frequency.value = forte ? 1000 : 520; o.connect(g); g.connect(_ac.destination);
      g.gain.setValueAtTime(forte ? 0.9 : 0.2, t); o.start(t); o.stop(t + (forte ? 0.35 : 0.14));
    } catch (e) {}
  }
  function pararAlarme() {
    if (_alertaTimer) { clearInterval(_alertaTimer); _alertaTimer = null; }
    if (_alertaPisca) { clearInterval(_alertaPisca); _alertaPisca = null; }
    if (_alertaOv) { try { _alertaOv.remove(); } catch (e) {} _alertaOv = null; }
    try { document.documentElement.removeAttribute('data-bpd-alarme'); } catch (e) {}
  }
  function iniciarAlarme(estado) {
    pararAlarme();
    try { document.documentElement.setAttribute('data-bpd-alarme', estado); } catch (e) {}
    var ov = document.createElement('div'); _alertaOv = ov;
    if (estado === 'pick') {
      ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483646;pointer-events:none;background:rgba(220,0,0,.55);font:800 22px system-ui,Arial,sans-serif;color:#fff;display:flex;align-items:flex-start;justify-content:center;padding-top:96px;text-align:center';
      ov.textContent = '⚠ PICK UP — confirme no botão';
      var on = true; _alertaPisca = setInterval(function () { on = !on; ov.style.opacity = on ? '1' : '0.05'; }, 350);
      tomAlarme(true); _alertaTimer = setInterval(function () { tomAlarme(true); }, 600);
    } else {
      ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483646;pointer-events:none;background:rgba(220,0,0,.55);font:800 22px system-ui,Arial,sans-serif;color:#fff;display:flex;align-items:flex-start;justify-content:center;padding-top:110px;text-align:center';
      ov.textContent = estado === 'termine' ? '⚠ TERMINE DE RECEBER OS PACOTES DE PICK UP' : '⚠ PACOTE JÁ ESCANEADO';
      var on2 = true; _alertaPisca = setInterval(function () { on2 = !on2; ov.style.opacity = on2 ? '1' : '0.05'; }, 350);
      tomAlarme(true); _alertaTimer = setInterval(function () { tomAlarme(true); }, 600);
    }
    (document.body || document.documentElement).appendChild(ov);
  }
  function achaVoltar() {   // seta de voltar do cabecalho do ML (por rotulo; senao, o 1o botao so com icone no canto superior esquerdo)
    var els = document.querySelectorAll('button,a,[role=button]'), melhor = null;
    for (var i = 0; i < els.length; i++) {
      var e = els[i], rotulo = ((e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('title') || '') + ' ' + (e.getAttribute('data-testid') || '')).toLowerCase();
      if (/voltar|back|anterior/.test(rotulo) && !/^\s*(continuar|entendi)\s*$/i.test(e.textContent || '')) return e;
      var r = e.getBoundingClientRect();
      if (!melhor && r.top >= 0 && r.top < 140 && r.left < 110 && r.width > 0 && r.width < 90 && r.height < 90 && e.querySelector('svg,img') && !(e.textContent || '').trim()) melhor = e;
    }
    return melhor;
  }
  var RE_TELA_DROP = /Voc[eê] est[aá] recebendo pacotes de\s+Drop\s*Off/i;
  function verTelasAlerta() {
    var t = document.body ? (document.body.innerText || '') : '';
    var est = /Termine de receber pacotes de Pick ?Up/i.test(t) ? 'termine' : /Voc[eê] est[aá] recebendo pacotes de/i.test(t) ? 'pick' : /Voc[eê] j[aá] escaneou este pacote/i.test(t) ? 'dup' : '';   // 'termine' = tela laranja "Termine de receber pacotes de Pick Up": so alarme (igual ao ja escaneou), sem clique
    if (est === 'pick' && drop && dropTipo === 'dropoff' && RE_TELA_DROP.test(t)) est = '';   // modo Drop off: a tela DROP OFF e a esperada, sem alarme
    if (est !== _alertaEstado) {   // a tela mudou (apareceu, trocou ou sumiu)
      _alertaEstado = est; pararAlarme(); _dupDesde = Date.now(); _dupClicado = false; if (est === 'pick') _pickDesde = Date.now();
    }
    if (est && !_alertaTimer) iniciarAlarme(est);
    if (est === 'dup' && !_dupClicado && Date.now() - _dupDesde >= 2500) {   // tela laranja: o alarme alto toca ~2,5 s e o script clica em Entendi sozinho
      var bts = document.querySelectorAll('button,a,[role=button]'), bt = null;
      for (var i = 0; i < bts.length; i++) if (/^\s*(Entendi|Continuar)\s*$/i.test(bts[i].textContent || '')) { bt = bts[i]; break; }
      if (bt) { _dupClicado = true; try { bt.click(); } catch (e) {} toast('ℹ ML: pacote já escaneado antes', 'mov'); }
    }
    // tela PICK UP: sem clique automatico; o alarme fixo toca ate a leitura do leitor acionar o Continuar (ou a tela sair)
  }
  setInterval(verTelasAlerta, 300);
  // ---------- MODO DEVOLUCAO ----------
  // Fluxo do ML: le o QR do cliente -> "Voce esta recebendo um pacote de DEVOLUCAO COM ETIQUETA" -> cola a etiqueta -> le o QR da etiqueta ->
  // tela final "Pronto! Voce recebeu 1 pacote de Devolucao. Confira se o codigo da etiqueta e M0075619352MLB". Nessa tela o script grava o codigo da
  // etiqueta (o QR colado no pacote) na prateleira Drop / Vencidos. So age no modo Devolucao; os outros modos nao sao tocados.
  var PRAT_DROP = '(L2) Drop / Vencidos', _devUlt = '', _devUltTs = 0, _devAviso = 0;
  try { var _dv = JSON.parse(sessionStorage.getItem('bpd_dev') || 'null'); if (_dv) { _devUlt = _dv.c; _devUltTs = _dv.t; } } catch (e) {}
  function verDevolucao() {
    if (!ativo || !drop || dropTipo !== 'devolucao') return;
    var t = document.body ? (document.body.innerText || '') : '';
    if (!/Voc[eê] recebeu\s+\d+\s+pacotes?\s+de\s+Devolu[cç][aã]o/i.test(t)) return;
    var m = /c[oó]digo da etiqueta [eé]\s*([A-Za-z0-9]+)/i.exec(t), cod = m ? m[1].toUpperCase() : '';
    if (!/^M\d{6,14}MLB$/.test(cod)) { if (Date.now() - _devAviso > 8000) { _devAviso = Date.now(); beep('err'); toast('⚠ Devolução: não achei o código da etiqueta na tela — NÃO gravei', 'mov'); } return; }
    if (cod === _devUlt && Date.now() - _devUltTs < 10 * 60 * 1000) return;   // a mesma tela continua aberta: ja gravou
    _devUlt = cod; _devUltTs = Date.now(); try { sessionStorage.setItem('bpd_dev', JSON.stringify({ c: cod, t: _devUltTs })); } catch (e) {}
    enviar(cod, PRAT_DROP); beep('ok');
    mostrarCard('#e8590c', 'DEVOLUÇÃO', 'Drop / Vencidos', 'etiqueta ' + cod + ' enviada para a prateleira');
  }
  setInterval(verDevolucao, 400);
  // ---------- MODO DROP OFF ----------
  // ML: le o 1o pacote -> "Voce esta recebendo pacotes de DROP OFF" (Continuar) -> le os outros ("N pacotes recebidos") -> "Ja escaneei todos" -> "Voce recebeu N pacotes de Drop Off".
  // O 1o pacote so e gravado depois que o ML confirma que e DROP OFF; os seguintes sao gravados na leitura. No fim confere o total do ML com o que foi gravado.
  // O lote fica na guia (sessionStorage) porque o ML troca de pagina no meio do processo.
  var _dropIntro = false, _dropFim = false;
  function loteDrop() { try { var l = JSON.parse(sessionStorage.getItem('bpd_dropoff') || 'null'); if (l && Date.now() - l.t < 60 * 60 * 1000) return l; } catch (e) {} return { ok: false, cods: [], pend: [], t: Date.now() }; }
  function salvarLoteDrop(l) { l.t = Date.now(); try { sessionStorage.setItem('bpd_dropoff', JSON.stringify(l)); } catch (e) {} }
  function gravarDrop(l, cod) {
    if (l.cods.indexOf(cod) >= 0) return;
    l.cods.push(cod); salvarLoteDrop(l);
    enviar(cod, PRAT_DROP); beep('ok');
    toast('📦 DROP OFF ' + l.cods.length + ': ' + cod + ' → Drop / Vencidos', 'mov');
  }
  function dropOffCodigo(cod) {
    if (!/^\d{11}$/.test(cod)) return;   // so o numero de 11 digitos do pacote (QR ou codigo de barras)
    var l = loteDrop(); if (l.cods.indexOf(cod) >= 0) return;   // a camera repete a mesma leitura
    if (l.ok) { gravarDrop(l, cod); return; }
    l.pend = l.pend.filter(function (c) { return c !== cod; }); l.pend.push(cod); salvarLoteDrop(l);   // espera o ML confirmar que e DROP OFF
  }
  function verDropOff() {
    if (!ativo || !drop || dropTipo !== 'dropoff') return;
    var t = document.body ? (document.body.innerText || '') : '', l;
    var intro = RE_TELA_DROP.test(t), m = /Voc[eê] recebeu\s+(\d+)\s+pacotes?\s+de\s+Drop\s*Off/i.exec(t);
    if (intro && !_dropIntro) {   // comeca um lote novo: vale o ultimo pacote lido (o que abriu esta tela)
      l = loteDrop(); var p = l.pend[l.pend.length - 1]; l = { ok: true, cods: [], pend: [], t: Date.now() }; salvarLoteDrop(l); if (p) gravarDrop(l, p);
    }
    _dropIntro = intro;
    if (m && !_dropFim) {
      l = loteDrop(); var n = parseInt(m[1], 10);
      if (!l.ok && !l.cods.length && !l.pend.length && l.fim) { _dropFim = true; return; }   // pagina recarregada na tela final: ja conferido
      l.pend.slice().forEach(function (c) { gravarDrop(l, c); });
      var g = l.cods.length;
      if (g === n) mostrarCard('#2b8a3e', 'DROP OFF', n + (n === 1 ? ' pacote' : ' pacotes'), (n === 1 ? 'enviado' : 'enviados') + ' para a Drop / Vencidos');
      else { beep('err'); mostrarCard('#c92a2a', 'DROP OFF · CONFIRA', 'ML: ' + n + ' · script: ' + g, 'a contagem não bate. Lidos pelo script: ' + (l.cods.join(', ') || 'nenhum')); }
      salvarLoteDrop({ ok: false, cods: [], pend: [], fim: true });
    }
    _dropFim = !!m;
  }
  setInterval(verDropOff, 300);
  // MANUAL: o ML abriu outra pagina (ex.: PICK UP) com o pacote esperando prateleira -> volta a pedir a prateleira
  try {
    var _sp = JSON.parse(sessionStorage.getItem('bpd_pend') || 'null');
    if (_sp && _sp.p && Date.now() - _sp.ts < 15 * 60 * 1000 && ativo && !drop && funcao === 'armazenagem' && modo === 'alternado') abrirPainel(_sp.p);
    else if (_sp) sessionStorage.removeItem('bpd_pend');
  } catch (e) {}

  // RETIRADA: depois de ler o QR do cliente, o ML mostra "Identifique o pacote" com o codigo do pacote na tela.
  // Le esse numero (11 digitos) e mostra a prateleira sozinho. So na funcao Retirada; nao grava nada.
  // Assim que o pacote e identificado, grava na coluna H o QR do cliente que acabou de ser ligado a ele (nao muda o status).
  // So usa o vinculo EXATO (QR ligado a este pacote); se nao houver, a retirada final tenta de novo.
  var _semQr = {};
  function enviarQr(pk, tentativa) {
    tentativa = tentativa || 0;
    var q = ''; syncRets();
    for (var i = RETS.length - 1; i >= 0; i--) if (RETS[i].pk === pk && RETS[i].st === 'aberta') { q = RETS[i].q; break; }
    if (!q) {   // QR do cliente ainda nao ligado a este pacote: espera um pouco e, se continuar sem, avisa
      if (tentativa === 0 && !_semQr[pk]) { _semQr[pk] = 1; setTimeout(function () { try { capturaFora('busca'); vincularRet(pk); } catch (e) {} enviarQr(pk, 0); }, 2500); }
      else if (_semQr[pk]) { delete _semQr[pk]; diagSemQr(); toast('⚠ Sem QR do cliente neste pacote: NÃO marquei "A Marcado" (leia o QR do cliente antes)', 'mov'); }
      return;
    }
    delete _semQr[pk];
    var env = {}; try { env = getV('qrEnv', {}) || {}; } catch (e) {}
    var chave = pk + '|' + q + '|m', agora = Date.now();   // |m = envio com marcar=1 (versoes antigas gravavam so o QR)
    if (tentativa === 0 && env[chave] && agora - env[chave] < 6 * 3600 * 1000) return;
    getJson(urlAcao('qr', pk) + '&marcar=1&cliente=' + encodeURIComponent(q), function (err, j) {
      if (err || !j || !j.ok || j.qr !== true) {
        if (tentativa < 3) setTimeout(function () { enviarQr(pk, tentativa + 1); }, 4000 * (tentativa + 1));
        else toast('⚠ QR do cliente não gravado agora (tento de novo ao finalizar)', 'mov');
        return;
      }
      env[chave] = Date.now(); Object.keys(env).forEach(function (k) { if (Date.now() - env[k] > 24 * 3600 * 1000) delete env[k]; });
      try { setV('qrEnv', env); } catch (e) {}
      if (j.marcado) toast('📌 A MARCADO + QR ' + q + ' · pacote ' + pk, 'mov'); else if (j.registrado) toast('📥 QR ' + q + ' gravado no pacote ' + pk, 'mov');
    });
  }
  var _identCod = '';
  function verTelaIdentifique() {
    if (funcao !== 'retirada' || !ativo) return;
    var t = document.body.innerText || '';
    if (!/Identifique o pacote|Busca este pacote/i.test(t)) { _identCod = ''; return; }
    var m = t.match(/(?:^|\D)(\d{11})(?!\d)/);
    if (!m || m[1] === _identCod) return;
    _identCod = m[1]; _ultCons = m[1]; _ultConsTs = Date.now(); vincularRet(m[1]);
    enviarQr(m[1]);
    consultar(m[1]);
  }
  setInterval(verTelaIdentifique, 400);

  // ---------- RETIRADA: mostra a prateleira do pacote (consulta so de leitura) ----------
  var _ultCons = '', _ultConsTs = 0, _consSeq = 0;
  var card = document.createElement('div');
  card.style.cssText = 'position:fixed;left:50%;top:136px;transform:translateX(-50%);width:min(340px,92vw);z-index:2147483647;border-radius:16px;padding:16px 14px;text-align:center;font-family:system-ui,Arial,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.5);display:none;color:#fff';
  document.body.appendChild(card);
  card.addEventListener('click', function () { card.style.display = 'none'; });
  function mostrarCard(cor, pequeno, grande, rodape, botoes) {
    card.style.background = cor; card.style.display = 'block';
    card.innerHTML = '';
    var a = document.createElement('div'); a.style.cssText = 'font-size:13px;opacity:.9'; a.textContent = pequeno;
    var g = document.createElement('div'); g.style.cssText = 'font-size:34px;font-weight:800;margin:6px 0;line-height:1.1'; g.textContent = grande;
    var r = document.createElement('div'); r.style.cssText = 'font-size:12px;opacity:.85'; r.textContent = rodape || 'toque para fechar';
    card.appendChild(a); card.appendChild(g);
    (botoes || []).forEach(function (b) {
      var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = b.txt;
      bt.style.cssText = 'display:block;width:100%;margin:10px 0 4px;padding:14px 10px;border:0;border-radius:12px;font-size:18px;font-weight:800;font-family:inherit;background:' + (b.bg || '#fff') + ';color:' + (b.cor || '#212529');
      bt.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); if (bt.__busy) return; b.fn(bt); });
      card.appendChild(bt);
    });
    card.appendChild(r);
  }
  function getJson(url, cb) {
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({ method: 'GET', url: url, timeout: 20000,
        onload: function (r) { try { cb(null, JSON.parse(r.responseText)); } catch (e) { cb('Resposta invalida'); } },
        onerror: function () { cb('Sem conexao'); }, ontimeout: function () { cb('Tempo esgotado'); } });
    } else { fetch(url).then(function (r) { return r.json(); }).then(function (j) { cb(null, j); }).catch(function (e) { cb(String(e)); }); }
  }
  function consultar(cod) {
    var seq = ++_consSeq;
    mostrarCard('#495057', 'Pacote ' + cod, 'Buscando…', 'consultando a planilha');
    getJson(urlConsulta + (urlConsulta.indexOf('?') >= 0 ? '&' : '?') + 'pacote=' + encodeURIComponent(cod), function (err, j) {
      if (seq !== _consSeq) return;   // chegou resposta de uma consulta antiga
      if (err || !j || !j.ok) {
        beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'Erro na consulta', (err || (j && j.erro) || 'erro') + ' · toque para tentar de novo');
        card.onclick = function () { card.onclick = null; consultar(cod); }; return;
      }
      card.onclick = null; _ultInfo = null; try { setV('pend', null); } catch (e) {}   // nova consulta: esquece o pacote pendente anterior
      if (j.consulta !== true) { beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'Atualize o script de consulta', 'o script da planilha ainda nao tem a busca por pacote'); return; }
      if (!j.encontrado) { beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'NÃO ENCONTRADO', 'nao esta na planilha · toque para fechar'); return; }
      var prat = j.prateleira || 'SEM PRATELEIRA';
      if (j.status === '*Retirado') { beep('warn'); mostrarCard('#e8590c', '⚠ JÁ RETIRADO' + (j.dataRetirada ? ' em ' + j.dataRetirada : '') + ' · pacote ' + cod, prat, 'toque para fechar'); return; }
      if (j.status && j.status !== 'A Marcado') { beep('warn'); mostrarCard('#e8590c', 'Pacote ' + cod + ' · ' + j.status, prat, 'status na planilha: ' + j.status + ' · toque para fechar'); return; }
      _ultInfo = { cod: cod, prat: prat, ts: Date.now() }; _btnCod = ''; vincularRet(cod, prat); try { setV('pend', _ultInfo); } catch (e) {}
      if (!j.prateleira) { beep('warn'); mostrarCard('#e8590c', 'Pacote ' + cod, 'SEM PRATELEIRA', 'esta na planilha, mas sem prateleira cadastrada · toque para fechar'); return; }
      beep('ok'); mostrarCard('#2b8a3e', '📍 Pacote ' + cod + ' está em', prat, 'toque para fechar');
    });
  }
  // marca o pacote como retirado na planilha (coluna A "*Retirado" + coluna E data/hora). Um toque por pacote.
  function urlAcao(acao, cod) { return urlConsulta + (urlConsulta.indexOf('?') >= 0 ? '&' : '?') + acao + '=' + encodeURIComponent(cod) + '&op=' + encodeURIComponent(operador); }
  function clienteDe(cod) {   // codigo do QR do cliente ligado a este pacote (so se tiver certeza)
    var agora = Date.now(), i, r; syncRets();
    for (i = RETS.length - 1; i >= 0; i--) { r = RETS[i]; if (r.pk === cod && r.st !== 'recusada' && r.st !== 'dispensada' && agora - r.t < 60 * 60 * 1000) return r.q; }
    var sem = RETS.filter(function (x) { return !x.pk && (x.st === 'aberta' || x.st === 'ok') && agora - x.t < 30 * 60 * 1000; });
    if (sem.length === 1) return sem[0].q;
    // ultimo recurso: o QR lido mais recente (ate 30 min), se ainda nao foi ligado a OUTRO pacote
    var u = RETS[RETS.length - 1];
    if (u && u.st !== 'recusada' && (!u.pk || u.pk === cod) && agora - u.t < 30 * 60 * 1000) return u.q;
    // o QR que ESTA aba leu por ultimo, so se nao estiver ligado a OUTRO pacote (o QR e unico por pacote: nunca reaproveitar o do pacote anterior)
    if (_qAtual && agora - _qAtualTs < 15 * 60 * 1000 && !RETS.some(function (x) { return x.q === _qAtual && x.pk && x.pk !== cod; })) return _qAtual;
    return '';
  }
  function retirar(cod, prat, bt) {
    bt.__busy = true; bt.textContent = 'Gravando…'; bt.style.opacity = '.7';
    var cli = ''; try { cli = clienteDe(cod) || ''; } catch (e) {}
    getJson(urlAcao('retirar', cod) + (cli ? '&cliente=' + encodeURIComponent(cli) : ''), function (err, j) {
      bt.__busy = false;
      if (err || !j || !j.ok || j.retirada !== true) {
        beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'NÃO GRAVOU', (err || (j && j.erro) || 'atualize o script de consulta') + ' · toque no botão para tentar de novo',
          [{ txt: '↻ Tentar de novo', fn: function (b2) { retirar(cod, prat, b2); } }]); return;
      }
      if (j.jaRetirado) { beep('warn'); mostrarCard('#e8590c', '⚠ JÁ RETIRADO' + (j.dataRetirada ? ' em ' + j.dataRetirada : ''), prat, 'toque para fechar'); return; }
      if (j.bloqueado) { beep('warn'); mostrarCard('#e8590c', 'Pacote ' + cod + ' · ' + j.status, prat, 'status na planilha · não alterado'); return; }
      if (!j.encontrado) { beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'NÃO ENCONTRADO', 'nao esta na planilha'); return; }
      try { setV('pend', null); } catch (e) {}
      agendarFecharExtra(); addHist({ c: cod, p: prat, s: 'ret', k: 'ret' }); beep('ok'); mostrarCard('#1864ab', '✔ RETIRADO' + (j.dataRetirada ? ' · ' + j.dataRetirada : ''), prat, 'gravado na planilha · pacote ' + cod + (cli ? ' · QR ' + cli : ' · sem QR do cliente'),
        [{ txt: '↩ Desfazer (foi engano)', bg: 'rgba(255,255,255,.2)', cor: '#fff', fn: function (b2) { desfazer(cod, prat, b2); } }]);
    });
  }
  function desfazer(cod, prat, bt) {
    bt.__busy = true; bt.textContent = 'Desfazendo…';
    getJson(urlAcao('desfazer', cod), function (err, j) {
      bt.__busy = false;
      if (err || !j || !j.ok) { beep('err'); mostrarCard('#c92a2a', 'Pacote ' + cod, 'NÃO DESFEZ', (err || (j && j.erro) || 'erro')); return; }
      if (j.desfeito) addHist({ c: cod, p: prat, s: 'desf', k: 'ret' }); beep('warn'); mostrarCard('#495057', 'Pacote ' + cod, j.desfeito ? 'Retirada desfeita' : 'Nada a desfazer', 'planilha voltou ao normal · toque para fechar');
    });
  }
  // RETIRAR no FIM da entrega: aparece quando voce toca em "Ja o entreguei" ou quando o ML mostra "Voce entregou o pacote".
  var _ultInfo = null, _btnCod = '';
  var autoRet = getV('autoRet', true) !== false;   // grava a retirada sozinho quando o ML mostra 'Voce entregou o pacote'
  function autoRetirar(cod, prat) {   // grava *Retirado + data/hora + QR do cliente sem precisar tocar em nada
    var feitos = {}; try { feitos = getV('feitos', {}) || {}; } catch (e) {}
    var agora = Date.now();
    if (feitos[cod] && agora - feitos[cod] < 6 * 3600 * 1000) return;   // este pacote ja foi enviado automaticamente
    feitos[cod] = agora; Object.keys(feitos).forEach(function (k) { if (agora - feitos[k] > 24 * 3600 * 1000) delete feitos[k]; });
    try { setV('feitos', feitos); } catch (e) {}
    mostrarCard('#495057', 'Pacote ' + cod, 'Gravando…', 'marcando como retirado na planilha');
    retirar(cod, prat, { style: {} });
  }
  function mostrarBotaoRetirar() {
    if (funcao !== 'retirada') return;
    var info = _ultInfo; if (!info) { try { info = getV('pend', null); } catch (e) {} }   // guardado no aparelho: vale mesmo se a pagina recarregou
    if (!info || !info.cod || Date.now() - info.ts > 30 * 60 * 1000) return;
    if (_btnCod === info.cod) return;   // ja tratado para este pacote
    _btnCod = info.cod;
    var cod = info.cod, prat = info.prat;
    if (autoRet) { autoRetirar(cod, prat); return; }
    beep('ok');
    var cliQ = ''; try { cliQ = clienteDe(cod) || ''; } catch (e) {}
    mostrarCard('#2b8a3e', 'Entrega concluída · pacote ' + cod, prat, cliQ ? 'QR do cliente a gravar: ' + cliQ : '⚠ QR do cliente NÃO encontrado (a retirada grava sem ele)',
      [{ txt: '✅ RETIRAR (marcar retirado)', bg: '#fff', cor: '#2b8a3e', fn: function (bt) { retirar(cod, prat, bt); } }]);
  }
  document.addEventListener('click', function (e) {
    if (funcao !== 'retirada') return;
    var el = e.target && e.target.closest ? e.target.closest('button,a,[role=button]') : null;
    if (el && /^\s*(J[aá] o entreguei|Entregar pacote)\s*$/i.test(el.textContent || '')) { fecharRet('ok'); if (!autoRet) setTimeout(mostrarBotaoRetirar, 150); }   // com o automatico, so grava quando o ML confirma 'Voce entregou o pacote'
    else if (el && /n[aã]o aceitou/i.test(el.textContent || '')) fecharRet('recusada');
  }, true);
  setInterval(function () {
    if (funcao !== 'retirada') return;
    if (/Voc[eê] entregou (o|esse) pacote/i.test(document.body.innerText || '')) { fecharRet('ok'); mostrarBotaoRetirar(); }
  }, 500);
  // LEITOR EXTERNO do ML: Armazenar -> deixa LIGADO (leitor); Retirada -> deixa DESLIGADO (camera).
  // Ajusta uma vez cada vez que o interruptor aparece (nao briga se voce mexer na mao) e quando troca a funcao.
  var autoLeitor = getV('autoLeitor', true) !== false;
  var _leitorVisto = [], _leitorUrlTs = 0;
  function achaInterruptorLeitor() {
    var els = document.querySelectorAll('div,label,span,p,li'), alvo = null;
    for (var i = 0; i < els.length; i++) {
      var t = els[i].textContent || '';
      if (t.length < 160 && /Usar um leitor externo/i.test(t)) alvo = els[i];   // o ultimo (mais interno) que casa
    }
    for (var c = alvo, n = 0; c && n < 6; c = c.parentElement, n++) {
      var sw = c.querySelector('input[type=checkbox],[role=switch],[aria-checked],button[aria-pressed]');
      if (sw) return sw;
    }
    return null;
  }
  function interruptorLigado(sw) {
    if (sw.tagName === 'INPUT') return !!sw.checked;
    var a = sw.getAttribute('aria-checked'); if (a === null) a = sw.getAttribute('aria-pressed');
    return a === 'true';
  }
  function urlLeitorPermitido() {   // no maximo 2 recarregamentos por 10 min (evita ficar recarregando se o ML ignorar o endereco)
    try {
      var r = JSON.parse(sessionStorage.getItem('bpd_leitor_url') || '{}'), agora = Date.now();
      if (!r.ts || agora - r.ts > 600000) r = { ts: agora, n: 0 };
      if (r.n >= 2) return false;
      r.n++; sessionStorage.setItem('bpd_leitor_url', JSON.stringify(r)); return true;
    } catch (e) { return false; }
  }
  function ajustarLeitor() {
    if (!autoLeitor || !ativo) return;
    var sw = achaInterruptorLeitor();
    var quer = funcao === 'armazenagem' && !drop;   // true = leitor externo ligado
    if (!sw) {   // sem o interruptor na tela: tenta pelo endereco (external_device=true|false), no maximo 1 vez a cada 20s
      var m = /([?&]external_device=)(true|false)/.exec(location.search);
      if (m && (m[2] === 'true') !== quer && /\/operations\/scanner/.test(location.pathname) && urlLeitorPermitido()) {
        location.replace(location.pathname + location.search.replace(m[0], m[1] + quer) + location.hash);
      }
      return;
    }
    if (_leitorVisto.indexOf(sw) >= 0) return;
    _leitorVisto.push(sw); if (_leitorVisto.length > 20) _leitorVisto.shift();
    if (interruptorLigado(sw) === quer) return;
    try { sw.click(); } catch (e) {}
    setTimeout(function () {
      if (interruptorLigado(sw) !== quer) { try { (sw.closest('label') || sw.parentElement || sw).click(); } catch (e) {} }
      setTimeout(function () {
        if (interruptorLigado(sw) === quer) toast('🔧 Leitor externo ' + (quer ? 'LIGADO (armazenar)' : 'DESLIGADO (retirada: câmera)'), 'env');
        else toast('⚠ não consegui ajustar o leitor externo — ajuste na mão', 'mov');
      }, 700);
    }, 600);
  }
  setInterval(ajustarLeitor, 900);

  function trocarFuncao() {
    funcao = funcao === 'armazenagem' ? 'retirada' : 'armazenagem'; setV('funcao', funcao);
    if (modoEscolha || pendente) fecharPainel();
    card.style.display = 'none'; _consSeq++; desenharChip(); _leitorVisto = []; _leitorUrlTs = 0;
    toast(funcao === 'retirada' ? 'Função RETIRADA: bipe o pacote para ver a prateleira' : 'Função ARMAZENAGEM: bipe o pacote para guardar');
    if (funcao === 'retirada') getJson(urlConsulta + (urlConsulta.indexOf('?') >= 0 ? '&' : '?') + 'ping=1', function () {});   // acorda o script
  }
  desenharBadge();
  if (VERSAO) {   // etiqueta pequena e fixa com a versao (nao recebe toque, canto superior esquerdo)
    var etqVersao = document.createElement('div'); etqVersao.id = 'bpd-versao'; etqVersao.textContent = 'v' + VERSAO;
    etqVersao.style.cssText = 'position:fixed;top:2px;left:4px;z-index:2147483647;pointer-events:none;font:700 10px system-ui,Arial,sans-serif;color:#fff;background:rgba(45,50,119,.75);padding:1px 5px;border-radius:6px';
    document.body.appendChild(etqVersao);
  }
  setTimeout(function () {   // ao abrir: avisa se ficou alguma retirada sem finalizar
    var velhas = abertas().filter(function (r) { return Date.now() - r.t > 3 * 60 * 1000; });
    if (funcao === 'retirada' && velhas.length) toast('⚠ ' + velhas.length + ' retirada(s) não finalizada(s): toque no 📋', 'mov');
  }, 2500);
  setInterval(function () { if (funcao === 'retirada') getJson(urlConsulta + (urlConsulta.indexOf('?') >= 0 ? '&' : '?') + 'ping=1', function () {}); }, 240000);
  desenharChip();

  // ---------- menu do Tampermonkey ----------
  // ---------- VERIFICACAO DE PACOTE SEM PRATELEIRA (tela "Estoque na sua agencia") ----------
  // Le a lista inteira do ML (codigos + data de entrada de cada linha) e manda para o script de consulta/retirada (urlConsulta),
  // que NUNCA apaga linhas: pacote novo entra na planilha; pacote sem prateleira ganha uma linha em H (historico mantido);
  // pacote sem prateleira que saiu da lista do ML e REMOVIDO da planilha (linhas com prateleira ou status nunca sao tocadas). Por padrao mostra um resumo e so grava quando voce confirma.
  var confirmarVer = getV('confirmarVer', true) !== false, _verRodando = false;
  var btnVer = document.createElement('div');
  btnVer.textContent = '📥 Verificação de pacote sem prateleira';
  btnVer.style.cssText = 'position:fixed;right:10px;bottom:96px;z-index:2147483645;max-width:250px;text-align:center;background:#1864ab;color:#fff;font:700 13px system-ui,Arial,sans-serif;padding:10px 14px;border-radius:20px;box-shadow:0 3px 12px rgba(0,0,0,.4);display:none;opacity:.94';
  document.body.appendChild(btnVer);
  btnVer.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); verificacaoSemPrateleira(); });
  setInterval(function () {
    var ve = ativo && !_verRodando && /^\/reports\/stock\/v2/.test(location.pathname);   // so na tela de estoque (reports/stock/v2)
    btnVer.style.display = ve ? 'block' : 'none';
  }, 700);
  function minhasUI() { return [toasts, chip, lista, card, btnVer, document.getElementById('bpd-painel'), document.getElementById('bpd-captura')].filter(Boolean); }
  function textoDaPagina() {   // igual a document.body.innerText, sem os paineis deste script (para nao contar codigos dos nossos avisos)
    var m = minhasUI(), ant = [];
    m.forEach(function (e) { ant.push(e.style.display); e.style.display = 'none'; });
    var t = document.body.innerText || '';
    m.forEach(function (e, k) { e.style.display = ant[k]; });
    return t;
  }
  function postJson(url, obj, cb) {
    var corpo = JSON.stringify(obj);
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({ method: 'POST', url: url, data: corpo, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, timeout: 90000,
        onload: function (r) { if (r.status >= 400) { cb('Erro ' + r.status); return; } try { cb(null, JSON.parse(r.responseText)); } catch (e) { cb('Resposta invalida do script'); } },
        onerror: function () { cb('Sem conexao'); }, ontimeout: function () { cb('Tempo esgotado'); } });
    } else {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: corpo }).then(function (r) { return r.json(); }).then(function (j) { cb(null, j); }).catch(function (e) { cb(String(e)); });
    }
  }
  async function lerListaEstoque(atualiza) {
    var esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var mapa = new Map(), meses = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
    var pad = function (n) { return String(n).padStart(2, '0'); }, agora = new Date();
    function ler() {
      (textoDaPagina().match(/\b\d{11}\b/g) || []).forEach(function (id) { if (!mapa.has(id)) mapa.set(id, ''); });   // todo codigo da tela conta, mesmo sem data
      var minhas = minhasUI();
      for (var el of document.querySelectorAll('body *')) {
        var codigo = (el.innerText || '').trim();
        if (!/^\d{11}$/.test(codigo) || minhas.some(function (u) { return u.contains(el); })) continue;
        var pai = el;
        for (var i = 0; i < 8 && pai; i++, pai = pai.parentElement) {
          var texto = pai.innerText || '';
          var ids = [...new Set(texto.match(/\b\d{11}\b/g) || [])];
          if (ids.length > 1) break;
          var datas = [...texto.matchAll(/(\d{1,2})\s+de\s+([a-zç]{3,9})\.?\s*(?:de\s+(\d{4})\s*)?(?:às\s*)?(\d{1,2}):(\d{2})/gi)];
          if (datas.length > 1) break;
          if (datas.length === 1 && ids.length === 1) {
            var m = datas[0], mes = meses[m[2].toLowerCase().slice(0, 3)];
            if (!mes) break;
            var ano = m[3] ? Number(m[3]) : agora.getFullYear();
            var data = new Date(ano, mes - 1, Number(m[1]), Number(m[4]), Number(m[5]));
            if (!m[3] && data > agora) { ano--; data = new Date(ano, mes - 1, Number(m[1]), Number(m[4]), Number(m[5])); }
            if (data.getMonth() !== mes - 1 || data.getDate() !== Number(m[1])) break;
            mapa.set(codigo, pad(m[1]) + '/' + pad(mes) + '/' + ano + ' às ' + pad(m[4]) + ':' + pad(m[5]));
            break;
          }
        }
      }
    }
    var candidatos = [document.scrollingElement, ...document.querySelectorAll('*')].filter(function (e) { return e && e.scrollHeight > e.clientHeight + 200; });
    var area = candidatos.sort(function (a, b) { return (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight); })[0] || document.scrollingElement;
    area.scrollTop = 0; window.scrollTo(0, 0); await esperar(900);
    var anterior = -1, semNovos = 0;
    for (var t = 0; t < 120; t++) {
      ler(); atualiza(mapa.size);
      if (mapa.size === anterior) semNovos++; else { semNovos = 0; anterior = mapa.size; }
      area.scrollTop = area.scrollHeight; window.scrollTo(0, document.body.scrollHeight);
      area.dispatchEvent(new Event('scroll', { bubbles: true })); await esperar(900);
      if (semNovos >= 6) break;
    }
    ler();
    return mapa;
  }
  // Filtro da tela de Estoque: a verificacao so vale para "Para compradores" (nao para "Para coleta")
  function filtroCompradores() {
    var chipDe = function (rotulo) {
      var melhor = null;
      for (var el of document.querySelectorAll('body *')) {
        if (!el.children || el.closest('#bpd-captura')) continue;
        var t = (el.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (t !== rotulo) continue;
        if (!melhor || melhor.contains(el)) melhor = el;   // o mais interno
      }
      if (!melhor) return null;
      for (var i = 0; i < 3 && melhor.parentElement; i++) {   // sobe enquanto o pai e so o proprio botao
        var p = melhor.parentElement;
        if ((p.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase() === rotulo) melhor = p; else break;
      }
      return melhor;
    };
    var marcado = function (el) {
      var n = el;
      for (var i = 0; i < 4 && n; i++, n = n.parentElement) {
        var a = [n.getAttribute('aria-pressed'), n.getAttribute('aria-selected'), n.getAttribute('aria-checked'), n.getAttribute('aria-current')];
        if (a.indexOf('true') >= 0 || a.indexOf('page') >= 0) return true;
        if (a.indexOf('false') >= 0) return false;
        var c = String(n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className || '');
        if (/(^|[-_\s])(selected|active|checked|current|is-on)([-_\s]|$)/i.test(c)) return true;
        if (n.querySelector && n.querySelector('input:checked')) return true;
      }
      return null;
    };
    var lum = function (cor) { var m = String(cor).match(/[\d.]+/g) || []; if (m.length < 3) return 1; if (m.length > 3 && Number(m[3]) === 0) return 1; return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };
    var estilo = function (el) { var s = getComputedStyle(el); return { bg: lum(s.backgroundColor), fg: lum(s.color), peso: Number(s.fontWeight) || 400, borda: s.borderTopColor + s.borderTopWidth }; };
    var cC = chipDe('para coleta'), cP = chipDe('para compradores');
    if (!cP) return 'ausente';
    var mP = marcado(cP), mC = cC ? marcado(cC) : null;
    if (mP === true && mC !== true) return 'ok';
    if (mC === true && mP !== true) return 'coleta';
    if (mP === true && mC === true) return 'indef';
    if (!cC) return 'indef';
    var eP = estilo(cP), eC = estilo(cC);   // sem atributo: o botao selecionado e o que tem fundo mais escuro / texto mais forte
    if (Math.abs(eP.bg - eC.bg) > 0.15) return eP.bg < eC.bg ? 'ok' : 'coleta';
    if (eP.peso !== eC.peso) return eP.peso > eC.peso ? 'ok' : 'coleta';
    if (eP.borda !== eC.borda) return 'indef';
    return 'indef';
  }
  async function verificacaoSemPrateleira(ignorarFiltro) {
    if (_verRodando) return;
    if (ignorarFiltro !== true) {
      var fl = filtroCompradores();
      if (fl !== 'ok') {
        beep('err');
        toast(fl === 'coleta' ? '⚠ O filtro "Para coleta" está ativo. Selecione "Para compradores" e verifique de novo. NÃO enviei nada.' : fl === 'ausente' ? '⚠ Não achei o filtro "Para compradores" nesta tela. NÃO enviei nada. (Menu do Tampermonkey: "Verificação ignorando o filtro")' : '⚠ Não consegui confirmar que "Para compradores" está selecionado. Selecione esse filtro e tente de novo. NÃO enviei nada.', 'err');
        return;
      }
    }
    _verRodando = true; btnVer.style.display = 'none';
    var painel = document.createElement('div'); painel.id = 'bpd-captura';
    painel.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;z-index:2147483647;background:#111;color:#fff;padding:14px;border-radius:12px;font-family:Arial;font-size:16px;text-align:center;box-shadow:0 4px 14px #0008;white-space:pre-line';
    painel.textContent = 'Lendo a lista...'; document.body.appendChild(painel);
    lista.style.display = 'none'; card.style.display = 'none';
    var fim = function (cor, txt, ms) { painel.style.background = cor; painel.textContent = txt; _verRodando = false; setTimeout(function () { painel.remove(); }, ms); };
    var mostrar = function (cor, txt, botoes) {
      painel.style.background = cor; painel.textContent = txt;
      botoes.forEach(function (b) {
        var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = b.t;
        bt.style.cssText = 'display:block;width:100%;margin:10px 0 0;padding:13px 8px;border:0;border-radius:10px;font-size:17px;font-weight:800;font-family:inherit;background:' + (b.bg || '#fff') + ';color:' + (b.cor || '#212529');
        bt.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); b.f(); }); painel.appendChild(bt);
      });
    };
    var cancelar = { t: 'Cancelar', bg: '#495057', cor: '#fff', f: function () { painel.remove(); _verRodando = false; } };
    var gravar = function (pacotes, forcar) {
      painel.style.background = '#111'; painel.textContent = 'Gravando na planilha...';
      postJson(urlConsulta, { verificar: true, forcar: !!forcar, pacotes: pacotes }, function (err, j) {
        if (err || !j || !j.ok) { fim('#b3261e', 'Erro na verificação.\n' + (err || (j && j.erro) || 'sem resposta'), 9000); return; }
        if (j.precisaConfirmar) { aviso(pacotes, j); return; }
        fim('#188038', '✅ Verificação gravada\n' + j.novos + ' novos · ' + j.atualizados + ' sem prateleira atualizados\n' + j.saiu + ' removidos da planilha (saíram da lista)', 10000);
      });
    };
    var aviso = function (pacotes, j) {
      mostrar('#b3261e', '⚠ Atenção: ' + j.sairiam + ' de ' + j.semPrateleira + ' pacotes sem prateleira da planilha NÃO apareceram na lista do ML (' + j.recebidos + ' lidos).\nA lista pode estar incompleta. Se gravar, esses pacotes serão REMOVIDOS da planilha.',
        [{ t: 'Gravar mesmo assim', bg: '#fff', cor: '#b3261e', f: function () { gravar(pacotes, true); } }, cancelar]);
    };
    try {
      var mapa = await lerListaEstoque(function (n) { painel.textContent = 'Lendo a lista...\n' + n + ' pacotes encontrados'; });
      if (!mapa.size) { fim('#b3261e', 'Nenhum pacote encontrado.', 6000); return; }
      var pacotes = [...mapa].map(function (p) { return { codigo: p[0], data: p[1] }; });
      var comData = pacotes.filter(function (p) { return p.data; }).length;
      if (!confirmarVer) { gravar(pacotes, false); return; }
      painel.textContent = 'Conferindo ' + pacotes.length + ' pacotes com a planilha...';
      postJson(urlConsulta, { verificar: true, simular: true, pacotes: pacotes }, function (err, j) {
        if (err || !j || !j.ok) { fim('#b3261e', 'Erro na verificação.\n' + (err || (j && j.erro) || 'sem resposta'), 9000); return; }
        if (j.precisaConfirmar) { aviso(pacotes, j); return; }
        mostrar('#1864ab', 'Verificação · ' + pacotes.length + ' pacotes na lista (' + comData + ' com data)\n' + j.novos + ' novos na planilha\n' + j.atualizados + ' sem prateleira (registro em H)\n' + j.saiu + ' saíram da lista → serão REMOVIDAS da planilha\n' + j.comPrateleira + ' já com prateleira (não mexo)',
          [{ t: '✅ Gravar na planilha', bg: '#fff', cor: '#1864ab', f: function () { gravar(pacotes, false); } }, cancelar]);
      });
    } catch (e) { fim('#b3261e', 'Erro ao ler a lista.', 7000); }
  }

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Função: Armazenagem / Retirada', function () { trocarFuncao(); });
    GM_registerMenuCommand('Verificação de pacote sem prateleira (agora)', function () { verificacaoSemPrateleira(); });
    GM_registerMenuCommand('Verificação ignorando o filtro (use só se o aviso do filtro estiver errado)', function () { verificacaoSemPrateleira(true); });
    GM_registerMenuCommand('Ligar/Desligar retirar automático ao fim da entrega', function () { autoRet = !autoRet; setV('autoRet', autoRet); toast('Retirar automático: ' + (autoRet ? 'LIGADO' : 'DESLIGADO (volta o botão RETIRAR)')); });
    GM_registerMenuCommand('Ligar/Desligar confirmar antes de gravar a verificação', function () { confirmarVer = !confirmarVer; setV('confirmarVer', confirmarVer); toast('Confirmar antes de gravar: ' + (confirmarVer ? 'LIGADO' : 'DESLIGADO')); });
    GM_registerMenuCommand('URL do script de consulta (retirada)', function () { var u = window.prompt('URL do script de consulta (/exec):', urlConsulta); if (u && u.trim()) { urlConsulta = u.trim(); setV('urlConsulta', urlConsulta); } });
    GM_registerMenuCommand('Modo: Fixa / Manual', function () { trocarModo(); });
    GM_registerMenuCommand('Ligar/Desligar ajuste automatico do leitor externo', function () { autoLeitor = !autoLeitor; setV('autoLeitor', autoLeitor); _leitorVisto = []; toast('Ajuste automatico do leitor: ' + (autoLeitor ? 'LIGADO' : 'DESLIGADO')); });
    GM_registerMenuCommand('Trocar operador', function () {
      var n = window.prompt('Operador (' + OPERADORES.join(', ') + '):', operador);
      if (n && n.trim()) { operador = n.trim(); setV('operador', operador); }
    });
    GM_registerMenuCommand('Ligar/Desligar prateleira no ML', function () {
      ativo = !ativo; setV('ativo', ativo); toast(ativo ? 'Prateleira no ML: LIGADO' : 'Prateleira no ML: DESLIGADO');
    });
    GM_registerMenuCommand('Diagnostico (mostra o que foi lido)', function () {
      diag = !diag; setV('diag2', diag); toast('Diagnostico: ' + (diag ? 'LIGADO' : 'DESLIGADO'));
    });
    GM_registerMenuCommand('Alterar URL do script', function () {
      var u = window.prompt('URL do Apps Script (/exec):', urlScript);
      if (u && u.trim()) { urlScript = u.trim(); setV('url', urlScript); }
    });
  }
})();
