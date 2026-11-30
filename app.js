/**
 * Pyros — Entorn Didàctic Interactiu, "Pintar per Pensar" i Ampliacions
 * Basat en l'activitat "La propagació del foc" de Gerard Calle Reus (Àmbit tecnològic)
 */

const CELL = {
  ROAD: 'road',
  FIREBREAK: 'firebreak', // 🪓 Tallafoc creat talant un arbre
  TREE: 'tree', // 🌳 Bosc estàndard (1h)
  WHITE_TREE: 'white_tree', // Passadís de bosc en blanc (Act 4 i 5)
  DENSE_TREE: 'dense_tree', // 🌲 Alzinar dens (necessita 2h de foc)
  HEATED_TREE: 'heated_tree', // 🌲♨️ Alzinar escalfat (1a hora de foc rebuda)
  DRY_BUSH: 'dry_bush', // 🌾 Matollar sec (1h)
  RIVER: 'river', // 🌊 Canal de reg (l'aigua avança 2 caselles/h pel canal)
  FIRE: 'fire', // 🔥 Foc actiu
  WATER_ORIGIN: 'water_origin', // 💧🔵 Origen d'aigua
  WATER_SAVED: 'water_saved', // 💧🟢 Salvat per l'aigua
  WATER_LATE: 'water_late', // 💧🔴 Foc apagat tard per l'aigua
  HOUSE: 'house', // 🏠 Casa intacta
  HOUSE_BURNED: 'house_burned', // 🏠🔥 Casa cremada
  HOUSE_SAVED: 'house_saved', // 🏠🟢 Casa salvada
  ELLIPSIS: 'ellipsis',
  COORD: 'coord'
};

const WIND_LABELS = {
  none: 'Calma (Sense vent)',
  E: 'Ponent → (Cap a la dreta: 2 caselles/h a favor, 0 a contravent)',
  W: 'Llevant ← (Cap a l’esquerra: 2 caselles/h a favor, 0 a contravent)',
  S: 'Tramuntana ↓ (Cap avall: 2 caselles/h a favor, 0 a contravent)',
  N: 'Migjorn ↑ (Cap amunt: 2 caselles/h a favor, 0 a contravent)'
};

// Utilitat de fallback per a :user-invalid (modern-web-guidance)
const UserInvalidFallback = (() => {
  const dirtyState = new WeakMap();

  const updateState = (input) => {
    const isValid = input.checkValidity();
    input.classList.toggle('user-invalid-fallback', !isValid);
    input.classList.toggle('user-valid-fallback', isValid);
    if (!isValid) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
  };

  const handleEvent = (event) => {
    const input = event.target;
    if (event.type === 'reset') {
      const controls = input.elements || [];
      for (const control of controls) {
        dirtyState.delete(control);
        control.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        control.removeAttribute('aria-invalid');
      }
      return;
    }
    if (!input || !input.checkValidity) return;
    if (event.type === 'input' || event.type === 'change') {
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(input, state);
      if (state.hasBlurred) updateState(input);
    } else if (event.type === 'blur') {
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(input, state);
      if (state.hasInteracted) updateState(input);
    }
  };

  const init = (root = document) => {
    const syncAria = (el) => {
      if (!el || !el.matches) return;
      try {
        el.setAttribute('aria-invalid', el.matches(':user-invalid') ? 'true' : 'false');
      } catch (_) {}
    };
    root.addEventListener('blur', (e) => syncAria(e.target), true);
    root.addEventListener('input', (e) => {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) {
        syncAria(e.target);
      }
    });

    if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)')) return;
    root.addEventListener('blur', handleEvent, true);
    root.addEventListener('input', handleEvent);
    root.addEventListener('change', handleEvent);
    root.addEventListener('reset', handleEvent, true);
  };

  return { init };
})();

function isFlammableTree(type) {
  return (
    type === CELL.TREE ||
    type === CELL.WHITE_TREE ||
    type === CELL.DENSE_TREE ||
    type === CELL.HEATED_TREE ||
    type === CELL.DRY_BUSH ||
    type === CELL.RIVER
  );
}

function isBarrier(type) {
  return type === CELL.ROAD || type === CELL.FIREBREAK || type === CELL.COORD || type === CELL.ELLIPSIS;
}

function isWaterCell(type) {
  return (
    type === CELL.WATER_ORIGIN ||
    type === CELL.WATER_SAVED ||
    type === CELL.WATER_LATE ||
    type === CELL.HOUSE_SAVED
  );
}

/**
 * Definició de tots els escenaris (Dossier Original + 5 Ampliacions)
 */
function buildScenarios() {
  // 1.1: La creu (15x15)
  const grid1_1 = Array.from({ length: 15 }, (_, r) =>
    Array.from({ length: 15 }, (_, c) => {
      const mid = 7;
      if (r === mid || c === mid) {
        if (r === 0 || r === 14 || c === 0 || c === 14) return CELL.ELLIPSIS;
        const dist = Math.abs(r - mid) + Math.abs(c - mid);
        return dist <= 1 ? CELL.FIRE : CELL.TREE;
      }
      return CELL.ROAD;
    })
  );

  // 1.2: El racó (10x10)
  const grid1_2 = Array.from({ length: 10 }, (_, r) =>
    Array.from({ length: 10 }, (_, c) => {
      if (c === 0 || r === 9) return CELL.ROAD;
      if (r === 0 || c === 9) return CELL.ELLIPSIS;
      if (r === 8 && c === 1) return CELL.FIRE;
      return CELL.TREE;
    })
  );

  // 1.3: Bosc obert (15x15)
  const grid1_3 = Array.from({ length: 15 }, (_, r) =>
    Array.from({ length: 15 }, (_, c) => {
      if (r === 0 || r === 14 || c === 0 || c === 14) return CELL.ELLIPSIS;
      const dist = Math.abs(r - 7) + Math.abs(c - 7);
      return dist <= 1 ? CELL.FIRE : CELL.TREE;
    })
  );

  // 1.4: Laberint (8x14, pàg. 8)
  const grid1_4 = parseAsciiGrid([
    "RRRRRRRRRRRRRR",
    "RTTTTTRRRTTTTR",
    "RTRRTTTTTTTTTR",
    "RRRTTTTTTRRTTR",
    "RFTTTTTTFRRTTR",
    "RTTTRRTTTRTTTR",
    "RTRRRTTTTTTTTR",
    "RRRRRRRRRRRRRR"
  ]);

  // Exemple guiat d'Aigua (3x3, pàg. 10)
  const gridExWater = [
    [CELL.ROAD, CELL.FIRE, CELL.WATER_ORIGIN],
    [CELL.ROAD, CELL.FIRE, CELL.TREE],
    [CELL.TREE, CELL.TREE, CELL.TREE]
  ];

  // Activitat 2: Salvem els arbres (6x6 interior amb coordenades A..F i 1..6, pàg. 10)
  const gridAct2 = buildCoordGrid6x6([
    "TTTDTT",
    "TRTRTR",
    "TRTTTT",
    "TFRRTR",
    "RTTTTT",
    "TTRTRT"
  ]);

  // Activitat 3: Aigua VS Foc (7x7, pàg. 11)
  const gridAct3 = parseAsciiGrid([
    "RRRRRRR",
    "RRTTWTR",
    "RTTRTTR",
    "RTTTRTR",
    "RTRTFTR",
    "RTTRTTR",
    "RRRRRRR"
  ]);

  // Activitat 4: Protegim les cases (8x15 exacte a la pàg. 12)
  const gridAct4 = parseAsciiGrid([
    "RRRRRRRHRRRRRRR",
    "RWWWFWRWWRWWFWR",
    "RWRRWWWWWWWWRRR",
    "RRRWWWRWWRRWWWR",
    "RWWWWRRWFWRRWWR",
    "RWWWWWWWRRRWWRR",
    "RWRWRWWWWWWWWWH",
    "RHRRRRRRRRRRRRR"
  ]);

  // Activitat 5: Protegim les cases (10x15 exacte a la pàg. 13)
  const gridAct5 = parseAsciiGrid([
    "RRRRRRRRHRRRRRR",
    "RWWWWWRWWRWWWWH",
    "HWRRWWWWWWWWRRR",
    "RRRWWWRWWRRWWWR",
    "RWWWRRRRWWRRWWR",
    "RWWWWWRWWRRWWRR",
    "RFRWRWWFWWWWRRR",
    "RRRWWWRWWRRWFWR",
    "HWWWRRRWWWRRWWR",
    "RRRRRRRRRRRRRRR"
  ]);

  // AMPLIACIÓ 1 (Activitat 6): El Vent de Ponent (7x11)
  // El vent bufa cap a la dreta (E): +2 a la dreta, +1 dalt/baix, 0 a l'esquerra!
  const gridAct6 = parseAsciiGrid([
    "RRRRRRRRRRR",
    "RHTTTTTTTTR",
    "RTRRRRRRTTR",
    "RTTFTTTTTTH",
    "RTRRRRRRTTR",
    "RTTTTTTTTTR",
    "RRRRRRRRRRR"
  ], { W: CELL.WHITE_TREE });

  // AMPLIACIÓ 2 (Activitat 7): Vegetació (Alzinar 2h vs Matollar 1h) i Canal d'Aigua (7x11)
  // 'M' = Dense tree (2h), 'B' = Dry bush (1h), 'C' = River channel (aigua 2 caselles/h)
  const gridAct7 = parseAsciiGrid([
    "RRRRRRRRRRR",
    "RFTTMMTTTTH",
    "RTRRRRRRRTR",
    "RTCCCCCCCCT",
    "RTRRRRRRRTR",
    "RFTTBBTTTTH",
    "RRRRRRRRRRR"
  ]);

  // AMPLIACIÓ 3 (Activitat 8): Tallafocs de Llenyataire (8x12)
  // Sense aigua! Cal talar 2 arbres ('axe') als dos ponts crítics: (2,5) i (5,6)
  const gridAct8 = parseAsciiGrid([
    "RRRRRRRRRRRR",
    "RFFTTRRTTTTH",
    "RTTTTRTTTTTR",
    "RRRRRTRRRRTR",
    "RTTTTRTTTTTR",
    "RTTTFTTTTTTR",
    "RRRRRRRRRTTH",
    "RRRRRRRRRRRR"
  ]);

  return [
    {
      id: 'act1_1',
      shortTitle: '➕ 1.1 La Creu',
      tag: 'Activitat 1 · Escenari 1 (Pàg. 4-5)',
      title: 'La Creu: Pinta hora a hora i dedueix la regla',
      description: 'Pinta sobre la creu d’arbres amb els pinzells 1️⃣..5️⃣ o 🔥 com avança l’incendi fins a la 5a hora, i respon el repte d’extrapolació.',
      type: 'table_prediction',
      wind: 'none',
      maxHours: 5,
      initialGrid: grid1_1,
      givenHours: { 0: 5, 1: 9, 2: 13 },
      expectedHours: { 0: 5, 1: 9, 2: 13, 3: 17, 4: 21, 5: 25 },
      bonusQuestion: {
        label: '🧠 Repte de generalització: Sense necessitat de dibuixar-ho, quants arbres s’hauran cremat en total a l’Hora 10?',
        hint: 'Observa que cada hora es cremen 4 arbres nous: Total(h) = 5 + 4·h.',
        expected: 45
      },
      hint: 'Pinta a cada braç de la creu: cada hora s’afegeixen 4 arbres nous (1 a dalt, 1 a baix, 1 a l’esquerra i 1 a la dreta). Per a l’Hora 10: 5 + 4 × 10 = 45.',
      pedagogicalNote: '<strong>Progressió aritmètica lineal:</strong> Com que hi ha 4 fronts constants d’amplada 1, el creixement segueix l’equació <code>Total(h) = 5 + 4·h</code>.'
    },
    {
      id: 'act1_2',
      shortTitle: '📐 1.2 El Racó',
      tag: 'Activitat 1 · Escenari 2 (Pàg. 6)',
      title: 'El Racó: Escalonament i nombres triangulars',
      description: 'Utilitza els pinzells 1️⃣ H1, 2️⃣ H2, 3️⃣ H3, 4️⃣ H4 i 5️⃣ H5 per pintar les capes diagonals de propagació des de la cantonada inferior esquerra.',
      type: 'table_prediction',
      wind: 'none',
      maxHours: 5,
      initialGrid: grid1_2,
      givenHours: {},
      expectedHours: { 0: 1, 1: 3, 2: 6, 3: 10, 4: 15, 5: 21 },
      bonusQuestion: {
        label: '🧠 Analitza el patró: Quants arbres NOUS s’encenen exclusivament durant la 5a hora (la capa 5️⃣ H5)?',
        hint: 'A l’H1 se n’encenen 2, a l’H2 se n’encenen 3, a l’H3 se n’encenen 4...',
        expected: 6
      },
      hint: 'Pinta amb 1️⃣ els 2 arbres que toquen el foc inicial (1+2=3). Amb 2️⃣ pinta els 3 arbres que toquen la capa 1 (3+3=6). Cada nova diagonal té 1 arbre més que l’anterior!',
      pedagogicalNote: '<strong>Nombres triangulars:</strong> La suma acumulada <code>1 + 2 + 3 + 4 + 5 + 6 = 21</code> genera els nombres triangulars <code>(h+1)·(h+2)/2</code>.'
    },
    {
      id: 'act1_3',
      shortTitle: '💎 1.3 Rombe Lliure',
      tag: 'Activitat 1 · Escenari 3 (Pàg. 7)',
      title: 'Bosc Obert: Rombes en distància de Manhattan',
      description: 'Pinta les corones que envolten la creu central de foc fins a la 5a hora. Fixa’t en quina figura geomètrica es forma!',
      type: 'table_prediction',
      wind: 'none',
      maxHours: 5,
      initialGrid: grid1_3,
      givenHours: {},
      expectedHours: { 0: 5, 1: 13, 2: 25, 3: 41, 4: 61, 5: 85 },
      bonusQuestion: {
        label: '🧠 Anàlisi del perímetre: Quants arbres NOUS s’encenen només en el contorn de l’Hora 3 (3️⃣ H3)?',
        hint: 'A l’H1 se n’encenen 8, a l’H2 se n’encenen 12... Cada hora el contorn del rombe creix en +4 arbres!',
        expected: 16
      },
      hint: 'El contorn d’H1 té 8 arbres (5+8=13). El d’H2 en té 12 (13+12=25). El d’H3 en té 16 (25+16=41). El d’H4 en té 20 (41+20=61). El d’H5 en té 24 (61+24=85).',
      pedagogicalNote: '<strong>Geometria de Manhattan (L1):</strong> Com que no es pot anar en diagonal, els "cercles" d’igual distància horària són rombes els perímetres dels quals creixen de 4 en 4.'
    },
    {
      id: 'act1_4',
      shortTitle: '🌀 1.4 Dos Focus',
      tag: 'Activitat 1 · Escenari 4 (Pàg. 8)',
      title: 'El Laberint: Dos focus i col·lisió de fronts',
      description: 'Pinta amb 1️⃣..5️⃣ l’avenç dels dos incendis entre les carreteres. Vigila quan els dos fronts es troben per no comptar cap arbre dues vegades!',
      type: 'table_prediction',
      wind: 'none',
      maxHours: 5,
      initialGrid: grid1_4,
      givenHours: {},
      expectedHours: { 0: 2, 1: 7, 2: 15, 3: 25, 4: 32, 5: 39 },
      bonusQuestion: {
        label: '🧠 Predicció de col·lisió: A quina hora (1, 2, 3, 4 o 5) col·lisionen i es fusionen els dos fronts d’incendi al passadís central?',
        hint: 'Observa que a la 3a hora arriben a caselles contigües i a la 4a hora xoquen i es fusionen en un sol front.',
        expected: 4
      },
      hint: 'Inici: 2. Hora 1: +5 (total 7). Hora 2: +8 (total 15). Hora 3: +10 (total 25, arriben a caselles contigües). Hora 4: es produeix la col·lisió i fusió dels dos fronts (total 32). Hora 5: +7 (total 39).',
      pedagogicalNote: '<strong>Col·lisió de fronts d’ona:</strong> Quan dos processos paral·lels convergeixen en un mateix espai, el ritme de creixement es redueix perquè les caselles centrals ja estan consumides.'
    },
    {
      id: 'ex_water',
      shortTitle: '💧 Exemple Guiat',
      tag: 'Part 2 · Exemple guiat (Pàg. 9-10)',
      title: 'Exemple resolt: Com interactuen el foc i l’aigua',
      description: 'Exemple desbloquejat del dossier (1a a 5a Hora). Usa el botó «▶ Simular evolució» o «+1h» per observar la prioritat de l’aigua.',
      type: 'guided_example',
      wind: 'none',
      unlockedByDefault: true,
      maxHours: 4,
      initialGrid: gridExWater,
      hint: 'A la 2a Hora (+1h) el foc i l’aigua volen entrar alhora a la casella central dreta: l’aigua té prioritat i salva l’arbre (🟢).',
      pedagogicalNote: '<strong>Regla de prioritat:</strong> Al final de l’incendi s’han cremat <strong>4 arbres (🔴)</strong> i se n’han salvat <strong>3 (1 🔵 + 2 🟢)</strong>.'
    },
    {
      id: 'act2',
      shortTitle: '🎯 2. Decisió A4 vs B5/C5',
      tag: 'Repte 2 · Salvem els arbres (Pàg. 10)',
      title: 'Decisió Estratègica: Comparativa A4 vs B5/C5',
      description: 'Usa la «Prova 1» per provar de posar l’aigua a A4 i pintar què passa, i la «Prova 2» per provar B5 o C5. Quin és el punt òptim?',
      type: 'act2_optimal_water',
      wind: 'none',
      maxHours: 10,
      allowWaterPlacement: true,
      maxWaterDrops: 1,
      initialGrid: gridAct2,
      optimalCoord: 'C5',
      optimalBurned: 7,
      hypothesisA4Burned: 17,
      hint: 'Si poses l’aigua a A4 (Prova 1), el foc baixa per B5 i crema 17 arbres abans que l’aigua doni la volta per dalt. Si la poses a B5, es cremen 8 arbres. I si la poses a C5, encara és més eficient: només es cremen 7 arbres perquè l’aigua guanya C2 per prioritat hidràulica!',
      pedagogicalNote: '<strong>Avaluació d’hipòtesis alternatives:</strong> A <code>A4</code> es cremen 17 arbres. Col·locar l’aigua a <code>B5</code> redueix els cremats a 8, i la posició òptima <code>C5</code> aconsegueix el mínim absolut de <strong>7 arbres cremats</strong> (salvant-ne 18 pel desplaçament ràpid cap a C2).'
    },
    {
      id: 'act3',
      shortTitle: '⏱️ 3. Cursa Aigua-Foc',
      tag: 'Repte 3 · Aigua vs Foc (Pàg. 11)',
      title: 'Cursa Aigua-Foc: Invariant de Conservació',
      description: 'Pinta a la graella amb els pinzells d’hores (1️⃣..5️⃣), 🔥 Foc i 🟢 Salvat com avancen tots dos fronts fins que l’aigua apaga l’última flama.',
      type: 'act3_questions',
      wind: 'none',
      maxHours: 8,
      initialGrid: gridAct3,
      expectedAnswers: {
        hoursToStop: 8,
        burnedTrees: 12,
        savedTrees: 8,
        totalInvariant: 20
      },
      hint: 'Hi ha 20 caselles amb arbres a l’inici. L’aigua salva 8 arbres a la zona superior-esquerra (1 blau + 7 verds) i persegueix el foc pel passadís inferior fins a apagar el 12è arbre cremat a l’Hora 8.',
      pedagogicalNote: '<strong>Llei de conservació (Invariant):</strong> Com que tot el bosc és connex i l’aigua acaba cobrint tot el mapa, <code>Cremats (12) + Salvats (8) = Total d’arbres (20)</code>.'
    },
    {
      id: 'act4',
      shortTitle: '🏘️ 4. Les 3 Cases',
      tag: 'Repte 4 · Protegim les cases (Pàg. 12)',
      title: 'Protecció de les 3 Cases: El Coll d’Ampolla Central',
      description: 'Fes servir les 3 pestanyes de Prova (Prova 1, 2 i 3) com al teu full de paper. Calcula primer el risc i ubica la gota d’aigua (💧 Origen Aigua) per salvar les 3 cases!',
      type: 'protect_houses',
      wind: 'none',
      maxHours: 16,
      allowWaterPlacement: true,
      maxWaterDrops: 1,
      initialGrid: gridAct4,
      riskQuestion: {
        label: '1. Anàlisi prèvia de risc: Sense posar aigua, quantes hores trigaria el foc més proper a cremar la casa superior (Fila 1, Col 8)?',
        expected: 5
      },
      hint: 'El foc de (Fila 2, Col 5) arriba a la casa superior en 5 hores: (2,5)→(2,6)[1h]→(3,6)[2h]→(3,7)[3h]→(3,8)[4h]→(2,8)→(1,8)[5h]? Espera: (3,7)→(2,7)[3h]→(2,8)[4h]→Casa(1,8)[5h]! Per salvar totes 3 cases alhora, posa l’aigua a la Fila 5, Columna 8 (o Fila 6, Columna 8)!',
      pedagogicalNote: '<strong>Càlcul de camí mínim (BFS):</strong> Comptar primer a quantes hores està cada casa dels focs permet descobrir que el coll d’ampolla de la columna 8 (Fila 5 o 6) atura el foc central i protegeix totes tres rutes.'
    },
    {
      id: 'act5',
      shortTitle: '🏰 5. El Gran Nus',
      tag: 'Repte 5 · Protegim les cases (Pàg. 13)',
      title: 'Protecció de les 4 Cases: El Gran Nus de Comunicacions',
      description: 'Tens 4 cases a les vores i 3 incendis actius. Fes servir les 3 Proves per pintar distàncies i troba l’única casella que salva les 4 cases amb 1 sola gota!',
      type: 'protect_houses',
      wind: 'none',
      maxHours: 16,
      allowWaterPlacement: true,
      maxWaterDrops: 1,
      initialGrid: gridAct5,
      riskQuestion: {
        label: '1. Anàlisi prèvia: Compta amb els pinzells d’hores quantes hores triga el foc més proper a cremar la primera casa si no posem gens d’aigua!',
        expected: 7
      },
      hint: 'Fixa’t que a sota del foc (Fila 7, Col 2) hi ha carreteres a la fila 8! Per tant, sense aigua la primera casa que es crema triga 7 hores. Si col·loques l’aigua al nus de la Fila 4, Columna 5, talles el pas a tots els focs i salves les 4 cases!',
      pedagogicalNote: '<strong>Lectura topològica de laberints:</strong> A primer cop d’ull sembla que el foc de (7,2) cremarà la casa (9,1) de seguida, però el mur de la fila 8 l’obliga a fer tota la volta pel nus de la <strong>Fila 4, Columna 5</strong>!'
    },
    {
      id: 'act6_wind',
      shortTitle: '🌬️ 6. Vent de Ponent',
      tag: 'Ampliació 1 · Dinàmica Atmosfèrica',
      title: 'L’Efecte del Vent de Ponent (→)',
      description: 'Bufa un fort Vent de Ponent (→ cap a la dreta)! Amb aquest vent, cada hora el foc avança 2 caselles cap a la dreta, 1 cap a dalt/baix i 0 cap a l’esquerra. L’aigua avança 1 casella en totes direccions.',
      type: 'wind_challenge',
      wind: 'E',
      maxHours: 8,
      allowWaterPlacement: true,
      maxWaterDrops: 1,
      initialGrid: gridAct6,
      expectedHoursRightHouse: 4,
      hint: 'Com que el foc no pot avançar a contravent (cap a l’esquerra), la casa de l’esquerra mai es cremarà! Cap a la dreta el foc avança 2 caselles cada hora, així que recorre les 7 caselles fins a la casa dreta en 4 hores. Col·loca l’aigua al passadís central (p. ex. Fila 4, Col 5 o 6) per salvar-la!',
      pedagogicalNote: '<strong>Asimetria direccional (Vectors):</strong> El vent transforma la mètrica simètrica de Manhattan en un graf dirigit ponderat on la distància depèn del sentit del moviment.'
    },
    {
      id: 'act7_veg',
      shortTitle: '🌲 7. Alzinar i Canals',
      tag: 'Ampliació 2 · Combustibilitat i Canals',
      title: 'Alzinars Densos (2h), Matollars (1h) i Canals (🌊)',
      description: 'El camí superior té Alzinars densos (🌲, cadascun necessita 2 hores d’exposició per cremar-se!) i l’inferior té Matollars secs (🌾, funcionen exactament igual que els arbres i cremen en 1h cadascun). Pel Canal central (🌊) l’aigua viatja al doble de velocitat (2 caselles per hora)!',
      type: 'veg_challenge',
      wind: 'none',
      maxHours: 12,
      allowWaterPlacement: true,
      maxWaterDrops: 1,
      initialGrid: gridAct7,
      expectedTopHours: 9,
      expectedBottomHours: 6,
      hint: 'El matollar sec (🌾) funciona exactament igual que els arbres normals (crema en 1 sola hora). En canvi, l’alzinar dens (🌲) és lent perquè resisteix 1 hora escalfant-se (2h en total). Per tant, el foc de baix corre més ràpid! Si poses la gota d’aigua a l’inici del canal central (🌊, Fila 4 Col 3), l’aigua avançarà a 2 caselles/h i salvarà totes dues cases!',
      pedagogicalNote: '<strong>Velocitat de propagació diferencial:</strong> En combinar terrenys lents per al foc (alzinar humit, 2h/cel·la) i autopistes ràpides per a l’aigua (canal de reg, 2 cel·les/h), els bombers guanyen avantatge estratègic.'
    },
    {
      id: 'act8_axe',
      shortTitle: '🪓 8. Tallafoc Forestal',
      tag: 'Ampliació 3 · Enginyeria Forestal',
      title: 'Operació Tallafoc: Tala 2 arbres estratègics',
      description: 'No tenim aigua! Selecciona l’eina «🪓 Talar Tallafoc» i fes clic sobre com a màxim 2 arbres per convertir-los en tallafocs abans que el foc pugui escapar cap a les 2 cases de la dreta.',
      type: 'axe_challenge',
      wind: 'none',
      maxHours: 12,
      allowAxePlacement: true,
      maxAxes: 2,
      initialGrid: gridAct8,
      optimalBurnedMax: 15,
      hint: 'Observa els dos murs verticals de carreteres: només tenen dos forats de pas! Un és a la Fila 3, Columna 6 (o Fila 4, Columna 6) i l’altre és a la Fila 6, Columna 6. Si tales a (Fila 3, Col 6) i (Fila 6, Col 6), deixes els dos incendis totalment tancats a l’esquerra!',
      pedagogicalNote: '<strong>Tall mínim en grafs (Min-Cut / Max-Flow):</strong> El nombre mínim d’arbres que cal talar per separar els focus d’incendi de les cases és igual al nombre de camins independents que els connecten (Teorema de Menger).'
    }
  ];
}

