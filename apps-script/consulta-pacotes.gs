/**
 * Consulta e retirada de pacotes - Agencia ML (script independente).
 *  ?pacote=COD   -> {ok, consulta:true, encontrado, pacote, prateleira, status, dataRetirada, linha}   (somente leitura)
 *  ?ping=1       -> {ok:true}
 *  ?retirar=COD&op=NOME -> marca como retirado: A = "*Retirado", E = data/hora agora e acrescenta "Retirado — data (op)" na coluna H (so se A estiver vazia)
 *  ?desfazer=COD -> desfaz a retirada feita por engano (limpa A e E e tira a ultima linha "Retirado" de H, so se A for "*Retirado")
 *  (sem parametros) -> {ok, pendentes:[...], total}   (lista "Sem prateleira")
 * Nunca apaga linhas e nunca mexe em outras colunas.
 *
 * COPIA DE REFERENCIA (implantacao versao 5 + correcao do formato de data, 12/12/2026).
 * O codigo oficial fica no projeto Apps Script "Projeto sem titulo" da conta saullomote@gmail.com.
 */
const SHEET_ID = '1XZgj3q49fk8fq6MS2dsBKo-9i81dP03uMW_m40Nd6D8';
const NOME_ABA = 'Histórico';
const COL_STATUS = 1;       // A: "*Retirado" / "*Vencido (coleta)"
const COL_PACOTE = 2;       // B
const COL_PRATELEIRA = 3;   // C
const COL_DATA_RETIRADA = 5; // E
const COL_MOVIMENTACOES = 8;  // H: historico de movimentacoes (uma linha por evento)
const TXT_RETIRADO = '*Retirado';
const TZ = 'America/Sao_Paulo';

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.ping) return _resp({ ok: true, ping: true });

    const aba = SpreadsheetApp.openById(SHEET_ID).getSheetByName(NOME_ABA);
    if (!aba) return _resp({ ok: false, erro: 'Aba nao encontrada: ' + NOME_ABA });
    const lastRow = aba.getLastRow();

    if (p.retirar || p.desfazer) return _retirada(aba, lastRow, String(p.retirar || p.desfazer).trim(), !!p.desfazer, String(p.op || '').trim());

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

function _retirada(aba, lastRow, cod, desfazer, op) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const r = _achar(aba, lastRow, cod);
    if (!r) return _resp({ ok: true, retirada: true, encontrado: false, pacote: cod });
    const st = String(aba.getRange(r, COL_STATUS).getValue() || '').trim();
    if (desfazer) {
      if (st !== TXT_RETIRADO) return _resp({ ok: true, retirada: true, desfeito: false, pacote: cod, status: st });
      aba.getRange(r, COL_STATUS).setValue('');
      aba.getRange(r, COL_DATA_RETIRADA).clearContent();
      // remove a ultima linha "Retirado — ..." da coluna H (so se for a ultima)
      const movD = String(aba.getRange(r, COL_MOVIMENTACOES).getValue() || '');
      const linhasD = movD.split('\n');
      if (linhasD.length && /^Retirado — /.test(linhasD[linhasD.length - 1])) {
        linhasD.pop();
        aba.getRange(r, COL_MOVIMENTACOES).setValue(linhasD.join('\n'));
      }
      SpreadsheetApp.flush();
      return _resp({ ok: true, retirada: true, desfeito: true, pacote: cod, linha: r });
    }
    if (st === TXT_RETIRADO) {
      return _resp({ ok: true, retirada: true, encontrado: true, jaRetirado: true, pacote: cod, dataRetirada: _fmt(aba.getRange(r, COL_DATA_RETIRADA).getValue()), linha: r });
    }
    if (st) return _resp({ ok: true, retirada: true, encontrado: true, bloqueado: true, status: st, pacote: cod, linha: r });
    const agora = new Date();
    aba.getRange(r, COL_STATUS).setValue(TXT_RETIRADO);
    aba.getRange(r, COL_DATA_RETIRADA).setValue(agora);
    // registra na coluna H (Movimentacoes), no mesmo formato da bipagem: "Retirado — dd/MM/yyyy HH:mm (operador)"
    const movA = String(aba.getRange(r, COL_MOVIMENTACOES).getValue() || '');
    const nova = 'Retirado — ' + Utilities.formatDate(agora, TZ, 'dd/MM/yyyy HH:mm') + ' (' + (op || 's/op') + ')';
    aba.getRange(r, COL_MOVIMENTACOES).setValue(movA ? (movA + '\n' + nova) : nova);
    SpreadsheetApp.flush();
    return _resp({ ok: true, retirada: true, encontrado: true, retirado: true, pacote: cod, dataRetirada: _fmt(agora), linha: r });
  } finally {
    lock.releaseLock();
  }
}

function _resp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
