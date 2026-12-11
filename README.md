# bipador
## Prateleira direto na bipagem do ML Places (`agencia-ml.user.js`)

Userscript (Tampermonkey) que roda só em `places.mercadolivre.com.br`. Ao bipar o pacote no ML,
abre um painel "Bipe a prateleira"; ao bipar o QR da prateleira salva na mesma planilha
(mesmo Apps Script do Bipador) e devolve o foco ao ML. Não altera `index.html` nem o Apps Script.

Instalar: instale a extensão Tampermonkey no Chrome e abra
https://raw.githubusercontent.com/saulosncm/bipador/main/agencia-ml.user.js e clique em "Instalar".
Menu do Tampermonkey: trocar operador, ligar/desligar, alterar URL.

### Versao para computador (`agencia-ml-pc.user.js`)
Para Chrome no PC com leitor Bluetooth/USB. Script separado (nome/namespace proprios), nao interfere na versao do celular.
Bipar o QR de uma prateleira fixa ela; depois cada pacote bipado vai direto para ela.
