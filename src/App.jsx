// ... existing code ...
  Volume2,
  VolumeX,
  Compass,
  ArrowRight,
  Sparkles,
  Repeat,
  Layers,
  Search,
  Award,
  Palette
} from 'lucide-react';

// ==========================================
// ... existing code ...
      "e5": "Umgekehrtes Sizilianisch – der dynamischste Gegenschlag im Zentrum."
    }
  },

  // 1. d4
  "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1": {
    name: "1. d4 - Damenbauerneröffnung",
    explanation: "Der zweitbeliebteste Eröffnungszug. Im Gegensatz zu 1. e4 ist der Bauer auf d4 sofort durch die Dame gedeckt. Dies führt oft zu strategischeren und geschlosseneren Stellungen.",
    strategicGoals: [
      "Kontrolle über e5 und c5.",
      "Vorbereitung des Vorstoßes c2-c4 (Damengambit)."
    ],
    tacticalMotifs: ["Zentrumskontrolle", "Raumvorteil am Damenflügel"],
    pawnStructure: "Weiß kontrolliert das Zentrum mit dem d-Bauern.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d5": "Geschlossene Spiele (Die klassische Antwort).",
      "Nf6": "Indische Verteidigungen (Flexibel, verhindert sofortiges e4).",
      "e5": "Englund-Gambit (Fragwürdig) – spekulatives Bauernopfer im 1. Zug.",
      "f5": "Holländische Verteidigung – asymmetrischer Kampf um e4."
    }
  },

  // 1. d4 d5
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq d6 0 2": {
    name: "Geschlossene Spiele (1... d5)",
    explanation: "Schwarz stellt sich symmetrisch im Zentrum auf. Weiß versucht nun in der Regel mit 2. c4 (Damengambit) den schwarzen d5-Bauern aus dem Zentrum wegzulocken.",
    strategicGoals: [
      "Weiß: Das Zentrum mit c2-c4 angreifen.",
      "Schwarz: Den d5-Bauern verteidigen (z.B. mit e6 oder c6)."
    ],
    tacticalMotifs: ["Spannung im Zentrum halten"],
    pawnStructure: "Symmetrisches Damenbauern-Zentrum.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c4": "Damengambit (Der mit Abstand wichtigste Zug).",
      "Nf3": "Ruhiger Aufbau (kann in Londoner System oder Colle übergehen).",
      "Nc3": "Jobava-London / Veresov-Aufbau (Offbeat) – blockiert den eigenen c-Bauern."
    }
  },

  // 1. d4 d5 2. c4
  "rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2": {
    name: "Damengambit (2. c4)",
    explanation: "Das Damengambit. Weiß 'opfert' scheinbar den c-Bauern, um nach ...dxc4 das Zentrum mit e4 zu dominieren. Schwarz lehnt das Gambit meist mit 2... e6 (Damengambit abgelehnt) oder 2... c6 (Slawisch) ab.",
    strategicGoals: [
      "Weiß: Die Kontrolle über d5 erzwingen oder e4 durchdrücken.",
      "Schwarz: Das Zentrum stabil halten und die Figuren entwickeln."
    ],
    tacticalMotifs: ["Isolierter Damenbauer (IQP) Stellungen", "Minderheitsangriff am Damenflügel"],
    pawnStructure: "Spannung zwischen c4 und d5.",
    famousGames: ["Fischer vs. Spassky, Partie 6 (1972)", "Capablanca Meisterpartien"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "e6": "Abgelehntes Damengambit (QGD) - extrem solide.",
      "c6": "Slawische Verteidigung - hält die Diagonale c8-h3 für den Läufer offen.",
      "dxc4": "Angenommenes Damengambit (Schwarz gibt das Zentrum auf, gewinnt aber ein Tempo).",
      "e5": "Albin-Gegengambit (Fragwürdig) – scharfer Blitz-Bluff mit der Lasker-Falle.",
      "Nf6": "Marshall-Verteidigung (Fragwürdig) – erlaubt Weiß nach 3. cxd5 Nxd5 4. e4 ein riesiges Zentrum.",
      "Nc6": "Chigorin-Verteidigung (Offbeat) – blockiert den eigenen c-Bauern.",
      "Bf5": "Baltische Verteidigung (Fragwürdig) – lässt b7 ungedeckt gegen 3. cxd5 Bxb1 4. Qa4+!"
    }
  },

  // Specific Deep Line Nodes for Queen's Gambit Declined Tartakower
// ... existing code ...
    tacticalMotifs: ["Verhinderung des direkten e4-Zentrums"],
    pawnStructure: "Flexibel, oft fianchettiert Schwarz einen Läufer (g6 oder b6).",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c4": "Der konsequenteste Zug, greift nach mehr Raum und bereitet Nc3 vor.",
      "Nf3": "Solider Aufbau (z.B. London System oder Torre-Angriff)."
    }
  },

  // 1. d4 Nf6 2. c4
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2": {
    name: "Indische Systeme: 2. c4",
    explanation: "Weiß besetzt mit c4 Raum am Damenflügel und bereitet Nc3 + e4 vor. Schwarz entscheidet sich jetzt zwischen dem strategischen 2... e6 (Nimzo-/Damenindisch), dem dynamischen 2... g6 (Königsindisch/Grünfeld) oder riskanten Gambits wie 2... e5 (Budapester Gambit).",
    strategicGoals: [
      "Weiß: Zentrum mit Sc3 und e4 ausbauen.",
      "Schwarz: Mit 2... e6 oder 2... g6 hypermoderne Kontrolle über das Zentrum ausüben."
    ],
    tacticalMotifs: ["Kampf um e4 und d5"],
    pawnStructure: "Asymmetrische Indische Grundstruktur.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "e6": "Führt zur hochangesehenen Nimzo-Indischen oder Damenindischen Verteidigung.",
      "g6": "Führt zur Königsindischen oder Grünfeld-Indischen Verteidigung.",
      "e5": "Budapester Gambit (Offbeat / Riskant) – Bauernopfer für schnelles Figurenspiel.",
      "c5": "Benoni-Verteidigung – scharf, aber gibt Weiß dauerhaften Raumvorteil im Zentrum."
    }
  },

  // 1. d4 d5 2. c4 e6
// ... existing code ...
    tacticalMotifs: ["Schnelle Entwicklung", "Angriff auf f7 vorbereiten"],
    pawnStructure: "Weißer e4-Bauer vs. diverse schwarze Strukturen.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c5": "Sizilianische Verteidigung – asymmetrisch und kampfbetont.",
      "e5": "Offene Partie (Spanisch, Italienisch, Schottisch).",
      "e6": "Französische Verteidigung.",
      "c6": "Caro-Kann Verteidigung.",
      "d5": "Skandinavische Verteidigung – löst die Zentrumsspannung sofort auf."
    }
  },

  // 1. e4 e5
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2": {
    name: "Offene Spiele (1... e5)",
    explanation: "Die klassischste Antwort auf 1. e4. Schwarz bekämpft das Zentrum direkt und symmetrisch. Beide Seiten streben nach schneller Figurenentwicklung und Kontrolle.",
    strategicGoals: [
      "Schwarz: Kontrolle über d4 und f4 behalten.",
      "Weiß: Druck auf e5 aufbauen, typischerweise mit 2. Sf3."
    ],
    tacticalMotifs: ["Zentrumsbehauptung", "Schnelle Rochade vorbereiten"],
    pawnStructure: "Symmetrisches Zentrum (e4 vs e5).",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Nf3": "Der logischste Zug. Greift e5 an und bereitet die Rochade vor.",
      "f4": "Königsgambit (Offbeat / Riskant) – opfert den f-Bauern, schwächt aber die eigene Königsstellung.",
      "Bc4": "Läuferspiel (Greift direkt f7 an)."
    }
  },

  // 1. e4 e5 2. Nf3
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2": {
    name: "Königsspringerspiel (2. Sf3)",
    explanation: "Der natürlichste und beste zweite Zug für Weiß. Der Springer entwickelt sich, greift sofort den Bauern auf e5 an und bereitet die kurze Rochade vor.",
    strategicGoals: [
      "Weiß: Druck auf e5 und d4-Vorstoß vorbereiten.",
      "Schwarz: Den Bauern e5 verteidigen oder selbst einen Gegenangriff starten."
    ],
    tacticalMotifs: ["Zentrumsangriff"],
    pawnStructure: "e4 vs e5",
    famousGames: [],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nc6": "Die klassische und beste Verteidigung. Schützt e5 und entwickelt eine Figur.",
      "Nf6": "Russische Verteidigung (Petrow). Schwarz ignoriert die Drohung und greift e4 an.",
      "d6": "Philidor-Verteidigung (Passiv, sperrt den Läufer f8 ein).",
      "f6": "Damiano-Verteidigung (Widerlegt) – wird durch 3. Nxe5! sofort bestraft.",
      "f5": "Lettisches Gambit (Fragwürdig) – reißt die schwarze Königsstellung auf."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6