function parseAsciiGrid(lines, customMap = {}) {
  const hasHouse = lines.some((l) => l.includes('H'));
  return lines.map((line) =>
    Array.from(line).map((ch) => {
      if (customMap[ch]) return customMap[ch];
      switch (ch) {
        case 'R':
        case 'D':
          return CELL.ROAD;
        case 'T':
          return CELL.TREE;
        case 'W':
          return hasHouse ? CELL.WHITE_TREE : CELL.WATER_ORIGIN;
        case 'M':
          return CELL.DENSE_TREE;
        case 'B':
          return CELL.DRY_BUSH;
        case 'C':
          return CELL.RIVER;
        case 'F':
          return CELL.FIRE;
        case 'O':
          return CELL.WATER_ORIGIN;
        case 'H':
          return CELL.HOUSE;
        case '.':
          return CELL.ELLIPSIS;
        default:
          return CELL.TREE;
      }
    })
  );
}

function buildCoordGrid6x6(innerLines) {
  const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
  const grid = [];
  grid.push([
    { type: CELL.ROAD },
    ...cols.map((label) => ({ type: CELL.COORD, label })),
    { type: CELL.ROAD }
  ]);
  for (let r = 0; r < 6; r++) {
    const row = [{ type: CELL.COORD, label: String(r + 1) }];
    for (let c = 0; c < 6; c++) {
      const ch = innerLines[r][c];
      let type = CELL.TREE;
      if (ch === 'R' || ch === 'D') type = CELL.ROAD;
      else if (ch === 'F') type = CELL.FIRE;
      row.push({ type, coord: `${cols[c]}${r + 1}` });
    }
    row.push({ type: CELL.ROAD });
    grid.push(row);
  }
  grid.push(Array.from({ length: 8 }, () => ({ type: CELL.ROAD })));
  return grid;
}

function cloneNormalizedGrid(grid) {
  return grid.map((row, r) =>
    row.map((cell, c) => {
      if (typeof cell === 'string') {
        return { type: cell, baseType: cell, coord: `F${r + 1}C${c + 1}`, isNew: false };
      }
      return {
        ...cell,
        baseType: cell.baseType || cell.type,
        coord: cell.coord || `F${r + 1}C${c + 1}`,
        isNew: Boolean(cell.isNew)
      };
    })
  );
}

/**
 * Motor de Simulació d'1 hora (Hora t -> Hora t+1)
 * Suporta:
 * - Regles clàssiques ortogonals (Foc, Aigua amb prioritat, Carreteres, Cases)
 * - Vent direccional ('none', 'E', 'W', 'N', 'S'): 2 caselles a favor, 1 perpendicular, 0 contravent
 * - Alzinar dens (CELL.DENSE_TREE -> CELL.HEATED_TREE en 1h -> CELL.FIRE en 2h)
 * - Canal d'aigua (CELL.RIVER: l'aigua avança 2 caselles/h seguint el canal)
 * - Tallafocs (CELL.FIREBREAK: barrera com la carretera)
 */
function stepSimulation(currentGrid, wind = 'none') {
  const rows = currentGrid.length;
  const cols = currentGrid[0].length;
  const nextGrid = cloneNormalizedGrid(currentGrid);
  const dirs = [
    [-1, 0, 'N'],
    [1, 0, 'S'],
    [0, -1, 'W'],
    [0, 1, 'E']
  ];
  const oppositeWind = { E: 'W', W: 'E', N: 'S', S: 'N' };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      nextGrid[r][c].isNew = false;
    }
  }

  // 1. Calculem a quines caselles arriba l'AIGUA en aquest torn
  const waterReaches = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!isWaterCell(currentGrid[r][c].type)) continue;
      for (const [dr, dc] of dirs) {
        const r1 = r + dr;
        const c1 = c + dc;
        if (r1 < 0 || r1 >= rows || c1 < 0 || c1 >= cols) continue;
        const t1 = currentGrid[r1][c1].type;
        if (isBarrier(t1)) continue;
        waterReaches[r1][c1] = true;

        // Si la casella (r1, c1) és un CANAL (RIVER), l'aigua hi corre 1 casella extra en aquest mateix torn!
        if (currentGrid[r1][c1].baseType === CELL.RIVER || t1 === CELL.RIVER) {
          for (const [dr2, dc2] of dirs) {
            const r2 = r1 + dr2;
            const c2 = c1 + dc2;
            if (r2 < 0 || r2 >= rows || c2 < 0 || c2 >= cols) continue;
            const t2 = currentGrid[r2][c2].type;
            if (t2 === CELL.RIVER || currentGrid[r2][c2].baseType === CELL.RIVER) {
              waterReaches[r2][c2] = true;
            }
          }
        }
      }
    }
  }

  // 2. Calculem a quines caselles arriba l'impuls del FOC en aquest torn (tenint en compte el vent!)
  const fireReaches = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (currentGrid[r][c].type !== CELL.FIRE && currentGrid[r][c].type !== CELL.HOUSE_BURNED) continue;
      for (const [dr, dc, dirCode] of dirs) {
        // Si anem a contravent, el foc no avança (0 caselles)
        if (wind !== 'none' && oppositeWind[wind] === dirCode) continue;

        const r1 = r + dr;
        const c1 = c + dc;
        if (r1 < 0 || r1 >= rows || c1 < 0 || c1 >= cols) continue;
        const t1 = currentGrid[r1][c1].type;
        if (isBarrier(t1) || isWaterCell(t1)) continue;
        fireReaches[r1][c1] = true;

        // Si anem a favor del vent i la primera casella no s'ha salvat amb aigua ni és alzinar dens humit, avança una 2a casella!
        if (wind === dirCode && !waterReaches[r1][c1] && t1 !== CELL.DENSE_TREE) {
          const r2 = r1 + dr;
          const c2 = c1 + dc;
          if (r2 >= 0 && r2 < rows && c2 >= 0 && c2 < cols) {
            const t2 = currentGrid[r2][c2].type;
            if (!isBarrier(t2) && !isWaterCell(t2)) {
              fireReaches[r2][c2] = true;
            }
          }
        }
      }
    }
  }

  // 3. Apliquem les transicions d'estat amb prioritat de l'aigua
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = currentGrid[r][c].type;
      if (isBarrier(t) || isWaterCell(t)) continue;

      const hasW = waterReaches[r][c];
      const hasF = fireReaches[r][c];

      if (t === CELL.FIRE || t === CELL.HOUSE_BURNED) {
        if (hasW) {
          nextGrid[r][c].type = CELL.WATER_LATE;
          nextGrid[r][c].isNew = true;
        }
      } else if (t === CELL.DENSE_TREE) {
        if (hasW) {
          nextGrid[r][c].type = CELL.WATER_SAVED;
          nextGrid[r][c].isNew = true;
        } else if (hasF) {
          // 1a hora d'exposició al foc: l'alzinar dens s'escalfa però encara no crema!
          nextGrid[r][c].type = CELL.HEATED_TREE;
          nextGrid[r][c].isNew = true;
        }
      } else if (t === CELL.HEATED_TREE) {
        if (hasW) {
          nextGrid[r][c].type = CELL.WATER_SAVED;
          nextGrid[r][c].isNew = true;
        } else if (hasF) {
          // 2a hora d'exposició al foc: ara sí que s'encén!
          nextGrid[r][c].type = CELL.FIRE;
          nextGrid[r][c].isNew = true;
        }
      } else if (isFlammableTree(t)) {
        if (hasW) {
          nextGrid[r][c].type = CELL.WATER_SAVED;
          nextGrid[r][c].isNew = true;
        } else if (hasF) {
          nextGrid[r][c].type = CELL.FIRE;
          nextGrid[r][c].isNew = true;
        }
      } else if (t === CELL.HOUSE) {
        if (hasW) {
          nextGrid[r][c].type = CELL.HOUSE_SAVED;
          nextGrid[r][c].isNew = true;
        } else if (hasF) {
          nextGrid[r][c].type = CELL.HOUSE_BURNED;
          nextGrid[r][c].isNew = true;
        }
      }
    }
  }

  return nextGrid;
}

function computeMetrics(grid) {
  let burned = 0;
  let saved = 0;
  let intact = 0;
  let activeFires = 0;
  let housesTotal = 0;
  let housesSafe = 0;
  let housesBurned = 0;

  for (const row of grid) {
    for (const cell of row) {
      switch (cell.type) {
        case CELL.FIRE:
          burned++;
          activeFires++;
          break;
        case CELL.WATER_LATE:
          burned++;
          break;
        case CELL.WATER_ORIGIN:
        case CELL.WATER_SAVED:
          saved++;
          break;
        case CELL.TREE:
        case CELL.WHITE_TREE:
        case CELL.DENSE_TREE:
        case CELL.HEATED_TREE:
        case CELL.DRY_BUSH:
        case CELL.RIVER:
          intact++;
          break;
        case CELL.HOUSE:
        case CELL.HOUSE_SAVED:
          housesTotal++;
          housesSafe++;
          break;
        case CELL.HOUSE_BURNED:
          housesTotal++;
          housesBurned++;
          activeFires++;
          break;
      }
    }
  }

  return { burned, saved, intact, activeFires, housesTotal, housesSafe, housesBurned };
}

/**
 * Fases de Joc per al Selector de Navegació Categoritzat de 2 Nivells (SENSE SCROLL)
 */
const PHASES = [
  { id: 'home', title: 'Inici & Tutorial', icon: '🏠', scenarioIds: [] },
  { id: 'basic_fire', title: '1. Foc Bàsic', icon: '🔥', scenarioIds: ['act1_1', 'act1_2', 'act1_3', 'act1_4'] },
  { id: 'water_strategy', title: '2. Aigua & Bombers', icon: '💧', scenarioIds: ['ex_water', 'act2', 'act3'] },
  { id: 'houses', title: '3. Protecció Cases', icon: '🏘️', scenarioIds: ['act4', 'act5'] },
  { id: 'advanced', title: '4. Rescat Avançat', icon: '⚡', scenarioIds: ['act6_wind', 'act7_veg', 'act8_axe'] },
  { id: 'theory', title: 'Regles & Teoria', icon: '🧠', scenarioIds: [] }
];

/**
 * Mini-Tutorials Interactius per a cada nou element introduït al joc
 * (Abans de Missió 1 només es fa el tutorial de propagació de foc i eina de dibuix a l'inici.
 * Abans de Missió 2 s'expliquen bombers i aigua.
 * Abans de Missió 3 s'expliquen les cases.
 * Abans de Missió 4 s'expliquen vent, alzinar i tallafocs).
 */
const COMPONENT_TUTORIALS = {
  act1_4: {
    id: 'fire_collision',
    badge: 'Fronts Simultanis',
    title: '🌀 Missió 1.4: Col·lisió de Focs Simultanis',
    text: `<p>Quan dos focus d'incendi avancen cap al mateix passadís d'arbres, s'apropen 2 caselles per hora (1 casella cadascun).</p>
<p>A l'hora 2 es toquen i col·lisionen al centre! A partir d'aquell instant, <strong>els dos fronts s'uneixen en un de sol</strong>, sense cremar dues vegades la mateixa casella.</p>`,
    rows: 5,
    cols: 7,
    maxHours: 3,
    type: 'collision'
  },
  ex_water: {
    id: 'water_priority',
    badge: 'Missió 2 · Bombers i Aigua',
    title: "💧 Missió 2: Els Bombers i la Prioritat d'Aigua",
    text: `<p>A la <strong>Missió 2</strong> entren en acció els bombers amb la mànega d'aigua (💧)!</p>
<p>• <strong>Propagació de l'aigua:</strong> S'expandeix en totes 4 direccions ortogonals (↑, ↓, ←, →), igual que el foc.<br>
• <strong>💧 PRIORITAT EN EMPAT:</strong> Si el foc i l'aigua arriben <strong>a la mateixa casella a la mateixa hora</strong>, <strong>L'AIGUA TÉ PRIORITAT!</strong> L'arbre queda salvat amb un escut hidrològic (🟢) i el foc s'atura completament.</p>`,
    rows: 5,
    cols: 5,
    maxHours: 3,
    type: 'water'
  },
  act2: {
    id: 'water_priority',
    badge: 'Missió 2 · Bombers i Aigua',
    title: "💧 Missió 2: Repàs de la Prioritat d'Aigua",
    text: `<p>Recorda la regla d'or de l'aigua: <strong>En cas d'empat a la mateixa hora, l'aigua sempre guanya el foc!</strong></p>
<p>L'arbre salvat (🟢) esdevé una barrera infranquejable que blinda la resta del bosc.</p>`,
    rows: 5,
    cols: 5,
    maxHours: 3,
    type: 'water'
  },
  act4: {
    id: 'houses',
    badge: 'Missió 3 · Cases Civils',
    title: '🏘️ Missió 3: Protecció de Cases i Nuclis Habitats',
    text: `<p>A la <strong>Missió 3</strong> l'objectiu prioritari és protegir les <strong>cases (🏠)</strong> dels nuclis habitats!</p>
<p>• <strong>⚠️ REGLA FONAMENTAL D'IGNICIÓ:</strong> La casa <strong>només es crema quan la flama arriba justament a la casella de la casa</strong>, MAI quan està al costat!<br>
• Observa a la simulació com a l'hora 3 el foc està a la casella veïna i la casa segueix intacta, i és a l'hora 4 quan s'encén si no la protegim.</p>`,
    rows: 5,
    cols: 7,
    maxHours: 4,
    type: 'houses'
  },
  act6_wind: {
    id: 'wind',
    badge: 'Missió 4 · Vent',
    title: '🌬️ Missió 4.1: Vector Meteorològic (Vent de Ponent)',
    text: `<p>A la <strong>Missió 4</strong> l'acció del vent empeny les flames amb asimetria:</p>
<p>• <strong>A favor del vent (→ Est):</strong> El foc avança el doble de ràpid, a <strong>2 caselles/hora</strong>!<br>
• <strong>Perpendicular (↑ Nord / ↓ Sud):</strong> 1 casella/hora (s'expandeix també a dalt i a baix!).<br>
• <strong>A contravent (← Oest):</strong> El foc s'atura completament (<strong>0 caselles</strong>).</p>`,
    rows: 5,
    cols: 7,
    wind: 'E',
    maxHours: 3,
    type: 'wind'
  },
  act7_veg: {
    id: 'vegetation',
    badge: 'Missió 4 · Alzinar i Canals',
    title: '🌲 Missió 4.2: Alzinar Dens (2h) i Canals de Reg Ràpids (2x)',
    text: `<p>La vegetació i els canals canvien la velocitat de propagació:</p>
<p>• <strong>Alzinar dens (🌲):</strong> Triga <strong>2 hores</strong> seguides de foc a cremar (1a hora s'escalfa ♨️, 2a hora crema 🔥).<br>
• <strong>Matollar sec (🌾):</strong> Crema en 1 hora com qualsevol arbre normal.<br>
• <strong>Canal d'aigua (🌊):</strong> L'aigua hi flueix ràpida a <strong>2 caselles/hora</strong>!</p>`,
    rows: 5,
    cols: 7,
    maxHours: 3,
    type: 'vegetation'
  },
  act8_axe: {
    id: 'axe',
    badge: 'Missió 4 · Tallafocs',
    title: '🪓 Missió 4.3: Destral i Tallafocs Preventius',
    text: `<p>Amb l'eina destral (🪓) disposes d'enginyeria forestal abans de començar l'incendi:</p>
<p>• Pots talar fins a <strong>2 arbres estratègics</strong> abans de l'hora 0.<br>
• La casella talada queda buida de combustible vegetal: es converteix en un <strong>tallafoc</strong> infranquejable que el foc no pot saltar!</p>`,
    rows: 5,
    cols: 5,
    maxHours: 3,
    type: 'axe'
  }
};

