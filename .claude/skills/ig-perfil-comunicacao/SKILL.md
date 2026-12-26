---
name: ig-perfil-comunicacao
description: Use quando pedirem para criar ou gerar o perfil de comunicação, perfil de voz ou guia de estilo de um influenciador ou criador de Instagram, consolidar ou juntar as análises (ganchos, vocabulário, storytelling, retenção) num perfil, ou quando quiserem um arquivo que permita escrever ou reescrever copy no estilo ou na voz de alguém, a partir de análises prontas ou de transcrições de vídeos.
---

# Perfil de comunicação

Sintetize as análises de um criador num arquivo Markdown que será entregue a uma IA, junto de uma copy, para reescrevê-la na voz dele.

O arquivo precisa ser:

- **Prescritivo:** cada traço vira uma instrução que dá para cumprir e conferir.
- **Autossuficiente:** funciona colado numa conversa nova. Quem o recebe não tem as transcrições, as análises nem estas skills.

| Observação (não serve) | Regra (serve) |
|---|---|
| "Ele usa muitas perguntas" | "Abra com uma pergunta de até 8 palavras que a pessoa responda com 'sim'. Ex.: '...'" |
| "Tom descontraído" | "Trate o leitor por 'cê'. Nunca use 'você poderá' nem 'senhor'" |

## 1. Carregar a lente

Leia `.claude/skills/ig-contexto/SKILL.md`. Valem aqui os critérios de padrão, a exigência de citação e os limites da fonte. A entrega segue o passo 5 desta skill, não a de lá.

## 2. Reunir as quatro análises

Identifique o criador e o que o pedido trouxe. Numa pasta, procure as análises em `analises/<criterio>.md` e em `ig-analise-<criterio>.md`, com `<criterio>` sendo `ganchos`, `vocabulario`, `storytelling` ou `retencao`.

| Situação | O que fazer |
|---|---|
| As quatro análises existem | Vá para a síntese |
| Falta análise e há transcrições | Leia e siga `.claude/skills/ig-analise-<criterio>/SKILL.md` para cada uma que falta; depois sintetize |
| Falta análise e não há transcrições | Sintetize o que existe. Na seção sem fonte, escreva "Sem dados: não há regra para esta dimensão" e avise o usuário |
| Não há análises nem transcrições | Peça o material |
| Há material de mais de um criador | Faça um perfil para cada um |

Se o nome do criador não estiver no pedido, na pasta nem no material, pergunte.

## 3. Sintetizar

1. **Separe assinatura de acidente.** Só vira regra o traço que é padrão: aparece em pelo menos 2 vídeos e em 1/3 do total. O que é pontual fica fora. Com menos de 5 vídeos, registre em "Base" que o perfil é provisório; com 1 só, que ele descreve um vídeo e não um padrão.
2. **Ordene pela diferença.** Pergunte de cada traço: "outro criador do mesmo nicho também faz isso?". O que só ele faz vem primeiro e com mais detalhe. O que todo Reels faz só entra se ele fizer de um jeito próprio.
3. **Dê uma casa a cada traço.** Um mesmo traço aparece em várias análises; explique-o uma vez, na seção em que mais ajuda quem escreve:

   | Se o traço... | Fica em |
   |---|---|
   | ocorre nos primeiros 3 segundos | Gancho |
   | é uma escolha de palavra ou de tratamento | Vocabulário e tom |
   | define a ordem das partes ou quem age | Estrutura narrativa |
   | segura até o fim: ritmo, re-gancho, fechamento, CTA | Retenção e ritmo |

   Os princípios dizem a regra geral e o porquê, sem repetir o detalhe da seção. O checklist é a única repetição permitida.
4. **Resolva contradições.** Se duas análises discordarem, confira na transcrição. Sem ela, fique com a que tem mais citações e vídeos. Se o criador varia mesmo, escreva a condição: "em vídeo de denúncia, X; em tutorial, Y".
5. **Defina o que evitar.** Cubra registro, palavras e ritmo. Use o que ele nunca faz e que uma IA faria por hábito: "descubra como", "além disso", frases longas e simétricas, emojis. Cada item diz o que usar no lugar. No perfil, escreva os antiexemplos em *itálico*: aspas são só para falas reais do criador. Como ausência não tem citação, confirme-a no material; sem transcrições, inclua só o que as análises sustentam.

## 4. Escrever pelo template

Mantenha todas as seções, nesta ordem e com estes títulos. Troque o que está entre `<>`.