// ... existing code ...
    tacticalMotifs: ["Spanischer Läufer auf der Diagonale a2-g8", "Zentrumsspannung"],
    pawnStructure: "Klassisches e4/e5 Zentrum.",
    famousGames: ["Kasparov vs. Karpov, 1990", "Carlsen Meisterpartien"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "a6": "Morphy-Verteidigung (Hauptvariante. Zwingt den Läufer zu einer Entscheidung).",
      "Nf6": "Berliner Verteidigung (Extrem solide, führt oft zum Endspiel).",
      "f5": "Schliemann-/Jaenisch-Gambit (Zweifelhaft) – scharfer Flankenstoß, der den Königsflügel schwächt.",
      "Nd4": "Bird-Verteidigung (Fragwürdig) – verliert Zeit und schafft einen schwachen Bauern auf d4.",
      "Nge7": "Cozio-Verteidigung (Fragwürdig) – blockiert den Königsläufer auf f8.",
      "d6": "Steinitz-Verteidigung (Passiv) – beengt die schwarzen Figuren dauerhaft."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6
// ... existing code ...
    tacticalMotifs: ["Angriff auf f7", "Zentrumsvorstoß c3 und d4"],
    pawnStructure: "Offenes Zentrum, e4 vs e5.",
    famousGames: ["Steinitz vs. von Bardeleben, 1895"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Bc5": "Giuoco Piano (Ruhiges, strategisches Spiel oder Evans-Gambit 4. b4).",
      "Nf6": "Zweispringerspiel (Lädt Weiß zum scharfen Angriff mit 4. Sg5 ein).",
      "Be7": "Ungarische Verteidigung (Passiv) – verzichtet auf Gegendruck gegen e4.",
      "f5": "Rousseau-Gambit (Fragwürdig) – öffnet den eigenen König gegen 4. d4!."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4": {
    name: "Italienisch: Giuoco Piano (3... Bc5)",
    explanation: "Das 'Ruhige Spiel'. Schwarz kopiert die weiße Läuferentwicklung. Beide Seiten haben ihre Figuren harmonisch entwickelt. Weiß strebt nun meist nach c3 und d4.",
    strategicGoals: [
      "Weiß: Das Zentrum mit c3 und d4 übernehmen (oder ruhig mit d3 spielen - Giuoco Pianissimo).",
      "Schwarz: Das Zentrum behaupten und den Druck auf f2/e4 koordinieren."
    ],
    tacticalMotifs: ["Zentrumsdurchbruch d4", "Fesselung mit Bg5"],
    pawnStructure: "Symmetrisch. Nach c3/d4 kann es zu isolierten oder hängenden Bauern kommen.",
    famousGames: ["Giri vs. Carlsen, 2018"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c3": "Der klassische Versuch, ein starkes d4-Zentrum zu errichten.",
      "d3": "Giuoco Pianissimo. Ruhiger strategischer Aufbau ohne sofortigen Zentrumsangriff.",
      "b4": "Evans-Gambit – opfert den b-Bauern für blitzschnelle Entwicklung und Zentrumsdominanz."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6
// ... existing code ...
    tacticalMotifs: ["Angriff auf die Bauernketten-Basis d4 mit ...c5 und ...Db6"],
    pawnStructure: "Charakteristische blockierte Bauernketten (e5/d4 vs e6/d5).",
    famousGames: ["Botwinnik Meisterpartien", "Korchnoi Meisterpartien"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d4": "Hauptzug – besetzt das volle Zentrum vor 2... d5.",
      "Nf3": "Zweispringer- / Flügelgambit-Zugfolge.",
      "Qe2": "Chigorin-Aufbau (Offbeat) – blockiert vorübergehend den eigenen Läufer f1."
    }
  },

  // --- NIMZO-INDISCH (1. d4 Nf6 2. c4 e6 3. Nc3 Bb4) ---
// ... existing code ...
    tacticalMotifs: ["Solides Bauernzentrum", "Hebel d5 gegen e4"],
    pawnStructure: "Kompakte schwarze Bauernkette c6/d5.",
    famousGames: ["Karpov vs. Kasparov, 1987", "Anand vs. Karpov, 1998"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d4": "Klassische Besetzung des Zentrums durch Weiß.",
      "Nf3": "Zweispringerspiel gegen Caro-Kann.",
      "Bc4": "Hillbilly-Angriff (Fragwürdig) – verliert nach 2... d5! 3. exd5 cxd5 sofort Zeit."
    }
  },

  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3": {
// ... existing code ...
    category: "1. e4 Klassisch",
    eco: "C95",
    name: "Spanische Partie (Breyer-System)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Königin der Eröffnungen",
    summary: "Tiefe strategische Manöver: Weiß bereitet d4 vor, Schwarz gruppiert seinen Springer über b8 nach d7 um.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O", "h3", "Nb8"]
  },
  {
    id: "ruy-lopez-berlin",
    category: "1. e4 Klassisch",
    eco: "C67",
    name: "Spanisch: Berliner Verteidigung",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Die Berliner Mauer",
    summary: "Kramniks berühmte Waffe: Früher Damentausch, bei dem Schwarz sein Läuferpaar gegen die weiße Bauernstruktur einsetzt.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5", "Qxd8+", "Kxd8"]
  },
  {
    id: "ruy-lopez-marshall",
    category: "1. e4 Klassisch",
    eco: "C89",
    name: "Spanisch: Marshall-Angriff (8... d5!)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Dynamisches Gambit",
    summary: "Schwarz opfert mit 8... d5! seinen e5-Bauern für einen brandgefährlichen Königsangriff gegen den weißen Monarchen.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5", "exd5", "Nxd5", "Nxe5", "Nxe5", "Rxe5", "c6"]
  },
  {
    id: "ruy-lopez-exchange",
    category: "1. e4 Klassisch",
    eco: "C69",
    name: "Spanisch: Abtauschvariante (4. Lxc6)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Strukturkampf",
    summary: "Weiß tauscht früh auf c6, erzeugt Doppelbauern bei Schwarz und strebt ein gewonnenes Bauernendspiel an.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6", "O-O", "Bg4", "h3", "h5"]
  },
  {
    id: "ruy-lopez-schliemann",
    category: "1. e4 Klassisch",
    eco: "C63",
    name: "Spanisch: Schliemann-Gambit (3... f5?!)",
    reputation: "Zweifelhaft / Riskant",
    badge: "Zweifelhaft • Königsflügel offen",
    summary: "Schwarz greift e4 sofort mit 3... f5 an, schwächt aber die Diagonale a2-g8 und den eigenen König dauerhaft.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "f5", "Nc3", "fxe4", "Nxe4", "d5", "Nxe5", "dxe4", "Nxc6", "Qg5"]
  },
  {
    id: "ruy-lopez-bird",
    category: "1. e4 Klassisch",
    eco: "C61",
    name: "Spanisch: Bird-Verteidigung (3... Sd4?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • Schwacher d4-Bauer",
    summary: "Schwarz zieht denselben Springer zweimal und bleibt nach 4. Nxd4 exd4 auf einem leicht angreifbaren d4-Bauern sitzen.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nd4", "Nxd4", "exd4", "O-O", "Bc5", "d3", "c6", "Ba4", "Ne7"]
  },
  {
    id: "ruy-lopez-cozio",
    category: "1. e4 Klassisch",
    eco: "C60",
    name: "Spanisch: Cozio-Verteidigung (3... Sge7?!)",
    reputation: "Fragwürdig / Passiv",
    badge: "Fragwürdig • Läufer eingesperrt",
    summary: "Deckt Sc6, sperrt aber den eigenen Königsläufer f8 ein und überlässt Weiß ein müheloses Zentrum.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nge7", "Nc3", "g6", "d4", "exd4", "Nxd4", "Bg7"]
  },
  {
    id: "italian-giuoco-piano",
    category: "1. e4 Klassisch",
    eco: "C54",
    name: "Italienische Partie (Giuoco Piano)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Harmonisches Zentrum",
    summary: "Klassischer Aufbau mit c3 und d3/d4, Manövern des Springers über d2-f1-g3 und Druck auf f7.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "a6"]
  },
  {
    id: "italian-evans-gambit",
    category: "1. e4 Klassisch",
    eco: "C51",
    name: "Italienisch: Evans-Gambit (4. b4!)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Anerkannt • Romantischer Angriff",
    summary: "Weiß opfert den b-Bauern mit Tempo gegen Lc5, baut sofort c3 + d4 auf und überrennt das Zentrum.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O"]
  },
  {
    id: "italian-traxler",
    category: "1. e4 Klassisch",
    eco: "C57",
    name: "Traxler-Gegenangriff (4. Sg5 Lc5?!)",
    reputation: "Zweifelhaft / Taktische Falle",
    badge: "Zweifelhaft • Widerlegt durch 5. Lxf7+",
    summary: "Wildes Opfer auf f2, das bei ruhigem 5. Bxf7+! Ke7 6. Bd5! objektiv für Schwarz verloren geht.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Bxf7+", "Ke7", "Bd5", "Rf8", "O-O"]
  },
  {
    id: "damiano-defense",
    category: "1. e4 Klassisch",
    eco: "C40",
    name: "Damiano-Verteidigung (2... f6?!)",
    reputation: "Stark fragwürdig / Widerlegt",
    badge: "Widerlegt • 3. Sxe5! gewinnt",
    summary: "Der berühmteste Eröffnungsfehler: 2... f6 entblößt den König und verliert nach 3. Nxe5! fxe5 4. Qh5+ sofort.",
    moves: ["e4", "e5", "Nf3", "f6", "Nxe5", "fxe5", "Qh5+", "Ke7", "Qxe5+", "Kf7", "Bc4+", "d5", "Bxd5+"]
  },
  {
    id: "latvian-gambit",
    category: "1. e4 Klassisch",
    eco: "C40",
    name: "Lettisches Gambit (2... f5?!)",
    reputation: "Fragwürdig / Widerlegt",
    badge: "Fragwürdig • Königsstellung offen",
    summary: "Ein umgekehrtes Königsgambit mit einem Minder-Tempo – Weiß übernimmt mit 3. Nxe5! die volle Kontrolle.",
    moves: ["e4", "e5", "Nf3", "f5", "Nxe5", "Qf6", "d4", "d6", "Nc4", "fxe4", "Nc3", "Qg6"]
  },
  {
    id: "kings-gambit",
    category: "1. e4 Klassisch",
    eco: "C33",
    name: "Königsgambit (2. f4)",
    reputation: "Offbeat / Riskant",
    badge: "Riskant • Schwacher Königsflügel",
    summary: "Weiß opfert den f-Bauern für offene Linien, schwächt aber seinen eigenen König dauerhaft.",
    moves: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5"]
  },
  {
    id: "petrov-defense",
    category: "1. e4 Klassisch",
    eco: "C42",
    name: "Russische Verteidigung / Petrow (2... Sf6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Ultrafest",
    summary: "Symmetrischer Gegenschlag gegen e4 – eine der solidesten Verteidigungen auf Weltmeisterschaftsniveau.",
    moves: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5", "Bd3", "Nc6"]
  },
  {
    id: "scotch-game",
    category: "1. e4 Klassisch",
    eco: "C45",
    name: "Schottische Partie (3. d4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Sofortige Zentrumsöffnung",
    summary: "Weiß sprengt das Zentrum schon im 3. Zug, gewinnt Raum und zwingt Schwarz zu aktivem Figurenspiel.",
    moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7"]
  },
  {
    id: "french-advance",
    category: "1. e4 Klassisch",
    eco: "C02",
    name: "Französische Verteidigung (Vorstoßvariante)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Bauernketten-Kampf",
    summary: "Weiß gewinnt Raum mit e5, Schwarz attackiert die Kettenbasis d4 mit ...c5, ...Sc6 und ...Db6.",
    moves: ["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6", "a3", "c4"]
  },
  {
    id: "french-winawer",
    category: "1. e4 Klassisch",
    eco: "C18",
    name: "Französisch: Winawer-Variante (3... Bb4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Scharfe Asymmetrie",
    summary: "Schwarz tauscht auf c3, zertrümmert die weiße Struktur und greift g2 an, während Weiß am Königsflügel stürmt.",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7", "Qg4"]
  },
  {
    id: "french-tarrasch",
    category: "1. e4 Klassisch",
    eco: "C05",
    name: "Französisch: Tarrasch-Variante (3. Sd2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Vermeidet Fesselung",
    summary: "Weiß deckt e4 mit Sd2 statt Sc3, verhindert ...Lb4 und kann d4 jederzeit mit c3 stützen.",
    moves: ["e4", "e6", "d4", "d5", "Nd2", "Nf6", "e5", "Nfd7", "Bd3", "c5", "c3", "Nc6"]
  },
  {
    id: "french-wing-gambit",
    category: "1. e4 Klassisch",
    eco: "C00",
    name: "Französisches Flügelgambit (4. b4?!)",
    reputation: "Fragwürdig / Bauernverlust",
    badge: "Fragwürdig • Ohne Kompensation",
    summary: "Weiß opfert den b-Bauern am Damenflügel, Schwarz nimmt ruhig an und behauptet seinen Mehrbauern.",
    moves: ["e4", "e6", "Nf3", "d5", "e5", "c5", "b4", "cxb4", "a3", "Nc6", "axb4", "Bxb4"]
  },
  {
    id: "french-chigorin",
    category: "1. e4 Klassisch",
    eco: "C00",
    name: "Französisch: Chigorin-Aufbau (2. De2?!)",
    reputation: "Offbeat / Passiv",
    badge: "Offbeat • Blockiert Lf1",
    summary: "Weiß verhindert 2... d5 vorübergehend, sperrt aber seinen eigenen Königsläufer auf f1 ein.",
    moves: ["e4", "e6", "Qe2", "c5", "Nf3", "Nc6", "g3", "g6", "Bg2", "Bg7", "O-O", "Nge7"]
  },
  {
    id: "caro-kann-classical",
    category: "1. e4 Klassisch",
    eco: "B18",
    name: "Caro-Kann: Klassische Variante (4... Lf5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Ultrafeste Struktur",
    summary: "Schwarz entwickelt den weißfeldrigen Läufer außerhalb der Bauernkette nach f5 und erhält eine makellose Struktur.",
    moves: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"]
  },
  {
    id: "caro-kann-advance",
    category: "1. e4 Klassisch",
    eco: "B12",
    name: "Caro-Kann: Vorstoßvariante (3. e5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Raumvorteil",
    summary: "Weiß gewinnt Raum im Zentrum, Schwarz befreit zuerst seinen Läufer nach f5 und kontert mit ...c5.",
    moves: ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5", "Be3", "cxd4"]
  },
  {
    id: "caro-kann-panov",
    category: "1. e4 Klassisch",
    eco: "B14",
    name: "Caro-Kann: Panov-Angriff (4. c4)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Isolani-Druck",
    summary: "Weiß tauscht auf d5 und greift sofort mit c4 an – dynamisches Figurenspiel mit isoliertem Damenbauern.",
    moves: ["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6", "Nf3", "Bb4"]
  },
  {
    id: "caro-kann-hillbilly",
    category: "1. e4 Klassisch",
    eco: "B10",
    name: "Caro-Kann: Hillbilly-Angriff (2. Lc4?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • 2... d5! gewinnt Tempo",
    summary: "Weiß zieht den Läufer nach c4, doch Schwarz stößt sofort 2... d5! vor und gewinnt das Zentrum mit Tempo.",
    moves: ["e4", "c6", "Bc4", "d5", "exd5", "cxd5", "Bb3", "Nc6", "Nf3", "Nf6", "d4", "Bg4"]
  },
  {
    id: "scandinavian-main",
    category: "1. e4 Klassisch",
    eco: "B01",
    name: "Skandinavische Verteidigung (3... Da5)",
    reputation: "Anerkannte Sideline",
    badge: "Sofortige Klärung",
    summary: "Schwarz löst die Zentrumsspannung im 1. Zug auf und baut eine solide Caro-Kann-ähnliche Kette mit c6 und e6.",
    moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"]
  },
  {
    id: "scandinavian-qe5",
    category: "1. e4 Klassisch",
    eco: "B01",
    name: "Skandinavisch: Patzer-Schach (3... De5+?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • Dame wird gejagt",
    summary: "Das frühe Damenschach auf e5 kostet Schwarz nach 4. Be2 und Nf3 wertvolle Entwicklungszeit.",
    moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qe5+", "Be2", "Bg4", "d4", "Bxe2", "Ngxe2", "Qa5"]
  },

  // 1. d4 & FLANKENSPIELE
  {
    id: "qgd-tartakower",
    category: "1. d4 & Flanke",
    eco: "D58",
    name: "Damengambit Abgelehnt (Tartakower)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Strategischer Klassiker",
    summary: "Schwarz löst das Problem des eingesperrten Lc8 durch ...h6, ...b6 und Fianchetto auf b7.",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"]
  },
  {
    id: "slav-defense",
    category: "1. d4 & Flanke",
    eco: "D17",
    name: "Slawische Verteidigung (2... c6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Solides Zentrum + aktiver Lc8",
    summary: "Schwarz stützt d5 mit c6, hält die Diagonale für Lf5 offen und schlägt auf c4 im richtigen Moment.",
    moves: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6"]
  },
  {
    id: "qga-main",
    category: "1. d4 & Flanke",
    eco: "D27",
    name: "Angenommenes Damengambit (2... dxc4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Freies Figurenspiel",
    summary: "Schwarz gibt das Zentrum auf, entwickelt seine Figuren frei und kontert mit ...c5 gegen den weißen d4-Bauern.",
    moves: ["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4", "c5", "O-O", "a6"]
  },
  {
    id: "qgd-albin",
    category: "1. d4 & Flanke",
    eco: "D08",
    name: "Albin-Gegengambit (2... e5?!)",
    reputation: "Fragwürdig / Blitz-Falle",
    badge: "Fragwürdig • Lasker-Falle",
    summary: "Schwarz opfert einen Bauern für den Keil d4; mit 3. dxe5 d4 4. Nf3 Nc6 5. g3! widerlegt Weiß das Gambit sauber.",
    moves: ["d4", "d5", "c4", "e5", "dxe5", "d4", "Nf3", "Nc6", "g3", "Bg4", "Bg2", "Qd7"]
  },
  {
    id: "qgd-marshall-defense",
    category: "1. d4 & Flanke",
    eco: "D06",
    name: "Marshall-Verteidigung im DG (2... Sf6?!)",
    reputation: "Fragwürdig / Zentrumsverlust",
    badge: "Fragwürdig • Überlässt Weiß e4",
    summary: "Deckt d5 mit dem Springer statt mit einem Bauern – Weiß erhält nach 3. cxd5 Nxd5 4. Nf3 / e4 volles Zentrum.",
    moves: ["d4", "d5", "c4", "Nf6", "cxd5", "Nxd5", "Nf3", "Bf5", "Nbd2", "Nf6", "Qb3", "Qc8"]
  },
  {
    id: "qgd-chigorin",
    category: "1. d4 & Flanke",
    eco: "D07",
    name: "Chigorin-Verteidigung (2... Sc6?!)",
    reputation: "Offbeat / Zweifelhaft",
    badge: "Zweifelhaft • Blockiert c-Bauern",
    summary: "Schwarz entwickelt Sc6 vor c7-c6, gibt Weiß aber langfristig das Läuferpaar und die bessere Bauernstruktur.",
    moves: ["d4", "d5", "c4", "Nc6", "Nc3", "Nf6", "cxd5", "Nxd5", "Nf3", "Bg4", "e4", "Bxf3", "gxf3"]
  },
  {
    id: "qgd-baltic",
    category: "1. d4 & Flanke",
    eco: "D06",
    name: "Baltische Verteidigung (2... Lf5?!)",
    reputation: "Fragwürdig / Schwaches b7",
    badge: "Fragwürdig • 3. cxd5 Lxb1 4. Da4+!",
    summary: "Der frühe Läuferausflug lässt den Damenflügel ungedeckt und kostet nach 4. Qa4+ das Läuferpaar.",
    moves: ["d4", "d5", "c4", "Bf5", "cxd5", "Bxb1", "Qa4+", "Qd7", "Qxd7+", "Nxd7", "Rxb1"]
  },
  {
    id: "nimzo-indian",
    category: "1. d4 & Flanke",
    eco: "E46",
    name: "Nimzo-Indische Verteidigung (3... Lb4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Fesselung & e4-Kontrolle",
    summary: "Schwarz kontrolliert e4 durch die Fesselung auf c3 und setzt auf harmonische Entwicklung.",
    moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "e3", "O-O", "Bd3", "d5", "Nf3", "c5"]
  },
  {
    id: "kings-indian",
    category: "1. d4 & Flanke",
    eco: "E97",
    name: "Königsindische Verteidigung (Mar del Plata)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Kompromissloser Königsangriff",
    summary: "Weiß stürmt am Damenflügel (c5/b4), während Schwarz mit ...e5 und ...f5-f4 den weißen König attackiert.",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6"]
  },
  {
    id: "kings-indian-four-pawns",
    category: "1. d4 & Flanke",
    eco: "E76",
    name: "Königsindisch: Vierbauernangriff (5. f4)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Anerkannt • Maximaler Raum",
    summary: "Weiß besetzt c4, d4, e4 und f4 – gewaltige Raumdominanz, aber anfällig für den Gegenschlag ...c5!",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f4", "O-O", "Nf3", "c5", "d5", "e6"]
  },
  {
    id: "grunfeld-indian",
    category: "1. d4 & Flanke",
    eco: "D85",
    name: "Grünfeld-Indische Verteidigung (3... d5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Hypermoderne Zentrums-Sprengung",
    summary: "Schwarz überlässt Weiß ein breites Bauernzentrum, um es anschließend mit Lg7, c5 und Nc6 unter Beschuss zu nehmen.",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "d5", "cxd5", "Nxd5", "e4", "Nxc3", "bxc3", "Bg7", "Bc4", "c5"]
  },
  {
    id: "budapest-gambit",
    category: "1. d4 & Flanke",
    eco: "A52",
    name: "Budapester Gambit (2... e5?!)",
    reputation: "Offbeat / Riskant",
    badge: "Riskant • Bauernopfer",
    summary: "Schwarz opfert e5 für schnelle Figurenaktivität; Weiß gibt den Bauern kontrolliert zurück und behält Strukturvorteil.",
    moves: ["d4", "Nf6", "c4", "e5", "dxe5", "Ng4", "Bf4", "Nc6", "Nf3", "Bb4+", "Nbd2", "Qe7", "a3"]
  },
  {
    id: "englund-gambit",
    category: "1. d4 & Flanke",
    eco: "A40",
    name: "Englund-Gambit (1. d4 e5?!)",
    reputation: "Stark fragwürdig / Widerlegt",
    badge: "Widerlegt • Online-Trick",
    summary: "Spekuliert auf eine bekannte Damen-Falle auf b2, verliert aber gegen 6. Nc3! einen Bauern und jede Entwicklung.",
    moves: ["d4", "e5", "dxe5", "Nc6", "Nf3", "Qe7", "Bf4", "Qb4+", "Bd2", "Qxb2", "Nc3", "Bb4", "Rb1", "Qa3", "Nd5"]
  },
  {
    id: "london-system",
    category: "1. d4 & Flanke",
    eco: "D02",
    name: "Londoner System (3. Lf4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Solide Pyramide & e5-Kontrolle",
    summary: "Universeller, verlässlicher Aufbau mit c3-d4-e3, Lf4 und starkem Angriffspotenzial auf dem Königsflügel.",
    moves: ["d4", "d5", "Nf3", "Nf6", "Bf4", "c5", "e3", "Nc6", "c3", "e6", "Nbd2", "Bd6"]
  },
  {
    id: "jobava-london",
    category: "1. d4 & Flanke",
    eco: "D00",
    name: "Jobava-London (2. Sc3 & 3. Lf4)",
    reputation: "Offbeat / Zweischneidig",
    badge: "Offbeat • Blockiert c-Bauern",
    summary: "Aggressiver Aufbau mit Nb5-Drohungen, verzichtet aber auf den stabilisierenden Stützbauern c3.",
    moves: ["d4", "d5", "Nc3", "Nf6", "Bf4", "c5", "e3", "cxd4", "exd4", "a6", "Nf3", "Nc6"]
  },
  {
    id: "english-opening",
    category: "1. d4 & Flanke",
    eco: "A28",
    name: "Englische Eröffnung (Umgekehrtes Sizilianisch)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Flankenkontrolle & Fianchetto",
    summary: "Weiß spielt ein Sizilianisch mit einem vollen Mehrtempo und dominiert die lange Diagonale mit Lg2.",
    moves: ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"]
  },
  {
    id: "dutch-staunton-gambit",
    category: "1. d4 & Flanke",
    eco: "A83",
    name: "Staunton-Gambit gegen Holländisch (2. e4?!)",
    reputation: "Fragwürdig / Zweifelhaft",
    badge: "Fragwürdig • Bauernopfer",
    summary: "Weiß opfert e4 gegen 1... f5, doch Schwarz behauptet den Bauern mit 2... fxe4 3. Nc3 Nf6 4. Bg5 Nc6! mühelos.",
    moves: ["d4", "f5", "e4", "fxe4", "Nc3", "Nf6", "Bg5", "Nc6", "d5", "Ne5", "Qd4", "Nf7"]
  }
];