/**
 * Generador de Gràfics Vectorials Animats (SVGs) per al Tauler
 */
function getCellSvg(type, isNew = false) {
  switch (type) {
    case CELL.TREE:
    case CELL.WHITE_TREE:
      return `<svg class="cell-svg tree-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="18" y="27" width="4" height="9" rx="1" fill="#854d0e"/>
        <path class="foliage-sway" d="M20 16 L33 27 L7 27 Z" fill="#15803d"/>
        <path class="foliage-sway" d="M20 7 L30 18 L10 18 Z" fill="#22c55e"/>
        <circle cx="20" cy="11" r="2.5" fill="#86efac" opacity="0.6"/>
      </svg>`;

    case CELL.FIRE:
      return `<svg class="cell-svg fire-svg ${isNew ? 'cell-fire-new' : ''}" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="24" r="14" fill="#fee2e2" opacity="0.8"/>
        <rect x="18" y="28" width="4" height="8" rx="1" fill="#292524"/>
        <!-- Super Mario Fire-Flower Flame Layers -->
        <path class="flame-layer flame-back" d="M20 4 C12 14 9 24 14 31 C18 34 22 34 26 31 C31 24 28 14 20 4 Z" fill="#e52521"/>
        <path class="flame-layer flame-front" d="M20 9 C15 16 13 23 17 28 C19 30 22 30 24 28 C28 23 25 16 20 9 Z" fill="#f97316"/>
        <path d="M20 15 C17 20 16 24 18 27 C19 28 21 28 22 27 C24 24 23 20 20 15 Z" fill="#facc15"/>
        <circle class="ember-spark spark-1" cx="16" cy="18" r="1.3" fill="#ffffff"/>
        <circle class="ember-spark spark-2" cx="24" cy="14" r="1.3" fill="#fef08a"/>
      </svg>`;

    case CELL.WATER_ORIGIN:
      return `<svg class="cell-svg water-origin-svg" viewBox="0 0 40 40" aria-hidden="true">
        <circle class="ripple-outer" cx="20" cy="20" r="16" fill="none" stroke="#0284c7" stroke-width="2" stroke-dasharray="3 3"/>
        <circle class="ripple-mid" cx="20" cy="20" r="11" fill="none" stroke="#38bdf8" stroke-width="2"/>
        <circle cx="20" cy="20" r="13" fill="#e0f2fe" opacity="0.75"/>
        <path class="hydro-core-drop" d="M20 8 C20 8 12 18 12 24 C12 29 16 33 20 33 C24 33 28 29 28 24 C28 18 20 8 20 8 Z" fill="#0284c7"/>
        <ellipse cx="17" cy="23" rx="2" ry="3.5" transform="rotate(-25 17 23)" fill="#ffffff" opacity="0.85"/>
        <circle class="hydro-splash splash-1" cx="9" cy="18" r="1.5" fill="#38bdf8"/>
        <circle class="hydro-splash splash-2" cx="31" cy="21" r="1.5" fill="#38bdf8"/>
      </svg>`;

    case CELL.WATER_SAVED:
      return `<svg class="cell-svg water-saved-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="18" y="27" width="4" height="7" rx="1" fill="#854d0e"/>
        <path d="M20 16 L31 27 L9 27 Z" fill="#15803d"/>
        <path d="M20 8 L28 18 L12 18 Z" fill="#22c55e"/>
        <!-- Mario Crystal Bubble Shield -->
        <circle class="hydro-shield-dome" cx="20" cy="20" r="17" fill="rgba(6, 182, 212, 0.28)" stroke="#0284c7" stroke-width="2.2"/>
        <path d="M10 13 A14 14 0 0 1 26 8" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
        <circle class="orbit-droplet drop-1" cx="20" cy="4" r="1.8" fill="#38bdf8"/>
        <circle class="orbit-droplet drop-2" cx="34" cy="24" r="1.5" fill="#67e8f9"/>
      </svg>`;

    case CELL.WATER_LATE:
      return `<svg class="cell-svg water-late-svg" viewBox="0 0 40 40" aria-hidden="true">
        <ellipse cx="20" cy="33" rx="13" ry="4" fill="#0284c7" opacity="0.5"/>
        <path d="M20 22 L20 33 M20 24 L14 18 M20 22 L26 16 M20 27 L12 26 M20 28 L27 27" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="20" cy="26" r="1.2" fill="#ef4444"/>
        <path class="steam-wisp steam-1" d="M17 21 Q14 14 18 8" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
        <path class="steam-wisp steam-2" d="M22 19 Q25 12 21 6" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
      </svg>`;

    case CELL.DENSE_TREE:
      return `<svg class="cell-svg dense-tree-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="17" y="26" width="6" height="9" rx="1.5" fill="#854d0e"/>
        <circle cx="20" cy="18" r="14" fill="none" stroke="#facc15" stroke-width="1.8" stroke-dasharray="3 2"/>
        <path d="M20 7 C11 7 8 15 11 23 C14 27 26 27 29 23 C32 15 29 7 20 7 Z" fill="#14532d"/>
        <path d="M20 10 C14 10 12 15 14 20 C16 23 24 23 26 20 C28 15 26 10 20 10 Z" fill="#15803d"/>
        <rect x="14" y="14" width="12" height="9" rx="3" fill="#facc15" stroke="#1e293b" stroke-width="1.2"/>
        <text x="20" y="21" font-size="7.5" font-family="'Fredoka', sans-serif" font-weight="bold" fill="#1e293b" text-anchor="middle">2h</text>
      </svg>`;

    case CELL.HEATED_TREE:
      return `<svg class="cell-svg heated-tree-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="17" y="26" width="6" height="9" rx="1.5" fill="#854d0e"/>
        <path d="M20 7 C11 7 8 15 11 23 C14 27 26 27 29 23 C32 15 29 7 20 7 Z" fill="#c2410c"/>
        <circle class="heat-pulse" cx="20" cy="18" r="15" fill="none" stroke="#f97316" stroke-width="2" opacity="0.8"/>
        <path class="heat-wave wave-1" d="M14 16 Q16 10 14 6" fill="none" stroke="#ea580c" stroke-width="1.8"/>
        <path class="heat-wave wave-2" d="M20 14 Q22 8 20 4" fill="none" stroke="#f97316" stroke-width="1.8"/>
        <path class="heat-wave wave-3" d="M26 16 Q28 10 26 6" fill="none" stroke="#ea580c" stroke-width="1.8"/>
      </svg>`;

    case CELL.DRY_BUSH:
      return `<svg class="cell-svg dry-bush-svg" viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 32 L20 22 M20 25 L12 17 M20 23 L28 16 M20 28 L10 24 M20 27 L29 25" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="13" cy="18" r="4" fill="#f59e0b" opacity="0.85"/>
        <circle cx="27" cy="17" r="4.5" fill="#f59e0b" opacity="0.85"/>
        <circle cx="20" cy="15" r="5" fill="#facc15" opacity="0.9"/>
        <circle cx="20" cy="22" r="5" fill="#d97706" opacity="0.9"/>
      </svg>`;

    case CELL.RIVER:
      return `<svg class="cell-svg river-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="0" y="0" width="40" height="40" fill="#38bdf8"/>
        <path class="river-wave wave-a" d="M0 12 Q10 8 20 12 T40 12" fill="none" stroke="#ffffff" stroke-width="2.2"/>
        <path class="river-wave wave-b" d="M0 22 Q10 18 20 22 T40 22" fill="none" stroke="#e0f2fe" stroke-width="2.2"/>
        <path class="river-wave wave-c" d="M0 31 Q10 27 20 31 T40 31" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      </svg>`;

    case CELL.ROAD:
      return `<svg class="cell-svg road-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="0" y="0" width="40" height="40" fill="#475569"/>
      </svg>`;

    case CELL.FIREBREAK:
      return `<svg class="cell-svg firebreak-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="0" y="0" width="40" height="40" fill="#fef3c7"/>
        <ellipse cx="20" cy="27" rx="10" ry="5" fill="#b45309" stroke="#78350f" stroke-width="1.2"/>
        <ellipse cx="20" cy="25" rx="7" ry="3" fill="#d97706"/>
        <line x1="14" y1="32" x2="27" y2="8" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>
        <path class="axe-blade" d="M23 10 L30 6 L32 14 L25 15 Z" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.2"/>
      </svg>`;

    case CELL.HOUSE:
      return `<svg class="cell-svg house-svg" viewBox="0 0 40 40" aria-hidden="true">
        <!-- Cute Mario-style Red & White Cottage -->
        <rect x="25" y="8" width="4" height="8" fill="#94a3b8"/>
        <path class="chimney-smoke" d="M27 7 Q29 4 28 2" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="10" y="19" width="20" height="15" fill="#ffffff" stroke="#1e293b" stroke-width="1.5"/>
        <path d="M8 20 L20 7 L32 20 Z" fill="#e52521" stroke="#1e293b" stroke-width="1.8"/>
        <!-- Polka dot detail -->
        <circle cx="20" cy="14" r="2.2" fill="#ffffff"/>
        <rect x="17" y="27" width="6" height="7" rx="1" fill="#854d0e"/>
        <rect x="12" y="22" width="4" height="4" rx="0.5" fill="#fef08a" stroke="#ca8a04" stroke-width="1"/>
        <rect x="24" y="22" width="4" height="4" rx="0.5" fill="#fef08a" stroke="#ca8a04" stroke-width="1"/>
      </svg>`;

    case CELL.HOUSE_SAVED:
      return `<svg class="cell-svg house-saved-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="10" y="19" width="20" height="15" fill="#ffffff" stroke="#1e293b" stroke-width="1.5"/>
        <path d="M8 20 L20 7 L32 20 Z" fill="#e52521" stroke="#1e293b" stroke-width="1.5"/>
        <circle cx="20" cy="14" r="2.2" fill="#ffffff"/>
        <!-- Crystal Bubble -->
        <circle class="hydro-shield-dome" cx="20" cy="20" r="17" fill="rgba(6, 182, 212, 0.3)" stroke="#0284c7" stroke-width="2"/>
        <path d="M10 13 A14 14 0 0 1 26 8" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
        <circle class="orbit-droplet drop-1" cx="20" cy="4" r="1.6" fill="#38bdf8"/>
      </svg>`;

    case CELL.HOUSE_BURNED:
      return `<svg class="cell-svg house-burned-svg" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="10" y="22" width="20" height="12" fill="#475569" stroke="#1e293b" stroke-width="1.5"/>
        <path d="M8 22 L16 14 L24 19 L32 22 Z" fill="#292524" stroke="#1e293b" stroke-width="1.5"/>
        <path class="flame-layer flame-front" d="M20 9 C15 16 13 23 17 28 C19 30 22 30 24 28 C28 23 25 16 20 9 Z" fill="#e52521"/>
        <circle class="ember-spark spark-1" cx="18" cy="12" r="1.3" fill="#facc15"/>
      </svg>`;

    case CELL.COORD:
      return '';

    case CELL.ELLIPSIS:
      return '<span style="color:#94a3b8; font-weight:800; font-size:0.85rem;">...</span>';

    default:
      return '';
  }
}

/**
 * Estat Global de l'Aplicació
 */
const state = {
  scenarios: buildScenarios(),
  currentScenarioIndex: 0,
  currentView: 'home', // 'home' | 'activity' | 'theory'
  activePhaseId: 'home',
  inTheoryView: false,
  teacherUnlockAll: false,
  isTeacherMode: false,
  viewMode: 'scratch',
  activeSlot: 0,
  currentHour: 0,
  timelineGrids: [],
  slotData: {},
  currentBrush: 'pred_fire',
  drawingFeedback: null,
  playInterval: null,
  completedIds: new Set(),
  savedInputs: {},
  soundEnabled: true,
  // Perfil de l'alumnat i sistema de qualificació deductiva
  student: {
    nom: '',
    cognoms: '',
    curs: '2n ESO A',
    loggedIn: false
  },
  score: 100,
  errorsCount: 0,
  hintsCount: 0,
  hintDeductions: new Set(),
  studentName: '',
  // Estat del mini-tutorial a la pàgina inicial
  homeTutLesson: 'orthogonal',
  homeTutHour: 0,
  homeTutDrawing: new Set(),
  // Estat del mini-tutorial de component
  compTutHour: 0,
  seenTutorials: new Set()
};

/**
 * Comprova si un escenari està desbloquejat en la progressió estricta:
 * El nivell 0 sempre està accessible (després de passar pel tutorial d'inici).
 * Cada nivell i > 0 requereix haver superat el nivell i - 1.
 */
function isScenarioUnlocked(index) {
  if (state.isTeacherMode) return true;
  if (index === 0) return true;
  const prevSc = state.scenarios[index - 1];
  return Boolean(prevSc && (state.completedIds.has(prevSc.id) || prevSc.unlockedByDefault || prevSc.type === 'guided_example'));
}

/**
 * Comprova si una fase d'aprenentatge està desbloquejada
 */
function isPhaseUnlocked(phase) {
  if (state.isTeacherMode) return true;
  if (phase.id === 'home' || phase.id === 'theory') return true;
  if (!phase.scenarioIds || phase.scenarioIds.length === 0) return true;
  const firstScIndex = state.scenarios.findIndex((s) => s.id === phase.scenarioIds[0]);
  return firstScIndex !== -1 && isScenarioUnlocked(firstScIndex);
}

/**
 * Notificació flotant d'avís / bloqueig
 */
function showLockedToast(message) {
  const toast = document.getElementById('pyrosToastNotification');
  if (!toast) {
    alert(message);
    return;
  }
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
  playAudioFeedback('error');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => { toast.hidden = true; }, 300);
  }, 2600);
}

function getCurrentScenario() {
  return state.scenarios[state.currentScenarioIndex];
}

function getSlotState(scId = getCurrentScenario().id, slot = state.activeSlot) {
  const key = `${scId}_slot${slot}`;
  if (!state.slotData[key]) {
    state.slotData[key] = {
      waters: [],
      axes: [],
      drawings: {}
    };
  }
  return state.slotData[key];
}

function isSimUnlocked(sc = getCurrentScenario()) {
  return Boolean(sc.unlockedByDefault || state.teacherUnlockAll || state.completedIds.has(sc.id));
}

function buildTimeline() {
  const sc = getCurrentScenario();
  const slotObj = getSlotState();
  const base = cloneNormalizedGrid(sc.initialGrid);

  if (sc.allowWaterPlacement) {
    for (const pos of slotObj.waters) {
      if (base[pos.r] && base[pos.r][pos.c]) {
        base[pos.r][pos.c].type = CELL.WATER_ORIGIN;
      }
    }
  }

  if (sc.allowAxePlacement) {
    for (const pos of slotObj.axes) {
      if (base[pos.r] && base[pos.r][pos.c]) {
        base[pos.r][pos.c].type = CELL.FIREBREAK;
      }
    }
  }

  const timeline = [base];
  for (let h = 1; h <= sc.maxHours; h++) {
    timeline.push(stepSimulation(timeline[h - 1], sc.wind || 'none'));
  }
  state.timelineGrids = timeline;
}

/**
 * Canvi de Vista Global ('home', 'activity', 'theory')
 */
function switchView(viewName) {
  stopAutoPlay();
  state.currentView = viewName;
  state.activePhaseId = viewName;
  state.inTheoryView = (viewName === 'theory');

  updateViewVisibility();
  renderTabs();

  if (viewName === 'home') {
    initHomeTutorial();
  }
}

function updateViewVisibility() {
  const homeView = document.getElementById('homeTutorialView');
  const theoryView = document.getElementById('theoryView');
  const activityView = document.getElementById('activityView');

  if (state.currentView === 'home') {
    if (homeView) homeView.hidden = false;
    if (theoryView) theoryView.hidden = true;
    if (activityView) activityView.style.display = 'none';
  } else if (state.currentView === 'theory') {
    if (homeView) homeView.hidden = true;
    if (theoryView) theoryView.hidden = false;
    if (activityView) activityView.style.display = 'none';
  } else {
    // 'activity'
    if (homeView) homeView.hidden = true;
    if (theoryView) theoryView.hidden = true;
    if (activityView) activityView.style.display = 'grid';
  }
}

/**
 * Renderitzat de la Navegació Categoritzada de 2 Nivells (SENSE SCROLL HORITZONTAL)
 */
