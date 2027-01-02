/**
 * Consulta e retirada de pacotes - Agencia ML (script independente).
 *  ?pacote=COD   -> {ok, consulta:true, encontrado, pacote, prateleira, status, dataRetirada, linha}   (somente leitura)
 *  ?ping=1       -> {ok:true}
 *  ?retirar=COD&op=NOME[&cliente=ABCD.123456] -> marca como retirado: A = "*Retirado", E = data/hora agora e acrescenta "Retirado — data (op)" na coluna H (so se A estiver vazia ou "A Marcado")
 *  ?qr=COD&cliente=ABCD.123456&op=NOME[&marcar=1] -> registra na coluna H "QR cliente ABCD.123456 — data (op)" assim que o QR do cliente e ligado ao pacote. Com marcar=1 tambem grava A = "A Marcado" e a linha "A Marcado — data (op)" em H (so se A estiver vazia; ignora se ja retirado/marcado ou se a mesma linha ja existe)
 *  ?desfazer=COD -> desfaz a retirada feita por engano (limpa E, tira a ultima linha "Retirado" de H; A volta a "A Marcado" se ja tinha sido marcado, senao fica vazia; so se A for "*Retirado")
 *  (sem parametros) -> {ok, pendentes:[...], total}   (lista "Sem prateleira")
 * v14: grava o QR do cliente tambem na coluna J (alem da observacao em H), na identificacao (?qr) e na retirada (?retirar&cliente).
 * v13: na verificacao, a linha duplicada SEM prateleira de um pacote que ja tem prateleira (ou status) em outra linha deixa de receber "Registrado sem prateleira".
 * Unica exclusao: na verificacao (POST verificar), a linha SEM prateleira e SEM status que saiu da lista do ML e removida. Linhas com prateleira ou status nunca sao tocadas.
 */
const SHEET_ID = '1XZgj3q49fk8fq6MS2dsBKo-9i81dP03uMW_m40Nd6D8';
const NOME_ABA = 'Histórico';
const COL_STATUS = 1;       // A: "*Retirado" / "*Vencido (coleta)"
const COL_PACOTE = 2;       // B
const COL_PRATELEIRA = 3;   // C
const COL_DATA_RETIRADA = 5; // E
const COL_MOVIMENTACOES = 8;  // H: historico de movimentacoes (uma linha por evento)
const TXT_RETIRADO = '*Retirado';
const TXT_MARCADO = 'A Marcado';   // gravado na identificacao do pacote (QR do cliente lido), antes da entrega
const TZ = 'America/Sao_Paulo';
const COL_DATA = 4;          // D
const COL_QR = 10;           // J: QR do cliente capturado (ultimo), alem da observacao em H (v14)
const RE_COD = /^\d{11}$/;
const RE_DATA = /^\d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}$/;

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.ping) return _resp({ ok: true, ping: true });

    const aba = SpreadsheetApp.openById(SHEET_ID).getSheetByName(NOME_ABA);
    if (!aba) return _resp({ ok: false, erro: 'Aba nao encontrada: ' + NOME_ABA });
    const lastRow = aba.getLastRow();

    if (p.qr) return _registrarQr(aba, lastRow, String(p.qr).trim(), String(p.cliente || '').trim().toUpperCase(), String(p.op || '').trim(), !!p.marcar);

    if (p.retirar || p.desfazer) return _retirada(aba, lastRow, String(p.retirar || p.desfazer).trim(), !!p.desfazer, String(p.op || '').trim(), String(p.cliente || '').trim());

    if (p.pacote) {
      const cod = String(p.pacote).trim();
      const r = _achar(aba, lastRow, cod);
      if (!r) return _resp({ ok: true, consulta: true, encontrado: false, pacote: cod });
      return _resp(_info(aba, r, cod));
    }

    if (lastRow < 2) return _resp({ ok: true, pendentes: [], total: 0 });
    const valores = aba.getRange(2, COL_PACOTE, lastRow - 1, (COL_PRATELEIRA - COL_PACOTE + 1)).getValues();
    const pendentes = [];
    for (let i = 0; i < valores.length; i++) {
      const pacote = String(valores[i][0] || '').trim();
      const prateleira = String(valores[i][COL_PRATELEIRA - COL_PACOTE] || '').trim();
      if (pacote && !prateleira) pendentes.push(pacote);
    }
    return _resp({ ok: true, pendentes: pendentes, total: pendentes.length });
  } catch (err) {
    return _resp({ ok: false, erro: err.toString() });
  }
}

