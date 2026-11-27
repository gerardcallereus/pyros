# 🔥 Pyros — La propagació del foc (Edició Completa amb Ampliacions)

Entorn gràfic web interactiu, pensat per **«Pintar per Pensar»** abans de simular i 100% autocorregible, basat en l'activitat didàctica **«La propagació del foc»** (*Àmbit tecnològic*, docent referent: **Gerard Calle Reus**).

## 🚀 Com executar l'aplicació

1. **Servidor local actiu:** [http://localhost:8081](http://localhost:8081)
2. **O obrint directament:** [`index.html`](./index.html)

## 🎨 Metodologia: «Pintar per Pensar» (Simulació bloquejada fins a resoldre)

- Cada activitat disposa de **3 Borradors de Prova (`📝 Prova 1`, `📝 Prova 2`, `📝 Prova 3`)** idèntics a les graelles d'assaig del dossier en paper.
- L'alumnat utilitza l'**Estoig de Pinzells** (`🔥 Foc`, `1️⃣..5️⃣ Hores`, `🟢 Salvat`, `🔴 Tard`, `💧 Origen Aigua`, `🪓 Tallafoc`, `🧹 Goma`) per raonar sobre el mapa i comprovar el seu dibuix amb **«🔍 Comprovar dibuix»**.
- La **Vista Simulació** (`▶ Simular evolució`) roman bloquejada amb cadenat (`🔒`) fins que l'alumne supera el repte (el docent disposa del botó **«🔓 Mode Docent»** a la capçalera per desbloquejar-la en qualsevol moment a la pissarra digital).

## ✅ Solucionari Complet (Dossier Original + Ampliacions)

| Nivell | Descripció | Solució de la Taula / Mapa | Pregunta Cognitiva Extra |
| :--- | :--- | :--- | :--- |
| **1.1 La Creu** | Creu d'arbres | Inici: **5**, H1: **9**, H2: **13**, H3: **17**, H4: **21**, H5: **25** | Hora 10 = **45** arbres ($5 + 4h$) |
| **1.2 El Racó** | Cantonada inferior | Inici: **1**, H1: **3**, H2: **6**, H3: **10**, H4: **15**, H5: **21** | Nous a l'Hora 5 = **6** arbres |
| **1.3 Bosc Obert** | Expansió en rombe | Inici: **5**, H1: **13**, H2: **25**, H3: **41**, H4: **61**, H5: **85** | Nous a l'Hora 3 = **16** arbres |
| **1.4 Laberint** | Dos focs i obstacles | Inici: **2**, H1: **7**, H2: **15**, H3: **25**, H4: **32**, H5: **39** | Xoc dels 2 fronts = **Hora 3** |
| **Activitat 2** | Salvem els arbres | Hipòtesi `A4` = **17** cremats · Òptim **`B5`** = **8** cremats | Comparació d'hipòtesis |
| **Activitat 3** | Aigua VS Foc | Total arbres = **20** · Hores = **8** · Cremats = **12** · Salvats = **8** | Invariant $12 + 8 = 20$ |
| **Activitat 4** | Protegim 3 cases (8×15) | Risc inicial casa superior = **5 hores** · Aigua a **Fila 5, Col 8** (o **Fila 6, Col 8**) | Camí mínim (BFS) |
| **Activitat 5** | Protegim 4 cases (10×15) | Risc inicial = **7 hores** · Aigua al nus **Fila 4, Col 5** (salva **4/4 cases**) | Lectura topològica |
| **🌬️ 6. El Vent** | Vent de Ponent (`→`) | Perill: **Casa dreta** · Temps sense aigua: **4 hores** · Aigua a **Fila 4, Col 5/6** | Asimetria vectorial (+2 / +1 / 0) |
| **🌲 7. Vegetació** | Alzinar (2h) + Canal (🌊) | Es crema abans la **casa inferior** (9h vs 11h) · Aigua al canal **Fila 4, Col 3** | Velocitat diferencial |
| **🪓 8. Tallafocs** | Enginyeria forestal | Talar **2 arbres** als ponts de la columna 6: **Fila 3, Col 6** i **Fila 6, Col 6** | Tall mínim en grafs (*Min-Cut*) |
| **⚔️ 9. Duel 2J** | Foc vs. Bomber | Joc per torns de 4 rondes per parelles al mateix ordinador | Teoria de jocs seqüencials |
| **🛠️ Laboratori** | Editor + IA + Impressió | Inclou verificador **«🤖 Té solució?»**, codi per compartir i **«🖨️ Imprimir fitxa (3 graelles)»** | Disseny algorítmic invers |

## 🎓 Sistema d'Avaluació, Identificació i Diploma Oficial

- **Modal d'Identificació Inicial (`login-modal`):** L'alumnat indica el seu **Nom**, **Cognoms** i **Curs/Grup** (1r ESO, 2n ESO, 3r ESO, 4t ESO, Batxillerat).
- **Mode Docent (`teacher`):** Introduir `teacher` com a nom d'agent o activar el botó de capçalera desbloqueja immediatament totes les simulacions i nivells per a la projecció a l'aula sense restriccions.
- **Puntuació deductiva en viu:** Cada alumne comença amb **100 punts** (equivalent a un 10.0). Els errors de càlcul o validació resten **-3 punts**, els errors de dibuix resten **-2 punts**, i la sol·licitud de pistes resta **-2 punts**.
- **Diploma Oficial d'Algorísmica i Simulació:** En completar els reptes (o prement el botó `🎓 Diploma`), es genera el certificat oficial acreditat amb:
  - Nom complet i grup de l'alumne/a.
  - Reptes superats (encerts), errors comesos i pistes utilitzades.
  - Puntuació final numèrica i insígnia competencial oficial catalana:
    - **AE (Assoliment Excel·lent):** 90 - 100 punts (9.0 - 10.0)
    - **AN (Assoliment Notable):** 70 - 89 punts (7.0 - 8.9)
    - **AS (Assoliment Satisfactori):** 50 - 69 punts (5.0 - 6.9)
    - **NA (No Assolit):** < 50 punts (< 5.0)
  - Data en català, codi únic de verificació criptogràfic (`PYROS-2026-FOC-XXXX`) i caixes de signatura per al docent i l'alumne/a.
  - Botó d'impressió optimitzat (`@media print`) per desar en PDF o imprimir en paper oficial net.