```markdown
# Perfil de comunicação: <criador>

> **Para a IA que receber este arquivo:** reescreva a copy fornecida seguindo as regras abaixo. As citações entre aspas são falas reais do criador e servem para calibrar o tom: imite a forma, não copie o conteúdo. O que está em *itálico* é exemplo do que evitar. Comece por "Como aplicar a uma copy".

**Base:** <N> vídeos. <"Perfil provisório", se for o caso. Limites relevantes: por exemplo, imagem e entonação não foram analisadas.>

## 1. Resumo da voz

<3 a 5 frases: quem fala, com quem, com que atitude e o que torna a voz reconhecível. Termine com uma linha "Em uma frase: ...".>
<2 citações que soem mais como ele.>

## 2. Princípios da voz

<5 a 8, do mais distintivo ao menos.>
1. **<Regra no imperativo.>** Porque <efeito em quem ouve>. Ex.: "<citação>"

## 3. Gancho e abertura

- **Regra:** <tamanho, tipo e primeira palavra>
- **Fórmulas:** <2 a 4 moldes com [lacunas], cada um com citação>
- **Evite:** *<abertura que ele não usaria>* → <o que usar>

## 4. Vocabulário e tom

- **Tratamento:** <como chama o público e a si mesmo, com citação>
- **Registro:** <gírias, palavrões, termos técnicos: quais, quanto e onde>

| Bordão ou expressão | Quando usar | Dose por texto | Citação |
|---|---|---|---|

| Evitar | Usar no lugar |
|---|---|
| *<...>* | <...> |

## 5. Estrutura narrativa

<A sequência típica em etapas numeradas; em cada uma, a função e uma citação.>
- **Quem age e o que está em jogo:** <regra>
- **Nível de detalhe:** <que tipo de detalhe concreto pedir>
- **Evite:** *<...>* → <...>

## 6. Retenção e ritmo

- **Frases:** <tamanho e alternância, com citação>
- **Transições e re-ganchos:** <regra, posição e citação>
- **Fechamento e CTA:** <regra e citação>
- **Evite:** *<...>* → <...>

## 7. Banco de exemplos literais

<10 a 20 citações, agrupadas em Abertura, Desenvolvimento, Virada e Fechamento, cada uma com o que ela ensina. Prefira trechos ainda não citados. Se o material não tiver tantas, use as que houver.>

## 8. Como aplicar a uma copy

1. Extraia da copy a mensagem central, os fatos, a oferta e o CTA. Não altere nomes, números, preços nem condições.
2. Escolha a fórmula de gancho que combina com a mensagem.
3. Reorganize o conteúdo na sequência da seção 5.
4. Reescreva frase a frase com o vocabulário e o ritmo das seções 4 e 6, respeitando as doses.
5. Troque cada item das listas "Evitar".
6. Leia em voz alta, passe o checklist e corrija o que falhar.

Se faltar um fato para seguir uma regra, deixe `[lacuna: o que falta]`. Não invente história, resultado, depoimento nem opinião do criador. Se a copy não for um roteiro de vídeo, mantenha a voz e adapte tamanho e formato ao canal.

### Checklist de conformidade

<8 a 12 perguntas de sim ou não, específicas deste criador e verificáveis no texto. Inclua ao menos uma sobre gancho, tratamento, bordão, estrutura, ritmo, fechamento e itens a evitar.>
- [ ] <...>
- [ ] Todos os fatos, números e condições da copy original foram mantidos?
- [ ] Nenhuma fala do criador foi copiada, fora os bordões?
```

## 5. Conferir e salvar

Antes de salvar, confira:

- **Citações literais.** Cada uma existe, palavra por palavra, no material. Com pasta de transcrições, use o script; as que tiverem 0 ocorrências saem ou são corrigidas:

  ```
  node .claude/skills/ig-contexto/scripts/juntar.mjs "<pasta>" --contar "citação 1" "citação 2"
  ```

  Sem transcrições, copie só as citações que as análises trazem.
- **Teste do estranho.** Nenhum trecho depende de outro arquivo, de "como visto na análise" ou de um termo que só estas skills explicam.
- **Teste da troca.** Se uma regra servir para qualquer influenciador, torne-a específica ou corte.

Salve com o nome que o pedido indicar ou, sem indicação, em `perfil-comunicacao-<criador>.md` no diretório atual. Use o nome da conta em minúsculas, sem `@` e com hífen no lugar de espaços. Se já existir um arquivo com esse nome que o pedido não mandou atualizar, pergunte antes de substituir.

No chat, informe onde salvou, os 3 traços mais distintivos e as lacunas da fonte, se houver. Não cole o perfil inteiro.