// ==========================================
// ... existing code ...
    16: { title: "9. h3 (Prophylaxe gegen Lg4)", explanation: "Verhindert die unangenehme Fesselung des Sf3 durch den gegnerischen Läufer." },
    17: { title: "9... Sb8! (Das Breyer-System)", explanation: "Ein geniales manöverartiges Konzept: Der Springer zieht nach d7, um den c5-Vorstoß vorzubereiten und Platz zu schaffen." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5", "Qxd8+", "Kxd8"], {
    5: {
      title: "3... Sf6 (Berliner Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die 'Berliner Mauer': Schwarz greift e4 an und strebt ein extrem zähes Endspiel mit Läuferpaar an.",
      drawbacks: [
        "Schwarz verzichtet auf das Rochaderecht (König landet auf d8) und nimmt Doppelbauern auf c6/c7 in Kauf.",
        "Weiß besitzt eine gesunde 4-gegen-3-Bauernmehrheit am Königsflügel für das Endspiel."
      ]
    }
  });

  // 2a. Ruy Lopez Recognized & Dubious Sidelines
  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5", "exd5", "Nxd5", "Nxe5", "Nxe5", "Rxe5", "c6"], {
    15: {
      title: "8... d5! (Marshall-Angriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Frank Marshalls berühmtes Bauernopfer! Schwarz öffnet die e-Linie und entfesselt beide Läufer sowie Dame und Springer auf den weißen König.",
      drawbacks: [
        "Schwarz ist dauerhaft einen Bauern im Rückstand – wenn Weiß alle Angriffswellen abwehrt, entscheidet der Mehrbauer im Endspiel."
      ]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6", "O-O", "Bg4", "h3", "h5"], {
    6: {
      title: "4. Lxc6 (Spanische Abtauschvariante)",
      reputation: "Anerkannte Sideline",
      explanation: "Bobby Fischers Spezialwaffe! Weiß ruiniert die schwarze Bauernstruktur und zielt auf ein Endspiel ab, in dem seine 4-gegen-3-Mehrheit am Königsflügel einen Freibauern bildet.",
      drawbacks: [
        "Weiß gibt schon im 4. Zug freiwillig sein starkes Läuferpaar auf.",
        "Schwarz erhält durch ...Bg4 und ...Qd7 / ...O-O-O aktives Figurenspiel auf offenen Linien."
      ]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "f5", "Nc3", "fxe4", "Nxe4", "d5", "Nxe5", "dxe4", "Nxc6", "Qg5"], {
    5: {
      title: "3... f5?! (Schliemann- / Jaenisch-Gambit)",
      reputation: "Zweifelhaft / Riskant",
      explanation: "Schwarz kontert am Flügel statt im Zentrum. Das führt zu wilden Taktiken, ist aber strategisch hoch riskant.",
      drawbacks: [
        "Der Zug 3... f5 schwächt die wichtige Diagonale a2-g8 und entblößt den schwarzen König vor der Rochade.",
        "Mit ruhigem 4. d3! oder 4. Nc3! behält Weiß strukturell einen klaren Vorteil."
      ],
      eval: 0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nd4", "Nxd4", "exd4", "O-O", "Bc5", "d3", "c6", "Ba4", "Ne7"], {
    5: {
      title: "3... Sd4?! (Bird-Verteidigung)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz bewegt den Springer im 3. Zug ein zweites Mal, um den spanischen Läufer sofort abzutauschen.",
      drawbacks: [
        "Verstößt gegen das Eröffnungsprinzip, dieselbe Figur zweimal zu ziehen, und kostet wertvolle Entwicklungszeit.",
        "Nach 4. Nxd4 exd4 wird der vorgeschobene Bauer auf d4 leicht durch c2-c3 untergraben und zur dauerhaften Schwäche."
      ],
      eval: 0.65
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nge7", "Nc3", "g6", "d4", "exd4", "Nxd4", "Bg7"], {
    5: {
      title: "3... Sge7?! (Cozio-Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Schwarz deckt seinen Springer auf c6 mit dem Königsspringer ab, um Doppelbauern zu vermeiden.",
      drawbacks: [
        "Blockiert den eigenen schwarzfeldrigen Läufer auf f8 und zwingt Schwarz zu einem langsamen Fianchetto.",
        "Weiß übernimmt mit 4. Nc3 und 5. d4 mühelos das gesamte Zentrum."
      ],
      eval: 0.7
    }
  });

  // 2b. Italian, Scotch, Petrov & Open Game Sidelines
  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "a6"], {
    6: { title: "4. c3 (Giuoco Piano Aufbau)", explanation: "Weiß bereitet d3/d4 vor und schafft ein Rückzugsfeld auf c2 für den Läufer." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O"], {
    6: {
      title: "4. b4! (Evans-Gambit)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Eines der berühmtesten Gambits der Schachgeschichte (u.a. von Kasparov gespielt). Weiß opfert den b-Bauern, um mit c3 und d4 sofort das Zentrum zu überrennen.",
      drawbacks: [
        "Weiß liegt dauerhaft einen Bauern zurück – gibt Schwarz den Bauern im richtigen Moment mit ...d6 und ...Bb6 zurück, entsteht ein ausgeglichenes Endspiel."
      ]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Bxf7+", "Ke7", "Bd5", "Rf8", "O-O"], {
    7: {
      title: "4... Lc5?! (Traxler-Gegenangriff)",
      reputation: "Zweifelhaft / Taktische Falle",
      explanation: "Statt 4... d5 zu spielen, ignoriert Schwarz den Angriff auf f7 und opfert selbst auf f2.",
      drawbacks: [
        "Schlägt Weiß nicht mit 5. Nxf7 (was in wilde Fallen führt), sondern ruhig mit 5. Bxf7+! Ke7 6. Bd5!, steht Weiß mit gesundem Mehrbauern klar auf Gewinn."
      ],
      eval: 1.1
    }
  });

  addPath(["e4", "e5", "Nf3", "f6", "Nxe5", "fxe5", "Qh5+", "Ke7", "Qxe5+", "Kf7", "Bc4+", "d5", "Bxd5+"], {
    3: {
      title: "2... f6?! (Damiano-Verteidigung)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Schwarz deckt e5 mit dem f-Bauern – ein fataler Fehler, der die Königsdiagonale e8-h5 aufreißt.",
      drawbacks: [
        "Widerlegt durch das Springeropfer 3. Nxe5! fxe5 4. Qh5+! (nach 4... g6 5. Qxe5+ gewinnt Weiß den Turm auf h8).",
        "Nach 4... Ke7 5. Qxe5+ Kf7 6. Bc4+ wird der schwarze König in der Brettmitte mattgesetzt."
      ],
      eval: 2.8
    }
  });

  addPath(["e4", "e5", "Nf3", "f5", "Nxe5", "Qf6", "d4", "d6", "Nc4", "fxe4", "Nc3", "Qg6"], {
    3: {
      title: "2... f5?! (Lettisches Gambit)",
      reputation: "Fragwürdig / Widerlegt",
      explanation: "Schwarz greift e4 sofort mit dem f-Bauern an, was einem Königsgambit mit einem Minder-Tempo entspricht.",
      drawbacks: [
        "Öffnet die Königsstellung viel zu früh; nach 3. Nxe5! Qf6 4. d4 d6 5. Nc4 fxe4 6. Nc3 hat Weiß riesigen Entwicklungsvorsprung."
      ],
      eval: 1.4
    }
  });

  addPath(["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5"], {
    2: {
      title: "2. f4 (Königsgambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Der Klassiker der Schachromantik: Weiß opfert den f-Bauern für schnelle Entwicklung und offene f-Linie.",
      drawbacks: [
        "Schwächt bereits im 2. Zug die eigene Königsstellung (Diagonale e1-h4).",
        "Gegen präzise Verteidigung wie 2... exf4 3. Nf3 d5! oder 2... d5! (Falkbeer-Gegengambit) erhält Schwarz bequemes Gegenspiel."
      ],
      eval: -0.25
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5", "Bd3", "Nc6"], {
    3: {
      title: "2... Sf6 (Russische Verteidigung / Petrow)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Eine der solidesten Eröffnungen der Welt: Schwarz greift sofort e4 an und neutralisiert weiße Angriffsversuche.",
      drawbacks: [
        "Sehr symmetrische Bauernstruktur – für Schwarz ist es schwer, gegen einen soliden Gegner auf Gewinn zu spielen."
      ]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7"], {
    4: {
      title: "3. d4 (Schottische Partie)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Strategischer Vorteil: Weiß sprengt das Zentrum im 3. Zug und erhält sofort freien Raum und offene Linien.",
      drawbacks: [
        "Weiß klärt die Zentrumsspannung sehr früh, sodass Schwarz im Zentrum keine dauerhaften Schwächen behält."
      ]
    }
  });

  // 2c. French Defense, Caro-Kann & Scandinavian Sidelines
  addPath(["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6", "a3", "c4"], {
    4: {
      title: "3. e5 (Französisch: Vorstoßvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fixiert das Zentrum und gewinnt Raum am Königsflügel. Schwarz greift sofort die Basis d4 mit ...c5 und ...Db6 an.",
      drawbacks: [
        "Das weiße Zentrum (d4/e5) ist unbeweglich und steht unter Dauerbeschuss durch ...c5, ...Nc6, ...Qb6 und ...f6."
      ]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7", "Qg4"], {
    5: {
      title: "3... Lb4 (Französisch: Winawer-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Eines der schärfsten Systeme im Schach: Schwarz tauscht auf c3 und greift die geschwächte Damenflügel-Struktur an, während Weiß mit Dg4 den Königsflügel stürmt.",
      drawbacks: [
        "Schwarz gibt seinen wichtigen schwarzfeldrigen Läufer ab, was auf den dunklen Feldern (insbesondere g7 und d6) Lücken hinterlässt."
      ]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nd2", "Nf6", "e5", "Nfd7", "Bd3", "c5", "c3", "Nc6"], {
    4: {
      title: "3. Sd2 (Französisch: Tarrasch-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß deckt e4 ohne Fesselung durch ...Lb4 zuzulassen und hält sich c2-c3 zum Stützen von d4 offen.",
      drawbacks: [
        "Der Springer auf d2 blockiert vorübergehend den eigenen Läufer auf c1 und übt weniger Druck auf d5 aus als 3. Nc3."
      ]
    }
  });

  addPath(["e4", "e6", "Nf3", "d5", "e5", "c5", "b4", "cxb4", "a3", "Nc6", "axb4", "Bxb4"], {
    6: {
      title: "4. b4?! (Französisches Flügelgambit)",
      reputation: "Fragwürdig / Bauernverlust",
      explanation: "Weiß versucht, den schwarzen c5-Bauern vom Angriff auf d4 abzulenken.",
      drawbacks: [
        "Schwarz nimmt mit 4... cxb4 ruhig an und entwickelt sich harmonisch – Weiß hat keine echte Kompensation für den verlorenen Bauern."
      ],
      eval: -0.6
    }
  });

  addPath(["e4", "e6", "Qe2", "c5", "Nf3", "Nc6", "g3", "g6", "Bg2", "Bg7", "O-O", "Nge7"], {
    2: {
      title: "2. De2?! (Chigorin-Aufbau gegen Französisch)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß verhindert 2... d5 wegen exd5, um eine Königsindisch-im-Anzug-Struktur aufzubauen.",
      drawbacks: [
        "Die Dame auf e2 blockiert den eigenen Läufer auf f1, sodass Weiß gezwungen ist, ihn über g3/Bg2 zu fianchettieren."
      ],
      eval: -0.1
    }
  });

  addPath(["e4", "c6", "Bc4", "d5", "exd5", "cxd5", "Bb3", "Nc6", "Nf3", "Nf6", "d4", "Bg4"], {
    2: {
      title: "2. Lc4?! (Caro-Kann: Hillbilly-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß entwickelt den Läufer aggressiv nach c4, übersieht aber, dass Schwarz ohnehin ...d5 spielen wollte.",
      drawbacks: [
        "Schwarz spielt sofort 2... d5!, gewinnt ein volles Entwicklungstempo gegen den Läufer und übernimmt die Zentrumsdominanz."
      ],
      eval: -0.45
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"], {
    1: {
      title: "1... d5 (Skandinavische Verteidigung)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz fordert e4 im ersten Zug heraus und baut nach 3... Da5 eine extrem solide Caro-Kann-ähnliche Bauernkette auf.",
      drawbacks: [
        "Die frühe Damenentwicklung erlaubt Weiß nach 3. Nc3 einen kostenlosen Entwicklungszug mit Tempo."
      ]
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qe5+", "Be2", "Bg4", "d4", "Bxe2", "Ngxe2", "Qa5"], {
    5: {
      title: "3... De5+?! (Skandinavisch: Patzer-Schach)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz gibt ein scheinbar aktives Schach im Zentrum, statt die Dame nach a5 oder d6 zurückzuziehen.",
      drawbacks: [
        "Nach 4. Be2 und später Nf3 / d4 wird die Dame auf e5 erneut zum Angriffsziel und verliert weitere Entwicklungstempi."
      ],
      eval: 0.75
    }
  });

  // 3. Queen's Gambit Declined - Tartakower, Slav, QGA & Dubious Gambits
// ... existing code ...
  addPath(["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6"], {
    7: { title: "4... dxc4 (Hauptvariante Slawisch)", explanation: "Schwarz nimmt auf c4 und entwickelt den Läufer aktiv nach f5, nachdem Weiß mit a4 den Vorstoß ...b5 verhindert hat." }
  });

  addPath(["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4", "c5", "O-O", "a6"], {
    3: {
      title: "2... dxc4 (Angenommenes Damengambit)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz nimmt den Bauern an, hält ihn aber nicht fest, sondern sprengt das weiße Zentrum mit ...c5 und ...a6/...b5.",
      drawbacks: [
        "Schwarz gibt die direkte Kontrolle über d5 ab und erlaubt Weiß zunächst freie Entwicklung im Zentrum."
      ]
    }
  });

  addPath(["d4", "d5", "c4", "e5", "dxe5", "d4", "Nf3", "Nc6", "g3", "Bg4", "Bg2", "Qd7"], {
    3: {
      title: "2... e5?! (Albin-Gegengambit)",
      reputation: "Fragwürdig / Blitz-Falle",
      explanation: "Schwarz opfert einen Bauern, um einen lästigen Keil auf d4 einzutreiben (und hofft auf die berühmte Lasker-Falle mit Unterverwandlung in einen Springer).",
      drawbacks: [
        "Wenn Weiß den Keil auf d4 ruhig ignoriert und mit 4. Nf3 Nc6 5. g3! Bg2 fianchettiert, verpufft der schwarze Angriff und der Mehrbauer entscheidet."
      ],
      eval: 0.85
    }
  });

  addPath(["d4", "d5", "c4", "Nf6", "cxd5", "Nxd5", "Nf3", "Bf5", "Nbd2", "Nf6", "Qb3", "Qc8"], {
    3: {
      title: "2... Sf6?! (Marshall-Verteidigung im Damengambit)",
      reputation: "Fragwürdig / Zentrumsverlust",
      explanation: "Schwarz deckt d5 mit dem Springer statt mit 2... e6 oder 2... c6.",
      drawbacks: [
        "Nach 3. cxd5 Nxd5 verliert Schwarz den letzten Zentrumsbauern und Weiß kann mit 4. Nf3 und e2-e4 ein übermächtiges Zentrum errichten."
      ],
      eval: 0.9
    }
  });

  addPath(["d4", "d5", "c4", "Nc6", "Nc3", "Nf6", "cxd5", "Nxd5", "Nf3", "Bg4", "e4", "Bxf3", "gxf3"], {
    3: {
      title: "2... Sc6?! (Chigorin-Verteidigung)",
      reputation: "Offbeat / Zweifelhaft",
      explanation: "Schwarz setzt auf schnelle Figurenaktivität statt auf Bauernketten.",
      drawbacks: [
        "Der Springer auf c6 blockiert den wichtigen c-Bauern (kein ...c6 oder ...c5 möglich).",
        "Weiß erhält in fast allen Varianten das starke Läuferpaar und die bessere Bauernstruktur."
      ],
      eval: 0.65
    }
  });

  addPath(["d4", "d5", "c4", "Bf5", "cxd5", "Bxb1", "Qa4+", "Qd7", "Qxd7+", "Nxd7", "Rxb1"], {
    3: {
      title: "2... Lf5?! (Baltische Verteidigung)",
      reputation: "Fragwürdig / Schwaches b7",
      explanation: "Schwarz entwickelt seinen Damenläufer sofort vor ...e6, lässt aber die Damenflügel-Diagonale ungeschützt.",
      drawbacks: [
        "Nach 3. cxd5 Bxb1 4. Qa4+! muss Schwarz die Damen tauschen und verliert das Läuferpaar sowie Kontrolle über das Zentrum."
      ],
      eval: 0.75
    }
  });

  // 4. King's Indian, Nimzo-Indian, Grünfeld, London & English
// ... existing code ...
  addPath(["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"], {
    0: { title: "1. c4 (Englische Eröffnung)", explanation: "Kontrolliert d5 von der Flanke und führt zu einem umgekehrten Sizilianisch mit Mehrtempo für Weiß." }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f4", "O-O", "Nf3", "c5", "d5", "e6"], {
    8: {
      title: "5. f4 (Königsindisch: Vierbauernangriff)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß erobert maximalen Raum mit c4, d4, e4 und f4.",
      drawbacks: [
        "Das breite Bauernzentrum ist überdehnt und wird von Schwarz sofort mit 6... c5! und ...e6 untergraben."
      ]
    }
  });

  addPath(["d4", "Nf6", "c4", "e5", "dxe5", "Ng4", "Bf4", "Nc6", "Nf3", "Bb4+", "Nbd2", "Qe7", "a3"], {
    3: {
      title: "2... e5?! (Budapester Gambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Schwarz opfert den e-Bauern, um den Springer nach g4 zu bringen und e5 mit aktiven Figuren zurückzuerobern.",
      drawbacks: [
        "Gegen ruhiges 3. dxe5 Ng4 4. Bf4 Nc6 5. Nf3 Bb4+ 6. Nbd2 gibt Weiß den Bauern bei Bedarf zurück und behält das Läuferpaar sowie strukturellen Vorteil."
      ],
      eval: 0.55
    }
  });

  addPath(["d4", "e5", "dxe5", "Nc6", "Nf3", "Qe7", "Bf4", "Qb4+", "Bd2", "Qxb2", "Nc3", "Bb4", "Rb1", "Qa3", "Nd5"], {
    1: {
      title: "1... e5?! (Englund-Gambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Ein berüchtigter Online-Trick: Schwarz opfert e5 und lockt die weiße Dame/Läufer nach d2, um mit ...Qb4+ und ...Qxb2 zuzuschlagen.",
      drawbacks: [
        "Kennt Weiß 6. Nc3! Bb4 7. Rb1 Qa3 8. Nd5!, bleibt Weiß einen klaren Bauern vorn und droht gleichzeitig Sxc7+ und Txb4."
      ],
      eval: 1.85
    }
  });

  addPath(["d4", "d5", "Nc3", "Nf6", "Bf4", "c5", "e3", "cxd4", "exd4", "a6", "Nf3", "Nc6"], {
    2: {
      title: "2. Sc3 (Jobava-London)",
      reputation: "Offbeat / Zweischneidig",
      explanation: "Aggressivere Variante des Londoner Systems: Weiß droht Nb5 mit Angriff auf c7 und bereitet e4 oder g4 vor.",
      drawbacks: [
        "Der Springer auf c3 blockiert den c-Bauern – Weiß kann keine solide Pyramide c3-d4-e3 mehr aufbauen, wodurch das Zentrum gegen ...c5 anfälliger wird."
      ],
      eval: 0.0
    }
  });

  addPath(["d4", "f5", "e4", "fxe4", "Nc3", "Nf6", "Bg5", "Nc6", "d5", "Ne5", "Qd4", "Nf7"], {
    2: {
      title: "2. e4?! (Staunton-Gambit gegen Holländisch)",
      reputation: "Fragwürdig / Zweifelhaft",
      explanation: "Weiß opfert sofort den e-Bauern, um die geschwächte Königsdiagonale des Holländers anzugreifen.",
      drawbacks: [
        "Mit 2... fxe4 3. Nc3 Nf6 4. Bg5 Nc6! gibt Schwarz den Bauern nicht zurück, sondern behält ein felsenfestes Zentrum und einen gesunden Mehrbauern."
      ],
      eval: -0.45
    }
  });

  // 5. Caro-Kann Classical
// ... existing code ...
const THEORY_ARROW_COLORS = [
  "rgba(34, 197, 94, 0.95)",   // 1st / Main move: Green (#22c55e)
  "rgba(59, 130, 246, 0.85)",   // 2nd / Sideline 1: Blue (#3b82f6)
  "rgba(249, 115, 22, 0.85)",   // 3rd / Sideline 2: Orange (#f97316)
  "rgba(168, 85, 247, 0.85)"    // 4th / Sideline 3: Purple (#a855f7)
];
const MASTER_GAME_ARROW_COLOR = "rgba(239, 68, 68, 0.95)"; // Bright Red (#ef4444)

// ==========================================
// 6. SMART INFO PANEL COMPONENT
// ==========================================

const SmartInfoPanel = ({ 
  currentNode, 
  onSelectMove, 
  activeMasterGame, 
  masterGameIndex, 
  onSelectMasterGame, 
  onNextMasterMove, 
  onPrevMasterMove, 
  onExitMasterGame,
  masterMoveNotice 
}) => {
  const [activeTab, setActiveTab] = useState('explanation');

  const data = currentNode?.encyclopediaData;
  const availableMoves = Object.keys(currentNode?.children || {});

  const isMasterFinished = activeMasterGame && masterGameIndex >= activeMasterGame.moves.length;
  const currentMasterComment = activeMasterGame?.comments?.[masterGameIndex];

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col h-full w-full">
// ... existing code ...
        <button
          onClick={() => setActiveTab('games')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 relative whitespace-nowrap ${
            activeTab === 'games' || activeMasterGame
              ? 'border-red-500 text-red-400 bg-red-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Partien</span>
          {activeMasterGame && (
            <span className="w-2 h-2 rounded-full bg-red-500 absolute top-2 right-1.5 animate-ping"></span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('arrows')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'arrows'
              ? 'border-sky-400 text-sky-300 bg-sky-950/30'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Pfeilfarben</span>
        </button>
      </div>

      {/* Content Area */}
      <div className="p-5 flex-1 overflow-y-auto space-y-5 text-sm">
        
        {/* TAB 1: Sinn & Strategie */}
        {activeTab === 'explanation' && (
          <div className="space-y-4">
            {!data ? (
              <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl text-xs text-slate-300 leading-relaxed space-y-3">
                {activeMasterGame ? (
                  <p>Du befindest dich im <strong>Meisterpartien-Modus</strong> ({activeMasterGame.title}). Folge den roten Pfeilen auf dem Brett!</p>
                ) : (
                  <p>Diese Stellung weicht vom hinterlegten Eröffnungsbuch ab. Nutze den Button <strong>„Zurück“</strong>, um zu den farbigen Theorie-Pfeilen zurückzukehren, oder wähle oben im <strong>Eröffnungs-Atlas</strong> eine Variante aus.</p>
                )}
              </div>
            ) : (
              <>
                <div>
                  <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                    Strategische Erklärung
                  </h4>
                  <p className="text-slate-200 bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50 text-xs leading-relaxed whitespace-pre-line">
                    {data.explanation}
                  </p>
                </div>
                {data.pawnStructure && (
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                      Bauernstruktur
                    </h4>
                    <p className="text-slate-300 bg-slate-800/30 p-3.5 rounded-xl border border-slate-800 text-xs leading-relaxed">
                      {data.pawnStructure}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: Sidelines & Alternativen */}
// ... existing code ...
              if (entries.length === 0) {
                return (
                  <div className="text-xs text-slate-400 italic bg-slate-800/30 p-4 rounded-xl border border-slate-800 space-y-2">
                    <p>Ende dieser tiefen Buch-Linie erreicht. Du kannst jetzt frei weiterziehen oder oben im <strong>Eröffnungs-Atlas</strong> eine weitere Sideline auswählen!</p>
                  </div>
                );
              }

              return (
// ... existing code ...
            </div>
          </div>
        )}

        {/* TAB 5: PFEILFARBEN & BRETT-LEGENDE */}
        {activeTab === 'arrows' && (
          <div className="space-y-4">
            <div className="bg-slate-800/60 border border-slate-700/70 p-3.5 rounded-xl space-y-1.5">
              <h4 className="text-xs font-extrabold text-sky-300 flex items-center space-x-1.5">
                <Palette className="w-4 h-4 text-sky-400" />
                <span>Bedeutung aller Pfeilfarben auf dem Brett</span>
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Die farbigen Pfeile zeigen dir sofort, welche Züge an dieser Stelle im Theoriebuch hinterlegt sind und welche Rolle sie spielen:
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="bg-emerald-950/30 border border-emerald-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-emerald-500 flex-shrink-0 mt-0.5 shadow-md shadow-emerald-500/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-emerald-300">Grüner Pfeil – Hauptzug (Mainline)</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Der objektiv stärkste und von Großmeistern am häufigsten gespielte Theoriezug in dieser Stellung.
                  </p>
                </div>
              </div>

              <div className="bg-blue-950/30 border border-blue-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-blue-500 flex-shrink-0 mt-0.5 shadow-md shadow-blue-500/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-blue-300">Blauer Pfeil – 1. Nebenvariante (Sideline)</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Die wichtigste anerkannte Alternative zum Hauptzug – oft genutzt, um den Gegner aus seiner Hauptvorbereitung zu locken.
                  </p>
                </div>
              </div>

              <div className="bg-orange-950/30 border border-orange-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-orange-500 flex-shrink-0 mt-0.5 shadow-md shadow-orange-500/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-orange-300">Oranger Pfeil – 2. Nebenvariante (Sideline)</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Eine weitere interessante Fortsetzung mit eigenem strategischem Charakter oder scharfem Überraschungswert.
                  </p>
                </div>
              </div>

              <div className="bg-purple-950/30 border border-purple-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-purple-500 flex-shrink-0 mt-0.5 shadow-md shadow-purple-500/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-purple-300">Lila Pfeil – 3. Nebenvariante / Offbeat & Fallen</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Weitere Buch-Fortsetzungen, seltene Offbeat-Systeme oder zweifelhafte Fallen. Die genauen Nachteile und Widerlegungen findest du im Reiter <strong>Taktik</strong>.
                  </p>
                </div>
              </div>

              <div className="bg-red-950/30 border border-red-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-red-500 flex-shrink-0 mt-0.5 shadow-md shadow-red-500/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-red-300">Roter Pfeil – Meisterpartie-Zug (Partien-Modus)</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Erscheint ausschließlich, wenn du im Tab <strong>Partien</strong> eine historische Großmeisterpartie nachspielst, und zeigt exakt den gespielten Meisterzug.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/40 border border-slate-800 p-3.5 rounded-xl space-y-2">
              <h5 className="text-[10px] uppercase tracking-widest text-slate-400 font-extrabold">
                Markierungen beim Antippen einer Figur
              </h5>
              <div className="flex items-center space-x-2 text-xs text-slate-300">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                <span><strong>Grüner Punkt:</strong> Erlaubtes freies Zielfeld</span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-slate-300">
                <span className="w-3 h-3 rounded-full border-2 border-red-500 inline-block"></span>
                <span><strong>Roter Ring:</strong> Erlaubter Schlagzug</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

// ==========================================
// ... existing code ...
            {/* Color Arrow Legend Indicator */}
            {showArrows && (
              <div className="flex items-center space-x-2 sm:space-x-3 text-[11px] font-medium text-slate-400">
                {activeMasterGame ? (
                  <div className="flex items-center space-x-1.5 bg-red-950/60 border border-red-800/60 px-2 py-0.5 rounded text-red-300 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                    <span>Nur Meisterzug (Rot)</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center space-x-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <span>Hauptzug</span>
                    </div>
                    {Object.keys(currentNode?.children || {}).length > 1 && (
                      <div className="flex items-center space-x-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                        <span>Nebenvariante</span>
                      </div>
                    )}
                    {Object.keys(currentNode?.children || {}).length > 2 && (
                      <div className="hidden sm:flex items-center space-x-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Interactive Chessboard */}
// ... existing code ...
        {/* Right Info Column */}
        <div className="w-full lg:w-[480px] h-[560px] lg:h-[640px] flex-shrink-0">
          <SmartInfoPanel 
            currentNode={currentNode} 
            onSelectMove={handleSelectBookMove}
            activeMasterGame={activeMasterGame}
            masterGameIndex={masterGameIndex}
            onSelectMasterGame={startMasterGame}
            onNextMasterMove={nextMasterMove}
            onPrevMasterMove={prevMasterMove}
            onExitMasterGame={exitMasterGame}
            masterMoveNotice={masterMoveNotice}
          />
        </div>

      </main>
// ... existing code ...