// linha do pacote: a ultima que tenha prateleira (senao a ultima)
function _achar(aba, lastRow, cod) {
  if (lastRow < 2 || !cod) return 0;
  const achados = aba.getRange(2, COL_PACOTE, lastRow - 1, 1).createTextFinder(cod).matchEntireCell(true).findAll();
  if (!achados.length) return 0;
  let linha = achados[achados.length - 1].getRow();
  for (let i = achados.length - 1; i >= 0; i--) {
    const r = achados[i].getRow();
    if (String(aba.getRange(r, COL_PRATELEIRA).getValue() || '').trim()) { linha = r; break; }
  }
  return linha;
}

function _fmt(v) {
  if (!v) return '';
  return (Object.prototype.toString.call(v) === '[object Date]') ? Utilities.formatDate(v, TZ, 'dd/MM/yyyy HH:mm') : String(v);
}

function _info(aba, r, cod) {
  return {
    ok: true, consulta: true, encontrado: true, pacote: cod,
    prateleira: String(aba.getRange(r, COL_PRATELEIRA).getValue() || '').trim(),
    status: String(aba.getRange(r, COL_STATUS).getValue() || '').trim(),
    dataRetirada: _fmt(aba.getRange(r, COL_DATA_RETIRADA).getValue()),
    linha: r
  };
}

function _retirada(aba, lastRow, cod, desfazer, op, cliente) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const r = _achar(aba, lastRow, cod);
    if (!r) return _resp({ ok: true, retirada: true, encontrado: false, pacote: cod });
    const st = String(aba.getRange(r, COL_STATUS).getValue() || '').trim();
    if (desfazer) {
      if (st !== TXT_RETIRADO) return _resp({ ok: true, retirada: true, desfeito: false, pacote: cod, status: st });
      aba.getRange(r, COL_DATA_RETIRADA).clearContent();
      // remove a ultima linha "Retirado — ..." da coluna H (so se for a ultima)
      const movD = String(aba.getRange(r, COL_MOVIMENTACOES).getValue() || '');
      const linhasD = movD.split('\n');
      if (linhasD.length && /^Retirado — /.test(linhasD[linhasD.length - 1])) {
        linhasD.pop();
        aba.getRange(r, COL_MOVIMENTACOES).setValue(linhasD.join('\n'));
      }
      // se o pacote ja tinha sido marcado na identificacao, volta a "A Marcado"; senao A fica vazia
      const eraMarcado = linhasD.some(function (l) { return l.indexOf('A Marcado — ') === 0; });
      aba.getRange(r, COL_STATUS).setValue(eraMarcado ? TXT_MARCADO : '');
      SpreadsheetApp.flush();
      return _resp({ ok: true, retirada: true, desfeito: true, pacote: cod, linha: r, status: eraMarcado ? TXT_MARCADO : '' });
    }
    if (st === TXT_RETIRADO) {
      return _resp({ ok: true, retirada: true, encontrado: true, jaRetirado: true, status: st, pacote: cod, dataRetirada: _fmt(aba.getRange(r, COL_DATA_RETIRADA).getValue()), linha: r });
    }
    if (st && st !== TXT_MARCADO) return _resp({ ok: true, retirada: true, encontrado: true, bloqueado: true, status: st, pacote: cod, linha: r });
    const agora = new Date();
    aba.getRange(r, COL_STATUS).setValue(TXT_RETIRADO);
    aba.getRange(r, COL_DATA_RETIRADA).setValue(agora);
    // registra na coluna H (Movimentacoes), no mesmo formato da bipagem: "Retirado — dd/MM/yyyy HH:mm (operador)"
    const movA = String(aba.getRange(r, COL_MOVIMENTACOES).getValue() || '');
    let nova = 'Retirado — ' + Utilities.formatDate(agora, TZ, 'dd/MM/yyyy HH:mm') + ' (' + (op || 's/op') + ')';
    if (/^[A-Za-z]{3,6}\.\d{4,8}$/.test(cliente || '')) { nova += ' · QR cliente ' + cliente.toUpperCase(); aba.getRange(r, COL_QR).setValue(cliente.toUpperCase()); }   // codigo lido no QR do cliente (opcional); v14: tambem na coluna J
    aba.getRange(r, COL_MOVIMENTACOES).setValue(movA ? (movA + '\n' + nova) : nova);
    SpreadsheetApp.flush();
    return _resp({ ok: true, retirada: true, encontrado: true, retirado: true, pacote: cod, dataRetirada: _fmt(agora), linha: r });
  } finally {
    lock.releaseLock();
  }
}