function renderTabs() {
  const phaseContainer = document.getElementById('phaseTabs');
  const sublevelContainer = document.getElementById('sublevelTabs');
  const submenuHeaderTag = document.getElementById('submenuHeaderTag');
  if (!phaseContainer || !sublevelContainer) return;

  phaseContainer.innerHTML = '';
  sublevelContainer.innerHTML = '';

  // 1. Nivell 1: Menú Principal (Fases d'Aprenentatge)
  PHASES.forEach((phase) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = state.activePhaseId === phase.id;
    const isUnlocked = isPhaseUnlocked(phase);

    // Comprova si tots els escenaris de la fase estan completats
    let isCompleted = false;
    if (phase.scenarioIds.length > 0) {
      isCompleted = phase.scenarioIds.every((id) => state.completedIds.has(id));
    }

    btn.className = `phase-tab ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${!isUnlocked ? 'locked' : ''}`;
    btn.innerHTML = `
      <span>${!isUnlocked ? '🔒 ' : ''}${phase.icon} ${phase.title}</span>
      ${isCompleted ? '<span class="phase-check" aria-label="Completada">✓</span>' : ''}
    `;
    btn.title = !isUnlocked
      ? 'Fase bloquejada. Has de completar les missions de les fases anteriors!'
      : phase.title;

    btn.addEventListener('click', () => {
      if (!isUnlocked) {
        showLockedToast('🔒 Aquesta fase està bloquejada! Completa les missions anteriors per desbloquejar-la.');
        return;
      }
      if (phase.id === 'home') {
        switchView('home');
      } else if (phase.id === 'theory') {
        switchView('theory');
      } else {
        state.activePhaseId = phase.id;
        // Selecciona el primer escenari d'aquesta fase disponible
        const unlockedId = phase.scenarioIds.find((id) => {
          const idx = state.scenarios.findIndex((s) => s.id === id);
          return idx !== -1 && isScenarioUnlocked(idx) && !state.completedIds.has(id);
        }) || phase.scenarioIds[0];
        const scIndex = state.scenarios.findIndex((s) => s.id === unlockedId);
        selectScenario(scIndex !== -1 ? scIndex : 0);
      }
    });

    phaseContainer.appendChild(btn);
  });

  // 2. Nivell 2: Submenú (Missions i eines de la Fase Activa)
  const activePhase = PHASES.find((p) => p.id === state.activePhaseId) || PHASES[0];

  if (submenuHeaderTag) {
    if (activePhase.id === 'home') {
      submenuHeaderTag.textContent = '📍 SUBMENÚ · TUTORIAL D\'INICI:';
    } else if (activePhase.id === 'theory') {
      submenuHeaderTag.textContent = '📍 SUBMENÚ · REGLES I CONCEPTES:';
    } else {
      submenuHeaderTag.textContent = `📍 SUBMENÚ · MISSIONS DE ${activePhase.title.toUpperCase()}:`;
    }
  }

  if (activePhase.scenarioIds && activePhase.scenarioIds.length > 0) {
    // Botó Anterior
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'sublevel-chip stepper-chip';
    prevBtn.textContent = '◀ Anterior';
    prevBtn.title = 'Ves a la missió anterior';
    prevBtn.disabled = state.currentScenarioIndex === 0;
    prevBtn.addEventListener('click', goToPrevLevel);
    sublevelContainer.appendChild(prevBtn);

    activePhase.scenarioIds.forEach((scId) => {
      const scIndex = state.scenarios.findIndex((s) => s.id === scId);
      if (scIndex === -1) return;
      const sc = state.scenarios[scIndex];
      const isCompleted = state.completedIds.has(sc.id);
      const isActive = state.currentView === 'activity' && state.currentScenarioIndex === scIndex;
      const isUnlocked = isScenarioUnlocked(scIndex);

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `sublevel-chip ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${!isUnlocked ? 'locked' : ''}`;
      chip.innerHTML = `
        <span>${!isUnlocked ? '🔒 ' : ''}${sc.shortTitle}</span>
        ${isCompleted ? '<span class="chip-check">✓</span>' : ''}
      `;
      chip.title = !isUnlocked
        ? `🔒 Missió bloquejada! Supera la missió anterior per desbloquejar aquesta.`
        : sc.title;

      chip.addEventListener('click', () => {
        if (!isUnlocked) {
          showLockedToast(`🔒 Missió bloquejada! Has de completar la missió anterior abans de començar ${sc.shortTitle}.`);
          return;
        }
        selectScenario(scIndex);
      });
      sublevelContainer.appendChild(chip);
    });

    // Botó Següent (bloquejat si el nivell actual no s'ha completat)
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'sublevel-chip stepper-chip';
    const currentSc = getCurrentScenario();
    const isCurrentCompleted = currentSc ? (state.completedIds.has(currentSc.id) || state.isTeacherMode || currentSc.unlockedByDefault || currentSc.type === 'guided_example') : false;
    
    if (!isCurrentCompleted) {
      nextBtn.classList.add('locked');
      nextBtn.disabled = true;
      nextBtn.innerHTML = '🔒 Següent';
      nextBtn.title = '🔒 Resol i comprova el repte actual per desbloquejar la següent missió';
    } else {
      nextBtn.innerHTML = 'Següent ▶';
      nextBtn.title = 'Ves a la missió següent';
      nextBtn.addEventListener('click', goToNextLevel);
    }
    sublevelContainer.appendChild(nextBtn);
  } else if (activePhase.id === 'home') {
    // Dreceres des de la pàgina d'inici
    sublevelContainer.innerHTML = `
      <button type="button" class="sublevel-chip ${state.homeTutLesson === 'orthogonal' ? 'active' : ''}" onclick="switchHomeTutorialLesson('orthogonal')">1. Propagació Foc</button>
      <button type="button" class="sublevel-chip ${state.homeTutLesson === 'thinking' ? 'active' : ''}" onclick="switchHomeTutorialLesson('thinking')">2. Pintar per Pensar</button>
      <button type="button" class="sublevel-chip ${state.homeTutLesson === 'solving' ? 'active' : ''}" onclick="switchHomeTutorialLesson('solving')">3. Resoldre & Simular</button>
      <button type="button" class="sublevel-chip" style="color:#00e5ff; border-color:#00e5ff;" onclick="selectScenario(0)">🚀 Començar Missió 1.1</button>
    `;
  } else if (activePhase.id === 'theory') {
    sublevelContainer.innerHTML = `
      <span style="font-size:0.8rem; color:#94a3b8; margin-right:0.5rem;">📖 Consulta de regles i conceptes algorísmics</span>
      <button type="button" class="sublevel-chip" style="color:#00e5ff; border-color:#00e5ff;" onclick="selectScenario(state.currentScenarioIndex || 0)">🚀 Tornar a la Missió</button>
    `;
  }

  // Actualitza el comptador global amb el total real d'escenaris (12)
  const completedEl = document.getElementById('completedCount');
  if (completedEl) {
    completedEl.textContent = `${state.completedIds.size} / ${state.scenarios.length}`;
  }
}

/**
 * Navegació Ràpida entre Nivells (Anterior / Següent)
 */
function goToPrevLevel() {
  if (state.currentScenarioIndex > 0) {
    selectScenario(state.currentScenarioIndex - 1);
  } else {
    switchView('home');
  }
}

function goToNextLevel() {
  const currentSc = getCurrentScenario();
  if (currentSc && !state.completedIds.has(currentSc.id) && !state.isTeacherMode && !currentSc.unlockedByDefault && currentSc.type !== 'guided_example') {
    showLockedToast("⚠️ Has de resoldre i validar aquest repte abans d'avançar al següent nivell!");
    return;
  }
  if (currentSc && (currentSc.unlockedByDefault || currentSc.type === 'guided_example')) {
    markCompleted(currentSc.id);
  }
  if (state.currentScenarioIndex < state.scenarios.length - 1) {
    selectScenario(state.currentScenarioIndex + 1);
  } else {
    openDiplomaModal();
  }
}

/**
 * Selecció i Càrrega d'un Escenari
 */
function selectScenario(index) {
  stopAutoPlay();
  const targetIndex = Math.max(0, Math.min(index, state.scenarios.length - 1));

  if (!isScenarioUnlocked(targetIndex)) {
    const scTarget = state.scenarios[targetIndex];
    showLockedToast(`🔒 Missió bloquejada! Has de completar les missions anteriors abans d'accedir a ${scTarget ? scTarget.shortTitle : 'aquest nivell'}.`);
    return;
  }

  state.currentView = 'activity';
  state.inTheoryView = false;
  state.currentScenarioIndex = targetIndex;
  state.activeSlot = 0;
  state.currentHour = 0;
  state.drawingFeedback = null;
  state.currentBrush = null;

  const sc = getCurrentScenario();

  // Sincronitza la fase activa amb l'escenari seleccionat
  for (const ph of PHASES) {
    if (ph.scenarioIds && ph.scenarioIds.includes(sc.id)) {
      state.activePhaseId = ph.id;
      break;
    }
  }

  if (sc.unlockedByDefault || sc.type === 'guided_example') {
    state.viewMode = 'sim';
    state.completedIds.add(sc.id);
  } else {
    state.viewMode = 'scratch';
  }

  updateViewVisibility();
  buildTimeline();
  renderTabs();
  renderScenarioHeader();
  renderScratchpadBar();
  renderGrid();
  renderTimelineControls();
  renderExercisePanel();
  checkAndRenderComponentTutorial(sc);
}

/**
 * Gestió del Modal Briefing Interactiu del Nou Component
 * (S'obre abans de fer l'exercici quan s'introdueix un nou concepte)
 */
function openComponentTutorialModal(sc) {
  const tut = COMPONENT_TUTORIALS[sc.id];
  if (!tut) return;

  const modal = document.getElementById('componentTutorialModal');
  if (!modal) return;

  const badgeEl = document.getElementById('compTutBadge');
  const titleEl = document.getElementById('compTutTitle');
  const textEl = document.getElementById('compTutText');
  if (badgeEl) badgeEl.textContent = `✨ ${tut.badge}`;
  if (titleEl) titleEl.textContent = tut.title;
  if (textEl) textEl.innerHTML = tut.text;

  state.compTutHour = 0;
  renderComponentDemoGrid(tut, 0);

  if (typeof modal.showModal === 'function') {
    modal.showModal();
  } else {
    modal.setAttribute('open', '');
  }
}

function checkAndRenderComponentTutorial(sc) {
  const openBtn = document.getElementById('openComponentTutorialBtn');
  const tut = COMPONENT_TUTORIALS[sc.id];

  if (!tut) {
    if (openBtn) openBtn.hidden = true;
    return;
  }

  if (openBtn) {
    openBtn.hidden = false;
    openBtn.textContent = `🎓 Tutorial: ${tut.badge}`;
  }

  // Mostra el briefing tàctic automàticament la 1a vegada que s'entra a la missió si no està superada
  if (!state.seenTutorials) state.seenTutorials = new Set();
  if (!state.seenTutorials.has(sc.id) && !state.completedIds.has(sc.id)) {
    state.seenTutorials.add(sc.id);
    openComponentTutorialModal(sc);
  }
}

/**
 * Generador de Graelles Inicials per a Demostracions i Tutorials
 */
function buildTutorialInitialGrid(tut) {
  const rows = tut.rows || 5;
  const cols = tut.cols || 5;
  const grid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      type: CELL.TREE,
      baseType: CELL.TREE,
      coord: `F${r + 1}C${c + 1}`,
      isNew: false
    }))
  );

  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);

  if (tut.type === 'orthogonal') {
    grid[midR][midC].type = CELL.FIRE;
    grid[midR][midC].baseType = CELL.FIRE;
  } else if (tut.type === 'collision') {
    grid[midR][1].type = CELL.FIRE;
    grid[midR][1].baseType = CELL.FIRE;
    grid[midR][cols - 2].type = CELL.FIRE;
    grid[midR][cols - 2].baseType = CELL.FIRE;
  } else if (tut.type === 'water') {
    grid[midR][1].type = CELL.FIRE;
    grid[midR][1].baseType = CELL.FIRE;
    grid[midR][3].type = CELL.WATER_ORIGIN;
    grid[midR][3].baseType = CELL.WATER_ORIGIN;
  } else if (tut.type === 'houses') {
    grid[midR][1].type = CELL.FIRE;
    grid[midR][1].baseType = CELL.FIRE;
    grid[midR][cols - 2].type = CELL.HOUSE;
    grid[midR][cols - 2].baseType = CELL.HOUSE;
  } else if (tut.type === 'wind') {
    grid[midR][1].type = CELL.FIRE;
    grid[midR][1].baseType = CELL.FIRE;
  } else if (tut.type === 'vegetation') {
    grid[1][0].type = CELL.FIRE;
    grid[1][0].baseType = CELL.FIRE;
    grid[midR][0].type = CELL.FIRE;
    grid[midR][0].baseType = CELL.FIRE;
    grid[3][0].type = CELL.FIRE;
    grid[3][0].baseType = CELL.FIRE;
    for (let c = 1; c < cols; c++) {
      grid[1][c].type = CELL.DENSE_TREE;
      grid[1][c].baseType = CELL.DENSE_TREE;
      grid[midR][c].type = CELL.RIVER;
      grid[midR][c].baseType = CELL.RIVER;
      grid[3][c].type = CELL.DRY_BUSH;
      grid[3][c].baseType = CELL.DRY_BUSH;
    }
  } else if (tut.type === 'axe') {
    grid[midR][1].type = CELL.FIRE;
    grid[midR][1].baseType = CELL.FIRE;
    grid[midR][2].type = CELL.FIREBREAK;
    grid[midR][2].baseType = CELL.FIREBREAK;
  }

  return grid;
}

function getSimulatedTutorialGrid(initialGrid, hour, wind = 'none') {
  let g = cloneNormalizedGrid(initialGrid);
  for (let h = 0; h < hour; h++) {
    g = stepSimulation(g, wind);
  }
  return g;
}

function renderComponentDemoGrid(tut, hour) {
  const container = document.getElementById('compTutGrid');
  if (!container) return;

  const rows = tut.rows || 5;
  const cols = tut.cols || 5;

  container.style.gridTemplateColumns = `repeat(${cols}, 32px)`;
  container.innerHTML = '';

  const initGrid = buildTutorialInitialGrid(tut);
  const currentGrid = getSimulatedTutorialGrid(initGrid, hour, tut.wind || 'none');

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellDiv = document.createElement('div');
      cellDiv.className = 'comp-tut-cell';
      const cell = currentGrid[r][c];
      cellDiv.innerHTML = getCellSvg(cell.type, cell.isNew);
      container.appendChild(cellDiv);
    }
  }

  const stepBtn = document.getElementById('compTutStepBtn');
  if (stepBtn) {
    const maxH = tut.maxHours || (tut.type === 'houses' ? 4 : 3);
    if (hour >= maxH) {
      stepBtn.textContent = '🔄 Reiniciar Demostració';
    } else {
      stepBtn.textContent = `▶ Simular Hora +${hour + 1}`;
    }
  }
}

/**
 * PÀGINA INICIAL: Inicialització i Lliçons del Mini-Tutorial Interactiu
 */
function initHomeTutorial() {
  const container = document.getElementById('homeTutGrid');
  if (!container) return;

  renderHomeTutorialGrid(state.homeTutLesson, state.homeTutHour);

  document.querySelectorAll('.tut-lesson-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lesson === state.homeTutLesson);
  });
}

function switchHomeTutorialLesson(lessonKey) {
  state.homeTutLesson = lessonKey;
  state.homeTutHour = 0;

  document.querySelectorAll('.tut-lesson-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lesson === lessonKey);
  });

  const titleEl = document.getElementById('tutLessonTitle');
  const descEl = document.getElementById('tutLessonDesc');
  const tipEl = document.getElementById('homeTutTipNote');
  const feedbackBox = document.getElementById('homeTutFeedbackBox');
  if (feedbackBox) feedbackBox.hidden = true;

  const ctrlOrthogonal = document.getElementById('tutControlsOrthogonal');
  const ctrlThinking = document.getElementById('tutControlsThinking');
  const ctrlSolving = document.getElementById('tutControlsSolving');

  if (ctrlOrthogonal) ctrlOrthogonal.hidden = (lessonKey !== 'orthogonal');
  if (ctrlThinking) ctrlThinking.hidden = (lessonKey !== 'thinking');
  if (ctrlSolving) ctrlSolving.hidden = (lessonKey !== 'solving');

  if (lessonKey === 'orthogonal') {
    titleEl.textContent = '1. Propagació del Foc: La Regla Ortogonal (+)';
    descEl.innerHTML = `
      <p>El foc s'expandeix cada hora a les <strong>4 caselles veïnes ortogonals</strong>: Nord (↑), Sud (↓), Est (→) i Oest (←).</p>
      <div class="tut-alert">
        <strong>⚠️ REGLA D'OR:</strong> El foc <strong>MAI</strong> s'estén en diagonal! A l'hora 1 forma una <em>creu</em> (+) de 4 nous arbres cremats, i a l'hora 2 forma un <em>rombe</em> (distància de Manhattan en 2D).
      </div>
    `;
    tipEl.textContent = '💡 Fes clic a «Avançar +1 Hora» per veure com el foc s\'expandeix en 2D pas a pas!';
  } else if (lessonKey === 'thinking') {
    titleEl.textContent = '2. L\'Eina de Dibuix: Metodologia «Pintar per Pensar»';
    descEl.innerHTML = `
      <p>Abans de simular, has de fer servir el teu raonament: <strong>pinta la teva predicció</strong> sobre el mapa com a hipòtesi de treball!</p>
      <div class="tut-alert">
        <strong>🖌️ ENTRENAMENT INTERACTIU:</strong> Fes clic sobre els arbres veïns del foc central per <strong>pintar quins 4 arbres cremaran a l'Hora 1</strong>. Quan els tinguis marcats, prem <em>«🔍 Comprovar el meu dibuix»</em>!
      </div>
    `;
    tipEl.textContent = '💡 Fes clic a les caselles per pintar-les o desmarcar-les. Només les que toquen el foc directament!';
  } else if (lessonKey === 'solving') {
    titleEl.textContent = '3. Dinàmica del Joc: Resoldre el Repte i Desbloquejar';
    descEl.innerHTML = `
      <p>Tots els escenaris de Pyros segueixen el mateix mètode d'aprenentatge actiu:</p>
      <div class="tut-alert">
        <p><strong>1. Borradors de Prova:</strong> Usa les pestanyes <em>📝 Prova 1, 2, 3</em> per pintar les flames hora a hora.</p>
        <p><strong>2. Taula de Predicció:</strong> Omple el recompte d'arbres cremats i la pregunta de reflexió.</p>
        <p><strong>3. Desbloqueig:</strong> En validar correctament, <strong>es desbloqueja el simulador</strong> per comprovar l'animació i avances a la missió següent!</p>
      </div>
    `;
    tipEl.textContent = '💡 Prem «▶ Simular Desbloqueig» per veure com s\'activa el simulador quan encertes el repte!';
  }

  const stepBadge = document.getElementById('homeTutStepBadge');
  if (stepBadge) stepBadge.innerHTML = `Hora: <strong>${state.homeTutHour}h</strong>`;

  renderHomeTutorialGrid(lessonKey, state.homeTutHour);
  renderTabs();
}

function checkHomeTutorialDrawing() {
  const feedbackBox = document.getElementById('homeTutFeedbackBox');
  if (!feedbackBox) return;
  feedbackBox.hidden = false;

  const drawing = state.homeTutDrawing || new Set();
  const diagonalKeys = ['1,1', '1,3', '3,1', '3,3'];

  // 1. Ha pintat diagonals?
  const hasDiagonals = diagonalKeys.some((k) => drawing.has(k));
  if (hasDiagonals) {
    feedbackBox.className = 'home-tut-feedback-box warning';
    feedbackBox.innerHTML = `⚠️ <strong>Has marcat caselles en diagonal!</strong> Recorda la regla fonamental: el foc <strong>MAI s'estén en diagonal</strong>, només a les 4 caselles veïnes ortogonals (↑, ↓, ←, →). Treu les flames de les cantonades en diagonal.`;
    playAudioFeedback('error');
    return;
  }

  // 2. Ha pintat caselles massa allunyades (> 1 pas de Manhattan del centre 2,2)?
  let hasFar = false;
  drawing.forEach((k) => {
    const [r, c] = k.split(',').map(Number);
    const dist = Math.abs(r - 2) + Math.abs(c - 2);
    if (dist > 1) hasFar = true;
  });

  if (hasFar) {
    feedbackBox.className = 'home-tut-feedback-box warning';
    feedbackBox.innerHTML = `⚠️ <strong>Has marcat arbres massa allunyats!</strong> A l'Hora 1 el foc només avança exactament <strong>1 casella</strong> de distància ortogonal.`;
    playAudioFeedback('error');
    return;
  }

  // 3. N'ha pintat menys de 4?
  if (drawing.size < 4) {
    feedbackBox.className = 'home-tut-feedback-box info';
    feedbackBox.innerHTML = `💡 <strong>Et falten arbres per marcar:</strong> N'has pintat ${drawing.size} de 4. A l'Hora 1 el foc s'expandeix simultàniament a les 4 direccions (dalt, baix, esquerra i dreta).`;
    playAudioFeedback('paint');
    return;
  }

  // 4. Exactament els 4 correctes!
  feedbackBox.className = 'home-tut-feedback-box success';
  feedbackBox.innerHTML = `🎉 <strong>Molt bé! Has predit exactament la Creu Ortogonal (+) de l'Hora 1!</strong><br>Així és com utilitzaràs els pinzells als exercicis: primer penses i pintes, i després resols la taula!`;
  playAudioFeedback('success');

  const toL3Btn = document.getElementById('toLesson3Btn');
  if (toL3Btn) {
    toL3Btn.classList.add('pulse-highlight');
  }
}

function clearHomeTutorialDrawing() {
  if (state.homeTutDrawing) {
    state.homeTutDrawing.clear();
  }
  const feedbackBox = document.getElementById('homeTutFeedbackBox');
  if (feedbackBox) feedbackBox.hidden = true;
  renderHomeTutorialGrid('thinking', 0);
  playAudioFeedback('paint');
}

function renderHomeTutorialGrid(lesson, hour) {
  const container = document.getElementById('homeTutGrid');
  if (!container) return;

  const size = 5;
  container.style.gridTemplateColumns = `repeat(${size}, 36px)`;
  container.innerHTML = '';

  if (lesson === 'thinking') {
    const mid = 2;
    state.homeTutDrawing = state.homeTutDrawing || new Set();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cellDiv = document.createElement('div');
        cellDiv.className = 'tut-cell';
        const key = `${r},${c}`;

        if (r === mid && c === mid) {
          cellDiv.innerHTML = getCellSvg(CELL.FIRE, false);
          cellDiv.title = 'Focus de foc inicial (Hora 0)';
        } else {
          const isMarked = state.homeTutDrawing.has(key);
          cellDiv.style.cursor = 'pointer';
          cellDiv.title = 'Fes clic per pintar/esborrar la predicció';

          if (isMarked) {
            cellDiv.classList.add('cell-pred-fire');
            cellDiv.innerHTML = getCellSvg(CELL.FIRE, true);
          } else {
            cellDiv.innerHTML = getCellSvg(CELL.TREE);
          }

          cellDiv.addEventListener('click', () => {
            if (state.homeTutDrawing.has(key)) {
              state.homeTutDrawing.delete(key);
              playAudioFeedback('click');
            } else {
              state.homeTutDrawing.add(key);
              playAudioFeedback('paint');
            }
            renderHomeTutorialGrid('thinking', 0);
          });
        }
        container.appendChild(cellDiv);
      }
    }
  } else if (lesson === 'solving') {
    const tutMock = {
      type: 'orthogonal',
      rows: 5,
      cols: 5,
      wind: 'none'
    };
    const initGrid = buildTutorialInitialGrid(tutMock);
    const simGrid = getSimulatedTutorialGrid(initGrid, hour, 'none');

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cellDiv = document.createElement('div');
        cellDiv.className = 'tut-cell';
        const cell = simGrid[r][c];
        cellDiv.innerHTML = getCellSvg(cell.type, cell.isNew);
        container.appendChild(cellDiv);
      }
    }
  } else {
    // Orthogonal simulation
    const tutMock = {
      type: 'orthogonal',
      rows: 5,
      cols: 5,
      wind: 'none'
    };
    const initGrid = buildTutorialInitialGrid(tutMock);
    const simGrid = getSimulatedTutorialGrid(initGrid, hour, 'none');

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cellDiv = document.createElement('div');
        cellDiv.className = 'tut-cell';
        const cell = simGrid[r][c];
        cellDiv.innerHTML = getCellSvg(cell.type, cell.isNew);
        container.appendChild(cellDiv);
      }
    }
  }

  const badgeEl = document.getElementById('homeTutStepBadge');
  if (badgeEl) {
    badgeEl.innerHTML = `Hora: <strong>${hour}h</strong>`;
  }

  const nextBtn = document.getElementById('homeTutNextStepBtn');
  if (nextBtn) {
    if (hour >= 3) {
      nextBtn.textContent = '🔄 Reiniciar Demostració';
    } else {
      nextBtn.textContent = `Avançar +1 Hora (h=${hour + 1})`;
    }
  }
}

