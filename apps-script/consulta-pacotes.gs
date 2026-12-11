/**
 * Script de CONSULTA (somente leitura) - Bipador / Agencia ML.
 * Cole este codigo no Apps Script "pendentes" (o que ja tem o link /exec da lista "Sem prateleira"),
 * depois: Implantar > Gerenciar implantacoes > lapis > Versao: "Nova versao" > Implantar.
 * O link /exec continua o mesmo. NAO altera o script de bipagem (producao) e NAO grava nada na planilha.
 *
 *  ?pacote=XXXXXXXXXXX -> {ok, consulta:true, encontrado, pacote, prateleira, linha}   (usado na RETIRADA)
 *  ?ping=1             -> {ok:true}                                                   (acorda o script)
 *  (sem parametros)    -> {ok, pendentes:[...], total}                                (lista "Sem prateleira")
 */
const SHEET_ID = '1XZgj3q49fk8fq6MS2dsBKo-9i81dP03uMW_m40Nd6D8';
const NOME_ABA = 'Histórico';
const COL_PACOTE = 2;
const COL_PRATELEIRA = 3;

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.ping) return _resp({ ok: true, ping: true });

    const aba = SpreadsheetApp.openById(SHEET_ID).getSheetByName(NOME_ABA);
    if (!aba) return _resp({ ok: false, erro: 'Aba nao encontrada: ' + NOME_ABA });
    const lastRow = aba.getLastRow();

    if (p.pacote) {
      const cod = String(p.pacote).trim();
      if (lastRow < 2) return _resp({ ok: true, consulta: true, encontrado: false, pacote: cod });
      const achados = aba.getRange(2, COL_PACOTE, lastRow - 1, 1)
        .createTextFinder(cod).matchEntireCell(true).findAll();
      if (!achados.length) return _resp({ ok: true, consulta: true, encontrado: false, pacote: cod });
      // se houver linhas repetidas, usa a ultima que tenha prateleira (senao a ultima)
      let linha = achados[achados.length - 1].getRow(), prat = '';
      for (let i = achados.length - 1; i >= 0; i--) {
        const r = achados[i].getRow();
        const v = String(aba.getRange(r, COL_PRATELEIRA).getValue() || '').trim();
        if (v) { linha = r; prat = v; break; }
      }
      return _resp({ ok: true, consulta: true, encontrado: true, pacote: cod, prateleira: prat, linha: linha });
    }

    // sem parametros: lista de pacotes sem prateleira (comportamento original)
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

function _resp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