// registra o QR do cliente no pacote assim que e identificado (antes da entrega terminar)
function _registrarQr(aba, lastRow, cod, cliente, op, marcar) {
  if (!/^[A-Z]{3,6}\.\d{4,8}$/.test(cliente)) return _resp({ ok: true, qr: true, registrado: false, motivo: 'cliente invalido', pacote: cod });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const r = _achar(aba, lastRow, cod);
    if (!r) return _resp({ ok: true, qr: true, encontrado: false, pacote: cod });
    const st = String(aba.getRange(r, COL_STATUS).getValue() || '').trim();
    if (st) return _resp({ ok: true, qr: true, encontrado: true, registrado: false, marcado: st === TXT_MARCADO, motivo: 'status ' + st, pacote: cod, linha: r });
    if (String(aba.getRange(r, COL_QR).getValue() || '').trim() !== cliente) aba.getRange(r, COL_QR).setValue(cliente);   // v14: coluna J
    const mov = String(aba.getRange(r, COL_MOVIMENTACOES).getValue() || '');
    const qrJa = mov.split('\n').some(function (l) { return l.indexOf('QR cliente ' + cliente + ' — ') === 0; });
    if (qrJa && !marcar) return _resp({ ok: true, qr: true, encontrado: true, registrado: false, motivo: 'ja registrado', pacote: cod, linha: r });
    const agora = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm'), quem = ' (' + (op || 's/op') + ')';
    const novas = [];
    if (!qrJa) novas.push('QR cliente ' + cliente + ' — ' + agora + quem);
    if (marcar) { novas.push('A Marcado — ' + agora + quem); aba.getRange(r, COL_STATUS).setValue(TXT_MARCADO); }
    aba.getRange(r, COL_MOVIMENTACOES).setValue(mov ? (mov.replace(/\s+$/, '') + '\n' + novas.join('\n')) : novas.join('\n'));
    SpreadsheetApp.flush();
    return _resp({ ok: true, qr: true, encontrado: true, registrado: !qrJa, marcado: !!marcar, pacote: cod, linha: r });
  } finally {
    lock.releaseLock();
  }
}

// ---------- VERIFICACAO DE PACOTES SEM PRATELEIRA (POST) ----------
function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.verificar) return _verificar(d);
    return _resp({ ok: false, erro: 'Acao desconhecida' });
  } catch (err) {
    return _resp({ ok: false, erro: String(err.message || err) });
  }
}