function setActiveBrush(brushCode) {
  state.currentBrush = brushCode;
  document.querySelectorAll('.brush-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.brush === brushCode);
  });
}

/**
 * Configura les eines de dibuix disponibles estrictament per a l'escenari actual.
 * Evita la duplicació d'eines i oculta les que no s'utilitzen encara.
 */
function configureBrushesForScenario(sc) {
  const instructionEl = document.getElementById('brushInstructionText');
  const btnFire = document.querySelector('.brush-btn[data-brush="pred_fire"]');
  const btnH1 = document.querySelector('.brush-btn[data-brush="h1"]');
  const btnH2 = document.querySelector('.brush-btn[data-brush="h2"]');
  const btnH3 = document.querySelector('.brush-btn[data-brush="h3"]');
  const btnH4 = document.querySelector('.brush-btn[data-brush="h4"]');
  const btnH5 = document.querySelector('.brush-btn[data-brush="h5"]');
  const btnWaterSaved = document.querySelector('.brush-btn[data-brush="pred_water"]');
  const btnWaterLate = document.querySelector('.brush-btn[data-brush="pred_late"]');
  const btnPlaceWater = document.getElementById('brushPlaceWaterBtn');
  const btnPlaceAxe = document.getElementById('brushPlaceAxeBtn');

  // Per defecte, amaguem tots els pinzells específics per no duplicar eines
  const allSpecificButtons = [
    btnFire, btnH1, btnH2, btnH3, btnH4, btnH5,
    btnWaterSaved, btnWaterLate, btnPlaceWater, btnPlaceAxe
  ];
  allSpecificButtons.forEach((b) => {
    if (b) b.hidden = true;
  });

  let defaultBrush = 'pred_fire';

  if (sc.type === 'table_prediction') {
    // Activitat 1 (1.1, 1.2, 1.3, 1.4): Només pintar per hores (1h..5h).
    // S'elimina el pinzell genèric de Foc per evitar duplicació, ja que l'exercici requereix comptar per hores!
    if (instructionEl) {
      instructionEl.innerHTML = '🖌️ <strong>Pinta per hores (1️⃣..5️⃣) per comptar el foc:</strong>';
    }
    [btnH1, btnH2, btnH3, btnH4, btnH5].forEach((b) => {
      if (b) b.hidden = false;
    });
    defaultBrush = 'h1';
  } else if (sc.id === 'act2') {
    // Activitat 2: S'introdueix l'aigua! (A4 vs B5/C5)
    if (instructionEl) {
      instructionEl.innerHTML = '🖌️ <strong>Ubica la gota d’aigua (A4, B5 o C5) i pinta per pensar:</strong>';
    }
    if (btnPlaceWater) btnPlaceWater.hidden = false;
    if (btnFire) btnFire.hidden = false;
    if (btnWaterSaved) btnWaterSaved.hidden = false;
    defaultBrush = 'place_water';
  } else if (sc.id === 'act3') {
    // Activitat 3: Aigua VS Foc (l'aigua ja ve donada a la graella)
    if (instructionEl) {
      instructionEl.innerHTML = '🖌️ <strong>Pinta la propagació del foc (🔥) i de l’aigua (🟢):</strong>';
    }
    if (btnFire) btnFire.hidden = false;
    if (btnWaterSaved) btnWaterSaved.hidden = false;
    defaultBrush = 'pred_fire';
  } else if (sc.type === 'protect_houses' || sc.type === 'wind_challenge' || sc.type === 'veg_challenge') {
    // Activitats 4, 5, 6, 7: Ubicar aigua per protegir les cases
    if (instructionEl) {
      instructionEl.innerHTML = '🖌️ <strong>Col·loca la gota d’aigua per salvar les cases:</strong>';
    }
    if (btnPlaceWater) btnPlaceWater.hidden = false;
    if (btnFire) btnFire.hidden = false;
    defaultBrush = 'place_water';
  } else if (sc.type === 'axe_challenge') {
    // Activitat 8: Tallafocs (talar arbres)
    if (instructionEl) {
      instructionEl.innerHTML = '🖌️ <strong>Tala 2 arbres per crear tallafocs i aïllar el foc:</strong>';
    }
    if (btnPlaceAxe) btnPlaceAxe.hidden = false;
    if (btnFire) btnFire.hidden = false;
    defaultBrush = 'place_axe';
  } else {
    if (btnFire) btnFire.hidden = false;
    defaultBrush = 'pred_fire';
  }

  // Si el pinzell actiu no és visible en aquest nivell, activem el pinzell per defecte
  const currentBtn = document.querySelector(`.brush-btn[data-brush="${state.currentBrush}"]`);
  if (!currentBtn || currentBtn.hidden) {
    setActiveBrush(defaultBrush);
  } else {
    setActiveBrush(state.currentBrush);
  }
}

function renderScenarioHeader() {
  const sc = getCurrentScenario();
  document.getElementById('scenarioTag').textContent = sc.tag;
  document.getElementById('scenarioTitle').textContent = sc.title;
  document.getElementById('scenarioDescription').textContent = sc.description;

  const quickPrevBtn = document.getElementById('quickPrevLevelBtn');
  if (quickPrevBtn) {
    quickPrevBtn.disabled = state.currentScenarioIndex === 0;
  }
  const quickNextBtn = document.getElementById('quickNextLevelBtn');
  if (quickNextBtn) {
    const isCompleted = state.completedIds.has(sc.id) || state.isTeacherMode || sc.unlockedByDefault || sc.type === 'guided_example';
    const isLast = state.currentScenarioIndex === state.scenarios.length - 1;
    quickNextBtn.disabled = !isCompleted && !isLast;
    quickNextBtn.innerHTML = !isCompleted && !isLast ? '🔒' : (isLast ? '🎓' : '▶');
    quickNextBtn.title = !isCompleted && !isLast
      ? '🔒 Completa aquest repte per desbloquejar el següent'
      : (isLast ? 'Veure diploma oficial' : 'Següent missió');
  }

  const windBadge = document.getElementById('windBadge');
  if (sc.wind && sc.wind !== 'none') {
    windBadge.hidden = false;
    document.getElementById('windDirectionText').textContent = WIND_LABELS[sc.wind] || sc.wind;
  } else {
    windBadge.hidden = true;
  }

  const toolbar = document.getElementById('boardToolbar');
  const drawBanner = document.getElementById('drawingPredictionBanner');
  const scratchpadBar = document.getElementById('scratchpadBar');

  if (sc.type === 'guided_example') {
    scratchpadBar.style.display = 'none';
    toolbar.hidden = true;
  } else {
    scratchpadBar.style.display = 'flex';
    toolbar.hidden = false;
    drawBanner.style.display = state.viewMode === 'scratch' ? 'flex' : 'none';
    configureBrushesForScenario(sc);
  }

  updatePaintedCountBadge();
}

function renderScratchpadBar() {
  const sc = getCurrentScenario();
  const unlocked = isSimUnlocked(sc);

  document.querySelectorAll('.scratch-tab[data-slot]').forEach((btn) => {
    const slotIdx = Number(btn.dataset.slot);
    btn.classList.toggle('active', state.viewMode === 'scratch' && state.activeSlot === slotIdx);
  });

  const simTabBtn = document.getElementById('switchToSimViewBtn');
  simTabBtn.disabled = !unlocked;
  simTabBtn.classList.toggle('active', state.viewMode === 'sim');
  simTabBtn.innerHTML = unlocked ? '▶ Vista Simulació' : '🔒 Vista Simulació';

  const lockOverlay = document.getElementById('simLockOverlay');
  lockOverlay.hidden = unlocked;
}

function updatePaintedCountBadge() {
  const sc = getCurrentScenario();
  const slotObj = getSlotState(sc.id, state.activeSlot);
  const drawings = slotObj.drawings || {};

  // Comptem els focs inicials + els pintats per l'alumne com a cremats (pred_fire, pred_late, h1..h5)
  let initialFires = 0;
  for (const row of sc.initialGrid) {
    for (const c of row) {
      const t = typeof c === 'string' ? c : c.type;
      if (t === CELL.FIRE) initialFires++;
    }
  }

  let paintedBurned = 0;
  let paintedSaved = slotObj.waters.length;
  for (const [rc, val] of Object.entries(drawings)) {
    const [r, c] = rc.split('_').map(Number);
    const baseCell = sc.initialGrid[r][c];
    const baseType = typeof baseCell === 'string' ? baseCell : baseCell.type;
    if (baseType === CELL.FIRE) continue;
    if (val === 'pred_fire' || val === 'pred_late' || /^h[1-5]$/.test(val)) {
      paintedBurned++;
    } else if (val === 'pred_water') {
      paintedSaved++;
    }
  }

  const badge = document.getElementById('paintedCountBadge');
  if (!badge) return;

  if (sc.type === 'table_prediction') {
    badge.innerHTML = `Total arbres cremats: <strong>${initialFires + paintedBurned}</strong>`;
  } else if (sc.id === 'act2' || sc.id === 'act3') {
    badge.innerHTML = `Cremats: <strong>${initialFires + paintedBurned}</strong> · Salvats: <strong>${paintedSaved}</strong>`;
  } else if (sc.allowAxePlacement) {
    badge.innerHTML = `Tallafocs: <strong>${slotObj.axes.length} / ${sc.maxAxes || 2}</strong>`;
  } else if (sc.allowWaterPlacement) {
    badge.innerHTML = `Aigua: <strong>${slotObj.waters.length} / ${sc.maxWaterDrops || 1}</strong>`;
  } else {
    badge.innerHTML = `Marcats: <strong>${paintedBurned}</strong>`;
  }
}

function formatHourLabel(hour, sc) {
  if (state.viewMode === 'scratch' && !sc.unlockedByDefault) {
    return `📝 Prova ${state.activeSlot + 1} (Dibuix)`;
  }
  if (sc.id === 'ex_water') {
    return `${hour + 1}a Hora`;
  }
  return hour === 0 ? 'Inici (Hora 0)' : `Hora ${hour}`;
}

/**
 * Renderitzat del Mapa 2D
 * - En mode 'scratch': mostra el mapa inicial (Hora 0) + les gotes/tallafocs/pintures de la Prova actual!
 * - En mode 'sim': mostra l'estat simulat a state.currentHour!
 */
function renderGrid() {
  const sc = getCurrentScenario();
  const container = document.getElementById('gridContainer');

  let displayGrid;
  if (state.viewMode === 'scratch' && !sc.unlockedByDefault) {
    displayGrid = state.timelineGrids[0];
  } else {
    displayGrid = state.timelineGrids[state.currentHour];
  }

  const rows = displayGrid.length;
  const cols = displayGrid[0].length;
  const slotObj = getSlotState(sc.id, state.activeSlot);

  container.style.gridTemplateColumns = `repeat(${cols}, 36px)`;
  container.innerHTML = '';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = displayGrid[r][c];
      const div = document.createElement('div');
      div.className = 'grid-cell';
      div.setAttribute('role', 'gridcell');

      const isEditableCell = !isBarrier(cell.type) || cell.type === CELL.FIREBREAK;
      if (state.viewMode === 'scratch' && isEditableCell) {
        div.classList.add('interactive');
        div.addEventListener('click', () => handleCellClick(r, c));
      }

      switch (cell.type) {
        case CELL.ROAD:
          div.classList.add('cell-road');
          div.title = 'Carretera (Barrera Infranquejable)';
          div.innerHTML = getCellSvg(CELL.ROAD);
          break;
        case CELL.FIREBREAK:
          div.classList.add('cell-firebreak');
          div.title = `Tallafoc talat (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.FIREBREAK);
          break;
        case CELL.COORD:
          div.classList.add('cell-coord');
          div.textContent = cell.label || '';
          break;
        case CELL.ELLIPSIS:
          div.classList.add('cell-ellipsis');
          div.textContent = '...';
          div.title = 'El bosc continua...';
          break;
        case CELL.TREE:
          div.classList.add('cell-tree');
          div.title = `Bosc (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.TREE);
          break;
        case CELL.DENSE_TREE:
          div.classList.add('cell-dense-tree');
          div.title = `Alzinar dens: resisteix 2 hores (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.DENSE_TREE);
          break;
        case CELL.HEATED_TREE:
          div.classList.add('cell-heated-tree');
          div.title = `Alzinar escalfat: cremarà a l'hora següent (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.HEATED_TREE);
          break;
        case CELL.DRY_BUSH:
          div.classList.add('cell-dry-bush');
          div.title = `Matollar sec: crema en 1 hora (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.DRY_BUSH);
          break;
        case CELL.RIVER:
          div.classList.add('cell-river');
          div.title = `Canal: l'aigua hi viatja a 2 caselles/hora (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.RIVER);
          break;
        case CELL.WHITE_TREE:
          div.classList.add('cell-white-corridor');
          div.title = `Passadís de bosc (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.TREE);
          break;
        case CELL.FIRE:
          div.classList.add('cell-fire');
          if (cell.isNew) div.classList.add('cell-fire-new');
          div.title = `Foc actiu (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.FIRE, cell.isNew);
          break;
        case CELL.WATER_ORIGIN:
          div.classList.add('cell-water-origin');
          div.title = `Origen de l’aigua (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.WATER_ORIGIN);
          break;
        case CELL.WATER_SAVED:
          div.classList.add('cell-water-saved');
          div.title = `Arbre salvat per l’escut d’aigua (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.WATER_SAVED);
          break;
        case CELL.WATER_LATE:
          div.classList.add('cell-water-late');
          div.title = `Foc apagat tard, arbre ja cremat (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.WATER_LATE);
          break;
        case CELL.HOUSE:
          div.classList.add('cell-house');
          div.title = `Casa a protegir (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.HOUSE);
          break;
        case CELL.HOUSE_SAVED:
          div.classList.add('cell-house-saved');
          div.title = `Casa protegida per l’aigua (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.HOUSE_SAVED);
          break;
        case CELL.HOUSE_BURNED:
          div.classList.add('cell-house-burned');
          div.title = `Casa cremada pel foc! (${cell.coord})`;
          div.innerHTML = getCellSvg(CELL.HOUSE_BURNED);
          break;
      }

      // En mode 'scratch', superposem el que l'alumne ha pintat a la Prova actual
      if (state.viewMode === 'scratch' && !sc.unlockedByDefault) {
        const rc = `${r}_${c}`;
        const mark = slotObj.drawings[rc];
        if (mark && cell.type !== CELL.WATER_ORIGIN && cell.type !== CELL.FIREBREAK) {
          if (mark === 'pred_fire') {
            div.classList.add('cell-pred-fire');
            div.insertAdjacentHTML('beforeend', '<span class="cell-tactical-badge"><span class="badge-stamp-fire">🔥</span></span>');
          } else if (mark === 'pred_water') {
            div.classList.add('cell-pred-water');
            div.insertAdjacentHTML('beforeend', '<span class="cell-tactical-badge"><span class="badge-stamp-water">💧</span></span>');
          } else if (mark === 'pred_late') {
            div.classList.add('cell-pred-late');
            div.insertAdjacentHTML('beforeend', '<span class="cell-tactical-badge"><span class="badge-stamp-water" style="filter: drop-shadow(0 0 6px #ef4444);">💧</span></span>');
          } else if (/^h[1-5]$/.test(mark)) {
            div.classList.add('cell-pred-hour');
            div.insertAdjacentHTML('beforeend', `<span class="hour-badge-chip hour-${mark}">${mark.slice(1)}h</span>`);
          }
        }

        if (state.drawingFeedback) {
          if (state.drawingFeedback.correct.includes(rc)) {
            div.classList.add('cell-pred-correct');
          } else if (state.drawingFeedback.missed.includes(rc)) {
            div.classList.add('cell-pred-missed');
          } else if (state.drawingFeedback.wrong.includes(rc)) {
            div.classList.add('cell-pred-wrong');
          }
        }
      }

      container.appendChild(div);
    }
  }

  document.getElementById('boardModeLabel').textContent =
    state.viewMode === 'scratch' && !sc.unlockedByDefault ? 'Mode Pensar i Pintar' : 'Mode Simulació';
  document.getElementById('currentHourDisplay').textContent = formatHourLabel(state.currentHour, sc);

  updateMetricsBar(displayGrid, sc, slotObj);
}

function updateMetricsBar(displayGrid, sc, slotObj) {
  const metrics = computeMetrics(displayGrid);

  if (state.viewMode === 'scratch' && !sc.unlockedByDefault) {
    // En mode Pintar mostrem el recompte del que l'alumne ha pintat!
    let paintedBurned = 0;
    let paintedSaved = 0;
    for (const [rc, val] of Object.entries(slotObj.drawings)) {
      const [r, c] = rc.split('_').map(Number);
      if (displayGrid[r][c].type === CELL.FIRE || displayGrid[r][c].type === CELL.WATER_ORIGIN) continue;
      if (val === 'pred_fire' || val === 'pred_late' || /^h[1-5]$/.test(val)) paintedBurned++;
      else if (val === 'pred_water') paintedSaved++;
    }
    document.getElementById('metricBurnedLabel').textContent = 'Cremats (Inici + Pintats)';
    document.getElementById('metricSavedLabel').textContent = 'Salvats (Aigua + Pintats)';
    document.getElementById('metricBurned').textContent = metrics.burned + paintedBurned;
    document.getElementById('metricSaved').textContent = metrics.saved + paintedSaved;
    document.getElementById('metricIntact').textContent = Math.max(0, metrics.intact - paintedBurned - paintedSaved);
  } else {
    document.getElementById('metricBurnedLabel').textContent = 'Arbres cremats';
    document.getElementById('metricSavedLabel').textContent = 'Arbres salvats';
    document.getElementById('metricBurned').textContent = metrics.burned;
    document.getElementById('metricSaved').textContent = metrics.saved;
    document.getElementById('metricIntact').textContent = metrics.intact;
  }

  const houseBox = document.getElementById('metricHouseBox');
  if (metrics.housesTotal > 0) {
    houseBox.hidden = false;
    document.getElementById('metricHouses').textContent = `${metrics.housesSafe} / ${metrics.housesTotal}`;
  } else {
    houseBox.hidden = true;
  }
}

/**
 * Gestió del clic sobre una cel·la del mapa
 */
function handleCellClick(r, c) {
  const sc = getCurrentScenario();
  stopAutoPlay();

  if (state.viewMode !== 'scratch') return;

  const slotObj = getSlotState(sc.id, state.activeSlot);
  const baseCell = sc.initialGrid[r][c];
  const baseType = typeof baseCell === 'string' ? baseCell : baseCell.type;
  const coord = (typeof baseCell === 'object' && baseCell.coord) || `F${r + 1}C${c + 1}`;
  const rc = `${r}_${c}`;
  state.drawingFeedback = null;

  // 1. Si el pinzell és col·locar Origen d'Aigua
  if (state.currentBrush === 'place_water' && sc.allowWaterPlacement) {
    if (!isFlammableTree(baseType)) return;
    const idx = slotObj.waters.findIndex((p) => p.r === r && p.c === c);
    if (idx >= 0) {
      slotObj.waters.splice(idx, 1);
    } else {
      if (slotObj.waters.length >= (sc.maxWaterDrops || 1)) {
        slotObj.waters.shift();
      }
      slotObj.waters.push({ r, c, coord });
    }
    buildTimeline();
    updatePaintedCountBadge();
    renderGrid();
    updateWaterCoordsStatusInPanel();
    return;
  }

  // 2. Si el pinzell és Talar Tallafoc (Activitat 8)
  if (state.currentBrush === 'place_axe' && sc.allowAxePlacement) {
    if (!isFlammableTree(baseType)) return;
    const idx = slotObj.axes.findIndex((p) => p.r === r && p.c === c);
    if (idx >= 0) {
      slotObj.axes.splice(idx, 1);
    } else {
      if (slotObj.axes.length >= (sc.maxAxes || 2)) {
        slotObj.axes.shift();
      }
      slotObj.axes.push({ r, c, coord });
    }
    buildTimeline();
    updatePaintedCountBadge();
    renderGrid();
    updateWaterCoordsStatusInPanel();
    return;
  }

  // 3. Pinzells de pintura / predicció sobre arbres o cases
  if (isBarrier(baseType)) return;
  if (state.currentBrush === 'eraser') {
    delete slotObj.drawings[rc];
    slotObj.waters = slotObj.waters.filter((p) => !(p.r === r && p.c === c));
    slotObj.axes = slotObj.axes.filter((p) => !(p.r === r && p.c === c));
  } else {
    if (slotObj.drawings[rc] === state.currentBrush) {
      delete slotObj.drawings[rc];
    } else {
      slotObj.drawings[rc] = state.currentBrush;
    }
  }

  buildTimeline();
  updatePaintedCountBadge();
  renderGrid();
  updateWaterCoordsStatusInPanel();
}

/**
 * Verificació pedagògica del dibuix de l'alumne (sense regalar la simulació!)
 */
function verifyStudentDrawing() {
  const sc = getCurrentScenario();
  const slotObj = getSlotState(sc.id, state.activeSlot);
  const drawings = slotObj.drawings || {};

  // Determinem quina hora màxima ha pintat l'alumne (si ha fet servir h1..h5) o verifiquem a l'hora 5 / final
  let targetHour = Math.min(5, sc.maxHours);
  let maxHourBrushUsed = 0;
  for (const val of Object.values(drawings)) {
    if (/^h[1-5]$/.test(val)) {
      maxHourBrushUsed = Math.max(maxHourBrushUsed, Number(val.slice(1)));
    }
  }
  if (maxHourBrushUsed > 0) {
    targetHour = maxHourBrushUsed;
  }

  const targetGrid = state.timelineGrids[targetHour];
  const rows = targetGrid.length;
  const cols = targetGrid[0].length;

  const actualBurned = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const baseT = state.timelineGrids[0][r][c].type;
      if (baseT === CELL.FIRE) continue; // Els focs inicials ja estan marcats de sèrie
      const t = targetGrid[r][c].type;
      if (t === CELL.FIRE || t === CELL.WATER_LATE || t === CELL.HOUSE_BURNED) {
        actualBurned.push(`${r}_${c}`);
      }
    }
  }

  const userBurned = Object.keys(drawings).filter((rc) => {
    const [r, c] = rc.split('_').map(Number);
    if (state.timelineGrids[0][r][c].type === CELL.FIRE) return false;
    const v = drawings[rc];
    if (maxHourBrushUsed > 0 && /^h[1-5]$/.test(v)) {
      return Number(v.slice(1)) <= targetHour;
    }
    return v === 'pred_fire' || v === 'pred_late' || /^h[1-5]$/.test(v);
  });

  const correct = userBurned.filter((k) => actualBurned.includes(k));
  const wrong = userBurned.filter((k) => !actualBurned.includes(k));
  const missed = actualBurned.filter((k) => !userBurned.includes(k));

  state.drawingFeedback = { correct, wrong, missed };
  renderGrid();

  const feedbackBox = document.getElementById('feedbackBox');
  feedbackBox.hidden = false;

  const totalBurnedAtTarget = computeMetrics(targetGrid).burned;

  if (wrong.length === 0 && missed.length === 0) {
    feedbackBox.className = 'feedback-box success';
    feedbackBox.innerHTML = `🎨 <strong>Dibuix correcte fins a l’Hora ${targetHour}!</strong> Has marcat exactament els arbres que s'han encès. Ara compta quants arbres estan cremats en total i escriu la xifra a la taula.`;
  } else {
    deductScore(2, 'drawing_error');
    feedbackBox.className = 'feedback-box error';
    let msg = `🔍 <strong>Revisió del teu dibuix (comparat amb l'Hora ${targetHour}):</strong> `;
    if (wrong.length > 0) {
      msg += `Has pintat <strong>${wrong.length} casella/es</strong> (en vermell) on el foc no arriba en ${targetHour}h (recorda no anar en diagonal!). `;
    }
    if (missed.length > 0) {
      msg += `Et falten <strong>${missed.length} casella/es</strong> per pintar (parpellegen en taronja).`;
    }
    feedbackBox.innerHTML = msg;
  }
}

