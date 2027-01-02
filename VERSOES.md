# Histórico de versões — Agência Mercado Livre (Tampermonkey)

Cada link abaixo é **fixo** (aponta para um commit): abrir o link instala exatamente aquela versão, mesmo que o arquivo principal mude depois.

> **Regra:** a cada nova versão salva, enviar os links fixos por e-mail para Mundoeletro.ecommerce@gmail.com (pedido do usuário em 21/12/2026).
> O app manual (`index.html`, https://saulosncm.github.io/bipador/) **não foi alterado** em nenhuma dessas versões. Último commit dele: `2ba204d`.
> **VERSÃO ESTÁVEL (definida em 14/12/2026):** celular **2.37** (`f71011f`) e PC **1.35** (`f71011f`), com o script da planilha na **versão 12**. A anterior estável do celular era a 1.8 (`aff4d88`), mantida na tabela caso precise voltar.
> - Celular estável: https://raw.githubusercontent.com/saulosncm/bipador/f71011f/agencia-ml.user.js
> - PC estável: https://raw.githubusercontent.com/saulosncm/bipador/f71011f/agencia-ml-pc.user.js

## Celular (`agencia-ml.user.js`, Firefox + Tampermonkey)
| Versão | Commit | O que mudou | Link fixo |
|---|---|---|---|
| 1.0 | `9aff5bc` | Primeira versão: abre campo ao bipar para registrar a prateleira | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/9aff5bc/agencia-ml.user.js) |
| 1.1 | `38e82f3` | Leitura por câmera (celular), seletor de prateleira, modo diagnóstico | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/38e82f3/agencia-ml.user.js) |
| 1.2 | `428a0f9` | Diagnóstico de rede para descobrir como o ML entrega o código lido pela câmera | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/428a0f9/agencia-ml.user.js) |
| 1.3 | `c10a06f` | Detecta pacote pelo contador 'N pacotes recebidos' | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c10a06f/agencia-ml.user.js) |
| 1.4 | `980c7db` | Detecta pacote pelas chamadas de rede (Datadog), lista 'pacotes escaneados'; diagnóstico ligado | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/980c7db/agencia-ml.user.js) |
| 1.5 | `d2f2b56` | Botões de operador no painel (sem prompt); evita reabrir painel | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d2f2b56/agencia-ml.user.js) |
| 1.6 | `5dba748` | Não pede operador (padrão 'ML Places') | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5dba748/agencia-ml.user.js) |
| 1.7 | `f671b8d` | Digitar o número da prateleira + botão OK | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/f671b8d/agencia-ml.user.js) |
| 1.8 | `aff4d88` | Prateleira fixa: escolhe uma vez e os pacotes vão para ela (estável até 14/12/2026; substituída pela 2.37) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/aff4d88/agencia-ml.user.js) |
| 1.9 | `42715d0` | Pacote repetido com outra prateleira fixa troca de prateleira | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/42715d0/agencia-ml.user.js) |
| 2.0 | `5a2bfd4` | Fila guardada no aparelho com reenvio automático e contador na tela | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5a2bfd4/agencia-ml.user.js) |
| 2.1 | `98e6837` | Botão Fechar no painel, faixa abre/fecha o painel, select fecha ao escolher | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/98e6837/agencia-ml.user.js) |
| 2.2 | `8e6c35d` | Bipar QR da prateleira com leitor externo fixa a prateleira | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/8e6c35d/agencia-ml.user.js) |
| 2.3 | `702b641` | Modo Fixa/Alternado; pula a tela 'Continuar' do PICK UP | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/702b641/agencia-ml.user.js) |
| 2.4 | `1173daf` | Pula a tela 'Você já escaneou este pacote' (Entendi) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1173daf/agencia-ml.user.js) |
| 2.5 | `38726aa` | Função Retirada (mostra a prateleira) — apontava para o script 'pendentes' (não usar) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/38726aa/agencia-ml.user.js) |
| 2.6 | `d6e04a9` | Retirada usa o script de consulta novo e independente | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d6e04a9/agencia-ml.user.js) |
| 2.7 | `040bb23` | Retirada lê o número na tela 'Identifique o pacote' | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/040bb23/agencia-ml.user.js) |
| 2.8 | `1a57f6b` | Botão RETIRAR (marca *Retirado + data); cartão mais acima | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1a57f6b/agencia-ml.user.js) |
| 2.8.1 | `a01c85d` | Retirar envia o operador para a coluna H | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a01c85d/agencia-ml.user.js) |
| 2.9 | `672122d` | RETIRAR só no fim da entrega; ignora código curto; sem avisos de diagnóstico na Retirada | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/672122d/agencia-ml.user.js) |
| 2.10 | `740bdbb` | Lista dos últimos pacotes (📋); remove digitar prateleira manual | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/740bdbb/agencia-ml.user.js) |
| 2.11 | `bec58d2` | Leitor externo do ML: liga em Armazenar, desliga em Retirada  | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/bec58d2/agencia-ml.user.js) |
| 2.12 | `1dedd07` | Retirada: guarda o código do QR do cliente (ex.: LONA.946191) e lista as retiradas não finalizadas no 📋 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1dedd07/agencia-ml.user.js) |
| 2.13 | `9dc66e2` | Botão 📅 "Capturar datas" na tela Estoque (antigo atalho ##qq do Tasker) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/9dc66e2/agencia-ml.user.js) |
| 2.14 | `cca0197` | Botão 📥 "Enviar lista" na tela Estoque (antigo atalho ##q: envia os códigos e a planilha adiciona os que faltam) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/cca0197/agencia-ml.user.js) |
| 2.15 | `699ba3b` | Botão 📥 "Verificação de pacote sem prateleira" (lê lista + datas; mostra resumo e só grava ao confirmar; nunca apaga linhas). Removidos 📅 e 📥 antigos | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/699ba3b/agencia-ml.user.js) |
| 2.16 | `ee69ac7` | RETIRAR grava também o código do QR do cliente na coluna H ("· QR cliente LONA.946191"), quando foi lido | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/ee69ac7/agencia-ml.user.js) |
| 2.17 | `d749377` | Botão de verificação sobe (não cobre o botão do QR) e só aparece em reports/stock/v2; tocar em Retirada/Armazenar abre a tela de bipagem | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d749377/agencia-ml.user.js) |
| 2.18 | `2de2459` | Verificação: pacote sem prateleira que saiu da lista do ML é REMOVIDO da planilha (não vai mais para Pré Triagem) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/2de2459/agencia-ml.user.js) |
| 2.19 | `c087bce` | Mostra a versão na tela do ML: aviso ao abrir a página e no cabeçalho do 📋 (a partir de agora toda versão nova mostra o próprio número) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c087bce/agencia-ml.user.js) |
| 2.20 | `a2ccaaa` | A versão vira uma etiqueta pequena fixa ("v2.20.0") no canto superior esquerdo, sem aviso grande e sem cobrir botões | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a2ccaaa/agencia-ml.user.js) |
| 2.21 | `6c08d33` | Botão RETIRAR mostra "QR do cliente a gravar: …" (ou avisa que não achou); liga o QR ao pacote com mais folga (30 min) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/6c08d33/agencia-ml.user.js) |
| 2.22 | `46eb811` | Retirada AUTOMÁTICA: ao aparecer "Você entregou o pacote" grava *Retirado, data/hora e QR do cliente (sem tocar em nada). Menu do Tampermonkey volta ao botão manual | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/46eb811/agencia-ml.user.js) |
| 2.23 | `6f6b550` | Várias abas na Retirada (um cliente, vários pacotes): as abas compartilham o QR do cliente; mesmo QR lido de novo para outro pacote vale; aba que não leu o QR usa o do mesmo cliente (até 10 min) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/6f6b550/agencia-ml.user.js) |
| 2.24 | `d761fbc` | QR do cliente vai para a coluna H assim que o pacote é identificado (vínculo exato; tenta de novo se falhar); a retirada final continua gravando o QR. Requer Apps Script v10 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d761fbc/agencia-ml.user.js) |
| 2.25 | `3032ed4` | 3 botões de modo no chip: 🧑 Retirada, 📍 Armazenar fixa (usa a tela do ML, como antes) e ✍ Manual (leitor externo: bipa o pacote e depois a prateleira, sem usar a tela do ML; o ML não recebe as teclas) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3032ed4/agencia-ml.user.js) |
| 2.26 | `817a822` | Quando o ML entra em loop (telas PICK UP / "Você já escaneou este pacote" se repetindo: 3 laranjas ou 4 PICK UP em 30 s), o script para de tocar nelas e clica em Voltar (seta do cabeçalho; senão, voltar do navegador) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/817a822/agencia-ml.user.js) |
| 2.27 | `fe762dc` | Loop do ML mais rápido: quando as 2 telas alternam (PICK UP, laranja, PICK UP — 3 telas seguidas em até 6 s), clica em Voltar. Telas lentas ou uma laranja isolada não disparam | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/fe762dc/agencia-ml.user.js) |
| 2.28 | `d7c8947` | O script NÃO clica mais em Continuar (PICK UP) nem em Entendi (já escaneou): confirmação sempre manual. PICK UP: tela piscando em vermelho + som alto e fixo até a tela sair; "já escaneou": faixa + bipe de aviso até sair. O Voltar automático do loop continua | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d7c8947/agencia-ml.user.js) |
| 2.29 | `3b2e113` | Tela "Você já escaneou este pacote": volta a clicar em Entendi sozinho (~1,5 s depois do aviso); o aviso dura até a tela sair. PICK UP continua SEM clique automático, com alarme alto até você confirmar | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3b2e113/agencia-ml.user.js) |
| 2.30 | `5faa43d` | Na tela de bipagem do ML (/operations/scanner) o chip desce (188 px) para não cobrir o botão de digitar o código manualmente; cartão e lista acompanham. Nas outras telas continua no alto | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5faa43d/agencia-ml.user.js) |
| 2.31 | `3bf34b2` | Removido o Voltar automático quando as telas PICK UP / "já escaneou" se repetem. Os alarmes e o clique em Entendi continuam | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3bf34b2/agencia-ml.user.js) |
| 2.32 | `da16be0` | Tela PICK UP: alarme forte (pisca + som) e ~0,8 s depois o script clica em VOLTAR (seta do ML; senão, voltar do navegador); nunca clica em Continuar; o alarme para quando a tela sai. Tela "já escaneou": alarme + clique em Entendi, como antes | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/da16be0/agencia-ml.user.js) |
| 2.33 | `d956b72` | Tela PICK UP: alarme + ~0,8 s depois clica em CONTINUAR (1ª vez). Se a tela PICK UP reaparecer em até 3 s depois desse clique, clica em VOLTAR. Depois do Voltar, o próximo PICK UP volta a clicar em Continuar. "Já escaneou": igual | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d956b72/agencia-ml.user.js) |
| 2.34 | `5f8982f` | Tela PICK UP: SÓ alarme fixo (pisca + som alto) até alguém sair da tela manualmente; sem Continuar nem Voltar automáticos. "Já escaneou": alerta até sair + clique em Entendi, como antes | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5f8982f/agencia-ml.user.js) |
| 2.35 | `f6565e5` | Barra lateral (direita) com os 4 modos e nomes: Entregar Manual, Entregar por separação, Receber Prateleira Fixa, Receber Prateleira Manual. Trocar de modo = SEGURAR 1,5 s (toque rápido só avisa). Novo modo **Entregar por separação**: igual à Retirada, mas grava A = "A Marcado" (+ data em E e "Marcado — data (op) · QR cliente" em H). Requer Apps Script v11 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/f6565e5/agencia-ml.user.js) |
| 2.36 | `2e6cdb6` | Remove o modo "Entregar por separação". "Entregar Manual" vira **Retirar para cliente**. Na tela "Identifique o pacote" (QR do cliente lido) grava na planilha o QR em H **e A = "A Marcado"** + linha "A Marcado — data/hora" em H; no fim da entrega continua marcando *Retirado. Barra lateral com 3 modos (segurar 1,5 s). Requer Apps Script v12 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/2e6cdb6/agencia-ml.user.js) |
| 2.37 | `f71011f` | Correção do QR/A Marcado: o envio na identificação agora vale de novo mesmo que uma versão anterior já tenha enviado o mesmo pacote+QR (antes ficava bloqueado por 6 h e não marcava). Se o pacote é identificado SEM QR do cliente, aparece o aviso "Sem QR do cliente: NÃO marquei A Marcado" (espera 2,5 s pelo QR antes de avisar). Requer Apps Script v12 (ESTÁVEL) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/f71011f/agencia-ml.user.js) |
| 2.38 | `16fa06e` | 4º botão da barra "Drop off / Devolução / Troca": segurar 1,5 s abre o scanner com a câmera (external_device=false); o script não grava nada nesse modo | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/16fa06e/agencia-ml.user.js) |
| 2.39 | `a773b09` | Modo pelo endereço (`#bpd-modo=retirada/fixa/manual/drop`, usado pela página https://saulosncm.github.io/bipador/modos.html); botão **➕ Bipar + 1** (Retirada, depois do QR do cliente): abre nova guia na frente no scanner com câmera; a guia extra fecha sozinha 8 s depois de gravar a retirada | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a773b09/agencia-ml.user.js) |
| 2.40 | `e1b311d` | A barra lateral passa a ter **um único botão "Voltar ao menu de modos"** (segurar 1,5 s abre https://saulosncm.github.io/bipador/modos.html). O modo é escolhido na página de modos; "Bipar + 1" e o fechamento da guia extra continuam | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e1b311d/agencia-ml.user.js) |
| 2.41 | `cc34a0e` | Captura do QR do cliente reforçada (o Firefox não entrega o QR pela câmera): procura na URL da página, na página anterior, em chamadas feitas pela página (GET, FormData, WebSocket) e ignora as chamadas do próprio script. Se ainda não achar, grava um **diagnóstico** que aparece no 📋. O botão **➕ Bipar + 1** passa a aparecer também quando o pacote já foi identificado, mesmo sem QR | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/cc34a0e/agencia-ml.user.js) |
| 2.42 | `7bdf5e2` | A guia extra do "Bipar + 1" fecha 3 s (antes 8 s) depois de gravar a retirada | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/7bdf5e2/agencia-ml.user.js) |
| 2.43 | `9e12999` | Modo Fixa sem prateleira escolhida: tela grande com todas as prateleiras (2 colunas); depois de escolher, vira uma faixa média no topo com o nome | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/9e12999/agencia-ml.user.js) |
| 2.44 | `51fd258` | Tratamento do QR do pacote: `{"id":"48766430168","t":"lm"}` (e QR lido com caracteres a mais) vira só os 11 dígitos antes de enviar. Leitura inválida (dígito trocado por letra, chave de nota fiscal de 44 dígitos, 2 códigos no mesmo texto) não é enviada e dá alarme "Leitura inválida" | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/51fd258/agencia-ml.user.js) |
| 2.45 | `e5d853a` | A **Verificação de pacote sem prateleira só vale com o filtro "Para compradores"** selecionado. Com "Para coleta" ativo, sem filtro ou se não der para confirmar, não envia nada e avisa "NÃO enviei nada". Menu do Tampermonkey: "Verificação ignorando o filtro" (só se o aviso estiver errado) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e5d853a/agencia-ml.user.js) |
| 2.46 | `8a15ccb` | (1) Tela **PICK UP**: ao bipar qualquer código com a tela aberta (depois de 0,5 s), o script clica em **Continuar** e a leitura não vira pacote; (2) tela **"já escaneou"**: alarme ALTO e piscando, igual ao PICK UP, e clique em Entendi depois de ~2,5 s; (3) modo **Receber prateleira manual**: o ML recebe o pacote normalmente, abre a tela pedindo a prateleira, bipar outro pacote antes dá erro e continua pedindo a prateleira, e ao bipar a prateleira grava, fecha a tela e libera o scanner sem recarregar | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/8a15ccb/agencia-ml.user.js) |
| 2.47 | `e7d0f4c` | Modo **Receber prateleira manual**: depois de cada pacote aparece a **tela grande "BIPE A PRATELEIRA"** (com o número do pacote e todas as prateleiras para tocar), no lugar do quadradinho do canto. Nas telas PICK UP e "já escaneou" do ML a tela grande sai da frente e volta depois do Continuar/Entendi | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e7d0f4c/agencia-ml.user.js) |
| 2.48 | `a8d3897` | A tela de prateleira (manual e Fixa sem prateleira) **continua na frente nas telas PICK UP e "já escaneou"** do ML; o alerta (vermelho piscando + texto + som alto) aparece por cima, mais fraco. Prateleira lida com o PICK UP aberto grava e já clica em Continuar | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a8d3897/agencia-ml.user.js) |
| 2.49 | `c2d0cd8` | **Correção do PICK UP no modo manual:** o PICK UP é uma página nova do ML (`processes/places-inbound-services?input=…`) e o script esquecia o pacote que esperava a prateleira. Agora ele lembra o pacote (por até 15 min, na mesma guia) e a tela de prateleira continua na frente do PICK UP até a prateleira ser gravada | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c2d0cd8/agencia-ml.user.js) |
| 2.54 | `7ff3597` | **Modo Devolução:** na tela verde "Você recebeu 1 pacote de Devolução" grava o código da etiqueta (M…MLB) na (L2) Drop / Vencidos. **Modo Drop off:** grava cada pacote lido (QR, código de barras ou leitor externo) na (L2) Drop / Vencidos; o 1º só depois que o ML mostra a tela DROP OFF; no fim compara o total do ML com o lido e mostra CONFIRA se não bater. Pacote que estava em outra prateleira muda para a Drop / Vencidos. A saída na coleta não é marcada (combinado em 02/01/2027). Troca continua sem gravar (ATUAL) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/7ff3597/agencia-ml.user.js) |
| 2.53 | `c542ed3` | Nova prateleira **(L2) Drop / Vencidos** na lista (tela grande e leitura da etiqueta). Requer o script de produção Bipador Pacotes na versão 13 (aceita o nome novo) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c542ed3/agencia-ml.user.js) |
| 2.52 | `bb1e7cf` | **Drop off, Devolução e Troca viram 3 modos separados** (`#bpd-modo=dropoff/devolucao/troca`; o antigo `drop` continua valendo). Por enquanto os 3 só abrem a câmera e não gravam nada; o chip mostra o nome de cada um. A página de modos (`modos.html`) ganhou 3 botões (precisa do script 2.52+/1.50+) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/bb1e7cf/agencia-ml.user.js) |
| 2.51 | `26c3763` | **Corrige QR repetido:** o QR do cliente é único por pacote. Antes, se o QR do pacote seguinte (guia "Bipar +1") não era capturado, o script gravava o QR do pacote anterior. Agora nunca reaproveita um QR já ligado a outro pacote: grava sem QR e avisa. | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/26c3763/agencia-ml.user.js) |
| 2.50 | `50759bb` | Nova tela de alerta: **"Termine de receber pacotes de Pick Up"** (tela laranja do ML) toca o mesmo alarme alto da tela "já escaneou", com faixa vermelha piscando, até a tela sair. Sem clique automático | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/50759bb/agencia-ml.user.js) |