function _verificar(d, abaTeste) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const lista = (Array.isArray(d.pacotes) ? d.pacotes : []).map(function (p) {
      return { codigo: String(p && p.codigo || '').trim(), data: String(p && p.data || '').trim() };
    }).filter(function (p) { return RE_COD.test(p.codigo); });
    const mapa = new Map();
    lista.forEach(function (p) { if (!mapa.has(p.codigo) || (!mapa.get(p.codigo) && p.data)) mapa.set(p.codigo, RE_DATA.test(p.data) ? p.data : ''); });
    if (!mapa.size) return _resp({ ok: false, erro: 'Nenhum pacote valido recebido' });

    const aba = abaTeste || SpreadsheetApp.openById(SHEET_ID).getSheetByName(NOME_ABA);
    if (!aba) return _resp({ ok: false, erro: 'Aba nao encontrada: ' + NOME_ABA });
    const gravar = !d.simular;   // simular:true calcula e conta, mas nao grava nada
    const agora = new Date();
    const agoraTxt = Utilities.formatDate(agora, TZ, 'dd/MM/yyyy') + ' às ' + Utilities.formatDate(agora, TZ, 'HH:mm');
    const ultima = aba.getLastRow();
    const linhas = ultima >= 2 ? aba.getRange(2, 1, ultima - 1, COL_MOVIMENTACOES).getValues() : [];

    const existentes = new Set();      // codigos que ja tem alguma linha
    const jaTemOutra = new Set();      // codigos que tem prateleira ou status em ALGUMA linha (a linha duplicada sem prateleira dele nao e pendente)
    const semPrat = [];                // linhas sem prateleira e sem status: {r, cod, h}
    let comPrat = 0, comStatus = 0;
    linhas.forEach(function (l, i) {
      const cod = String(l[COL_PACOTE - 1] || '').trim();
      if (!RE_COD.test(cod)) return;
      existentes.add(cod);
      const st = String(l[COL_STATUS - 1] || '').trim(), pr = String(l[COL_PRATELEIRA - 1] || '').trim();
      if (st) { jaTemOutra.add(cod); if (mapa.has(cod)) comStatus++; return; }
      if (pr) { jaTemOutra.add(cod); if (mapa.has(cod)) comPrat++; return; }
      semPrat.push({ r: i + 2, cod: cod, h: String(l[COL_MOVIMENTACOES - 1] || '') });
    });

    // guarda de seguranca: lista incompleta (ex.: a tela nao carregou tudo) marcaria muitos pacotes como "saiu"
    const sairam = semPrat.filter(function (x) { return !mapa.has(x.cod); });
    if (!d.forcar && semPrat.length >= 10 && sairam.length > semPrat.length * 0.4) {
      return _resp({ ok: true, verificar: true, precisaConfirmar: true, recebidos: mapa.size, semPrateleira: semPrat.length, sairiam: sairam.length });
    }

    const add = function (h, txt) { return h && h.trim() ? h.replace(/\s+$/, '') + '\n' + txt : txt; };
    let atualizados = 0, saiu = 0, novos = [];
    const remover = [];   // linhas (sem prateleira e sem status) que sairam da lista do ML: serao removidas da planilha

    // 1) ja na planilha, sem prateleira, ainda na lista do ML
    semPrat.forEach(function (x) {
      if (mapa.has(x.cod) && jaTemOutra.has(x.cod)) return;   // duplicata sem prateleira de um pacote que ja tem prateleira em outra linha: nao marca como pendente (v13)
      if (mapa.has(x.cod)) {
        let h = x.h; const data = mapa.get(x.cod);
        if (data && h.indexOf('Pacote deu entrada ' + data) < 0) h = add(h, 'Pacote deu entrada ' + data);
        h = add(h, 'Registrado sem prateleira ' + agoraTxt);
        if (gravar) aba.getRange(x.r, COL_MOVIMENTACOES).setValue(h);
        atualizados++;
      } else {
        // 2) saiu da lista do ML: a linha e removida da planilha (so linhas sem prateleira e sem status chegam aqui)
        remover.push(x);
        saiu++;
      }
    });

    // remove de baixo para cima (para nao deslocar as outras linhas); confere o codigo na linha antes de apagar
    if (gravar && remover.length) {
      const rs = remover.slice().sort(function (a, b) { return b.r - a.r; });
      let i = 0;
      while (i < rs.length) {
        let j = i;   // junta linhas seguidas em um unico apagar
        while (j + 1 < rs.length && rs[j + 1].r === rs[j].r - 1) j++;
        const ok = rs.slice(i, j + 1).every(function (x) {
          return String(aba.getRange(x.r, COL_PACOTE).getValue() || '').trim() === x.cod
            && !String(aba.getRange(x.r, COL_STATUS).getValue() || '').trim()
            && !String(aba.getRange(x.r, COL_PRATELEIRA).getValue() || '').trim();
        });
        if (ok) aba.deleteRows(rs[j].r, j - i + 1);
        i = j + 1;
      }
    }

    // 3) pacote novo (sem nenhuma linha): cria no fim
    mapa.forEach(function (data, cod) { if (!existentes.has(cod)) novos.push(cod); });
    if (novos.length && gravar) {
      const ini = Math.max(aba.getLastRow() + 1, 2), n = novos.length;
      aba.getRange(ini, COL_PACOTE, n, 1).setNumberFormat('@').setValues(novos.map(function (c) { return [c]; }));
      aba.getRange(ini, COL_DATA, n, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss').setValues(novos.map(function () { return [agora]; }));
      aba.getRange(ini, COL_MOVIMENTACOES, n, 1).setValues(novos.map(function (c) {
        const data = mapa.get(c); return [(data ? 'Pacote deu entrada ' + data + '\n' : '') + 'Registrado sem prateleira ' + agoraTxt];
      }));
    }
    SpreadsheetApp.flush();
    return _resp({ ok: true, verificar: true, simulacao: !gravar, recebidos: mapa.size, novos: novos.length, atualizados: atualizados, saiu: saiu, comPrateleira: comPrat, comStatus: comStatus, codigosNovos: novos });
  } finally {
    lock.releaseLock();
  }
}