function clearCurrentDrawing() {
  const sc = getCurrentScenario();
  const slotObj = getSlotState(sc.id, state.activeSlot);
  slotObj.drawings = {};
  slotObj.waters = [];
  slotObj.axes = [];
  state.drawingFeedback = null;
  buildTimeline();
  updatePaintedCountBadge();
  renderGrid();
  updateWaterCoordsStatusInPanel();
}

/**
 * Controls de la Línia de Temps
 */
function renderTimelineControls() {
  const sc = getCurrentScenario();
  const slider = document.getElementById('hourSlider');
  slider.max = String(sc.maxHours);
  slider.value = String(state.currentHour);

  const ticks = document.getElementById('timelineTicks');
  ticks.innerHTML = '';
  for (let h = 0; h <= sc.maxHours; h++) {
    const span = document.createElement('span');
    span.textContent = sc.id === 'ex_water' ? `${h + 1}a h` : h === 0 ? 'Inici' : `${h}h`;
    ticks.appendChild(span);
  }

  const unlocked = isSimUnlocked(sc);
  document.getElementById('prevStepBtn').disabled = !unlocked || state.currentHour <= 0;
  document.getElementById('nextStepBtn').disabled = !unlocked || state.currentHour >= sc.maxHours;
  document.getElementById('resetSimBtn').disabled = !unlocked;
  document.getElementById('playPauseBtn').disabled = !unlocked;
  slider.disabled = !unlocked;
}

function setHour(newHour) {
  const sc = getCurrentScenario();
  if (!isSimUnlocked(sc)) return;
  state.viewMode = 'sim';
  state.currentHour = Math.max(0, Math.min(sc.maxHours, newHour));
  renderScratchpadBar();
  renderScenarioHeader();
  renderGrid();
  renderTimelineControls();
}

function toggleAutoPlay() {
  const sc = getCurrentScenario();
  if (!isSimUnlocked(sc)) return;
  if (state.playInterval) {
    stopAutoPlay();
    return;
  }
  state.viewMode = 'sim';
  if (state.currentHour >= sc.maxHours) {
    state.currentHour = 0;
  }
  renderScratchpadBar();
  renderScenarioHeader();
  renderGrid();
  renderTimelineControls();

  const playBtn = document.getElementById('playPauseBtn');
  playBtn.textContent = '⏸ Pausa';
  state.playInterval = setInterval(() => {
    if (state.currentHour < sc.maxHours) {
      setHour(state.currentHour + 1);
    } else {
      stopAutoPlay();
    }
  }, 600);
}

function stopAutoPlay() {
  if (state.playInterval) {
    clearInterval(state.playInterval);
    state.playInterval = null;
  }
  const playBtn = document.getElementById('playPauseBtn');
  if (playBtn) playBtn.textContent = '▶ Simular evolució';
}

/**
 * Panell dret d'Exercici i Autocorrecció amb Millores Cognitives per Nivell
 */
function renderExercisePanel() {
  const sc = getCurrentScenario();
  const content = document.getElementById('exerciseContent');
  const feedbackBox = document.getElementById('feedbackBox');
  const hintBox = document.getElementById('hintBox');
  const noteBox = document.getElementById('pedagogicalNote');
  const statusBadge = document.getElementById('levelStatusBadge');
  const actionsBar = document.getElementById('assessmentActions');

  feedbackBox.hidden = true;
  hintBox.hidden = true;
  noteBox.innerHTML = sc.pedagogicalNote || '';

  const isCompleted = state.completedIds.has(sc.id);
  statusBadge.textContent = isCompleted ? '✓ Superat' : 'Pendent';
  statusBadge.className = `status-pill ${isCompleted ? 'completed' : ''}`;

  if (sc.type === 'table_prediction') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || {};
    let rowsHtml = '';
    for (let h = 0; h <= 5; h++) {
      const label = h === 0 ? 'Inici' : `Hora ${h}`;
      const isGiven = Object.prototype.hasOwnProperty.call(sc.givenHours, h);
      const val = isGiven ? sc.givenHours[h] : saved[h] !== undefined ? saved[h] : '';
      rowsHtml += `
        <tr>
          <td>
            <span class="table-time-pill ${h === 0 ? 'pill-start' : 'pill-hour'}">
              <span class="pill-icon">${h === 0 ? '⏱️' : '🔥'}</span>
              <span>${label}</span>
            </span>
          </td>
          <td>
            ${
              isGiven
                ? `
                  <div class="given-value-pill">
                    <strong class="given-number">${val}</strong>
                    <span class="given-unit">arbres cremats</span>
                    <span class="given-badge">🔒 Pista</span>
                  </div>
                `
                : `
                  <div class="table-input-wrapper">
                    <input
                      type="number"
                      min="0"
                      max="500"
                      required
                      class="answer-input"
                      id="pred_h_${h}"
                      value="${val}"
                      placeholder="?"
                      aria-label="Arbres cremats a ${label}"
                    >
                    <span class="input-unit-label">arbres cremats</span>
                    <div class="error-msg">Introdueix un enter (≥ 0).</div>
                  </div>
                `
            }
          </td>
        </tr>
      `;
    }

    const bonusHtml = sc.bonusQuestion
      ? `
        <div class="bonus-challenge-box">
          <div class="bonus-challenge-badge">🌟 Pregunta de Raonament Algorísmic</div>
          <h4 class="bonus-question-title">${sc.bonusQuestion.label}</h4>
          <span id="bonusHint_${sc.id}" class="bonus-hint">${sc.bonusQuestion.hint}</span>
          <div class="table-input-wrapper bonus-input-wrap">
            <input
              type="number"
              min="0"
              max="1000"
              required
              class="answer-input bonus-input"
              id="bonus_input"
              value="${saved.bonus || ''}"
              placeholder="Resposta..."
              aria-describedby="bonusHint_${sc.id}"
            >
            <div class="error-msg">Respon la pregunta de reflexió per completar el nivell.</div>
          </div>
        </div>
      `
      : '';

    content.innerHTML = `
      <div class="exercise-intro-card">
        <span class="intro-step">1️⃣ Pas 1:</span>
        <p class="intro-text">
          Pinta sobre el mapa amb els pinzells <code>1️⃣..5️⃣</code> per comptar els arbres que cremen hora a hora i omple la taula de predicció:
        </p>
      </div>
      <div class="table-container-responsive">
        <table class="exercise-table">
          <thead>
            <tr>
              <th style="width: 38%;">⏳ Moment Temporal</th>
              <th>🌲 Total d’Arbres Cremats</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      ${bonusHtml}
    `;
  } else if (sc.type === 'guided_example') {
    actionsBar.style.display = 'none';
    markCompleted(sc.id);
    statusBadge.textContent = '✓ Exemple Comprès';
    statusBadge.className = 'status-pill completed';
    content.innerHTML = `
      <div class="card" style="background: var(--bg-subtle); padding: 1.1rem; border: 2.5px solid #cbd5e1; border-radius: var(--radius-md);">
        <h3 style="margin-top:0; color:#1e293b; font-size:1.05rem;">📘 Exemple guiat pas a pas (Pàg. 10)</h3>
        <p style="font-size:0.92rem; color:#475569; margin-bottom:0.75rem;">
          Aquest escenari és un <strong>exemple il·lustratiu</strong> amb la simulació desbloquejada per observar com actua la prioritat de l'aigua en un cas real:
        </p>
        <ol class="concept-list" style="padding-left:1.2rem; font-size:0.92rem; line-height:1.55; color:#334155;">
          <li><strong>1a Hora:</strong> 2 focs (🔥) i 1 gota d’aigua d’origen (🔵).</li>
          <li><strong>2a Hora:</strong> L’aigua apaga el foc superior (🔴) i salva l’arbre dret (🟢) perquè té prioritat en empatar amb el foc.</li>
          <li><strong>3a a 5a Hora:</strong> L’aigua salva la cantonada inferior dreta (🟢) i apaga la resta de focs.</li>
        </ol>
        <div style="margin-top:0.8rem; padding:0.6rem 0.8rem; background:#ecfdf5; border:2px solid #16a34a; border-radius:8px; font-weight:700; color:#14532d; font-size:0.9rem;">
          📊 <strong>Balanç final:</strong> 4 arbres cremats (🔴) i 3 salvats (1 🔵 + 2 🟢).
        </div>
      </div>
      <div style="margin-top:1.1rem;">
        <button type="button" class="btn btn-primary btn-lg" id="nextFromGuidedExampleBtn" style="width:100%; font-weight:800; font-size:1rem; box-shadow: 0 4px 0 #991b1b, 0 5px 0 #1e293b;">
          🚀 Continuar al Repte 2.1: Decisió A4 vs B5/C5 ➔
        </button>
      </div>
    `;

    const nextGuidedBtn = document.getElementById('nextFromGuidedExampleBtn');
    if (nextGuidedBtn) {
      nextGuidedBtn.addEventListener('click', () => {
        markCompleted(sc.id);
        goToNextLevel();
      });
    }
  } else if (sc.type === 'act2_optimal_water') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || { hypA4: '', coord: '', burned: '' };
    content.innerHTML = `
      <div class="field-card">
        <label for="act2HypA4Input">1. Hipòtesi 1 (Prova 1): Si poses l’aigua a <code>A4</code>, quants arbres s’acabaran cremant en total?</label>
        <span id="act2HypHint" class="hint">Pinta a la Prova 1 com el foc baixa per B5 i puja per la columna E fins a D3.</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act2HypA4Input"
            class="answer-input"
            required
            min="1"
            max="30"
            value="${saved.hypA4}"
            placeholder="?"
            aria-describedby="act2HypHint"
          >
          <span class="input-unit-label">arbres cremats</span>
          <div class="error-msg">Introdueix un nombre entre 1 i 30.</div>
        </div>
      </div>
      <div class="field-card">
        <label for="act2CoordInput">2. Coordenada Òptima (Prova 2): En quina posició es cremen MENYS arbres?</label>
        <span id="act2CoordHint" class="hint">Escriu la coordenada (lletra i número, p. ex. C5 o B5) on col·locaries la gota d'aigua per minimitzar danys.</span>
        <div class="table-input-wrapper">
          <input
            type="text"
            id="act2CoordInput"
            class="answer-input"
            style="width:120px; text-transform:uppercase;"
            required
            pattern="[A-Fa-f][1-6]"
            placeholder="Ex: C5 o B5"
            value="${saved.coord}"
            aria-describedby="act2CoordHint"
          >
          <div class="error-msg">Introdueix una coordenada vàlida (A1..F6).</div>
        </div>
      </div>
      <div class="field-card">
        <label for="act2BurnedInput">3. Quants arbres es cremaran en total en aquesta posició òptima?</label>
        <span id="act2BurnedHint" class="hint">Compta el foc inicial de B4 més els que es cremen abans que l’aigua els talli el pas (7 per a C5, 8 per a B5).</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act2BurnedInput"
            class="answer-input"
            required
            min="1"
            max="30"
            value="${saved.burned}"
            placeholder="?"
            aria-describedby="act2BurnedHint"
          >
          <span class="input-unit-label">arbres cremats</span>
          <div class="error-msg">Introdueix el total d’arbres cremats.</div>
        </div>
      </div>
    `;
  } else if (sc.type === 'act3_questions') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || { totalTrees: '', hours: '', burned: '', saved: '' };
    content.innerHTML = `
      <div class="field-card">
        <label for="act3TotalInput">1. Invariant inicial: Quantes caselles d’arbre (incloent el foc i l’aigua inicials) hi ha al mapa?</label>
        <span id="act3TotalHint" class="hint">Compta totes les caselles que no són carretera: Cremats + Salvats ha de sumar aquest nombre!</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act3TotalInput"
            class="answer-input"
            required
            min="1"
            max="30"
            value="${saved.totalTrees}"
            placeholder="?"
            aria-describedby="act3TotalHint"
          >
          <span class="input-unit-label">caselles d'arbre</span>
          <div class="error-msg">Introdueix el total inicial d’arbres.</div>
        </div>
      </div>
      <div class="field-card">
        <label for="act3HoursInput">2. Quantes hores es necessiten per aturar tot el foc?</label>
        <span id="act3HoursHint" class="hint">Pinta hora a hora fins que l’aigua atrapa l’últim foc a baix a l’esquerra.</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act3HoursInput"
            class="answer-input"
            required
            min="1"
            max="20"
            value="${saved.hours}"
            placeholder="?"
            aria-describedby="act3HoursHint"
          >
          <span class="input-unit-label">hores</span>
          <div class="error-msg">Introdueix un nombre d’hores (1-20).</div>
        </div>
      </div>
      <div class="field-card">
        <label for="act3BurnedInput">3. Quants arbres s’han cremat en total?</label>
        <span id="act3BurnedHint" class="hint">Inclou el foc inicial i tots els arbres on el foc arriba abans que l’aigua.</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act3BurnedInput"
            class="answer-input"
            required
            min="1"
            max="25"
            value="${saved.burned}"
            placeholder="?"
            aria-describedby="act3BurnedHint"
          >
          <span class="input-unit-label">arbres cremats</span>
          <div class="error-msg">Introdueix el nombre d’arbres cremats.</div>
        </div>
      </div>
      <div class="field-card">
        <label for="act3SavedInput">4. Quants arbres s’han salvat en total?</label>
        <span id="act3SavedHint" class="hint">Inclou la gota d’origen blava (🔵) i totes les verdes (🟢).</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="act3SavedInput"
            class="answer-input"
            required
            min="1"
            max="25"
            value="${saved.saved}"
            placeholder="?"
            aria-describedby="act3SavedHint"
          >
          <span class="input-unit-label">arbres salvats</span>
          <div class="error-msg">Introdueix el nombre d’arbres salvats.</div>
        </div>
      </div>
    `;
  } else if (sc.type === 'protect_houses') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || { riskHours: '' };
    content.innerHTML = `
      <div class="field-card">
        <label for="houseRiskInput">${sc.riskQuestion.label}</label>
        <span id="houseRiskHint" class="hint">Pinta amb els números 1️⃣..5️⃣ el camí més curt del foc fins a la casa per calcular el marge de temps.</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="houseRiskInput"
            class="answer-input"
            required
            min="1"
            max="20"
            value="${saved.riskHours}"
            placeholder="?"
            aria-describedby="houseRiskHint"
          >
          <span class="input-unit-label">hores</span>
          <div class="error-msg">Introdueix el nombre d’hores (1-20).</div>
        </div>
      </div>
      <div class="card" style="background: var(--bg-subtle); padding: 0.95rem; margin-bottom: 0.75rem; border: 2px solid #cbd5e1; border-radius: var(--radius-md);">
        <p style="margin: 0 0 0.45rem;"><strong>2. Acció al mapa:</strong> Selecciona el pinzell <code>💧 Origen Aigua</code> i fes clic a la casella blanca que salvarà totes les cases (🏠).</p>
        <p style="margin: 0; font-size: 0.88rem; font-weight:700;" id="placedWaterStatusText"></p>
      </div>
    `;
    updateWaterCoordsStatusInPanel();
  } else if (sc.type === 'wind_challenge') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || { dangerHouse: '', hoursRight: '' };
    content.innerHTML = `
      <div class="field-card">
        <label for="windHouseSelect">1. Amb el Vent de Ponent (→ cap a la dreta), quina de les dues cases corre perill de cremar-se?</label>
        <select id="windHouseSelect" class="answer-input" style="max-width:100%" required>
          <option value="" disabled ${!saved.dangerHouse ? 'selected' : ''}>-- Tria quina casa corre perill --</option>
          <option value="right" ${saved.dangerHouse === 'right' ? 'selected' : ''}>Només la casa de la Dreta</option>
          <option value="left" ${saved.dangerHouse === 'left' ? 'selected' : ''}>Només la casa de l'Esquerra</option>
          <option value="both" ${saved.dangerHouse === 'both' ? 'selected' : ''}>Totes dues cases es cremen</option>
        </select>
      </div>
      <div class="field-card">
        <label for="windHoursInput">2. Sense aigua, quantes hores triga el foc a recórrer les 7 caselles fins a cremar la casa de la dreta?</label>
        <span id="windHoursHint" class="hint">Recorda que a favor del vent el foc avança 2 caselles cada hora!</span>
        <div class="table-input-wrapper">
          <input
            type="number"
            id="windHoursInput"
            class="answer-input"
            required
            min="1"
            max="15"
            value="${saved.hoursRight}"
            placeholder="?"
            aria-describedby="windHoursHint"
          >
          <span class="input-unit-label">hores</span>
          <div class="error-msg">Introdueix el nombre d’hores.</div>
        </div>
      </div>
      <div class="card" style="background: var(--bg-subtle); padding: 0.95rem; border: 2px solid #cbd5e1; border-radius: var(--radius-md);">
        <p style="margin: 0 0 0.4rem;"><strong>3. Acció al mapa:</strong> Col·loca <code>💧 Origen Aigua</code> per salvar la casa de la dreta!</p>
        <p style="margin: 0; font-size: 0.88rem; font-weight:700;" id="placedWaterStatusText"></p>
      </div>
    `;
    updateWaterCoordsStatusInPanel();
  } else if (sc.type === 'veg_challenge') {
    actionsBar.style.display = 'flex';
    const saved = state.savedInputs[sc.id] || { fasterPath: '' };
    content.innerHTML = `
      <div class="field-card">
        <label for="vegPathSelect">1. Sense aigua, quina de les dues cases es cremaria ABANS?</label>
        <select id="vegPathSelect" class="answer-input" style="max-width:100%" required>
          <option value="" disabled ${!saved.fasterPath ? 'selected' : ''}>-- Tria quina casa es cremaria abans --</option>
          <option value="bottom" ${saved.fasterPath === 'bottom' ? 'selected' : ''}>La casa inferior (camí del matollar sec 🌾)</option>
          <option value="top" ${saved.fasterPath === 'top' ? 'selected' : ''}>La casa superior (camí de l'alzinar dens 🌲)</option>
          <option value="equal" ${saved.fasterPath === 'equal' ? 'selected' : ''}>Es cremarien a la mateixa hora</option>
        </select>
      </div>
      <div class="card" style="background: var(--bg-subtle); padding: 0.95rem; border: 2px solid #cbd5e1; border-radius: var(--radius-md);">
        <p style="margin: 0 0 0.4rem;"><strong>2. Acció al mapa:</strong> Ubica <code>💧 Origen Aigua</code> aprofitant el canal central (🌊, on l’aigua corre a 2 caselles/h) per salvar totes dues cases!</p>
        <p style="margin: 0; font-size: 0.88rem; font-weight:700;" id="placedWaterStatusText"></p>
      </div>
    `;
    updateWaterCoordsStatusInPanel();
  } else if (sc.type === 'axe_challenge') {
    actionsBar.style.display = 'flex';
    content.innerHTML = `
      <div class="card" style="background: var(--bg-subtle); padding: 1.1rem; border: 2.5px solid #cbd5e1; border-radius: var(--radius-md);">
        <p style="margin: 0 0 0.5rem; font-size:0.95rem; line-height:1.45;"><strong>Objectiu d’Enginyeria Forestal:</strong> Selecciona l’eina <code>🪓 Talar Tallafoc</code> i tala com a màxim <strong>2 arbres</strong> als dos punts d’estrangulació per confinar el foc a l’esquerra i salvar les 2 cases!</p>
        <p style="margin: 0; font-size: 0.88rem; font-weight:700;" id="placedWaterStatusText"></p>
      </div>
    `;
    updateWaterCoordsStatusInPanel();
  }
}

