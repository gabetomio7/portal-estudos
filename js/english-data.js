// [categoria, nível (1=A1 … 5=C1), enunciado, opções, índice da correta, explicação]
const B = [
  // A1
  ['Tempos verbais', 1, 'She ___ a student.', ['is', 'are', 'am'], 0, 'Com she/he/it usamos "is".'],
  ['Tempos verbais', 1, 'I ___ coffee every morning.', ['drink', 'drinks', 'drinking'], 0, 'Com "I" usamos o verbo base, sem -s.'],
  ['Preposições', 1, 'The book is ___ the table.', ['on', 'in', 'at'], 0, '"On" = sobre uma superfície.'],
  ['Preposições', 1, 'I wake up ___ 7 o\'clock.', ['at', 'in', 'on'], 0, 'Horas usam "at".'],
  ['Vocabulário', 1, 'The opposite of "big" is ___.', ['small', 'tall', 'old'], 0, 'Big (grande) ↔ small (pequeno).'],
  ['Vocabulário', 1, 'Which word means "cachorro"?', ['dog', 'cat', 'bird'], 0, 'Dog = cachorro; cat = gato; bird = pássaro.'],
  ['Estrutura', 1, '___ do you live?', ['Where', 'Who', 'What'], 0, '"Where" pergunta o lugar.'],
  ['Estrutura', 1, 'He ___ two brothers.', ['has', 'have', 'is'], 0, 'Com he/she/it, "have" vira "has".'],
  // A2
  ['Tempos verbais', 2, 'Yesterday I ___ to the market.', ['went', 'go', 'goed'], 0, 'Passado irregular de "go" é "went".'],
  ['Tempos verbais', 2, 'She ___ TV right now.', ['is watching', 'watches', 'watched'], 0, '"Right now" pede presente contínuo.'],
  ['Preposições', 2, 'We arrived ___ Brazil last year.', ['in', 'at', 'on'], 0, 'Com países e cidades grandes: "arrive in".'],
  ['Preposições', 2, 'I\'m interested ___ music.', ['in', 'on', 'at'], 0, '"Interested in".'],
  ['Vocabulário', 2, 'If you are tired, you need to ___.', ['rest', 'run', 'shout'], 0, 'Tired (cansado) → rest (descansar).'],
  ['Phrasal verbs', 2, 'Please ___ your shoes before entering.', ['take off', 'take in', 'take up'], 0, '"Take off" = tirar (roupa/calçado).'],
  ['Estrutura', 2, 'She is ___ than her sister.', ['taller', 'more tall', 'tallest'], 0, 'Adjetivo curto → -er para comparar.'],
  ['Estrutura', 2, 'There ___ many people at the party.', ['were', 'was', 'is'], 0, 'Plural no passado: "were".'],
  // B1
  ['Tempos verbais', 3, 'I ___ here since 2020.', ['have lived', 'lived', 'am living'], 0, '"Since" + ponto no tempo pede present perfect.'],
  ['Tempos verbais', 3, 'When I arrived, they ___ dinner.', ['were having', 'had', 'have'], 0, 'Ação em andamento no passado: past continuous.'],
  ['Preposições', 3, 'She is good ___ math.', ['at', 'in', 'on'], 0, '"Good at" = bom em.'],
  ['Phrasal verbs', 3, 'I can\'t ___ this noise any more.', ['put up with', 'put on', 'put off'], 0, '"Put up with" = aguentar, tolerar.'],
  ['Vocabulário', 3, '"Postponed" means:', ['adiado', 'cancelado', 'apressado'], 0, 'Postponed = adiado para outra data.'],
  ['Estrutura', 3, 'If it rains tomorrow, we ___ at home.', ['will stay', 'would stay', 'stay'], 0, 'Primeira condicional: if + presente, will + verbo.'],
  ['Estrutura', 3, 'He asked me where ___.', ['I lived', 'did I live', 'I did live'], 0, 'Pergunta indireta: ordem normal, sem "did".'],
  ['Vocabulário', 3, 'She made a ___ decision after thinking for a long time.', ['wise', 'wisely', 'wisdom'], 0, 'Antes de substantivo, usa-se o adjetivo: wise.'],
  // B2
  ['Tempos verbais', 4, 'By next June, she ___ her degree.', ['will have finished', 'will finish', 'has finished'], 0, 'Future perfect: algo concluído até um ponto no futuro.'],
  ['Tempos verbais', 4, 'I wish I ___ more time.', ['had', 'have', 'would have'], 0, 'Após "wish" (desejo irreal no presente): passado.'],
  ['Estrutura', 4, 'If I ___ you, I would apologize.', ['were', 'am', 'will be'], 0, 'Segunda condicional: if + passado ("were").'],
  ['Preposições', 4, 'He is responsible ___ the budget.', ['for', 'of', 'to'], 0, '"Responsible for".'],
  ['Phrasal verbs', 4, 'The plan fell ___ because of lack of funds.', ['through', 'over', 'down'], 0, '"Fall through" = fracassar, não se concretizar.'],
  ['Vocabulário', 4, '"Reluctant" means:', ['sem vontade, relutante', 'muito feliz', 'cansado'], 0, 'Reluctant = relutante, fazendo algo a contragosto.'],
  ['Estrutura', 4, 'Not only ___ late, but he also forgot the documents.', ['was he', 'he was', 'did he'], 0, 'Após "not only" no início, inverte-se: was he.'],
  ['Estrutura', 4, 'I\'m used to ___ early.', ['waking up', 'wake up', 'woke up'], 0, '"Be used to" + verbo com -ing.'],
  // C1
  ['Estrutura', 5, 'Had I known, I ___ differently.', ['would have acted', 'would act', 'had acted'], 0, 'Terceira condicional invertida (Had I known = If I had known).'],
  ['Estrutura', 5, 'Hardly ___ the room when the alarm went off.', ['had he entered', 'he had entered', 'did he enter'], 0, 'Após "hardly" no início, inverte-se: had he entered.'],
  ['Vocabulário', 5, 'Closest meaning to "ubiquitous":', ['present everywhere', 'very rare', 'dangerous'], 0, 'Ubiquitous = onipresente.'],
  ['Phrasal verbs', 5, 'The negotiators finally ___ a deal after hours.', ['hammered out', 'hammered up', 'hammered in'], 0, '"Hammer out" = chegar a um acordo com esforço.'],
  ['Preposições', 5, 'The decision is subject ___ approval.', ['to', 'of', 'for'], 0, '"Subject to" = sujeito a.'],
  ['Tempos verbais', 5, 'By the time you read this, I ___ for ten hours.', ['will have been traveling', 'will travel', 'have traveled'], 0, 'Future perfect continuous: duração até um ponto no futuro.'],
  ['Estrutura', 5, 'She suggested that he ___ a doctor.', ['see', 'sees', 'saw'], 0, 'Após "suggest that", usa-se o subjuntivo: verbo base.'],
  ['Vocabulário', 5, '"Mitigate" means to:', ['reduce the severity of', 'increase', 'ignore'], 0, 'Mitigate = atenuar, reduzir a gravidade.']
];
export const BANCO = B.map(([cat, nv, q, o, a, w], i) => ({ id: 'b' + i, cat, nv, q, o, a, w }));