// Teste interno (rodar pelo editor): cria uma aba temporaria, confere a verificacao e apaga a aba. Nao toca na aba Histórico.
function _testeVerificacao() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let t = ss.getSheetByName('_teste_verificacao'); if (t) ss.deleteSheet(t);
  t = ss.insertSheet('_teste_verificacao');
  try {
    t.getRange(1, 1, 1, 9).setValues([['Status', 'Númeração', 'Prat', 'Data', 'Retirada', 'Venc', 'Op', 'Mov', 'Nome']]);
    t.getRange(2, 2, 7, 1).setNumberFormat('@');
    t.getRange(2, 1, 7, 9).setValues([
      ['', '11111111111', '(L2) Prat 36', '', '', '', '', '', ''],
      ['', '48000000001', '', '', '', '', '', 'Armazenado antes', ''],
      ['', '48000000002', '', '', '', '', '', 'Historico antigo', ''],
      ['', '48000000007', '', '', '', '', '', 'Outro que saiu', ''],
      ['', '48000000003', '(L2) Prat 5', '', '', '', '', '', ''],
      ['*Retirado', '48000000004', '', '', '', '', '', 'Retirado — x', ''],
      ['', '48000000005', '', '', '', '', '', 'Pacote deu entrada 11/12/2026 às 16:56', '']
    ]);
    const pk = [{ codigo: '48000000001', data: '10/12/2026 às 17:10' }, { codigo: '48000000005', data: '11/12/2026 às 16:56' }, { codigo: '48000000003', data: '10/12/2026 às 17:11' }, { codigo: '48000000099', data: '12/12/2026 às 01:00' }, { codigo: '48000000098', data: '' }];
    const sim = JSON.parse(_verificar({ verificar: true, simular: true, pacotes: pk }, t).getContent());
    Logger.log('SIMULACAO: ' + JSON.stringify(sim) + ' | linhas=' + t.getLastRow());
    const r = JSON.parse(_verificar({ verificar: true, pacotes: pk }, t).getContent());
    Logger.log('RESULTADO: ' + JSON.stringify(r));
    t.getRange(1, 1, t.getLastRow(), 9).getValues().forEach(function (l, i) { Logger.log('L' + (i + 1) + ': ' + JSON.stringify(l)); });
    const r2 = JSON.parse(_verificar({ verificar: true, pacotes: pk }, t).getContent());
    Logger.log('2a VEZ: ' + JSON.stringify(r2) + ' | H L3=' + JSON.stringify(t.getRange(3, 8).getValue()) + ' | linhas=' + t.getLastRow());
  } finally { ss.deleteSheet(t); }
}

function _resp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
