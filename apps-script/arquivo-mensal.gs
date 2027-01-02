/**
 * Arquivo mensal + coluna J (QR do cliente) - Agencia ML.
 * NAO e o script em producao: e uma proposta para teste. Nao muda nenhum gatilho sozinho.
 *
 *  preencherQrNaColunaJ()    -> uma vez: preenche J (ultimo "QR cliente" da observacao H) nas linhas da aba Historico
 *  moverHistoricoParaMeses() -> no lugar de moverHistoricoParaLog: linhas com mais de DIAS_LIMITE dias (coluna D)
 *                               vao INTEIRAS (colunas A a J) para a aba do mes de D ("Jan 2027"), criada se nao existir.
 *                               Linhas "A Marcado" (marcadas e ainda nao retiradas) NAO saem do Historico.
 *                               So apaga do Historico depois de conferir que gravou no destino.
 */
const AM_ABA_ORIGEM = 'Histórico';
const AM_DIAS_LIMITE = 12;
const AM_COL_DATA = 4;        // D
const AM_COL_STATUS = 1;      // A
const AM_COL_OBS = 8;         // H
const AM_COL_QR = 10;         // J
const AM_NCOLS = 10;          // A a J
const AM_MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const AM_RE_QR = /QR cliente ([A-Za-z]{3,6}\.\d{4,8})/g;

function nomeAbaMes_(data) {
  return AM_MESES[data.getMonth()] + ' ' + data.getFullYear();
}

// ultimo QR citado na observacao (o mais recente vale); '' se nao houver
function ultimoQr_(obs) {
  let m, ult = '';
  const re = new RegExp(AM_RE_QR.source, 'g');
  while ((m = re.exec(String(obs || ''))) !== null) ult = m[1].toUpperCase();
  return ult;
}

function preencherQrNaColunaJ(ss) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  const aba = ss.getSheetByName(AM_ABA_ORIGEM);
  const ultima = aba.getLastRow();
  if (ultima < 2) return { preenchidos: 0 };
  const obs = aba.getRange(2, AM_COL_OBS, ultima - 1, 1).getValues();
  const jAtual = aba.getRange(2, AM_COL_QR, ultima - 1, 1).getValues();
  let n = 0;
  const novo = obs.map(function (l, i) {
    const qr = ultimoQr_(l[0]);
    if (qr && String(jAtual[i][0] || '').trim() !== qr) { n++; return [qr]; }
    return [jAtual[i][0]];
  });
  if (n) aba.getRange(2, AM_COL_QR, novo.length, 1).setValues(novo);
  return { preenchidos: n };
}

function moverHistoricoParaMeses(ss, agora) {
  ss = ss || SpreadsheetApp.getActiveSpreadsheet();
  agora = agora || new Date();
  const origem = ss.getSheetByName(AM_ABA_ORIGEM);
  if (!origem) throw new Error('Aba nao encontrada: ' + AM_ABA_ORIGEM);
  const ultima = origem.getLastRow();
  if (ultima < 2) return { movidos: 0 };
  const dados = origem.getRange(2, 1, ultima - 1, AM_NCOLS).getValues();
  const formatos = origem.getRange(2, 1, ultima - 1, AM_NCOLS).getNumberFormats();
  const cab = origem.getRange(1, 1, 1, AM_NCOLS).getValues();
  const porAba = {};   // nome -> [{i, linha, fmt}]
  let mantidosMarcados = 0;
  for (let i = 0; i < dados.length; i++) {
    const d = dados[i][AM_COL_DATA - 1];
    if (!(d instanceof Date)) continue;
    if ((agora - d) / 86400000 <= AM_DIAS_LIMITE) continue;
    if (String(dados[i][AM_COL_STATUS - 1] || '').trim() === 'A Marcado') { mantidosMarcados++; continue; }
    const nome = nomeAbaMes_(d);
    (porAba[nome] = porAba[nome] || []).push({ i: i, linha: dados[i], fmt: formatos[i] });
  }
  const apagar = [];
  let movidos = 0;
  Object.keys(porAba).forEach(function (nome) {
    let dest = ss.getSheetByName(nome);
    if (!dest) { dest = ss.insertSheet(nome); dest.getRange(1, 1, 1, AM_NCOLS).setValues(cab); }
    const itens = porAba[nome];
    const ini = Math.max(dest.getLastRow() + 1, 2);
    dest.getRange(ini, 1, itens.length, AM_NCOLS).setNumberFormats(itens.map(function (x) { return x.fmt; }));
    dest.getRange(ini, 1, itens.length, AM_NCOLS).setValues(itens.map(function (x) { return x.linha; }));
    // conferencia: o que foi gravado tem que ser igual ao que saiu
    const lido = dest.getRange(ini, 1, itens.length, AM_NCOLS).getValues();
    const ok = itens.every(function (x, k) { return String(lido[k][1]) === String(x.linha[1]) && String(lido[k][AM_COL_DATA - 1]) === String(x.linha[AM_COL_DATA - 1]); });
    if (!ok) throw new Error('Conferencia falhou na aba ' + nome + ': nada foi apagado do Historico');
    itens.forEach(function (x) { apagar.push(x.i + 2); });
    movidos += itens.length;
  });
  apagar.sort(function (a, b) { return b - a; });   // de baixo para cima
  let k = 0;
  while (k < apagar.length) {
    let j = k;
    while (j + 1 < apagar.length && apagar[j + 1] === apagar[j] - 1) j++;
    origem.deleteRows(apagar[j], j - k + 1);
    k = j + 1;
  }
  return { movidos: movidos, mantidosMarcados: mantidosMarcados, abas: Object.keys(porAba) };
}