function updateWaterCoordsStatusInPanel() {
  const statusEl = document.getElementById('placedWaterStatusText');
  if (!statusEl) return;
  const sc = getCurrentScenario();
  const slotObj = getSlotState(sc.id, state.activeSlot);

  if (sc.allowAxePlacement) {
    if (slotObj.axes.length === 0) {
      statusEl.innerHTML = '⚠️ <strong>Cap arbre talat:</strong> selecciona <code>🪓 Talar Tallafoc</code> i fes clic a 2 arbres del mapa.';
    } else {
      const coords = slotObj.axes.map((p) => `<code>Fila ${p.r + 1}, Col ${p.c + 1}</code>`).join(' i ');
      statusEl.innerHTML = `🪓 Tallafocs creats a: ${coords} (${slotObj.axes.length}/${sc.maxAxes}).`;
    }
    return;
  }

  if (slotObj.waters.length === 0) {
    statusEl.innerHTML = '⚠️ <strong>Cap gota d’aigua col·locada:</strong> usa el pinzell <code>💧 Origen Aigua</code> i fes clic al mapa.';
  } else {
    const coords = slotObj.waters.map((p) => `<code>Fila ${p.r + 1}, Col ${p.c + 1}</code>`).join(' i ');
    statusEl.innerHTML = `💧 Aigua ubicada a: ${coords}.`;
  }
}

/**
 * Comprovació i Autocorrecció del Repte
 */