## PC (`agencia-ml-pc.user.js`, Chrome + Tampermonkey)
| Versão | Commit | O que mudou | Link fixo |
|---|---|---|---|
| 1.0 | `51ca605` | Primeira versão do PC (Chrome + leitor), prateleira fixa por leitura do QR | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/51ca605/agencia-ml-pc.user.js) |
| 1.1 | `702b641` | Modo Fixa/Alternado; pula tela 'Continuar' | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/702b641/agencia-ml-pc.user.js) |
| 1.2 | `1173daf` | Pula tela 'Entendi' | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1173daf/agencia-ml-pc.user.js) |
| 1.3 | `38726aa` | Função Retirada — apontava para o script 'pendentes' (não usar) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/38726aa/agencia-ml-pc.user.js) |
| 1.4 | `d6e04a9` | Retirada usa o script de consulta novo | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d6e04a9/agencia-ml-pc.user.js) |
| 1.5 | `040bb23` | Retirada lê a tela 'Identifique o pacote' | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/040bb23/agencia-ml-pc.user.js) |
| 1.6 | `1a57f6b` | Botão RETIRAR; cartão mais acima | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1a57f6b/agencia-ml-pc.user.js) |
| 1.6.1 | `a01c85d` | Retirar envia o operador para a coluna H | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a01c85d/agencia-ml-pc.user.js) |
| 1.7 | `672122d` | RETIRAR só no fim da entrega; ignora código curto | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/672122d/agencia-ml-pc.user.js) |
| 1.8 | `740bdbb` | Lista dos últimos pacotes (📋); remove digitar prateleira manual | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/740bdbb/agencia-ml-pc.user.js) |
| 1.9 | `bec58d2` | Leitor externo do ML: liga em Armazenar, desliga em Retirada  | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/bec58d2/agencia-ml-pc.user.js) |
| 1.10 | `1dedd07` | Retirada: guarda o código do QR do cliente e lista as retiradas não finalizadas no 📋 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/1dedd07/agencia-ml-pc.user.js) |
| 1.11 | `9dc66e2` | Botão 📅 "Capturar datas" na tela Estoque (antigo atalho ##qq do Tasker) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/9dc66e2/agencia-ml-pc.user.js) |
| 1.12 | `cca0197` | Botão 📥 "Enviar lista" na tela Estoque (antigo atalho ##q) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/cca0197/agencia-ml-pc.user.js) |
| 1.13 | `699ba3b` | Botão 📥 "Verificação de pacote sem prateleira" (igual ao celular) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/699ba3b/agencia-ml-pc.user.js) |
| 1.14 | `ee69ac7` | RETIRAR grava também o código do QR do cliente na coluna H | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/ee69ac7/agencia-ml-pc.user.js) |
| 1.15 | `d749377` | Igual ao celular 2.17 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d749377/agencia-ml-pc.user.js) |
| 1.16 | `2de2459` | Igual ao celular 2.18 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/2de2459/agencia-ml-pc.user.js) |
| 1.17 | `c087bce` | Igual ao celular 2.19 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c087bce/agencia-ml-pc.user.js) |
| 1.18 | `a2ccaaa` | Igual ao celular 2.20 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a2ccaaa/agencia-ml-pc.user.js) |
| 1.19 | `6c08d33` | Igual ao celular 2.21 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/6c08d33/agencia-ml-pc.user.js) |
| 1.20 | `46eb811` | Igual ao celular 2.22 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/46eb811/agencia-ml-pc.user.js) |
| 1.21 | `6f6b550` | Igual ao celular 2.23 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/6f6b550/agencia-ml-pc.user.js) |
| 1.22 | `d761fbc` | Igual ao celular 2.24 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d761fbc/agencia-ml-pc.user.js) |
| 1.23 | `3032ed4` | Igual ao celular 2.25 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3032ed4/agencia-ml-pc.user.js) |
| 1.24 | `817a822` | Igual ao celular 2.26 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/817a822/agencia-ml-pc.user.js) |
| 1.25 | `fe762dc` | Igual ao celular 2.27 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/fe762dc/agencia-ml-pc.user.js) |
| 1.26 | `d7c8947` | Igual ao celular 2.28 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d7c8947/agencia-ml-pc.user.js) |
| 1.27 | `3b2e113` | Igual ao celular 2.29 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3b2e113/agencia-ml-pc.user.js) |
| 1.28 | `5faa43d` | Igual ao celular 2.30 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5faa43d/agencia-ml-pc.user.js) |
| 1.29 | `3bf34b2` | Igual ao celular 2.31 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/3bf34b2/agencia-ml-pc.user.js) |
| 1.30 | `da16be0` | Igual ao celular 2.32 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/da16be0/agencia-ml-pc.user.js) |
| 1.31 | `d956b72` | Igual ao celular 2.33 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/d956b72/agencia-ml-pc.user.js) |
| 1.32 | `5f8982f` | Igual ao celular 2.34 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/5f8982f/agencia-ml-pc.user.js) |
| 1.33 | `f6565e5` | Igual ao celular 2.35 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/f6565e5/agencia-ml-pc.user.js) |
| 1.34 | `2e6cdb6` | Igual ao celular 2.36 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/2e6cdb6/agencia-ml-pc.user.js) |
| 1.35 | `f71011f` | Igual ao celular 2.37 (ESTÁVEL) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/f71011f/agencia-ml-pc.user.js) |
| 1.36 | `16fa06e` | Igual ao celular 2.38 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/16fa06e/agencia-ml-pc.user.js) |
| 1.37 | `a773b09` | Igual ao celular 2.39 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a773b09/agencia-ml-pc.user.js) |
| 1.38 | `e1b311d` | Igual ao celular 2.40 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e1b311d/agencia-ml-pc.user.js) |
| 1.39 | `cc34a0e` | Igual ao celular 2.41 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/cc34a0e/agencia-ml-pc.user.js) |
| 1.40 | `7bdf5e2` | Igual ao celular 2.42 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/7bdf5e2/agencia-ml-pc.user.js) |
| 1.41 | `9e12999` | Igual ao celular 2.43 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/9e12999/agencia-ml-pc.user.js) |
| 1.42 | `51fd258` | Igual ao celular 2.44 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/51fd258/agencia-ml-pc.user.js) |
| 1.43 | `e5d853a` | Igual ao celular 2.45 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e5d853a/agencia-ml-pc.user.js) |
| 1.44 | `8a15ccb` | Igual ao celular 2.46 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/8a15ccb/agencia-ml-pc.user.js) |
| 1.45 | `e7d0f4c` | Igual ao celular 2.47 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/e7d0f4c/agencia-ml-pc.user.js) |
| 1.46 | `a8d3897` | Igual ao celular 2.48 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/a8d3897/agencia-ml-pc.user.js) |
| 1.47 | `c2d0cd8` | Igual ao celular 2.49 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c2d0cd8/agencia-ml-pc.user.js) |
| 1.52 | `7ff3597` | Igual ao celular 2.54 (ATUAL) | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/7ff3597/agencia-ml-pc.user.js) |
| 1.51 | `c542ed3` | Igual ao celular 2.53 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/c542ed3/agencia-ml-pc.user.js) |
| 1.50 | `bb1e7cf` | Igual ao celular 2.52 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/bb1e7cf/agencia-ml-pc.user.js) |
| 1.49 | `26c3763` | Igual ao celular 2.51 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/26c3763/agencia-ml-pc.user.js) |
| 1.48 | `50759bb` | Igual ao celular 2.50 | [instalar](https://raw.githubusercontent.com/saulosncm/bipador/50759bb/agencia-ml-pc.user.js) |

## Scripts do Google (Apps Script)
- **Bipagem (produção, NÃO mexer):** backup em `apps-script-backups/Bipador-Pacotes_2026-10-02.gs`.
  - **Alterado com autorização do usuário em 01/01/2027 às 23:33 (Versão 13 do Apps Script, mesmo link `/exec`):** acrescentada uma linha em `PRATELEIRAS_VALIDAS`: `'(L2) Drop / Vencidos'`. Nada mais mudou. Para voltar: Implantar > Gerenciar implantações > editar > escolher a Versão 12 (as versões antigas ficam guardadas).
- **Pendentes ("Sem prateleira" do app):** só leitura; não alterado.
- **Consulta e retirada (novo, independente):** cópia exata em `apps-script/consulta-pacotes.gs`. Implantação atual: **v14 do código = versão 13 do Apps Script** (implantada em 01/01/2027 às 22:17, mesmo link `/exec`; inclui a correção v13 das duplicatas e o QR na coluna J). A anterior era a versão 12 do Apps Script (13/12/2026). Link `/exec`: `https://script.google.com/macros/s/AKfycby4eSXUHzaQYzqqzMQEsntzgyBujUF6o2ZGd_6-3pgiN2gCaO0ycC4-zvZ4ODr5UWZxsw/exec`
  - v1: consulta por pacote (somente leitura)
  - v2: `?retirar` (colunas A e E) e `?desfazer`
  - v4/v5: grava também a coluna H (Movimentações) e o operador
  - v8: `?retirar` aceita `&cliente=ABCD.123456` e acrescenta " · QR cliente …" à linha de retirada em H (opcional)
  - v9: na verificação, a linha SEM prateleira e SEM status que saiu da lista do ML é removida da planilha (antes ia para Pré Triagem). Linhas com prateleira ou status nunca são tocadas
  - v10: `?qr=PACOTE&cliente=ABCD.123456&op=NOME` grava em H "QR cliente ABCD.123456 — data (op)" assim que o pacote é identificado (não muda o status; ignora se já retirado ou linha repetida)
  - v11: (substituída pela v12) `?retirar=...&marcar=1` do modo Entregar por separação
  - v12: `?qr=PACOTE&cliente=...&op=...&marcar=1` grava também A = "A Marcado" e a linha "A Marcado — data (op)" em H (só se A estiver vazia); `?retirar` aceita A vazia ou "A Marcado" e vira *Retirado; `?desfazer` volta para "A Marcado" se o pacote já tinha sido marcado
  - v13 (PENDENTE de implantar por você; a implantada continua a v12): na verificação, a linha duplicada SEM prateleira de um pacote que já tem prateleira ou status em outra linha deixa de receber "Registrado sem prateleira" (evita falso pendente). Nunca apaga prateleira; remoção de linha sem prateleira fora da lista continua igual
  - v14 (implantada 01/01/2027): `?qr` e `?retirar&cliente` gravam o QR do cliente também na coluna J (além da observação em H)
  - v6/v7: `doPost` → verificação de pacote sem prateleira (simulação; trava de lista incompleta)
- **Planilha - abas mensais e coluna J (aplicado em 01/01/2027; backup no Drive: "BACKUP antes das abas mensais e coluna J (01-01-2027) - não usar"):**
  - Coluna J "QR cliente" na aba Histórico, preenchida pelo último QR da observação (1.554 linhas).
  - Novo arquivo `arquivo mensal e coluna J` no projeto "* Pacotes Mercado livre" (cópia em `apps-script/arquivo-mensal.gs`). O gatilho diário das 21h-22h passou de `moverHistoricoParaLog` para `arquivarDiario`: completa a J e move as linhas com mais de 12 dias (coluna D) INTEIRAS (A a J) para a aba do mês ("Jan 2027", criada sozinha). Linhas "A Marcado" nunca saem da Histórico.
  - Para voltar: editar o acionador e escolher `moverHistoricoParaLog` de novo (função antiga intacta); para desfazer a J, limpar a coluna J.
  - AppSheet (feito em 01/01/2027): estrutura da tabela regenerada (coluna J "QR cliente" existe) e a coluna foi adicionada às telas Todos Pacotes e Retirados. Falta: telas Vencidos, Sem prateleira e Para Retirar; abas mensais como tabelas (só existem depois do primeiro arquivamento).
- **Script de datas (atalho ##qq) e script da lista (atalho ##q):** do usuário, não alterados; os botões antigos 📅/📥 foram removidos na 2.15/1.13.
- **Tasker (planilha, não mexer):** não alterado.

## Como voltar a uma versão antiga
Abra o link fixo da versão no navegador do aparelho; o Tampermonkey pergunta se quer instalar/atualizar. Desligue a atualização automática do script para ele não voltar sozinho.