function handleCheckAnswer(event) {
  event.preventDefault();
  const sc = getCurrentScenario();
  const feedbackBox = document.getElementById('feedbackBox');
  feedbackBox.hidden = false;

  if (sc.type === 'table_prediction') {
    let allCorrect = true;
    const wrongItems = [];
    state.savedInputs[sc.id] = state.savedInputs[sc.id] || {};

    for (let h = 0; h <= 5; h++) {
      if (Object.prototype.hasOwnProperty.call(sc.givenHours, h)) continue;
      const input = document.getElementById(`pred_h_${h}`);
      const val = Number(input.value);
      state.savedInputs[sc.id][h] = input.value;
      const expected = sc.expectedHours[h];

      input.classList.remove('correct-answer', 'wrong-answer');
      if (input.value.trim() !== '' && val === expected) {
        input.classList.add('correct-answer');
      } else {
        input.classList.add('wrong-answer');
        allCorrect = false;
        wrongItems.push(h === 0 ? 'Inici' : `Hora ${h}`);
      }
    }

    if (sc.bonusQuestion) {
      const bIn = document.getElementById('bonus_input');
      state.savedInputs[sc.id].bonus = bIn.value;
      bIn.classList.remove('correct-answer', 'wrong-answer');
      const val = Number(bIn.value);
      const isBonusOk = (sc.id === 'act1_4')
        ? (val === 4 || val === 3)
        : (val === sc.bonusQuestion.expected);
      if (bIn.value.trim() !== '' && isBonusOk) {
        bIn.classList.add('correct-answer');
      } else {
        bIn.classList.add('wrong-answer');
        allCorrect = false;
        wrongItems.push('Repte de reflexió');
      }
    }

    if (allCorrect) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Repte superat i Simulació desbloquejada!</strong> Totes les prediccions i la pregunta de raonament són correctes. Ara pots prémer <strong>«▶ Simular evolució»</strong> per veure l'animació!`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `❌ <strong>Revisa: ${wrongItems.join(', ')}.</strong> Usa els pinzells <code>1️⃣..5️⃣</code> sobre el mapa i el botó <em>«🔍 Comprovar dibuix»</em> per verificar el teu recompte pas a pas.`;
    }
  } else if (sc.type === 'act2_optimal_water') {
    const hypIn = document.getElementById('act2HypA4Input');
    const coordIn = document.getElementById('act2CoordInput');
    const burnedIn = document.getElementById('act2BurnedInput');

    const hypVal = Number(hypIn.value);
    const coordVal = coordIn.value.trim().toUpperCase();
    const burnedVal = Number(burnedIn.value);
    state.savedInputs[sc.id] = { hypA4: hypIn.value, coord: coordVal, burned: burnedIn.value };

    const okHyp = hypVal === sc.hypothesisA4Burned;
    const isC5 = (coordVal === 'C5' && burnedVal === 7);
    const isB5 = (coordVal === 'B5' && burnedVal === 8);
    const okCoord = coordVal === 'C5' || coordVal === 'B5';
    const okBurned = (coordVal === 'C5' ? burnedVal === 7 : (coordVal === 'B5' ? burnedVal === 8 : (burnedVal === 7 || burnedVal === 8)));

    hypIn.classList.toggle('correct-answer', okHyp);
    hypIn.classList.toggle('wrong-answer', !okHyp);
    coordIn.classList.toggle('correct-answer', okCoord);
    coordIn.classList.toggle('wrong-answer', !okCoord);
    burnedIn.classList.toggle('correct-answer', okBurned);
    burnedIn.classList.toggle('wrong-answer', !okBurned);

    if (okHyp && (isC5 || isB5)) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      if (isC5) {
        feedbackBox.innerHTML = `🎉 <strong>Extraordinari! Has trobat la solució més eficient de tot el bosc (C5)!</strong> Has comprovat que a <code>A4</code> es cremen 17 arbres, mentre que a <strong>C5</strong> només se’n cremen <strong>7</strong> (salvant-ne 18 gràcies a la prioritat hidràulica a C2). Simulació desbloquejada!`;
      } else {
        feedbackBox.innerHTML = `🎉 <strong>Molt bona estratègia!</strong> Has comprovat que a <code>A4</code> es cremen 17 arbres mentre que a <strong>B5</strong> només se’n cremen <strong>8</strong> (salvant-ne 17). 💡 <em>Pista per a experts: Sabies que situant l’aigua a <strong>C5</strong> només es cremarien <strong>7</strong> arbres?</em> Simulació desbloquejada!`;
      }
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `🔍 Revisa les respostes marcades en vermell: a la Prova 1 (aigua a A4) el foc crema 17 arbres. A la Prova 2, situant l’aigua a <strong>C5</strong> només es cremen <strong>7</strong> arbres (posició òptima absoluta), o a <strong>B5</strong> se’n cremen <strong>8</strong>.`;
    }
  } else if (sc.type === 'act3_questions') {
    const tIn = document.getElementById('act3TotalInput');
    const hIn = document.getElementById('act3HoursInput');
    const bIn = document.getElementById('act3BurnedInput');
    const sIn = document.getElementById('act3SavedInput');

    state.savedInputs[sc.id] = { totalTrees: tIn.value, hours: hIn.value, burned: bIn.value, saved: sIn.value };

    const okT = Number(tIn.value) === sc.expectedAnswers.totalInvariant;
    const okH = Number(hIn.value) === sc.expectedAnswers.hoursToStop;
    const okB = Number(bIn.value) === sc.expectedAnswers.burnedTrees;
    const okS = Number(sIn.value) === sc.expectedAnswers.savedTrees;

    tIn.classList.toggle('correct-answer', okT);
    tIn.classList.toggle('wrong-answer', !okT);
    hIn.classList.toggle('correct-answer', okH);
    hIn.classList.toggle('wrong-answer', !okH);
    bIn.classList.toggle('correct-answer', okB);
    bIn.classList.toggle('wrong-answer', !okB);
    sIn.classList.toggle('correct-answer', okS);
    sIn.classList.toggle('wrong-answer', !okS);

    if (okT && okH && okB && okS) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Perfecte!</strong> Hi ha <strong>20 arbres</strong> en total: en <strong>8 hores</strong> se’n cremen <strong>12</strong> i se’n salven <strong>8</strong> (12 + 8 = 20). Simulació desbloquejada!`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `❌ Alguna dada no quadra. Comprova que <code>Arbres cremats + Arbres salvats = Total d'arbres (20)</code> i pinta amb els números 1️⃣..5️⃣ la persecució pel passadís esquerre!`;
    }
  } else if (sc.type === 'protect_houses') {
    const riskIn = document.getElementById('houseRiskInput');
    state.savedInputs[sc.id] = { riskHours: riskIn.value };
    const okRisk = Number(riskIn.value) === sc.riskQuestion.expected;
    riskIn.classList.toggle('correct-answer', okRisk);
    riskIn.classList.toggle('wrong-answer', !okRisk);

    const slotObj = getSlotState(sc.id, state.activeSlot);
    if (slotObj.waters.length === 0) {
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `⚠️ Selecciona el pinzell <code>💧 Origen Aigua</code> i fes clic en una casella blanca del mapa per ubicar la gota d’aigua!`;
      return;
    }

    const finalMetrics = computeMetrics(state.timelineGrids[sc.maxHours]);
    if (okRisk && finalMetrics.housesBurned === 0) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Moltíssimes felicitats!</strong> Has calculat bé el temps crític (${sc.riskQuestion.expected}h) i has ubicat l’aigua al nus exacte per salvar les <strong>${finalMetrics.housesSafe} de ${finalMetrics.housesTotal} cases</strong>! Simulació desbloquejada!`;
    } else if (!okRisk && finalMetrics.housesBurned === 0) {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `👍 La posició de l’aigua salva totes les cases! Però revisa la pregunta 1 (quantes hores trigaria el foc a cremar la primera casa sense aigua: compta els passos ortogonals des del foc més proper).`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `🔥 Amb l’aigua en aquesta casella s’acaben cremant <strong>${finalMetrics.housesBurned} de les ${finalMetrics.housesTotal} cases</strong>. Usa una altra pestanya de Prova per buscar el coll d’ampolla central!`;
    }
  } else if (sc.type === 'wind_challenge') {
    const sel = document.getElementById('windHouseSelect');
    const hIn = document.getElementById('windHoursInput');
    state.savedInputs[sc.id] = { dangerHouse: sel.value, hoursRight: hIn.value };

    const okSel = sel.value === 'right';
    const okH = Number(hIn.value) === sc.expectedHoursRightHouse;
    sel.classList.toggle('correct-answer', okSel);
    sel.classList.toggle('wrong-answer', !okSel);
    hIn.classList.toggle('correct-answer', okH);
    hIn.classList.toggle('wrong-answer', !okH);

    const slotObj = getSlotState(sc.id, state.activeSlot);
    const finalMetrics = computeMetrics(state.timelineGrids[sc.maxHours]);

    if (okSel && okH && slotObj.waters.length > 0 && finalMetrics.housesBurned === 0) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Domini total del vent!</strong> Has deduït que a contravent el foc no avança i que a favor del vent arriba en 4 hores, tallant-li el pas amb l’aigua! Simulació desbloquejada!`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `❌ Revisa l’efecte del vent (→): cap a l’esquerra el foc avança 0 caselles; cap a la dreta avança 2 caselles cada hora (recorre les 7 caselles fins a la casa dreta en 4 hores). I recorda posar 1 gota d’aigua al passadís central!`;
    }
  } else if (sc.type === 'veg_challenge') {
    const sel = document.getElementById('vegPathSelect');
    state.savedInputs[sc.id] = { fasterPath: sel.value };
    const okSel = sel.value === 'bottom';
    sel.classList.toggle('correct-answer', okSel);
    sel.classList.toggle('wrong-answer', !okSel);

    const slotObj = getSlotState(sc.id, state.activeSlot);
    const finalMetrics = computeMetrics(state.timelineGrids[sc.maxHours]);

    if (okSel && slotObj.waters.length > 0 && finalMetrics.housesBurned === 0) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Estratègia hidràulica i forestal impecable!</strong> Has aprofitat la velocitat doble del canal (🌊) per avançar-te al foc del matollar i de l’alzinar! Simulació desbloquejada!`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `❌ Recorda que el matollar sec (🌾) funciona igual que els arbres i crema en 1h per casella, mentre que l’alzinar dens (🌲) triga 2h per cremar. Si poses la gota d’aigua a l’inici del canal central (🌊, Fila 4 Col 3), l’aigua correrà a 2 caselles/h i salvarà totes dues cases!`;
    }
  } else if (sc.type === 'axe_challenge') {
    const slotObj = getSlotState(sc.id, state.activeSlot);
    if (slotObj.axes.length === 0) {
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `⚠️ Selecciona <code>🪓 Talar Tallafoc</code> i tala 2 arbres als colls d’ampolla del mapa!`;
      return;
    }
    const finalMetrics = computeMetrics(state.timelineGrids[sc.maxHours]);
    if (finalMetrics.housesBurned === 0) {
      markCompleted(sc.id);
      feedbackBox.className = 'feedback-box success';
      feedbackBox.innerHTML = `🎉 <strong>Tallafoc perfecte!</strong> Amb només ${slotObj.axes.length} arbres talats als dos ponts de la columna 6 has confinat l’incendi i has salvat les 2 cases i la meitat dreta del bosc! Simulació desbloquejada!`;
    } else {
      deductScore(3, 'error');
      feedbackBox.className = 'feedback-box error';
      feedbackBox.innerHTML = `🔥 El foc s’ha colat cap a la dreta i ha cremat ${finalMetrics.housesBurned} casa/es! Fixa’t en els dos únics forats de la paret central (columna 6).`;
    }
  }
}

function markCompleted(scenarioId) {
  state.completedIds.add(scenarioId);
  playAudioFeedback('success');
  const sc = getCurrentScenario();
  renderTabs();
  renderScratchpadBar();
  renderTimelineControls();
  const statusBadge = document.getElementById('levelStatusBadge');
  if (statusBadge) {
    statusBadge.textContent = '✓ Superat';
    statusBadge.className = 'status-pill completed';
  }

  // Si s'han superat tots els escenaris, oferim el diploma automàticament!
  if (state.completedIds.size === state.scenarios.length) {
    setTimeout(() => {
      openDiplomaModal();
    }, 1200);
  }
}

/**
 * Sistema d'Efectes Sonors Sintetitzats (Web Audio API)
 */
function playAudioFeedback(kind) {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    const ctx = state.audioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'paint') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (kind === 'success') {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.08);
        g.gain.setValueAtTime(0.12, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.22);
      });
    } else if (kind === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch (_) {}
}

/**
 * Duplicar el contingut de la Prova anterior
 */
function clonePreviousSlot() {
  const sc = getCurrentScenario();
  if (state.activeSlot === 0) {
    alert('Ja ets a la Prova 1! Pots canviar a la Prova 2 o 3 i prémer aquest botó per copiar el que hagis dibuixat a la Prova 1.');
    return;
  }
  const sourceSlot = state.activeSlot - 1;
  const srcObj = getSlotState(sc.id, sourceSlot);
  const destObj = getSlotState(sc.id, state.activeSlot);

  destObj.waters = srcObj.waters.map((w) => ({ ...w }));
  destObj.axes = srcObj.axes.map((a) => ({ ...a }));
  destObj.drawings = { ...srcObj.drawings };

  buildTimeline();
  updatePaintedCountBadge();
  renderGrid();
  updateWaterCoordsStatusInPanel();
  playAudioFeedback('paint');

  const feedbackBox = document.getElementById('feedbackBox');
  feedbackBox.hidden = false;
  feedbackBox.className = 'feedback-box success';
  feedbackBox.innerHTML = `📋 S’ha copiat tot el dibuix de la <strong>Prova ${sourceSlot + 1}</strong> a la <strong>Prova ${state.activeSlot + 1}</strong>! Ara pots modificar una cel·la per comparar les dues hipòtesis.`;
}

/**
 * Modal d'Informe d'Avaluació per a l'Alumnat / Docent
 */
function openReportModal() {
  const content = document.getElementById('reportSummaryContent');
  const totalCompleted = state.completedIds.size;
  const totalScenarios = state.scenarios.length;
  const percent = Math.round((totalCompleted / totalScenarios) * 100);
  const grade = calculateGrade(state.score);

  const studentNameInput = document.getElementById('studentNameInput');
  if (studentNameInput) {
    studentNameInput.value = `${state.student.nom || ''} ${state.student.cognoms || ''}`.trim();
  }

  let listHtml = '';
  state.scenarios.forEach((sc, idx) => {
    if (sc.id === 'ex_water') return; // Exemple guiat
    const isDone = state.completedIds.has(sc.id);
    listHtml += `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border-bottom:1px solid #e2e8f0; font-size:13px;">
        <span><strong>${sc.shortTitle}:</strong> ${sc.title}</span>
        <span style="font-weight:700; color:${isDone ? '#15803d' : '#94a3b8'};">
          ${isDone ? '✓ Superat' : '⏳ Pendent'}
        </span>
      </div>
    `;
  });

  content.innerHTML = `
    <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:12px; margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span style="font-size:12px; color:#475569; text-transform:uppercase; font-weight:700;">Alumne/a i Curs:</span>
          <div style="font-size:16px; font-weight:800; color:#0f172a;">${state.student.nom || 'Alumne/a'} ${state.student.cognoms || ''} (${state.student.curs || '2n ESO'})</div>
        </div>
        <div style="text-align:right;">
          <span style="font-size:11px; color:#64748b; text-transform:uppercase; font-weight:700;">Qualificació:</span>
          <div style="font-size:18px; font-weight:900;" class="${grade.css}">${grade.code} (${grade.desc})</div>
        </div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1;">
        <div>
          <span style="font-size:12px; color:#475569;">Puntuació viva:</span>
          <strong style="font-size:18px; color:#b45309;">${state.score} / 100 pts</strong>
          <span style="font-size:12px; color:#64748b;">(Errors: ${state.errorsCount} · Pistes: ${state.hintsCount})</span>
        </div>
        <div>
          <span style="font-size:12px; color:#475569;">Reptes:</span>
          <strong style="font-size:18px; color:#1d4ed8;">${totalCompleted} / ${totalScenarios} (${percent}%)</strong>
        </div>
      </div>
      <div style="margin-top:8px; font-size:12px; color:#334155;">
        <strong>Competències assolides:</strong> Pensament seqüencial, orientació en graelles 2D, optimització de colls d'ampolla en grafs, mètrica ortogonal i dinàmica amb vent.
      </div>
    </div>
    <div style="max-height:220px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:6px; background:#ffffff;">
      ${listHtml}
    </div>
  `;

  document.getElementById('reportDialog').showModal();
}

/**
 * Deducció de Puntuació i Notificació Visual
 */
function deductScore(points, reason) {
  if (state.teacherUnlockAll) return; // Mode docent no rep penalitzacions
  state.score = Math.max(0, state.score - points);
  if (reason === 'error' || reason === 'drawing_error') {
    state.errorsCount++;
  } else if (reason === 'hint') {
    state.hintsCount++;
  }

  const scoreValEl = document.getElementById('headerScoreVal');
  if (scoreValEl) {
    scoreValEl.textContent = state.score;
  }

  const deltaEl = document.getElementById('scoreDeltaNotification');
  if (deltaEl) {
    deltaEl.textContent = `-${points} pts`;
    deltaEl.classList.remove('show');
    void deltaEl.offsetWidth; // Reflow per reiniciar l'animació CSS
    deltaEl.classList.add('show');
    setTimeout(() => {
      deltaEl.classList.remove('show');
    }, 1800);
  }

  playAudioFeedback('error');
}

/**
 * Càlcul de la Qualificació Competencial Oficial
 * AE: >= 90 (9.0 - 10.0)
 * AN: 70 - 89 (7.0 - 8.9)
 * AS: 50 - 69 (5.0 - 6.9)
 * NA: < 50 (< 5.0)
 */
function calculateGrade(score) {
  if (score >= 90) {
    return { code: 'AE', desc: 'Assoliment Excel·lent', css: 'grade-ae' };
  }
  if (score >= 70) {
    return { code: 'AN', desc: 'Assoliment Notable', css: 'grade-an' };
  }
  if (score >= 50) {
    return { code: 'AS', desc: 'Assoliment Satisfactori', css: 'grade-as' };
  }
  return { code: 'NA', desc: 'No Assolit', css: 'grade-na' };
}

/**
 * Actualització de les insígnies d'usuari a la capçalera
 */
function updateUserProfileHeader() {
  const nameEl = document.getElementById('headerStudentName');
  const groupEl = document.getElementById('headerStudentGroup');
  const avatarEl = document.getElementById('userAvatarIcon');
  const userBtn = document.getElementById('userProfileBtn');
  const teacherBtn = document.getElementById('teacherUnlockBtn');

  if (state.teacherUnlockAll || state.isTeacherMode) {
    if (nameEl) nameEl.textContent = state.student.nom || 'Mode Docent';
    if (groupEl) groupEl.textContent = 'Docent';
    if (avatarEl) avatarEl.textContent = '👨‍🏫';
    if (userBtn) userBtn.classList.add('teacher-active');
    if (teacherBtn) {
      teacherBtn.textContent = '🔓 Mode Docent: ON';
      teacherBtn.classList.add('teacher-active');
    }
  } else if (state.student.loggedIn && state.student.nom) {
    const fullName = `${state.student.nom} ${state.student.cognoms || ''}`.trim();
    if (nameEl) nameEl.textContent = fullName;
    if (groupEl) groupEl.textContent = state.student.curs;
    if (avatarEl) avatarEl.textContent = '👤';
    if (userBtn) userBtn.classList.remove('teacher-active');
    if (teacherBtn) {
      teacherBtn.textContent = '🔓 Mode Docent: OFF';
      teacherBtn.classList.remove('teacher-active');
    }
  } else {
    if (nameEl) nameEl.textContent = "Identifica't";
    if (groupEl) groupEl.textContent = '--';
    if (avatarEl) avatarEl.textContent = '👤';
    if (userBtn) userBtn.classList.remove('teacher-active');
    if (teacherBtn) {
      teacherBtn.textContent = '🔓 Mode Docent: OFF';
      teacherBtn.classList.remove('teacher-active');
    }
  }

  const scoreValEl = document.getElementById('headerScoreVal');
  if (scoreValEl) {
    scoreValEl.textContent = state.score;
  }
}

/**
 * Commutador del Mode Docent
 */
function toggleTeacherMode(forceVal) {
  state.teacherUnlockAll = typeof forceVal === 'boolean' ? forceVal : !state.teacherUnlockAll;
  state.isTeacherMode = state.teacherUnlockAll;

  if (state.teacherUnlockAll) {
    if (!state.student.nom || state.student.nom === "Identifica't") {
      state.student.nom = 'Docent / Professor/a';
      state.student.cognoms = '';
      state.student.curs = 'Departament de Tecnologia';
      state.student.loggedIn = true;
    }
  }

  updateUserProfileHeader();
  renderTabs();
  renderScratchpadBar();
  renderTimelineControls();
}

/**
 * Gestió de la identificació de l'alumnat
 */
function initStudentLogin() {
  const modal = document.getElementById('login-modal');
  const form = document.getElementById('login-form');
  const inputNom = document.getElementById('input-nom');
  const inputCognoms = document.getElementById('input-cognoms');
  const inputCurs = document.getElementById('input-curs');
  const userProfileBtn = document.getElementById('userProfileBtn');

  // Recupera dades guardades si existeixen
  try {
    const raw = localStorage.getItem('pyros_student_profile');
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.nom) {
        state.student = { ...state.student, ...data, loggedIn: true };
        if (data.nom.trim().toLowerCase() === 'teacher') {
          toggleTeacherMode(true);
        }
      }
    }
  } catch (_) {}

  // Si no està identificat, mostra el modal de login
  if (!state.student.loggedIn) {
    modal.style.display = 'flex';
  } else {
    modal.style.display = 'none';
  }

  updateUserProfileHeader();

  // Enviar formulari de login
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nom = inputNom.value.trim();
      const cognoms = inputCognoms.value.trim();
      const curs = inputCurs.value;

      if (!nom) return;

      if (nom.toLowerCase() === 'teacher') {
        state.student = {
          nom: 'Docent / Professor/a',
          cognoms: cognoms || '',
          curs: 'Departament de Tecnologia',
          loggedIn: true
        };
        toggleTeacherMode(true);
      } else {
        state.student = {
          nom,
          cognoms,
          curs,
          loggedIn: true
        };
        if (state.isTeacherMode) {
          toggleTeacherMode(false);
        }
      }

      try {
        localStorage.setItem('pyros_student_profile', JSON.stringify(state.student));
      } catch (_) {}

      modal.style.display = 'none';
      updateUserProfileHeader();
      playAudioFeedback('success');
      switchView('home');
    });
  }

  // Fent clic a la píndola de perfil permet canviar dades
  if (userProfileBtn) {
    userProfileBtn.addEventListener('click', () => {
      inputNom.value = state.student.nom === 'Docent / Professor/a' ? 'teacher' : (state.student.nom || '');
      inputCognoms.value = state.student.cognoms || '';
      if (state.student.curs) inputCurs.value = state.student.curs;
      modal.style.display = 'flex';
    });
  }
}

/**
 * Modal del Diploma Oficial de Pyros
 */
function openDiplomaModal() {
  const modal = document.getElementById('diploma-modal');
  if (!modal) return;

  const fullName = `${state.student.nom || 'Alumne/a'} ${state.student.cognoms || ''}`.trim();
  const group = state.student.curs || '2n ESO A';

  document.getElementById('diploma-student-name').textContent = fullName;
  document.getElementById('diploma-student-curs').textContent = group;

  // Data actual en català
  const today = new Date();
  const months = [
    'gener', 'febrer', 'març', 'abril', 'maig', 'juny',
    'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'
  ];
  const dateStr = `${today.getDate()} de ${months[today.getMonth()]} de ${today.getFullYear()}`;
  document.getElementById('diploma-date').textContent = dateStr;

  // Codi de verificació determinista basat en nom i puntuació
  const seed = `${fullName}_${state.score}_${state.completedIds.size}_2026`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i) | 0;
  }
  const codeSuffix = Math.abs(hash).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  document.getElementById('diploma-code').textContent = `PYROS-2026-FOC-${codeSuffix}`;

  // Mètriques
  const completedCount = state.completedIds.size;
  const totalScenarios = state.scenarios.length;
  const pct = Math.round((completedCount / totalScenarios) * 100);
  document.getElementById('diploma-quiz-val').textContent = `${completedCount} / ${totalScenarios} (${pct}%)`;
  document.getElementById('diploma-errors-val').textContent = state.errorsCount;
  document.getElementById('diploma-hints-val').textContent = state.hintsCount;

  // Qualificació Competencial (AE, AN, AS, NA)
  const grade = calculateGrade(state.score);
  const badgeEl = document.getElementById('diploma-grade-badge');
  badgeEl.className = `grade-badge ${grade.css}`;
  badgeEl.textContent = grade.code;
  document.getElementById('diploma-grade-desc').textContent = grade.desc;
  document.getElementById('diploma-grade-num').textContent = `Nota: ${(state.score / 10).toFixed(1)} / 10 (${state.score} pts)`;

  modal.style.display = 'flex';
}

function closeDiplomaModal() {
  const modal = document.getElementById('diploma-modal');
  if (modal) modal.style.display = 'none';
}

function restartGame() {
  if (confirm('Vols reiniciar la puntuació i començar una nova partida? (Es restablirà la puntuació a 100 punts)')) {
    state.score = 100;
    state.errorsCount = 0;
    state.hintsCount = 0;
    state.hintDeductions.clear();
    state.completedIds.clear();
    if (state.seenTutorials) state.seenTutorials.clear();
    if (state.homeTutDrawing) state.homeTutDrawing.clear();
    state.homeTutLesson = 'orthogonal';
    state.homeTutHour = 0;
    document.getElementById('headerScoreVal').textContent = '100';
    document.getElementById('completedCount').textContent = `0 / ${state.scenarios.length}`;
    closeDiplomaModal();
    renderTabs();
    switchView('home');
  }
}

/**
 * Inicialització d'Esdeveniments i Diàlegs
 */
function initApp() {
  UserInvalidFallback.init(document);

  // Inicialització del sistema d'alumnat i docent
  initStudentLogin();

  // Fallback per a tots els <dialog closedby="any"> segons modern-web-guidance
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isDialogContent =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (isDialogContent) return;
        dialog.close();
      });
    }
  });

  document.getElementById('openHelpBtn').addEventListener('click', () => {
    document.getElementById('helpDialog').showModal();
  });

  const soundBtn = document.getElementById('soundToggleBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', (e) => {
      state.soundEnabled = !state.soundEnabled;
      e.currentTarget.textContent = state.soundEnabled ? '🔊 So: ON' : '🔇 So: OFF';
      if (state.soundEnabled) playAudioFeedback('paint');
    });
  }

  const reportBtn = document.getElementById('openReportBtn');
  if (reportBtn) {
    reportBtn.addEventListener('click', openReportModal);
  }

  const printRepBtn = document.getElementById('printReportBtn');
  if (printRepBtn) {
    printRepBtn.addEventListener('click', () => window.print());
  }

  // Gestió del Diploma Oficial
  const diplomaBtn = document.getElementById('openDiplomaBtn');
  if (diplomaBtn) {
    diplomaBtn.addEventListener('click', openDiplomaModal);
  }

  const printDiplomaBtn = document.getElementById('btn-print-diploma');
  if (printDiplomaBtn) {
    printDiplomaBtn.addEventListener('click', () => window.print());
  }

  const closeDiplomaBtn = document.getElementById('btn-close-diploma');
  if (closeDiplomaBtn) {
    closeDiplomaBtn.addEventListener('click', closeDiplomaModal);
  }

  const restartBtn = document.getElementById('restartGameBtn');
  if (restartBtn) {
    restartBtn.addEventListener('click', restartGame);
  }

  const restartDiplomaBtn = document.getElementById('btn-restart-from-diploma');
  if (restartDiplomaBtn) {
    restartDiplomaBtn.addEventListener('click', restartGame);
  }

  const cloneBtn = document.getElementById('cloneSlotBtn');
  if (cloneBtn) {
    cloneBtn.addEventListener('click', clonePreviousSlot);
  }

  document.getElementById('startFirstActivityBtn').addEventListener('click', () => {
    selectScenario(0);
  });

  // Pestanyes de les 3 Proves (Prova 1, 2, 3) i Vista Simulació
  document.querySelectorAll('.scratch-tab[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAutoPlay();
      state.viewMode = 'scratch';
      state.activeSlot = Number(btn.dataset.slot);
      state.drawingFeedback = null;
      buildTimeline();
      renderScratchpadBar();
      renderScenarioHeader();
      renderGrid();
      renderTimelineControls();
      updateWaterCoordsStatusInPanel();
    });
  });

  document.getElementById('switchToSimViewBtn').addEventListener('click', () => {
    const sc = getCurrentScenario();
    if (!isSimUnlocked(sc)) return;
    state.viewMode = 'sim';
    renderScratchpadBar();
    renderScenarioHeader();
    renderGrid();
    renderTimelineControls();
  });

  // Pinzells de pintura de l'alumnat
  document.querySelectorAll('.brush-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveBrush(btn.dataset.brush);
    });
  });

  document.getElementById('verifyDrawingBtn').addEventListener('click', verifyStudentDrawing);
  document.getElementById('clearDrawingBtn').addEventListener('click', clearCurrentDrawing);

  // Controls del Simulador
  document.getElementById('resetSimBtn').addEventListener('click', () => {
    stopAutoPlay();
    setHour(0);
  });

  document.getElementById('prevStepBtn').addEventListener('click', () => {
    stopAutoPlay();
    setHour(state.currentHour - 1);
  });

  document.getElementById('nextStepBtn').addEventListener('click', () => {
    stopAutoPlay();
    setHour(state.currentHour + 1);
  });

  document.getElementById('playPauseBtn').addEventListener('click', () => {
    toggleAutoPlay();
  });

  document.getElementById('hourSlider').addEventListener('input', (e) => {
    stopAutoPlay();
    setHour(Number(e.target.value));
  });

  document.getElementById('assessmentForm').addEventListener('submit', handleCheckAnswer);

  document.getElementById('hintBtn').addEventListener('click', () => {
    const sc = getCurrentScenario();
    const hintBox = document.getElementById('hintBox');
    const isCurrentlyHidden = hintBox.hidden;
    hintBox.hidden = !isCurrentlyHidden;
    hintBox.innerHTML = `💡 <strong>Pista pedagògica:</strong> ${sc.hint}`;

    if (isCurrentlyHidden && !state.hintDeductions.has(sc.id)) {
      state.hintDeductions.add(sc.id);
      deductScore(2, 'hint');
    }
  });

  // Controls de Navegació Ràpida (Botons Anterior / Següent a la capçalera de missió)
  const quickPrevBtn = document.getElementById('quickPrevLevelBtn');
  if (quickPrevBtn) {
    quickPrevBtn.addEventListener('click', goToPrevLevel);
  }
  const quickNextBtn = document.getElementById('quickNextLevelBtn');
  if (quickNextBtn) {
    quickNextBtn.addEventListener('click', goToNextLevel);
  }

  // Mini-Tutorial / Briefing del Component Actiu
  const openCompTutBtn = document.getElementById('openComponentTutorialBtn');
  const closeCompTutModalBtn = document.getElementById('closeComponentTutorialModalBtn');
  const startMissionModalBtn = document.getElementById('startMissionFromModalBtn');
  const compTutModal = document.getElementById('componentTutorialModal');

  if (openCompTutBtn) {
    openCompTutBtn.addEventListener('click', () => {
      const sc = getCurrentScenario();
      if (sc && COMPONENT_TUTORIALS[sc.id]) {
        openComponentTutorialModal(sc);
      }
    });
  }
  if (closeCompTutModalBtn && compTutModal) {
    closeCompTutModalBtn.addEventListener('click', () => {
      compTutModal.close();
    });
  }
  if (startMissionModalBtn && compTutModal) {
    startMissionModalBtn.addEventListener('click', () => {
      compTutModal.close();
      playAudioFeedback('paint');
    });
  }

  const compTutStepBtn = document.getElementById('compTutStepBtn');
  if (compTutStepBtn) {
    compTutStepBtn.addEventListener('click', () => {
      const sc = getCurrentScenario();
      const tut = COMPONENT_TUTORIALS[sc.id];
      if (!tut) return;
      const maxH = tut.maxHours || (tut.type === 'houses' ? 4 : 3);
      state.compTutHour++;
      if (state.compTutHour > maxH) state.compTutHour = 0;
      renderComponentDemoGrid(tut, state.compTutHour);
    });
  }

  const compTutResetBtn = document.getElementById('compTutResetBtn');
  if (compTutResetBtn) {
    compTutResetBtn.addEventListener('click', () => {
      const sc = getCurrentScenario();
      const tut = COMPONENT_TUTORIALS[sc.id];
      if (!tut) return;
      state.compTutHour = 0;
      renderComponentDemoGrid(tut, 0);
    });
  }

  // Pàgina d'Inici: Mini-Tutorial Interactiu
  const homeNextStepBtn = document.getElementById('homeTutNextStepBtn');
  if (homeNextStepBtn) {
    homeNextStepBtn.addEventListener('click', () => {
      state.homeTutHour++;
      if (state.homeTutHour > 3) state.homeTutHour = 0;
      renderHomeTutorialGrid(state.homeTutLesson, state.homeTutHour);
    });
  }

  const homeResetBtn = document.getElementById('homeTutResetBtn');
  if (homeResetBtn) {
    homeResetBtn.addEventListener('click', () => {
      state.homeTutHour = 0;
      renderHomeTutorialGrid(state.homeTutLesson, 0);
    });
  }

  // Connectors de pas entre lliçons del tutorial d'inici
  const toL2Btn = document.getElementById('toLesson2Btn');
  if (toL2Btn) {
    toL2Btn.addEventListener('click', () => switchHomeTutorialLesson('thinking'));
  }

  const toL3Btn = document.getElementById('toLesson3Btn');
  if (toL3Btn) {
    toL3Btn.addEventListener('click', () => switchHomeTutorialLesson('solving'));
  }

  const checkDrawingBtn = document.getElementById('homeTutCheckDrawingBtn');
  if (checkDrawingBtn) {
    checkDrawingBtn.addEventListener('click', checkHomeTutorialDrawing);
  }

  const clearDrawingBtn = document.getElementById('homeTutClearDrawingBtn');
  if (clearDrawingBtn) {
    clearDrawingBtn.addEventListener('click', clearHomeTutorialDrawing);
  }

  const simUnlockBtn = document.getElementById('homeTutSimUnlockBtn');
  if (simUnlockBtn) {
    simUnlockBtn.addEventListener('click', () => {
      state.homeTutHour = 2;
      renderHomeTutorialGrid('solving', 2);
      const fb = document.getElementById('homeTutFeedbackBox');
      if (fb) {
        fb.hidden = false;
        fb.className = 'home-tut-feedback-box success';
        fb.innerHTML = '🎉 <strong>SIMULACIÓ DESBLOQUEJADA:</strong> En respondre correctament la taula d\'un exercici, el simulador s\'activa automàticament i pots reproduir tota l\'animació!';
      }
      playAudioFeedback('success');
    });
  }

  const tutStartMissionBtn = document.getElementById('homeTutStartMissionBtn');
  if (tutStartMissionBtn) {
    tutStartMissionBtn.addEventListener('click', () => selectScenario(0));
  }

  document.querySelectorAll('.tut-lesson-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchHomeTutorialLesson(btn.dataset.lesson);
    });
  });

  const homeStartBtn = document.getElementById('homeStartMissionBtn');
  if (homeStartBtn) {
    homeStartBtn.addEventListener('click', () => {
      selectScenario(0);
    });
  }

  const homeRulesBtn = document.getElementById('homeViewRulesBtn');
  if (homeRulesBtn) {
    homeRulesBtn.addEventListener('click', () => {
      switchView('theory');
    });
  }

  // Inicialització per defecte a la Pàgina d'Inici & Tutorial
  switchView('home');
}

document.addEventListener('DOMContentLoaded', initApp);
