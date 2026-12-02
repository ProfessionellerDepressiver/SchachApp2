import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import {
  BookOpen,
  GitBranch,
  Crosshair,
  Trophy,
  RotateCcw,
  Undo2,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  CheckCircle2,
  Info,
  Volume2,
  VolumeX,
  Compass,
  Repeat,
  Layers,
  Search,
  Award,
  Palette,
  Cpu,
  Activity,
  Zap,
  X
} from 'lucide-react';

// ==========================================
// 1. AUDIO SYNTHESIZER (WEB AUDIO API)
// ==========================================
const playChessSound = (type, muted) => {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'capture') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'check') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(680, now + 0.08);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  } catch (e) {
    // Audio optional
  }
};

// ==========================================
// 2. CORE POSITION ENCYCLOPEDIA (KEY POSITIONS)
// ==========================================
const CORE_ENCYCLOPEDIA = {
  // Startstellung
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1": {
    name: "Ausgangsstellung",
    explanation: "Die Partie beginnt. Beide Seiten kämpfen um die Kontrolle des Zentrums (e4, d4, e5, d5), schnelle Entwicklung der Leichtfiguren (Springer & Läufer) und die Sicherheit des Königs durch die Rochade.",
    strategicGoals: [
      "Kontrolle der vier Zentrums-Felder.",
      "Leichtfiguren (Springer vor Läufern) ins Spiel bringen.",
      "Frühzeitig rochieren, um den König in Sicherheit zu bringen."
    ],
    tacticalMotifs: ["Zentrumskontrolle", "Entwicklungsvorsprung"],
    pawnStructure: "Symmetrische Grundstruktur; keine Schwächen.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "e4": "Königsbauerneröffnung – führt zu offenen, taktischen Partien und dem großen Sizilianisch-Komplex.",
      "d4": "Damenbauerneröffnung – führt zu strategischen, positionellen Strukturen.",
      "c4": "Englische Eröffnung – hypermoderne Kontrolle von d5 von der Flanke.",
      "Nf3": "Réti-Eröffnung / Königsindischer Angriff – hochflexibel ohne frühe Bauernfestlegung.",
      "f4": "Bird-Eröffnung – umgekehrtes Holländisch mit Kontrolle über e5.",
      "b3": "Larsen-Eröffnung – Fianchetto auf b2 mit Druck auf e5.",
      "b4": "Sokolsky / Orang-Utan (Fragwürdig) – überlässt Schwarz das Zentrum.",
      "g4": "Grob-Angriff (Stark fragwürdig / Widerlegt) – schwächt den eigenen Königsflügel sofort."
    }
  },

  // 1. e4
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": {
    name: "1. e4 - Königsbauerneröffnung",
    explanation: "Bobby Fischers Lieblingszug ('Best by test'). Weiß besetzt sofort das Zentrum, kontrolliert d5 und f5 und öffnet Diagonalen für die Dame und den weißfeldrigen Läufer.",
    strategicGoals: [
      "Schnelle Besetzung des Zentrums mit d4 vorbereiten.",
      "Königsflügel für schnelle kurze Rochade entwickeln."
    ],
    tacticalMotifs: ["Schnelle Entwicklung", "Angriff auf f7 vorbereiten"],
    pawnStructure: "Weißer e4-Bauer vs. diverse schwarze Strukturen.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c5": "Sizilianische Verteidigung – asymmetrisch und kampfbetont (höchste Gewinnquote für Schwarz).",
      "e5": "Offene Partie (Spanisch, Italienisch, Schottisch, Petrow).",
      "e6": "Französische Verteidigung – solide Bauernkette d5/e6.",
      "c6": "Caro-Kann Verteidigung – ultrafeste Struktur mit aktivem Läufer f5.",
      "d5": "Skandinavische Verteidigung – löst die Zentrumsspannung sofort auf.",
      "d6": "Pirc-Verteidigung – hypermodernes Fianchetto auf g7.",
      "g6": "Moderne Verteidigung – maximale Flexibilität ohne sofortiges Sf6.",
      "Nf6": "Aljechin-Verteidigung – lockt die weißen Zentrumsbauern vor.",
      "b6": "Owens Verteidigung (Fragwürdig) – gibt Weiß mühelos das volle Zentrum."
    }
  },

  // 1. e4 c5 (Sizilianisch)
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2": {
    name: "Sizilianische Verteidigung (1... c5)",
    explanation: "Die schärfste und kämpferischste Antwort auf 1. e4. Schwarz bekämpft das Zentrum asymmetrisch von der Flanke (Kontrolle über d4) und tauscht nach 2. Nf3 ... 3. d4 cxd4 einen Flügelbauern gegen einen weißen Zentrumsbauern.",
    strategicGoals: [
      "Schwarz: Halboffene c-Linie nutzen, am Damenflügel expandieren (...a6, ...b5) und im Zentrum mit ...d5 oder ...e5 kontern.",
      "Weiß: Raumvorteil im Zentrum nutzen, Figuren schnell entwickeln und oft einen Königsangriff starten."
    ],
    tacticalMotifs: ["Asymmetrischer Kampf", "Gegenspiel auf der c-Linie", "Zentrumshebel ...d5"],
    pawnStructure: "Asymmetrisch: Schwarz hat nach ...cxd4 eine Bauernmehrheit im Zentrum (d- & e-Bauer).",
    famousGames: ["Fischer vs. Najdorf, Varna 1962", "Kasparov vs. Topalov, Wijk aan Zee 1999"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Nf3": "Offenes Sizilianisch (Hauptzug) – bereitet 3. d4 vor.",
      "Nc3": "Geschlossenes Sizilianisch / Grand-Prix-Angriff – positionell oder Königsangriff ohne frühes d4.",
      "c3": "Alapin-Variante – bereitet ein direktes d4-Zentrum vor und umgeht alle offenen Theorien.",
      "d4": "Smith-Morra-Gambit (2. d4 cxd4 3. c3) – scharfes Bauernopfer für schnelles Figurenspiel.",
      "b4": "Flügelgambit / Wing Gambit (Fragwürdig) – wird durch 2... cxb4 3. a3 d5! widerlegt.",
      "Bc4": "Bowdler-Angriff (Fragwürdig) – beißt nach 2... e6 auf Granit.",
      "b3": "Snyder-Variante (Offbeat) – Fianchetto auf b2.",
      "a3": "Mengarini-Variante (Fragwürdig) – Tempoverlust im 2. Zug.",
      "c4": "Staunton-Cochrane (Fragwürdig) – schwächt das Schlüsselfeld d4 dauerhaft.",
      "f4": "McDonnell-Angriff (Fragwürdig) – erlaubt sofort 2... d5!.",
      "Ne2": "Keres-System (Offbeat) – blockiert vorübergehend den Läufer f1."
    }
  },

  // 1. e4 c5 2. Nf3
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2": {
    name: "Offenes Sizilianisch: 2. Sf3",
    explanation: "Weiß entwickelt den Königsspringer und bereitet den zentralen Vorstoß 3. d4 vor. Schwarz entscheidet sich nun für eines der großen Sizilianisch-Systeme (2... d6, 2... Nc6, 2... e6) oder eine der vielen Nebenvarianten.",
    strategicGoals: [
      "Weiß: Mit 3. d4 das Zentrum öffnen und Entwicklungsvorsprung erzielen.",
      "Schwarz: Das System wählen (Najdorf/Drache mit 2... d6, Sveshnikov/Kalashnikov mit 2... Nc6, Kan/Taimanov mit 2... e6)."
    ],
    tacticalMotifs: ["Zentrumsöffnung d4", "Kontrolle über d5"],
    pawnStructure: "Offene oder halboffene Struktur je nach 3. Zug.",
    famousGames: ["Kasparov vs. Karpov WM-Kämpfe"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "d6": "Führt zu Najdorf, Drache, Scheveningen, Richter-Rauzer oder Moskauer Variante (3. Bb5+).",
      "Nc6": "Führt zu Sveshnikov, Kalashnikov, Beschleunigtem Drachen oder Rossolimo (3. Bb5).",
      "e6": "Führt zu Taimanov, Kan (Paulsen) oder Vierspringer-Sizilianisch.",
      "Nf6": "Nimzowitsch-Sizilianisch (Fragwürdig) – führt nach 3. e5 Nd5 4. Nc3 e6 5. Nxd5 exd5 zu einem isolierten d5-Bauern.",
      "a6": "O'Kelly-Variante (Offbeat) – wird durch 3. c4! oder 3. c3! entschärft.",
      "g6": "Hyper-Beschleunigter Drache (Fragwürdig) – erlaubt Weiß sofort 3. d4 cxd4 4. Qxd4!.",
      "b6": "Katalimov-Variante (Fragwürdig) – gibt Weiß mühelos Raum und Entwicklung.",
      "e5": "Jalalabad-Variante (Stark fragwürdig) – wird durch 3. Nxe5! sofort bestraft."
    }
  },

  // 1. e4 c5 2. Nc3 (Geschlossenes Sizilianisch)
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2": {
    name: "Geschlossenes Sizilianisch (2. Sc3)",
    explanation: "Weiß verzichtet auf ein frühes d4, umgeht alle Najdorf-, Drachen- und Sveshnikov-Bücher und baut stattdessen mit g3, Lg2, d3, f4 und Sf3 einen planmäßigen Königsangriff auf.",
    strategicGoals: [
      "Weiß: Fianchetto Lg2, f4-f5 Königsflügel-Sturm oder flexibler d4-Hebel (Chameleon).",
      "Schwarz: Am Damenflügel mit ...Nc6, ...g6, ...Bg7, ...Rb8 und ...b5-b4 Gegenspiel starten."
    ],
    tacticalMotifs: ["Königsflügel-Sturm f4-f5", "Damenflügel-Minoritätsangriff ...b5-b4"],
    pawnStructure: "Geschlossenes Zentrum; entgegengesetzte Flügelangriffe.",
    famousGames: ["Spassky vs. Geller, Kandidatenmatch 1968", "Short Meisterpartien"],
    engineEvaluation: +0.15,
    sidelineNotes: {
      "Nc6": "Hauptzug – entwickelt den Springer und kontrolliert d4.",
      "e6": "Flexibler Aufbau – Schwarz hält sich ...d5 im einem Zug offen.",
      "d6": "Solideste Struktur gegen den Grand-Prix-Angriff."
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
      "Nc3": "Jobava-London / Veresov-Aufbau (Offbeat) – blockiert den eigenen c-Bauern.",
      "e4": "Blackmar-Diemer-Gambit (Fragwürdig) – spekulatives Bauernopfer."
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

  // 1. d4 Nf6
  "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2": {
    name: "Indische Verteidigungen (1... Sf6)",
    explanation: "Hypermoderner Ansatz: Schwarz entwickelt sofort den Springer, verhindert 2. e4 und hält sich alle Bauernstrukturen (Nimzo-Indisch, Königsindisch, Grünfeld, Katalanisch, Benoni) offen.",
    strategicGoals: [
      "Weiß: Mit 2. c4 Raum am Damenflügel besetzen oder mit 2. Nf3 / 2. Bg5 ruhig aufbauen.",
      "Schwarz: Zentrum aus der Ferne mit Figuren und Fianchetto kontrollieren."
    ],
    tacticalMotifs: ["Verhinderung des direkten e4-Zentrums"],
    pawnStructure: "Flexibel, oft fianchettiert Schwarz einen Läufer (g6 oder b6).",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c4": "Der konsequenteste Zug, greift nach mehr Raum und bereitet Nc3 vor.",
      "Nf3": "Solider Aufbau (z.B. London System oder Torre-Angriff).",
      "Bg5": "Trompowsky-Angriff – umgeht sämtliche Indischen Hauptvarianten."
    }
  },

  // 1. d4 Nf6 2. c4
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2": {
    name: "Indische Systeme: 2. c4",
    explanation: "Weiß besetzt mit c4 Raum am Damenflügel und bereitet Nc3 + e4 vor. Schwarz entscheidet sich jetzt zwischen dem strategischen 2... e6 (Nimzo-/Damenindisch/Katalanisch), dem dynamischen 2... g6 (Königsindisch/Grünfeld) oder riskanten Gambits wie 2... e5 (Budapester Gambit).",
    strategicGoals: [
      "Weiß: Zentrum mit Sc3 und e4 ausbauen.",
      "Schwarz: Mit 2... e6 oder 2... g6 hypermoderne Kontrolle über das Zentrum ausüben."
    ],
    tacticalMotifs: ["Kampf um e4 und d5"],
    pawnStructure: "Asymmetrische Indische Grundstruktur.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "e6": "Führt zur hochangesehenen Nimzo-Indischen, Damenindischen oder Katalanischen Verteidigung.",
      "g6": "Führt zur Königsindischen oder Grünfeld-Indischen Verteidigung.",
      "e5": "Budapester Gambit (Offbeat / Riskant) – Bauernopfer für schnelles Figurenspiel.",
      "c5": "Benoni- oder Benko-Gambit-Struktur."
    }
  },

  // 1. c4 (Englisch)
  "rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3 0 1": {
    name: "1. c4 - Englische Eröffnung",
    explanation: "Hypermoderne Flankeneröffnung: Weiß kontrolliert d5 von der Seite und spielt nach 1... e5 eine Sizilianische Verteidigung mit einem vollen Mehrtempo.",
    strategicGoals: [
      "Kontrolle über das Schlüsselfeld d5 (oft kombiniert mit g3 und Lg2).",
      "Flexible Zugumstellungen in Damengambit oder Réti."
    ],
    tacticalMotifs: ["Druck auf der langen Diagonale h1-a8"],
    pawnStructure: "Asymmetrische Flankenstruktur.",
    famousGames: ["Botwinnik Meisterpartien", "Carlsen Meisterpartien"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "e5": "Umgekehrtes Sizilianisch – der dynamischste Gegenschlag im Zentrum."
    }
  },

  // 1. Nf3 (Réti / KIA)
  "rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1": {
    name: "1. Sf3 - Réti- & Königsindischer Angriff",
    explanation: "Ein hochflexibler hypermoderner Eröffnungszug. Weiß entwickelt sofort den Königsspringer, kontrolliert e5 und d4 und hält sich alle Bauernstrukturen (c4, d4 oder g3/Lg2) offen.",
    strategicGoals: [
      "Kontrolle über e5 und d4 ohne frühe Festlegung der eigenen Bauern.",
      "Übergang in Réti (2. c4), Königsindischen Angriff (2. g3) oder Damengambit."
    ],
    tacticalMotifs: ["Zugumstellungen nutzen", "Fianchetto-Druck auf der langen Diagonale"],
    pawnStructure: "Flexibel; wird erst im 2. oder 3. Zug definiert.",
    famousGames: ["Réti vs. Capablanca, New York 1924", "Fischer Meisterpartien im KIA"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d5": "Klassische Antwort – führt zu Réti (2. c4) oder Königsindischem Angriff (2. g3).",
      "Nf6": "Symmetrische Entwicklung – führt oft zu Katalanisch, Englisch oder Indisch."
    }
  },

  // 1. f4 (Bird)
  "rnbqkbnr/pppppppp/8/8/5P2/8/PPPPP1PP/RNBQKBNR b KQkq f3 0 1": {
    name: "1. f4 - Bird-Eröffnung",
    explanation: "Ein umgekehrtes Holländisch mit einem Mehrtempo für Weiß. Weiß kontrolliert e5 von der Flanke, schwächt aber die Diagonale e1-h4.",
    strategicGoals: [
      "Kontrolle über das Schlüsselfeld e5 (oft mit b3 + Lb2).",
      "Aufbau eines Königsangriffs mit Sf3, e3, Le2 und 0-0."
    ],
    tacticalMotifs: ["Kontrolle über e5", "Diagonalenschwäche e1-h4 beachten"],
    pawnStructure: "Asymmetrische Flankenstruktur mit f4.",
    famousGames: ["Larsen Meisterpartien"],
    engineEvaluation: 0.0,
    sidelineNotes: {
      "d5": "Die solideste Antwort – Schwarz besetzt sofort das Zentrum.",
      "e5": "Froms Gambit (Zweifelhaft / Taktische Falle) – opfert einen Bauern für schnellen Angriff auf die geschwächte Königsdiagonale."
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
      "Nc3": "Wiener Partie – bereitet f4 oder Lc4 vor.",
      "d4": "Mittelgambit / Nordisches Gambit (3. c3)."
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
      "d6": "Philidor-Verteidigung (Hanham-System oder Gegengambit 3... f5?!).",
      "f6": "Damiano-Verteidigung (Widerlegt) – wird durch 3. Nxe5! sofort bestraft.",
      "f5": "Lettisches Gambit (Fragwürdig) – reißt die schwarze Königsstellung auf.",
      "d5": "Elefantengambit (Widerlegt) – verliert nach 3. exd5 e4 4. Qe2! einen Bauern."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3": {
    name: "Offenes Spiel: 2... Sc6",
    explanation: "Schwarz verteidigt e5 natürlich mit dem Springer und kontrolliert d4. Weiß wählt nun zwischen Spanisch (3. Lb5), Italienisch (3. Lc4), Schottisch (3. d4) oder dem Vierspringerspiel (3. Sc3).",
    strategicGoals: [
      "Weiß: Druck auf e5/c6 aufbauen oder das Zentrum mit d4 öffnen.",
      "Schwarz: Harmonisch entwickeln und das Zentrum behaupten."
    ],
    tacticalMotifs: ["Druck auf e5", "Zentrumsöffnung"],
    pawnStructure: "Symmetrisch (e4/e5).",
    famousGames: [],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Bb5": "Spanische Partie (Ruy Lopez) – der strategische Königsweg.",
      "Bc4": "Italienische Partie – zielt direkt auf f7.",
      "d4": "Schottische Partie – öffnet sofort das Zentrum.",
      "Nc3": "Vierspringerspiel – solide Entwicklung (oder Halloween-Gambit 4. Nxe5?!)."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5
  "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3": {
    name: "Spanische Partie / Ruy Lopez (3. Lb5)",
    explanation: "Die Königin aller offenen Eröffnungen. Weiß entwickelt den Läufer, bereitet die kurze Rochade vor und übt indirekten Druck auf den schwarzen Zentrumsbauern e5 aus.",
    strategicGoals: [
      "Weiß: Mit c3 und d4 ein starkes Zentrum errichten.",
      "Schwarz: Mit 3... a6 (Morphy) oder 3... Sf6 (Berliner Mauer) Gegenspiel aufbauen."
    ],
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

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3": {
    name: "Italienische Partie (3. Lc4)",
    explanation: "Eine der ältesten Eröffnungen der Schachgeschichte. Der Läufer auf c4 zielt direkt auf das schwächste Feld im schwarzen Lager: f7.",
    strategicGoals: [
      "Weiß: Schnelle Rochade, danach c3 und d4.",
      "Schwarz: Mit 3... Lc5 (Giuoco Piano) oder 3... Sf6 (Zweispringerspiel) aktiv kontern."
    ],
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

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4": {
    name: "Zweispringerspiel im Nachzuge (3... Sf6)",
    explanation: "Schwarz verzichtet auf ...Lc5 und greift stattdessen sofort den weißen e4-Bauern an. Damit lädt Schwarz Weiß zum scharfen Sprung 4. Sg5 gegen f7 ein.",
    strategicGoals: [
      "Weiß: Mit 4. Sg5 direkt f7 attackieren oder mit 4. d3 ruhig aufbauen.",
      "Schwarz: Nach 4. Sg5 mit 4... d5! das Zentrum sprengen (nie 5... Sxd5?! wegen Leberwurst-Angriff)."
    ],
    tacticalMotifs: ["Angriff auf f7", "Gegenstoß ...d5"],
    pawnStructure: "Offenes Zentrum; nach 4. Sg5 d5 5. exd5 Sa5 opfert Schwarz einen Bauern für Initiative.",
    famousGames: ["Morphy Meisterpartien", "Tal Meisterpartien"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Ng5": "Scharfer Hauptangriff auf f7 – führt zur Polerio-Verteidigung (5... Sa5) oder zum Fried Liver Attack.",
      "d3": "Moderner ruhiger Aufbau – weicht den scharfen Gambit-Varianten aus."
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
      "b4": "Evans-Gambit – opfert den b-Bauern für blitzschnelle Entwicklung und Zentrumsdominanz."
    }
  },

  // 1. e4 e6 (Französisch)
  "rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2": {
    name: "Französische Verteidigung (1... e6)",
    explanation: "Schwarz bereitet den Gegenstoß 2... d5 vor, stützt d5 mit e6 und akzeptiert dafür, dass der eigene Damenläufer auf c8 zunächst eingesperrt bleibt.",
    strategicGoals: [
      "Weiß: Mit 2. d4 das volle Zentrum besetzen und Raumvorteil sichern.",
      "Schwarz: Mit ...d5 und ...c5 die weiße Bauernkette an der Basis angreifen."
    ],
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

  // 1. e4 c6 (Caro-Kann)
  "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2": {
    name: "Caro-Kann Verteidigung (1... c6)",
    explanation: "Wie im Französischen bereitet Schwarz 2... d5 vor – jedoch mit c6 statt e6, sodass der weißfeldrige Läufer auf c8 frei nach f5 oder g4 entwickelt werden kann.",
    strategicGoals: [
      "Weiß: Mit 2. d4 das Zentrum besetzen und Raumvorteil anstreben.",
      "Schwarz: Nach ...d5 und ...dxe4 den Läufer nach f5 entwickeln."
    ],
    tacticalMotifs: ["Solides Bauernzentrum", "Hebel d5 gegen e4"],
    pawnStructure: "Kompakte schwarze Bauernkette c6/d5.",
    famousGames: ["Karpov vs. Kasparov, 1987", "Anand vs. Karpov, 1998"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d4": "Klassische Besetzung des Zentrums durch Weiß.",
      "Bc4": "Hillbilly-Angriff (Fragwürdig) – verliert nach 2... d5! 3. exd5 cxd5 sofort Zeit."
    }
  },

  // 1. e4 d5 (Skandinavisch)
  "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2": {
    name: "Skandinavische Verteidigung (1... d5)",
    explanation: "Schwarz fordert den weißen e4-Bauern sofort im 1. Zug heraus und klärt die Zentrumsstruktur ohne Umwege.",
    strategicGoals: [
      "Weiß: Nach 2. exd5 Dxd5 mit 3. Sc3 ein Entwicklungstempo gegen die Dame gewinnen.",
      "Schwarz: Die Dame sicher nach a5 oder d6 stellen und eine solide c6/e6-Kette errichten."
    ],
    tacticalMotifs: ["Tempogewinn gegen die frühe Dame", "Solide Caro-Kann-Struktur"],
    pawnStructure: "Halboffene d-Linie für Schwarz, halboffene e-Linie für Weiß.",
    famousGames: ["Larsen Meisterpartien", "Carlsen Meisterpartien"],
    engineEvaluation: +0.35,
    sidelineNotes: {
      "exd5": "Der konsequenteste Zug – öffnet das Zentrum."
    }
  }
};

// ==========================================
// 2B. 100% OFFLINE CHESS ENGINE (PeSTO + ALPHA-BETA + QUIESCENCE)
// ==========================================
const PIECE_VALUES = [0, 100, 320, 330, 500, 900, 20000];

const PST_PAWN = [
   0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 25, 25, 10,  5,  5,
   0,  0,  0, 22, 22,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-22,-22, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0
];

const PST_KNIGHT = [
 -50,-40,-30,-30,-30,-30,-40,-50,
 -40,-20,  0,  0,  0,  0,-20,-40,
 -30,  0, 10, 15, 15, 10,  0,-30,
 -30,  5, 15, 20, 20, 15,  5,-30,
 -30,  0, 15, 20, 20, 15,  0,-30,
 -30,  5, 10, 15, 15, 10,  5,-30,
 -40,-20,  0,  5,  5,  0,-20,-40,
 -50,-40,-30,-30,-30,-30,-40,-50
];

const PST_BISHOP = [
 -20,-10,-10,-10,-10,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5, 10, 10,  5,  0,-10,
 -10,  5,  5, 10, 10,  5,  5,-10,
 -10,  0, 10, 10, 10, 10,  0,-10,
 -10, 10, 10, 10, 10, 10, 10,-10,
 -10,  5,  0,  0,  0,  0,  5,-10,
 -20,-10,-10,-10,-10,-10,-10,-20
];

const PST_ROOK = [
   0,  0,  0,  0,  0,  0,  0,  0,
   5, 10, 10, 10, 10, 10, 10,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  5,  5,  0,  0,  0
];

const PST_QUEEN = [
 -20,-10,-10, -5, -5,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
   0,  0,  5,  5,  5,  5,  0, -5,
 -10,  5,  5,  5,  5,  5,  0,-10,
 -10,  0,  5,  0,  0,  0,  0,-10,
 -20,-10,-10, -5, -5,-10,-10,-20
];

const PST_KING = [
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -20,-30,-30,-40,-40,-30,-30,-20,
 -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20
];

const PST_MAP = [null, PST_PAWN, PST_KNIGHT, PST_BISHOP, PST_ROOK, PST_QUEEN, PST_KING];

const parseFenToArray = (fen) => {
  const board = new Int8Array(64);
  const parts = fen.split(' ');
  const rows = parts[0].split('/');
  const map = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6, p: -1, n: -2, b: -3, r: -4, q: -5, k: -6 };
  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (let i = 0; i < rows[r].length; i++) {
      const ch = rows[r][i];
      if (ch >= '1' && ch <= '8') {
        c += parseInt(ch, 10);
      } else {
        board[r * 8 + c] = map[ch] || 0;
        c++;
      }
    }
  }
  return { board, turn: parts[1] === 'w' ? 1 : -1 };
};

const sqNameToIndex = (sq) => {
  const file = sq.charCodeAt(0) - 97;
  const rank = 8 - parseInt(sq[1], 10);
  return rank * 8 + file;
};

const evaluateBoardFast = (board) => {
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p === 0) continue;
    const absP = Math.abs(p);
    const pst = PST_MAP[absP];
    if (p > 0) {
      score += PIECE_VALUES[absP] + pst[sq];
    } else {
      score -= PIECE_VALUES[absP] + pst[sq ^ 56];
    }
  }
  return score;
};

const isSquareAttackedBy = (board, sq, bySide) => {
  const r = sq >> 3;
  const c = sq & 7;

  // Pawns
  const pRow = r + bySide;
  if (pRow >= 0 && pRow < 8) {
    if (c > 0 && board[pRow * 8 + (c - 1)] === bySide) return true;
    if (c < 7 && board[pRow * 8 + (c + 1)] === bySide) return true;
  }

  // Knights
  const kOffsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for (let i = 0; i < 8; i++) {
    const nr = r + kOffsets[i][0];
    const nc = c + kOffsets[i][1];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === 2 * bySide) return true;
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === 6 * bySide) return true;
    }
  }

  // Rook / Queen orthogonal
  const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
  for (let i = 0; i < 4; i++) {
    let nr = r + ortho[i][0], nc = c + ortho[i][1];
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p !== 0) {
        if (p === 4 * bySide || p === 5 * bySide) return true;
        break;
      }
      nr += ortho[i][0];
      nc += ortho[i][1];
    }
  }

  // Bishop / Queen diagonal
  const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
  for (let i = 0; i < 4; i++) {
    let nr = r + diag[i][0], nc = c + diag[i][1];
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p !== 0) {
        if (p === 3 * bySide || p === 5 * bySide) return true;
        break;
      }
      nr += diag[i][0];
      nc += diag[i][1];
    }
  }

  return false;
};

const generateFastMoves = (board, side, capturesOnly = false) => {
  const moves = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p === 0 || (side === 1 ? p < 0 : p > 0)) continue;
    const absP = Math.abs(p);
    const r = sq >> 3;
    const c = sq & 7;

    if (absP === 1) {
      const dir = -side;
      const startRow = side === 1 ? 6 : 1;
      const promoRow = side === 1 ? 0 : 7;
      const nr = r + dir;
      if (nr >= 0 && nr < 8) {
        if (!capturesOnly && board[nr * 8 + c] === 0) {
          moves.push({ from: sq, to: nr * 8 + c, cap: 0, promo: nr === promoRow ? 5 * side : 0 });
          const nnr = r + dir * 2;
          if (r === startRow && board[nnr * 8 + c] === 0) {
            moves.push({ from: sq, to: nnr * 8 + c, cap: 0, promo: 0 });
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc >= 0 && nc < 8) {
            const target = board[nr * 8 + nc];
            if (target !== 0 && (side === 1 ? target < 0 : target > 0)) {
              moves.push({ from: sq, to: nr * 8 + nc, cap: Math.abs(target), promo: nr === promoRow ? 5 * side : 0 });
            }
          }
        }
      }
    } else if (absP === 2) {
      const kOffsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + kOffsets[i][0], nc = c + kOffsets[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = board[nr * 8 + nc];
          if (target === 0 && !capturesOnly) {
            moves.push({ from: sq, to: nr * 8 + nc, cap: 0, promo: 0 });
          } else if (target !== 0 && (side === 1 ? target < 0 : target > 0)) {
            moves.push({ from: sq, to: nr * 8 + nc, cap: Math.abs(target), promo: 0 });
          }
        }
      }
    } else if (absP === 6) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const target = board[nr * 8 + nc];
            if (target === 0 && !capturesOnly) {
              moves.push({ from: sq, to: nr * 8 + nc, cap: 0, promo: 0 });
            } else if (target !== 0 && (side === 1 ? target < 0 : target > 0)) {
              moves.push({ from: sq, to: nr * 8 + nc, cap: Math.abs(target), promo: 0 });
            }
          }
        }
      }
    } else {
      const dirs = absP === 3
        ? [[-1,-1],[-1,1],[1,-1],[1,1]]
        : absP === 4
        ? [[-1,0],[1,0],[0,-1],[0,1]]
        : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
      for (let i = 0; i < dirs.length; i++) {
        let nr = r + dirs[i][0], nc = c + dirs[i][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const target = board[nr * 8 + nc];
          if (target === 0) {
            if (!capturesOnly) moves.push({ from: sq, to: nr * 8 + nc, cap: 0, promo: 0 });
          } else {
            if (side === 1 ? target < 0 : target > 0) {
              moves.push({ from: sq, to: nr * 8 + nc, cap: Math.abs(target), promo: 0 });
            }
            break;
          }
          nr += dirs[i][0];
          nc += dirs[i][1];
        }
      }
    }
  }
  moves.sort((a, b) => (b.cap * 10 + (b.promo ? 80 : 0)) - (a.cap * 10 + (a.promo ? 80 : 0)));
  return moves;
};

const quiescenceSearch = (board, alpha, beta, side, qDepth) => {
  const standPat = side * evaluateBoardFast(board);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qDepth <= 0) return alpha;

  const captures = generateFastMoves(board, side, true);
  for (let i = 0; i < captures.length; i++) {
    const m = captures[i];
    const movedPiece = board[m.from];
    const capturedPiece = board[m.to];
    board[m.to] = m.promo !== 0 ? m.promo : movedPiece;
    board[m.from] = 0;

    let kingSq = -1;
    for (let s = 0; s < 64; s++) {
      if (board[s] === 6 * side) { kingSq = s; break; }
    }
    const illegal = kingSq !== -1 && isSquareAttackedBy(board, kingSq, -side);

    let score = -99999;
    if (!illegal) {
      score = -quiescenceSearch(board, -beta, -alpha, -side, qDepth - 1);
    }

    board[m.from] = movedPiece;
    board[m.to] = capturedPiece;

    if (illegal) continue;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
};

const alphaBetaSearch = (board, depth, alpha, beta, side) => {
  if (depth === 0) {
    return quiescenceSearch(board, alpha, beta, side, 4);
  }

  const moves = generateFastMoves(board, side, false);
  let legalCount = 0;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const movedPiece = board[m.from];
    const capturedPiece = board[m.to];
    board[m.to] = m.promo !== 0 ? m.promo : movedPiece;
    board[m.from] = 0;

    let kingSq = -1;
    for (let s = 0; s < 64; s++) {
      if (board[s] === 6 * side) { kingSq = s; break; }
    }
    const illegal = kingSq !== -1 && isSquareAttackedBy(board, kingSq, -side);

    let score = -99999;
    if (!illegal) {
      legalCount++;
      score = -alphaBetaSearch(board, depth - 1, -beta, -alpha, -side);
    }

    board[m.from] = movedPiece;
    board[m.to] = capturedPiece;

    if (illegal) continue;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  if (legalCount === 0) {
    let kingSq = -1;
    for (let s = 0; s < 64; s++) {
      if (board[s] === 6 * side) { kingSq = s; break; }
    }
    if (kingSq !== -1 && isSquareAttackedBy(board, kingSq, -side)) {
      return -90000 - depth * 100;
    }
    return 0;
  }

  return alpha;
};

const runOfflineEngine = (fen) => {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) {
    return {
      evalScore: chess.turn() === 'w' ? -99.0 : 99.0,
      mateIn: 0,
      bestMove: null,
      depth: 3
    };
  }
  if (chess.isDraw()) {
    return { evalScore: 0.0, mateIn: null, bestMove: null, depth: 3 };
  }

  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) {
    return { evalScore: 0.0, mateIn: null, bestMove: null, depth: 3 };
  }

  const { board, turn } = parseFenToArray(fen);
  let bestScore = -100000;
  let bestMove = legalMoves[0];

  // Prioritize captures & central moves at root for fast pruning
  legalMoves.sort((a, b) => {
    const scoreA = (a.captured ? 10 : 0) + (['e4','d4','e5','d5'].includes(a.to) ? 3 : 0);
    const scoreB = (b.captured ? 10 : 0) + (['e4','d4','e5','d5'].includes(b.to) ? 3 : 0);
    return scoreB - scoreA;
  });

  for (let i = 0; i < legalMoves.length; i++) {
    const m = legalMoves[i];
    const nextChess = new Chess(fen);
    nextChess.move(m);
    const { board: nextBoard } = parseFenToArray(nextChess.fen());
    const score = -alphaBetaSearch(nextBoard, 2, -100000, 100000, -turn);
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  const whiteCentipawns = bestScore * turn;
  const isMate = Math.abs(whiteCentipawns) > 80000;
  const matePlies = isMate ? Math.max(1, Math.round((90300 - Math.abs(whiteCentipawns)) / 100)) : null;

  return {
    evalScore: Number((whiteCentipawns / 100).toFixed(2)),
    mateIn: isMate ? (whiteCentipawns > 0 ? Math.ceil(matePlies / 2) : -Math.ceil(matePlies / 2)) : null,
    bestMove: bestMove ? { from: bestMove.from, to: bestMove.to, san: bestMove.san } : null,
    depth: 3,
    engineName: 'Offline-Engine'
  };
};

// ==========================================
// 2B-2. REAL STOCKFISH UCI WEB WORKER (WITH OFFLINE CACHE)
// ==========================================
const STOCKFISH_CDN_URL = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';

const createStockfishWorker = async () => {
  let scriptSourceUrl = null;
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  // Cache Stockfish script locally so it works offline after the first load
  try {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open('stockfish-engine-cache-v1');
      let cachedResponse = await cache.match(STOCKFISH_CDN_URL);
      if (!cachedResponse && !isOffline) {
        const fetched = await fetch(STOCKFISH_CDN_URL, { mode: 'cors' });
        if (fetched && fetched.ok) {
          await cache.put(STOCKFISH_CDN_URL, fetched.clone());
          cachedResponse = fetched;
        }
      }
      if (cachedResponse) {
        const scriptText = await cachedResponse.text();
        const engineBlob = new Blob([scriptText], { type: 'application/javascript' });
        scriptSourceUrl = URL.createObjectURL(engineBlob);
      }
    }
  } catch (e) {
    scriptSourceUrl = null;
  }

  // If offline and Stockfish was not cached yet, skip network worker immediately
  if (!scriptSourceUrl) {
    if (isOffline) return null;
    scriptSourceUrl = STOCKFISH_CDN_URL;
  }

  const bootstrapCode = `
    try {
      importScripts(${JSON.stringify(scriptSourceUrl)});
    } catch (err) {
      self.postMessage('SF_LOAD_ERROR:' + (err && err.message ? err.message : 'Offline'));
    }
  `;
  const workerBlob = new Blob([bootstrapCode], { type: 'application/javascript' });
  const workerUrl = URL.createObjectURL(workerBlob);
  const worker = new Worker(workerUrl);

  return {
    worker,
    cleanup: () => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      if (scriptSourceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(scriptSourceUrl);
      }
    }
  };
};

// ==========================================
// 2C. OFFLINE REAL-TIME PRINCIPLE ANALYZER
// ==========================================
const analyzePositionPrinciples = (fen, moveHistory, engineResult) => {
  const chess = new Chess(fen);
  const board = chess.board();
  const turn = chess.turn(); // 'w' or 'b'
  const ply = moveHistory.length;
  const lastSan = ply > 0 ? moveHistory[ply - 1] : null;
  const lastColor = ply > 0 ? (ply % 2 === 1 ? 'w' : 'b') : null;
  const lastSideLabel = lastColor === 'w' ? 'Weiß' : 'Schwarz';
  const currentSideLabel = turn === 'w' ? 'Weiß' : 'Schwarz';

  const strategicInsights = [];
  const tacticalWarnings = [];
  let verdictBadge = 'Solider Entwicklungszug';
  let verdictTone = 'neutral';

  // Count developed minor pieces & check back rank
  let whiteDev = 0;
  let blackDev = 0;
  if (board[7][1]?.type !== 'n') whiteDev++;
  if (board[7][6]?.type !== 'n') whiteDev++;
  if (board[7][2]?.type !== 'b') whiteDev++;
  if (board[7][5]?.type !== 'b') whiteDev++;

  if (board[0][1]?.type !== 'n') blackDev++;
  if (board[0][6]?.type !== 'n') blackDev++;
  if (board[0][2]?.type !== 'b') blackDev++;
  if (board[0][5]?.type !== 'b') blackDev++;

  // Center control check (d4, e4, d5, e5)
  const centerCoords = [
    { r: 4, c: 3, name: 'd4' },
    { r: 4, c: 4, name: 'e4' },
    { r: 3, c: 3, name: 'd5' },
    { r: 3, c: 4, name: 'e5' }
  ];
  let whiteCenterPawns = 0;
  let blackCenterPawns = 0;
  centerCoords.forEach(({ r, c }) => {
    const cell = board[r][c];
    if (cell && cell.type === 'p') {
      if (cell.color === 'w') whiteCenterPawns++;
      else blackCenterPawns++;
    }
  });

  // Analyze last move if available
  if (lastSan && ply <= 22) {
    // 1. Early Queen move
    if (lastSan.startsWith('Q') && ply <= 12) {
      verdictBadge = 'Früher Damenausflug (Tempogefahr)';
      verdictTone = 'warn';
      tacticalWarnings.push(
        `${lastSideLabel} hat die Dame bereits im ${Math.ceil(ply / 2)}. Zug (${lastSan}) herausgezogen. ${currentSideLabel} kann sie jetzt oft mit Tempo durch natürliche Leichtfigurenzüge (Sc3/Sf3/Lc4 bzw. ...Sc6/...Sf6) jagen.`
      );
    }

    // 2. Flank pawn push (a3/h3/a6/h6/g4/g5/b4/b5) while undeveloped
    const flankRegex = /^(a3|h3|a6|h6|g4|g5|b4|b5|a4|h4|a5|h5)$/;
    const moverDev = lastColor === 'w' ? whiteDev : blackDev;
    if (flankRegex.test(lastSan) && moverDev <= 2 && ply <= 14) {
      verdictBadge = 'Unmotivierter Randbauernzug';
      verdictTone = 'warn';
      strategicInsights.push(
        `Der Flügelzug ${lastSan} entwickelt keine Figur und kämpft nicht direkt um das Zentrum. ${currentSideLabel} sollte diesen Zeitgewinn nutzen, um das Zentrum zu besetzen oder die eigenen Leichtfiguren schnell ins Spiel zu bringen.`
      );
    }

    // 3. Repeated piece move in opening
    if (ply >= 4) {
      const prevSameSideSan = moveHistory[ply - 3];
      if (
        prevSameSideSan &&
        /^[NBRQ]/.test(lastSan) &&
        lastSan[0] === prevSameSideSan[0] &&
        !lastSan.includes('x')
      ) {
        verdictBadge = 'Mehrfacher Zug derselben Figur';
        verdictTone = 'warn';
        strategicInsights.push(
          `${lastSideLabel} bewegt bereits zum zweiten Mal hintereinander eine Figur desselben Typs (${prevSameSideSan} → ${lastSan}), obwohl noch andere Figuren auf der Grundreihe warten.`
        );
      }
    }

    // 4. King diagonal weakening (f3/f6/g4/g5)
    if (/^(f3|f6|g4|g5)$/.test(lastSan) && ply <= 14) {
      verdictBadge = 'Königsflügel geschwächt';
      verdictTone = 'danger';
      tacticalWarnings.push(
        `Achtung: ${lastSan} öffnet die Königsdiagonale (e1-h4 bzw. e8-h5). Prüfe immer sofort taktische Schachs oder Springer-Einschläge gegen den Königsflügel!`
      );
    }
  }

  // Structural self-block checks
  if (board[7][3]?.type === 'p' && board[5][3]?.type === 'b') {
    tacticalWarnings.push(
      'Strukturelle Blockade bei Weiß: Der Läufer auf d3 steht vor dem ungezogenen d2-Bauern und sperrt dadurch den Damenläufer auf c1 ein.'
    );
  }
  if (board[0][3]?.type === 'p' && board[2][3]?.type === 'b') {
    tacticalWarnings.push(
      'Strukturelle Blockade bei Schwarz: Der Läufer auf d6 steht vor dem ungezogenen d7-Bauern und blockiert den eigenen Läufer auf c8.'
    );
  }
  if (board[7][3]?.type === 'p' && board[6][2]?.type === 'p' && board[5][2]?.type === 'n') {
    strategicInsights.push(
      'Hinweis für Weiß: Der Springer auf c3 blockiert den c2-Bauern – in d4-Stellungen fehlt dadurch oft der wichtige Hebel c2-c4.'
    );
  }

  // Center & Development balance
  if (whiteCenterPawns === 0 && blackCenterPawns >= 1) {
    strategicInsights.push(
      'Zentrumsvorteil für Schwarz: Schwarz kontrolliert das Zentrum mit Bauern, während Weiß noch keinen Bauern ins Zentrum gestellt hat.'
    );
  } else if (blackCenterPawns === 0 && whiteCenterPawns >= 1) {
    strategicInsights.push(
      'Zentrumsvorteil für Weiß: Weiß dominiert die Zentralfelder mit Bauern – Schwarz muss rasch mit ...d5 oder ...c5 Gegendruck erzeugen.'
    );
  } else if (whiteCenterPawns === 0 && blackCenterPawns === 0 && ply >= 3) {
    strategicInsights.push(
      'Offenes / unbesetztes Zentrum: Keine Seite hat bisher Bauern auf e4/d4/e5/d5 fixiert – idealer Moment, um das Zentrum selbst in Besitz zu nehmen!'
    );
  }

  const devDiff = whiteDev - blackDev;
  if (devDiff >= 2) {
    strategicInsights.push(
      `Entwicklungsvorsprung für Weiß (${whiteDev} vs. ${blackDev} entwickelte Leichtfiguren): Weiß sollte jetzt das Zentrum öffnen, solange Schwarz noch hinterherhinkt.`
    );
  } else if (devDiff <= -2) {
    strategicInsights.push(
      `Entwicklungsvorsprung für Schwarz (${blackDev} vs. ${whiteDev} entwickelte Leichtfiguren): Schwarz kann mit zentralen Bauernstößen die Initiative übernehmen.`
    );
  }

  // King safety check after ply 12
  const whiteKingOnStart = board[7][4]?.type === 'k';
  const blackKingOnStart = board[0][4]?.type === 'k';
  if (ply >= 12) {
    if (whiteKingOnStart && !blackKingOnStart) {
      tacticalWarnings.push(
        'Königssicherheit: Schwarz hat bereits rochiert, während der weiße König noch unrochiert auf e1 steht – Schwarz sollte die e- oder d-Linie öffnen!'
      );
    } else if (blackKingOnStart && !whiteKingOnStart) {
      tacticalWarnings.push(
        'Königssicherheit: Weiß ist rochiert, während der schwarze König noch in der Brettmitte auf e8 steht – Weiß sollte sofort das Zentrum aufreißen!'
      );
    }
  }

  // Engine evaluation check for tactical blunders
  if (engineResult) {
    if (engineResult.evalScore >= 1.35 && lastColor === 'b') {
      verdictBadge = 'Ungenauigkeit / Fehler von Schwarz';
      verdictTone = 'danger';
    } else if (engineResult.evalScore <= -1.35 && lastColor === 'w') {
      verdictBadge = 'Ungenauigkeit / Fehler von Weiß';
      verdictTone = 'danger';
    }
  }

  if (strategicInsights.length === 0) {
    strategicInsights.push(
      `Ausgeglichene freie Mittelspiel-/Eröffnungsstruktur (${whiteDev} weiße vs. ${blackDev} schwarze Leichtfiguren entwickelt). Achte auf harmonische Figurenentwicklung und rechtzeitige Rochade.`
    );
  }

  if (engineResult?.bestMove) {
    const engineLabel = engineResult.engineName || 'Stockfish';
    tacticalWarnings.unshift(
      `${engineLabel} (Tiefe ${engineResult.depth}) Empfehlung für ${currentSideLabel}: ${engineResult.bestMove.san} (Stellungsbewertung: ${
        engineResult.mateIn !== null
          ? `Matt in ${Math.abs(engineResult.mateIn)}`
          : `${engineResult.evalScore > 0 ? '+' : ''}${engineResult.evalScore.toFixed(1)}`
      }).`
    );
  }

  return {
    verdictBadge,
    verdictTone,
    strategicInsights,
    tacticalWarnings,
    pawnStructureSummary: `Zentrumsbauern aktiv: Weiß ${whiteCenterPawns} / Schwarz ${blackCenterPawns} • Entwickelte Leichtfiguren: Weiß ${whiteDev}/4, Schwarz ${blackDev}/4.`
  };
};

// ==========================================
// 3. OPENING REPERTOIRE CATALOG (ATLAS)
// ==========================================
const OPENING_CATALOG = [
  // SIZILIANISCH HAUPTWAFFEN
  {
    id: "sicilian-najdorf",
    category: "Sizilianisch",
    eco: "B90",
    name: "Sizilianisch: Najdorf-Variante (5... a6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Königsklasse • Fischer & Kasparov",
    summary: "Maximale Flexibilität: 5... a6 verhindert Lb5/Sb5 und bereitet ...e5 oder ...b5 vor.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Be7", "Qf3", "Qc7", "O-O-O"]
  },
  {
    id: "sicilian-najdorf-english",
    category: "Sizilianisch",
    eco: "B90",
    name: "Najdorf: Englischer Angriff (6. Le3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Modernste Waffe • f3, Dd2, g4",
    summary: "Weiß baut eine Festung auf e3/f3/d2 auf, rochiert lang und startet einen Bauernsturm mit g4-g5.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6", "f3", "Be7", "Qd2", "O-O", "O-O-O"]
  },
  {
    id: "sicilian-dragon",
    category: "Sizilianisch",
    eco: "B77",
    name: "Sizilianischer Drache (Jugoslawischer Angriff)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Kompromissloser Schlagabtausch",
    summary: "Entgegengesetzte Rochaden: Weiß stürmt mit h4-h5 gegen g7, Schwarz opfert auf c3 für Mattangriff.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "f3", "O-O", "Qd2", "Nc6", "Bc4"]
  },
  {
    id: "sicilian-accelerated-dragon",
    category: "Sizilianisch",
    eco: "B36",
    name: "Beschleunigter Drache (Maroczy-Aufbau)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Spart ...d6 • Schnelles ...d5",
    summary: "Schwarz spielt ...g6 ohne vorheriges ...d6, um ...d5 in einem Zug durchzusetzen; Weiß antwortet mit c4.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "g6", "c4", "Bg7", "Be3", "Nf6", "Nc3"]
  },
  {
    id: "sicilian-sveshnikov",
    category: "Sizilianisch",
    eco: "B33",
    name: "Sizilianisch: Sveshnikov-Variante (5... e5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Carlsens WM-Waffe",
    summary: "Schwarz akzeptiert ein Loch auf d5 und einen rückständigen d6-Bauern, entfesselt dafür aber enorme Figurenaktivität.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5"]
  },
  {
    id: "sicilian-taimanov",
    category: "Sizilianisch",
    eco: "B48",
    name: "Sizilianisch: Taimanov-Variante (4... Sc6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Elastisches Zentrum",
    summary: "Schwarz entwickelt Sc6 und Dc7, verzichtet zunächst auf ...d6 und hält den Läufer f8 für ...Lb4 aktiv.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nc3", "Qc7", "Be3", "a6", "Qd2", "Nf6", "O-O-O"]
  },
  {
    id: "sicilian-kan",
    category: "Sizilianisch",
    eco: "B42",
    name: "Sizilianisch: Kan- / Paulsen-Variante (4... a6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Igel-System & Flexibilität",
    summary: "Schwarz verzichtet auf frühes ...Sc6, kontrolliert b5 mit ...a6 und baut eine hochflexible Igel-Struktur auf.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "a6", "Bd3", "Bc5", "Nb3", "Ba7", "O-O", "Nc6"]
  },
  {
    id: "sicilian-scheveningen",
    category: "Sizilianisch",
    eco: "B81",
    name: "Sizilianisch: Scheveninger (Keres-Angriff 6. g4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Kleines Zentrum e6 + d6",
    summary: "Schwarz baut das kompakte kleine Zentrum e6/d6 auf; Weiß startet sofort mit 6. g4 den Keres-Angriff.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e6", "g4", "h6", "h4", "Nc6"]
  },
  {
    id: "sicilian-richter-rauzer",
    category: "Sizilianisch",
    eco: "B66",
    name: "Sizilianisch: Richter-Rauzer-Angriff (6. Lg5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Lange Rochade & Druck auf d6",
    summary: "Weiß fesselt Sf6 mit 6. Lg5, droht Doppelbauern auf f6 und stürmt nach langer Rochade am Königsflügel.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6", "Bg5", "e6", "Qd2", "a6", "O-O-O"]
  },
  {
    id: "sicilian-four-knights",
    category: "Sizilianisch",
    eco: "B45",
    name: "Vierspringer-Sizilianisch (5... Sc6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Dynamischer Gegenstoß ...d5",
    summary: "Schwarz lockt den weißen Springer nach b5 und sprengt das Zentrum rechtzeitig mit ...Lb4 und ...d5.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6", "Ndb5", "Bb4", "a3", "Bxc3+", "Nxc3", "d5"]
  },
  {
    id: "sicilian-closed",
    category: "Sizilianisch",
    eco: "B25",
    name: "Geschlossenes Sizilianisch (2. Sc3 & 3. g3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Pflichtprogramm • Fianchetto & f4",
    summary: "Weiß umgeht das offene Zentrum, fianchettiert auf g2 und bereitet mit d3, f4 und Sf3 einen Königsangriff vor.",
    moves: ["e4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "f4", "e6", "Nf3", "Nge7", "O-O", "O-O"]
  },
  {
    id: "sicilian-closed-chameleon",
    category: "Sizilianisch",
    eco: "B23",
    name: "Geschlossenes Sizilianisch: Chameleon (3. Sge2)",
    reputation: "Anerkannte Sideline",
    badge: "Versteckter d4-Hebel",
    summary: "Weiß entwickelt den Springer nach e2 statt f3, um jederzeit überraschend mit d4 ins offene Sizilianisch zu wechseln.",
    moves: ["e4", "c5", "Nc3", "Nc6", "Nge2", "g6", "d4", "cxd4", "Nxd4", "Bg7", "Be3", "Nf6", "Bc4", "O-O"]
  },
  {
    id: "sicilian-grand-prix",
    category: "Sizilianisch",
    eco: "B23",
    name: "Grand-Prix-Angriff (2. Sc3 & 3. f4)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Direkter Mattangriff auf g7/h7",
    summary: "Aggressiver Flügelangriff gegen Sizilianisch: Weiß entwickelt Lb5/Lc4, De1-h4 und stürmt am Königsflügel.",
    moves: ["e4", "c5", "Nc3", "Nc6", "f4", "g6", "Nf3", "Bg7", "Bb5", "Nd4", "O-O", "a6"]
  },
  {
    id: "sicilian-alapin",
    category: "Sizilianisch",
    eco: "B22",
    name: "Sizilianisch: Alapin-Variante (2. c3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anti-Sizilianisch #1",
    summary: "Weiß bereitet sofort d4 vor, um einen starken Bauern auf d4 zu behalten und alle Hauptvarianten zu vermeiden.",
    moves: ["e4", "c5", "c3", "Nf6", "e5", "Nd5", "d4", "cxd4", "Nf3", "Nc6", "cxd4", "d6"]
  },
  {
    id: "sicilian-smith-morra",
    category: "Sizilianisch",
    eco: "B21",
    name: "Smith-Morra-Gambit (2. d4 cxd4 3. c3)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Scharfes Gambit • Offene c- & d-Linie",
    summary: "Weiß opfert einen Bauern für blitzschnelle Entwicklung, offene Linien und Druck auf f7.",
    moves: ["e4", "c5", "d4", "cxd4", "c3", "dxc3", "Nxc3", "Nc6", "Nf3", "d6", "Bc4", "e6", "O-O"]
  },
  {
    id: "sicilian-rossolimo",
    category: "Sizilianisch",
    eco: "B30",
    name: "Rossolimo-Variante (2. Sf3 Sc6 3. Lb5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Caruana & Carlsen Favorit",
    summary: "Positionelle Anti-Sizilianisch-Waffe: Weiß droht Lxc6 mit Doppelbauern und kämpft um die Kontrolle über e5.",
    moves: ["e4", "c5", "Nf3", "Nc6", "Bb5", "g6", "O-O", "Bg7", "Re1", "Nf6", "c3", "O-O"]
  },

  // SIZILIANISCH SIDELINES (ANERKANNTE NEBENLINIEN & ZWEIFELHAFTE/WIDERLEGTE VARIANTEN)
  {
    id: "sicilian-moscow",
    category: "Sizilianisch Sidelines",
    eco: "B52",
    name: "Moskauer Variante (2. Sf3 d6 3. Lb5+)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Anti-Najdorf",
    summary: "Vermeidet das offene Sizilianisch nach 2... d6 durch frühes Schach auf b5, oft gefolgt von c3 und d4.",
    moves: ["e4", "c5", "Nf3", "d6", "Bb5+", "Bd7", "Bxd7+", "Qxd7", "O-O", "Nc6", "c3", "Nf6"]
  },
  {
    id: "sicilian-delayed-alapin",
    category: "Sizilianisch Sidelines",
    eco: "B30",
    name: "Verzögertes Alapin (2. Sf3 Sc6 3. c3)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Flexibles d4-Zentrum",
    summary: "Weiß entwickelt erst Sf3 und bereitet dann mit 3. c3 ein starkes d4-Zentrum vor, ohne sofort 2... d5 zuzulassen.",
    moves: ["e4", "c5", "Nf3", "Nc6", "c3", "Nf6", "e5", "Nd5", "d4", "cxd4", "cxd4", "d6"]
  },
  {
    id: "sicilian-kalashnikov",
    category: "Sizilianisch Sidelines",
    eco: "B32",
    name: "Kalashnikov-Variante (4... e5 5. Sb5 d6)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Scharfer Sveshnikov-Cousin",
    summary: "Schwarz stößt schon im 4. Zug ...e5 vor (ohne ...Sf6) und vertreibt den Springer mit ...a6 und ...b5.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb5", "d6", "N1c3", "a6", "Na3", "b5"]
  },
  {
    id: "sicilian-chekhover",
    category: "Sizilianisch Sidelines",
    eco: "B53",
    name: "Chekhover-Variante (3. d4 cxd4 4. Dxd4)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Maroczy-Bindung",
    summary: "Weiß schlägt mit der Dame auf d4 zurück, provoziert ...Sc6 und baut nach Lb5 eine Maroczy-Struktur mit c4 auf.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Qxd4", "Nc6", "Bb5", "Bd7", "Bxc6", "Bxc6"]
  },
  {
    id: "sicilian-prins",
    category: "Sizilianisch Sidelines",
    eco: "B54",
    name: "Prins-Variante (5. f3)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Verhindert ...Sg4",
    summary: "Weiß deckt e4 mit 5. f3 ab, verhindert ...Sg4 und bereitet einen Maroczy-Aufbau mit c4 vor.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "f3", "e5", "Nb3", "Be6"]
  },
  {
    id: "sicilian-kupreichik",
    category: "Sizilianisch Sidelines",
    eco: "B56",
    name: "Kupreichik-Variante (5... Ld7)",
    reputation: "Offbeat / Überraschungswaffe",
    badge: "Offbeat • Flexible Läuferentwicklung",
    summary: "Schwarz entwickelt den Läufer sofort nach d7, um die c-Linie früh für den Turm freizumachen.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bd7", "Be2", "Nc6"]
  },
  {
    id: "sicilian-wing-gambit",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Flügelgambit / Wing Gambit (2. b4?!)",
    reputation: "Fragwürdig / Widerlegt",
    badge: "Fragwürdig • Objektiv nachteilig",
    summary: "Weiß opfert den b-Bauern, um c5 abzulenken. Schwarz nimmt an und kontert sofort mit ...d5!",
    moves: ["e4", "c5", "b4", "cxb4", "a3", "d5", "exd5", "Qxd5", "Nf3", "e5", "axb4", "Bxb4"]
  },
  {
    id: "sicilian-bowdler",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Bowdler-Angriff (2. Lc4?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • Häufiger Clubspieler-Fehler",
    summary: "Der Läufer auf c4 beißt nach ...e6 und ...d5 auf Granit und verliert ein wichtiges Tempo.",
    moves: ["e4", "c5", "Bc4", "e6", "Nc3", "a6", "a4", "Nc6", "Nf3", "Nge7", "d4", "cxd4", "Nxd4"]
  },
  {
    id: "sicilian-snyder",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Snyder-Variante (2. b3?!)",
    reputation: "Offbeat / Passiv",
    badge: "Offbeat • Wenig Zentrums-Druck",
    summary: "Fianchetto des Damenläufers nach b2, um e5 zu kontrollieren – Schwarz gleicht mit ...Sc6 und ...e5 mühelos aus.",
    moves: ["e4", "c5", "b3", "Nc6", "Bb2", "e5", "Bb5", "d6", "Ne2", "Nf6"]
  },
  {
    id: "sicilian-mengarini",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Mengarini-Variante (2. a3?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • Zu langsam",
    summary: "Weiß bereitet b4 vor, verliert aber wertvolle Entwicklungszeit im Zentrum.",
    moves: ["e4", "c5", "a3", "Nc6", "b4", "cxb4", "axb4", "Nxb4", "c3", "Nc6", "d4", "d5"]
  },
  {
    id: "sicilian-staunton-cochrane",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Staunton-Cochrane-Variante (2. c4?!)",
    reputation: "Fragwürdig / Schwaches d4",
    badge: "Fragwürdig • Loch auf d4",
    summary: "Weiß verhindert ...d5, schwächt aber das eigene Zentrumsfeld d4 unheilbar.",
    moves: ["e4", "c5", "c4", "Nc6", "Nc3", "g6", "g3", "Bg7", "Bg2", "d6", "Nge2", "e6"]
  },
  {
    id: "sicilian-mcdonnell",
    category: "Sizilianisch Sidelines",
    eco: "B21",
    name: "McDonnell-Angriff (2. f4?!)",
    reputation: "Fragwürdig / Gegenschlag ...d5!",
    badge: "Fragwürdig • Sofortiges ...d5",
    summary: "Ohne 2. Sc3 hat Weiß zu wenig Kontrolle über d5 – Schwarz sprengt das Zentrum sofort mit 2... d5!",
    moves: ["e4", "c5", "f4", "d5", "exd5", "Nf6", "Bb5+", "Bd7", "Bxd7+", "Qxd7", "c4", "e6"]
  },
  {
    id: "sicilian-keres-ne2",
    category: "Sizilianisch Sidelines",
    eco: "B20",
    name: "Keres-System (2. Se2?!)",
    reputation: "Offbeat / Passiv",
    badge: "Offbeat • Blockiert Läufer f1",
    summary: "Weiß will c3 und d4 spielen, sperrt aber vorübergehend den Königsläufer auf f1 ein.",
    moves: ["e4", "c5", "Ne2", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6"]
  },
  {
    id: "sicilian-nimzowitsch",
    category: "Sizilianisch Sidelines",
    eco: "B29",
    name: "Nimzowitsch-Sizilianisch (2. Sf3 Sf6?!)",
    reputation: "Fragwürdig / Isolierter d5-Bauer",
    badge: "Fragwürdig • Struktureller Nachteil",
    summary: "Schwarz lockt e5 heraus wie im Aljechin, bleibt aber nach 4. Sc3 e6 5. Sxd5 exd5 auf einem isolierten d5-Bauern sitzen.",
    moves: ["e4", "c5", "Nf3", "Nf6", "e5", "Nd5", "Nc3", "e6", "Nxd5", "exd5", "d4", "Nc6"]
  },
  {
    id: "sicilian-okelly",
    category: "Sizilianisch Sidelines",
    eco: "B28",
    name: "O'Kelly-Variante (2. Sf3 a6?!)",
    reputation: "Offbeat / Tricksystem",
    badge: "Offbeat • Widerlegt durch 3. c4 / 3. c3",
    summary: "Spekuliert auf 3. d4 cxd4 4. Sxd4 Sf6 5. Sc3 e5!, wird aber durch 3. c4! oder 3. c3! entschärft.",
    moves: ["e4", "c5", "Nf3", "a6", "c4", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb3", "Nf6"]
  },
  {
    id: "sicilian-hyper-dragon",
    category: "Sizilianisch Sidelines",
    eco: "B27",
    name: "Hyper-Beschleunigter Drache (2. Sf3 g6?!)",
    reputation: "Fragwürdig / Frühes Dxd4",
    badge: "Fragwürdig • Dame zentralisiert",
    summary: "Da Schwarz ...Sc6 ausgelassen hat, schlägt Weiß nach 3. d4 cxd4 einfach mit der Dame auf d4 zurück.",
    moves: ["e4", "c5", "Nf3", "g6", "d4", "cxd4", "Qxd4", "Nf6", "e5", "Nc6", "Qa4", "Nd5"]
  },
  {
    id: "sicilian-loewenthal",
    category: "Sizilianisch Sidelines",
    eco: "B32",
    name: "Löwenthal-Variante (4... e5 5. Sb5 a6?!)",
    reputation: "Fragwürdig / Verlust des Läuferpaars",
    badge: "Fragwürdig • Dunkle Felder schwach",
    summary: "Ähnlich wie Kalashnikov, doch nach 5... a6 6. Sd6+ Lxd6 7. Dxd6 hat Weiß das Läuferpaar und dauerhafte Kontrolle.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb5", "a6", "Nd6+", "Bxd6", "Qxd6"]
  },
  {
    id: "sicilian-katalimov",
    category: "Sizilianisch Sidelines",
    eco: "B27",
    name: "Katalimov-Variante (2. Sf3 b6?!)",
    reputation: "Fragwürdig / Raumverlust",
    badge: "Fragwürdig • Überlässt Weiß Zentrum",
    summary: "Schwarz fianchettiert sofort nach b7, überlässt Weiß aber mühelos das volle Zentrum.",
    moves: ["e4", "c5", "Nf3", "b6", "d4", "cxd4", "Nxd4", "Bb7", "Nc3", "a6", "Bd3", "e6"]
  },
  {
    id: "sicilian-jalalabad",
    category: "Sizilianisch Sidelines",
    eco: "B27",
    name: "Jalalabad-Variante (2. Sf3 e5?!)",
    reputation: "Stark fragwürdig / Bauernverlust",
    badge: "Widerlegt • 3. Sxe5!",
    summary: "Ein berüchtigter Blitz-Bluff: e5 hängt sofort – nach 3. Sxe5 De7 4. d4 d6 5. Sf3 Dxe4+ 6. Le2 steht Weiß klar besser.",
    moves: ["e4", "c5", "Nf3", "e5", "Nxe5", "Qe7", "d4", "d6", "Nf3", "Qxe4+", "Be2", "cxd4"]
  },
  {
    id: "sicilian-pin-variation",
    category: "Sizilianisch Sidelines",
    eco: "B40",
    name: "Fesselungs-Variante (5... Lb4?!)",
    reputation: "Fragwürdig / Königsfeld-Schwäche",
    badge: "Fragwürdig • 6. Sxc6 & 9. Dg4!",
    summary: "Schwarz fesselt Sc3 mit ...Lb4, erlaubt Weiß aber nach Sxc6 bxc6 einen gefährlichen Angriff auf g7 mit Dg4.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bb4", "Nxc6", "bxc6", "Qd4"]
  },

  // 1. e4 KLASSISCH & HALB-OFFEN
  {
    id: "ruy-lopez-breyer",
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
    id: "ruy-lopez-open",
    category: "1. e4 Klassisch",
    eco: "C80",
    name: "Spanisch: Offene Verteidigung (5... Sxe4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Aktives Figurenspiel",
    summary: "Schwarz nimmt sofort auf e4, entwickelt den Läufer nach e6 und kämpft mit aktivem Figurenspiel gegen das weiße Zentrum.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Nxe4", "d4", "b5", "Bb3", "d5", "dxe5", "Be6"]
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
    id: "ruy-lopez-steinitz",
    category: "1. e4 Klassisch",
    eco: "C62",
    name: "Spanisch: Steinitz-Verteidigung (3... d6?!)",
    reputation: "Fragwürdig / Passiv",
    badge: "Passiv • Beengte Stellung",
    summary: "Stützt e5 solide mit d6, sperrt aber den eigenen Läufer f8 ein und überlässt Weiß dauerhaften Raumvorteil.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "d6", "d4", "Bd7", "Nc3", "Nf6", "O-O", "Be7"]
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
    id: "italian-two-knights-polerio",
    category: "1. e4 Klassisch",
    eco: "C58",
    name: "Zweispringerspiel: Polerio-Verteidigung (5... Sa5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Initiative für Bauern",
    summary: "Die korrekte Antwort auf 4. Sg5: Schwarz opfert einen Bauern mit 5... Sa5, vertreibt den Lc4 und übernimmt die Initiative.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6", "Be2", "h6"]
  },
  {
    id: "italian-fried-liver",
    category: "1. e4 Klassisch",
    eco: "C57",
    name: "Fried Liver / Leberwurst-Angriff (5... Sxd5?! 6. Sxf7!)",
    reputation: "Stark fragwürdig / Taktische Falle",
    badge: "Fehler für Schwarz • König wird gejagt",
    summary: "Schlägt Schwarz auf d5 zurück statt 5... Sa5 zu spielen, opfert Weiß auf f7 und jagt den schwarzen König ins Zentrum.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7", "Qf3+", "Ke6", "Nc3", "Ne7"]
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
    id: "italian-hungarian",
    category: "1. e4 Klassisch",
    eco: "C50",
    name: "Ungarische Verteidigung (3... Le7?!)",
    reputation: "Fragwürdig / Passiv",
    badge: "Passiv • Kein Gegendruck",
    summary: "Vermeidet alle taktischen Fallen des Italieners, gibt Weiß aber ohne Kampf die volle Zentrumsdominanz.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Be7", "d4", "d6", "dxe5", "dxe5", "Qxd8+", "Bxd8"]
  },
  {
    id: "italian-rousseau",
    category: "1. e4 Klassisch",
    eco: "C50",
    name: "Rousseau-Gambit (3... f5?!)",
    reputation: "Fragwürdig / Königsflügel offen",
    summary: "Schwarz greift e4 sofort mit dem f-Bauern an, öffnet aber die Diagonale h5-e8 für die weiße Dame.",
    badge: "Fragwürdig • 4. d4! stark",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "f5", "d4", "fxe4", "Nxe5", "d5", "Bb5", "Bd7"]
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
    id: "elephant-gambit",
    category: "1. e4 Klassisch",
    eco: "C40",
    name: "Elefantengambit (2... d5?!)",
    reputation: "Stark fragwürdig / Widerlegt",
    badge: "Widerlegt • Bauernverlust ohne Angriff",
    summary: "Schwarz greift e4 im 2. Zug mit d5 an, bleibt aber nach 3. exd5 e4 4. De2 Sf6 5. Sc3! ohne Kompensation einen Bauern zurück.",
    moves: ["e4", "e5", "Nf3", "d5", "exd5", "e4", "Qe2", "Nf6", "Nc3", "Be7", "Nxe4", "O-O"]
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
    id: "philidor-hanham",
    category: "1. e4 Klassisch",
    eco: "C41",
    name: "Philidor-Verteidigung: Hanham-System (3... Sd7)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Zähe Festung",
    summary: "Schwarz hält das Zentrum mit d6 und e5 geschlossen, entwickelt Sd7 und bereitet Gegenspiel mit ...c6 und ...b5 vor.",
    moves: ["e4", "e5", "Nf3", "d6", "d4", "Nd7", "Bc4", "c6", "O-O", "Be7", "a4", "Ngf6"]
  },
  {
    id: "philidor-countergambit",
    category: "1. e4 Klassisch",
    eco: "C41",
    name: "Philidor-Gegengambit (3... f5?!)",
    reputation: "Fragwürdig / Riskant",
    badge: "Fragwürdig • Königsdiagonale offen",
    summary: "Ein überambitionierter Gegenstoß am Königsflügel, den Weiß mit 4. dxe5 fxe4 5. Sg5 d5 6. e6! widerlegt.",
    moves: ["e4", "e5", "Nf3", "d6", "d4", "f5", "dxe5", "fxe4", "Ng5", "d5", "e6", "Nh6"]
  },
  {
    id: "vienna-frankenstein-dracula",
    category: "1. e4 Klassisch",
    eco: "C27",
    name: "Wiener Partie: Frankenstein-Dracula (3... Sxe4!)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Scharf • Taktisches Feuerwerk",
    summary: "Nach 2. Sc3 Sf6 3. Lc4 schlägt Schwarz frech auf e4, lässt Dh5 zu und kontert mit wildem Figurenspiel.",
    moves: ["e4", "e5", "Nc3", "Nf6", "Bc4", "Nxe4", "Qh5", "Nd6", "Bb3", "Nc6", "Nb5", "g6", "Qf3", "f5"]
  },
  {
    id: "four-knights-spanish",
    category: "1. e4 Klassisch",
    eco: "C48",
    name: "Vierspringerspiel: Spanische Variante (4. Lb5)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Harmonisch & solide",
    summary: "Beide Seiten entwickeln zuerst alle Springer, bevor Weiß mit Lb5 Druck auf das Zentrum ausübt.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bb5", "Bb4", "O-O", "O-O", "d3", "d6"]
  },
  {
    id: "four-knights-halloween",
    category: "1. e4 Klassisch",
    eco: "C47",
    name: "Halloween-Gambit (4. Sxe5?!)",
    reputation: "Stark fragwürdig / Widerlegt",
    badge: "Widerlegt • Opfer ganzer Springer",
    summary: "Weiß opfert im 4. Zug einen ganzen Springer für einen Bauern, um die schwarzen Springer zu vertreiben – objektiv klar verloren.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Nxe5", "Nxe5", "d4", "Ng6", "e5", "Ng8"]
  },
  {
    id: "danish-gambit",
    category: "1. e4 Klassisch",
    eco: "C21",
    name: "Nordisches Gambit (3. c3 dxc3 4. Lc4 cxb2 5. Lxb2)",
    reputation: "Offbeat / Riskant",
    badge: "Riskant • Zwei Bauern für Läuferpaar",
    summary: "Weiß opfert zwei Bauern, um beide Läufer auf den langen Diagonalen gegen den schwarzen Königsflügel zu entfesseln.",
    moves: ["e4", "e5", "d4", "exd4", "c3", "dxc3", "Bc4", "cxb2", "Bxb2", "d5", "Bxd5", "Nf6"]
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
    id: "french-classical",
    category: "1. e4 Klassisch",
    eco: "C14",
    name: "Französisch: Klassische Variante (4. Lg5 Le7)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Kampf um e5",
    summary: "Schwarz bricht die Fesselung mit ...Le7, treibt den Springer nach d7 und untergräbt das weiße Zentrum mit ...c5 und ...f6.",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Be7", "e5", "Nfd7", "Bxe7", "Qxe7", "f4", "O-O"]
  },
  {
    id: "french-rubinstein",
    category: "1. e4 Klassisch",
    eco: "C10",
    name: "Französisch: Rubinstein-Variante (3... dxe4)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Solide Struktur",
    summary: "Schwarz gibt die Zentrumsspannung früh auf, entwickelt harmonisch ...Sd7, ...Sgf6 und ...Le7 und spielt ohne Schwächen.",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nd7", "Nf3", "Ngf6", "Nxf6+", "Nxf6"]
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
    id: "caro-kann-fantasy",
    category: "1. e4 Klassisch",
    eco: "B12",
    name: "Caro-Kann: Fantasy-Variante (3. f3)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Scharf • Offene f-Linie",
    summary: "Weiß deckt e4 mit dem f-Bauern, um nach ...dxe4 fxe4 die f-Linie für seinen Turm zu öffnen.",
    moves: ["e4", "c6", "d4", "d5", "f3", "dxe4", "fxe4", "e5", "Nf3", "Bg4", "Bc4", "Nd7"]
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
    id: "scandinavian-modern",
    category: "1. e4 Klassisch",
    eco: "B01",
    name: "Skandinavisch: Moderne Variante (2... Sf6)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Vermeidet frühe Damenzüge",
    summary: "Statt sofort mit der Dame zu schlagen, entwickelt Schwarz Sf6 und nimmt den Bauern auf d5 mit dem Springer zurück.",
    moves: ["e4", "d5", "exd5", "Nf6", "d4", "Nxd5", "Nf3", "Bg4", "Be2", "e6", "O-O", "Be7"]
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
  {
    id: "pirc-austrian-attack",
    category: "1. e4 Klassisch",
    eco: "B09",
    name: "Pirc-Verteidigung: Österreichischer Angriff (4. f4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Maximaler Zentrumsangriff",
    summary: "Weiß baut ein mächtiges Dreierzentrum (d4, e4, f4) auf, während Schwarz mit ...Lg7, ...0-0 und ...c5/e5 zum Gegenschlag ausholt.",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "f4", "Bg7", "Nf3", "O-O", "Bd3", "Na6"]
  },
  {
    id: "modern-defense",
    category: "1. e4 Klassisch",
    eco: "B06",
    name: "Moderne Verteidigung / Robatsch (1... g6)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Hypermoderne Flexibilität",
    summary: "Schwarz fianchettiert sofort Lg7, verzichtet zunächst auf Sf6 und attackiert das weiße Zentrum mit ...d6, ...a6 und ...b5.",
    moves: ["e4", "g6", "d4", "Bg7", "Nc3", "d6", "Be3", "a6", "Qd2", "b5", "f3", "Nd7"]
  },
  {
    id: "alekhine-four-pawns",
    category: "1. e4 Klassisch",
    eco: "B03",
    name: "Aljechin-Verteidigung: Vierbauernangriff (5. f4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Überdehntes Zentrum",
    summary: "Weiß treibt den Springer mit c4, d4, e5 und f4 über das Brett; Schwarz kontert sofort mit ...dxe5 und ...Sc6.",
    moves: ["e4", "Nf6", "e5", "Nd5", "d4", "d6", "c4", "Nb6", "f4", "dxe5", "fxe5", "Nc6", "Be3", "Bf5"]
  },
  {
    id: "alekhine-two-pawns-sideline",
    category: "1. e4 Klassisch",
    eco: "B02",
    name: "Aljechin: Verzicht auf e5 (2. Sc3?! d5!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Fragwürdig • Schwarz übernimmt Zentrum",
    summary: "Deckt Weiß e4 mit 2. Sc3 statt 2. e5 vorzustoßen, sprengt Schwarz mit 2... d5! das Zentrum und steht sofort bequem.",
    moves: ["e4", "Nf6", "Nc3", "d5", "exd5", "Nxd5", "Bc4", "Nb6", "Bb3", "Nc6", "Nf3", "Bf5"]
  },
  {
    id: "owens-defense",
    category: "1. e4 Klassisch",
    eco: "B00",
    name: "Owens Verteidigung (1... b6?!)",
    reputation: "Fragwürdig / Zentrumsverlust",
    badge: "Fragwürdig • Überlässt Weiß d4+e4",
    summary: "Schwarz fianchettiert sofort nach b7, erlaubt Weiß aber ein ideales Bauernzentrum (d4 + e4 + Ld3) ohne Gegendruck.",
    moves: ["e4", "b6", "d4", "Bb7", "Bd3", "e6", "Nf3", "c5", "c3", "Nf6", "Qe2", "Be7"]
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
    id: "semi-slav-meran",
    category: "1. d4 & Flanke",
    eco: "D47",
    name: "Semi-Slawisch: Meraner Variante",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Dynamischer Damenflügel",
    summary: "Schwarz vereint Slawisch (...c6) und QGD (...e6), schlägt auf c4 und stürmt mit ...b5 und ...Lb7 am Damenflügel.",
    moves: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5", "Bd3", "Bb7"]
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
    id: "tarrasch-defense",
    category: "1. d4 & Flanke",
    eco: "D34",
    name: "Tarrasch-Verteidigung (3... c5)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Aktives Figurenspiel mit Isolani",
    summary: "Kasparovs Waffe: Schwarz akzeptiert freiwillig einen isolierten Damenbauern auf d5, erhält dafür aber freie Linien für alle Figuren.",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "c5", "cxd5", "exd5", "Nf3", "Nc6", "g3", "Nf6", "Bg2", "Be7"]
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
    id: "catalan-open",
    category: "1. d4 & Flanke",
    eco: "E04",
    name: "Katalanische Eröffnung (3. g3 d5 4. Lg2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Großmeister-Liebling",
    summary: "Kombiniert das Damengambit mit dem Königsfianchetto Lg2, der die lange Diagonale h1-a8 gnadenlos dominiert.",
    moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "dxc4", "Nf3", "Be7", "O-O", "O-O", "Qc2", "a6"]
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
    id: "queens-indian",
    category: "1. d4 & Flanke",
    eco: "E15",
    name: "Damenindische Verteidigung (3. Sf3 b6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Kontrolle über e4",
    summary: "Verhindert Weiß den Vorstoß e2-e4 durch das Fianchetto ...b6 und ...Lb7 / ...La6.",
    moves: ["d4", "Nf6", "c4", "e6", "Nf3", "b6", "g3", "Ba6", "b3", "Bb4+", "Bd2", "Be7"]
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
    id: "modern-benoni",
    category: "1. d4 & Flanke",
    eco: "A70",
    name: "Moderne Benoni-Verteidigung (3. d5 e6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Asymmetrische Bauernmehrheiten",
    summary: "Schwarz schafft eine Damenflügel-Mehrheit (a7/b7/c5) und nutzt den starken Läufer auf g7 auf der langen Diagonale.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "Nf3", "Bg7"]
  },
  {
    id: "benko-gambit",
    category: "1. d4 & Flanke",
    eco: "A58",
    name: "Benko- / Wolga-Gambit (3. d5 b5)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Positionelles Bauernopfer",
    summary: "Schwarz opfert einen Bauern auf b5/a6 für dauerhaften Druck entlang der halboffenen a- und b-Linie bis ins Endspiel.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "bxa6", "Bxa6", "Nc3", "d6", "e4", "Bxf1", "Kxf1", "g6"]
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
    id: "dutch-leningrad",
    category: "1. d4 & Flanke",
    eco: "A87",
    name: "Holländisch: Leningrader System (1. d4 f5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Königsindisch mit ...f5",
    summary: "Schwarz kombiniert ...f5 mit dem Fianchetto ...g6/...Lg7 und bereitet den zentralen Vorstoß ...e5 vor.",
    moves: ["d4", "f5", "g3", "Nf6", "Bg2", "g6", "Nf3", "Bg7", "O-O", "O-O", "c4", "d6", "Nc3", "Nc6"]
  },
  {
    id: "dutch-stonewall",
    category: "1. d4 & Flanke",
    eco: "A90",
    name: "Holländisch: Stonewall-Aufbau (...d5/...e6/...f5)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Felsenfeste Kontrolle über e4",
    summary: "Schwarz errichtet eine unüberwindbare Bauernmauer auf c6-d5-e6-f5 und plant einen Königsangriff über Se4 und Tf6-h6.",
    moves: ["d4", "f5", "c4", "Nf6", "g3", "e6", "Bg2", "d5", "Nf3", "c6", "O-O", "Bd6", "b3", "Qe7"]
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
    id: "trompowsky-attack",
    category: "1. d4 & Flanke",
    eco: "A45",
    name: "Trompowsky-Angriff (1. d4 Sf6 2. Lg5)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Umgeht alle Indischen Theorien",
    summary: "Weiß entwickelt sofort Lg5, droht Lxf6 mit Doppelbauern und zwingt Schwarz direkt im 2. Zug zu konkreten Entscheidungen.",
    moves: ["d4", "Nf6", "Bg5", "Ne4", "Bf4", "c5", "f3", "Qa5+", "c3", "Nf6", "d5", "Qb6"]
  },
  {
    id: "colle-system",
    category: "1. d4 & Flanke",
    eco: "D05",
    name: "Colle-System (3. e3 & 4. Ld3)",
    reputation: "Anerkannte Sideline",
    badge: "Anerkannt • Ruhiger Aufbau für e3-e4",
    summary: "Solideste Pyramiden-Eröffnung: Weiß entwickelt harmonisch und sprengt im Mittelspiel das Zentrum mit e3-e4.",
    moves: ["d4", "d5", "Nf3", "Nf6", "e3", "e6", "Bd3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "O-O", "O-O"]
  },
  {
    id: "blackmar-diemer-gambit",
    category: "1. d4 & Flanke",
    eco: "D00",
    name: "Blackmar-Diemer-Gambit (2. e4?! dxe4 3. Sc3)",
    reputation: "Fragwürdig / Taktisches Gambit",
    badge: "Fragwürdig • Offene f-Linie für Bauern",
    summary: "Weiß opfert den e4-Bauern und schlägt mit f3 zurück, um blitzschnell anzugreifen – bei genauer Verteidigung bleibt Schwarz einen Bauern vorn.",
    moves: ["d4", "d5", "e4", "dxe4", "Nc3", "Nf6", "f3", "exf3", "Nxf3", "Bg4", "h3", "Bxf3", "Qxf3", "c6"]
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
    id: "reti-opening",
    category: "1. d4 & Flanke",
    eco: "A09",
    name: "Réti-Eröffnung (1. Sf3 d5 2. c4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Hypermoderne Flankenkontrolle",
    summary: "Weiß greift das schwarze Zentrum von der Flanke aus an und setzt Schwarz am Damenflügel mit b4 und Lb2 unter Druck.",
    moves: ["Nf3", "d5", "c4", "d4", "b4", "f6", "e3", "e5", "c5", "a5", "Qa4+", "Bd7"]
  },
  {
    id: "kings-indian-attack",
    category: "1. d4 & Flanke",
    eco: "A07",
    name: "Königsindischer Angriff / KIA (1. Sf3 & 2. g3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Universelles Angriffssystem",
    summary: "Bobby Fischers Lieblingswaffe: Königsindisch mit einem Mehrtempo für Weiß, gefolgt von e4-e5 und Königsangriff.",
    moves: ["Nf3", "d5", "g3", "Nf6", "Bg2", "c6", "O-O", "Bg4", "d3", "Nbd7", "Nbd2", "e5", "e4", "Bd6"]
  },
  {
    id: "birds-opening",
    category: "1. d4 & Flanke",
    eco: "A03",
    name: "Bird-Eröffnung (1. f4 d5)",
    reputation: "Offbeat / Flankenspiel",
    badge: "Offbeat • Kontrolle über e5",
    summary: "Weiß kontrolliert sofort e5 und baut mit Sf3, e3, b3 und Lb2 eine langfristige Königsflügel-Initiative auf.",
    moves: ["f4", "d5", "Nf3", "Nf6", "e3", "g6", "Be2", "Bg7", "O-O", "O-O", "d3", "c5"]
  },
  {
    id: "froms-gambit",
    category: "1. d4 & Flanke",
    eco: "A02",
    name: "Froms Gambit gegen Bird (1. f4 e5?!)",
    reputation: "Zweifelhaft / Taktische Falle",
    badge: "Zweifelhaft • Opfer auf e5",
    summary: "Schwarz nutzt die Schwächung durch 1. f4 sofort mit 1... e5 aus; Weiß kann mit 2. e4! ins Königsgambit wechseln oder den Bauern annehmen.",
    moves: ["f4", "e5", "fxe5", "d6", "exd6", "Bxd6", "Nf3", "g5", "g3", "g4", "Nh4", "Ne7"]
  },
  {
    id: "larsen-opening",
    category: "1. d4 & Flanke",
    eco: "A01",
    name: "Larsen-Eröffnung (1. b3)",
    reputation: "Offbeat / Hypermodern",
    badge: "Offbeat • Fianchetto auf b2",
    summary: "Bent Larsens Markenzeichen: Der Läufer auf b2 zielt sofort auf e5 und den schwarzen Königsflügel.",
    moves: ["b3", "e5", "Bb2", "Nc6", "e3", "Nf6", "Bb5", "Bd6", "Na3", "O-O"]
  },
  {
    id: "sokolsky-orangutan",
    category: "1. d4 & Flanke",
    eco: "A00",
    name: "Sokolsky / Orang-Utan (1. b4?!)",
    reputation: "Fragwürdig / Flankenzug",
    badge: "Fragwürdig • Überlässt Schwarz Zentrum",
    summary: "Weiß greift nach Raum am Damenflügel, doch Schwarz besetzt mit 1... e5 und ...d5 mühelos das Zentrum.",
    moves: ["b4", "e5", "Bb2", "Bxb4", "Bxe5", "Nf6", "Nf3", "O-O", "e3", "d5"]
  },
  {
    id: "grob-attack",
    category: "1. d4 & Flanke",
    eco: "A00",
    name: "Grob-Angriff (1. g4?!)",
    reputation: "Stark fragwürdig / Widerlegt",
    badge: "Widerlegt • Königsflügel ruiniert",
    summary: "Der berüchtigte Flankenstoß 1. g4 schwächt den Königsflügel irreversibel – nach 1... d5! 2. Lg2 Lxg4 steht Schwarz bereits klar besser.",
    moves: ["g4", "d5", "Bg2", "Bxg4", "c4", "c6", "cxd5", "cxd5", "Qb3", "e6", "Qxb7", "Nd7"]
  },

  // LOGISCH AUSSEHENDE UNKONVENTIONELLE ZÜGE (CLUBSPIELER-ABWEICHUNGEN)
  {
    id: "unconv-wayward-queen",
    category: "Unkonventionelle Züge",
    eco: "C20",
    name: "Früher Damenausflug / Parham-Angriff (2. Dh5?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Logischer Anfängerzug • Wird mit Tempo gejagt",
    summary: "Sieht nach direktem Angriff auf e5 und f7 aus, verliert aber nach 2... Sc6 3. Lc4 g6! 4. Df3 Sf6 wertvolle Entwicklungstempi.",
    moves: ["e4", "e5", "Qh5", "Nc6", "Bc4", "g6", "Qf3", "Nf6", "Ne2", "Bg7", "d3", "O-O"]
  },
  {
    id: "unconv-passive-d3-open",
    category: "Unkonventionelle Züge",
    eco: "C44",
    name: "Passives 3. d3?! im Offenen Spiel",
    reputation: "Offbeat / Passiv",
    badge: "Sieht solide aus • Sperrt Lf1 ein",
    summary: "Weiß deckt e4 übervorsichtig mit 3. d3, sperrt aber seinen eigenen Königsläufer ein – Schwarz gleicht sofort mit 3... d5! aus.",
    moves: ["e4", "e5", "Nf3", "Nc6", "d3", "Nf6", "Be2", "d5", "exd5", "Nxd5", "O-O", "Be7"]
  },
  {
    id: "unconv-italian-four-knights-trick",
    category: "Unkonventionelle Züge",
    eco: "C50",
    name: "Italienisches Vierspringerspiel (4. Sc3 Sf6 5. Lc4?!)",
    reputation: "Fragwürdig / Zentrumsgabel-Trick",
    badge: "Sieht harmonisch aus • 5... Sxe4! sprengt Zentrum",
    summary: "Scheinbar natürliche Entwicklung aller Figuren, erlaubt Schwarz aber sofort 5... Nxe4! 6. Nxe4 d5! mit starkem Zentrum.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bc4", "Nxe4", "Nxe4", "d5", "Bd3", "dxe4", "Bxe4"]
  },
  {
    id: "unconv-ruy-cordel-bc5",
    category: "Unkonventionelle Züge",
    eco: "C64",
    name: "Spanisch: Frühes 3... Lc5?! (Cordel-Verteidigung)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Logischer Läuferzug • Erlaubt c3 + d4!",
    summary: "Schwarz entwickelt den Läufer aktiv nach c5, doch Weiß errichtet mit 4. c3! und 5. d4! ein starkes Zentrum mit Tempo gegen Lc5.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Bc5", "c3", "Nf6", "O-O", "O-O", "d4", "Bb6"]
  },
  {
    id: "unconv-delayed-bowdler",
    category: "Unkonventionelle Züge",
    eco: "B50",
    name: "Verzögerter Bowdler gegen Sizilianisch (3. Lc4?!)",
    reputation: "Fragwürdig / Tempoverlust",
    badge: "Häufiger Online-Zug • Prallt an ...e6 ab",
    summary: "Nach 1. e4 c5 2. Sf3 d6 zieht Weiß 3. Lc4 statt 3. d4 – Schwarz spielt ...Sf6 und ...e6 und gewinnt sofort Zeit gegen den Läufer.",
    moves: ["e4", "c5", "Nf3", "d6", "Bc4", "Nf6", "Nc3", "e6", "O-O", "Be7", "d4", "cxd4", "Nxd4"]
  },
  {
    id: "unconv-sicilian-early-d3",
    category: "Unkonventionelle Züge",
    eco: "B20",
    name: "Sizilianisch: Frühes 2. d3?! ohne Sc3",
    reputation: "Offbeat / Passiv",
    badge: "Vorsichtiger Zug • Überlässt Schwarz Raum",
    summary: "Weiß will einfach e4 decken und ruhig entwickeln, gibt Schwarz aber freie Hand für ...Sc6, ...g6, ...Lg7 und ...d5.",
    moves: ["e4", "c5", "d3", "Nc6", "Nf3", "g6", "g3", "Bg7", "Bg2", "e6", "O-O", "Nge7"]
  },
  {
    id: "unconv-french-nc3-d4",
    category: "Unkonventionelle Züge",
    eco: "C00",
    name: "Französisch: 2. Sf3 d5 3. Sc3?! (Erlaubt 3... d4!)",
    reputation: "Fragwürdig / Raumverlust",
    badge: "Logische Deckung • Springer wird vertrieben",
    summary: "Weiß deckt e4 mit 3. Sc3 statt e5/exd5 zu spielen – Schwarz stößt sofort 3... d4! vor und gewinnt Raum mit Tempo.",
    moves: ["e4", "e6", "Nf3", "d5", "Nc3", "d4", "Ne2", "c5", "Ng3", "Nc6", "Bc4", "Nf6"]
  },
  {
    id: "unconv-early-london-bf4",
    category: "Unkonventionelle Züge",
    eco: "D00",
    name: "Sofortiges 2. Lf4?! vor 2. Sf3 im Damenbauernspiel",
    reputation: "Offbeat / Empfindliches b2",
    badge: "Sieht wie London aus • 2... c5! 3. e3 Db6!",
    summary: "Zieht Weiß 2. Lf4 bevor Sf3 steht, greift Schwarz sofort mit 2... c5! und 3... Db6! den ungedeckten Bauern auf b2 an.",
    moves: ["d4", "d5", "Bf4", "c5", "e3", "Nc6", "c3", "Qb6", "Qb3", "c4", "Qc2", "Bf5"]
  },
  {
    id: "unconv-queens-pawn-nc3",
    category: "Unkonventionelle Züge",
    eco: "D00",
    name: "Symmetrisches 2. Sc3?! im Damenbauernspiel",
    reputation: "Fragwürdig / Blockiert c-Bauern",
    badge: "Natürlicher Springerzug • Verhindert c2-c4",
    summary: "Der Springer auf c3 blockiert den wichtigen c2-Bauern – Schwarz baut mit ...Sf6, ...c6 und ...Lf5 ein müheloses Zentrum auf.",
    moves: ["d4", "d5", "Nc3", "Nf6", "Bf4", "c6", "e3", "Bf5", "Nf3", "e6", "Bd3", "Bxd3"]
  },
  {
    id: "unconv-veresov-2nc3",
    category: "Unkonventionelle Züge",
    eco: "D01",
    name: "Indisch: 1. d4 Sf6 2. Sc3?! (Veresov-Versuch)",
    reputation: "Offbeat / Blockiert c-Bauern",
    badge: "Zielt auf e4 • Schwarz verhindert mit 2... d5!",
    summary: "Weiß will 3. e4 erzwingen, doch Schwarz stoppt den Plan sofort mit 2... d5! und nutzt den blockierten c2-Bauern aus.",
    moves: ["d4", "Nf6", "Nc3", "d5", "Bg5", "Bf5", "f3", "c5", "e4", "dxe4", "d5", "exf3"]
  },
  {
    id: "unconv-early-bg4-philidor",
    category: "Unkonventionelle Züge",
    eco: "C41",
    name: "Frühe Fesselung 3... Lg4?! vor Königsflügel-Entwicklung",
    reputation: "Fragwürdig / Schwaches b7",
    badge: "Sieht aggressiv aus • Erlaubt Db3 & h3/g4",
    summary: "Schwarz fesselt Sf3 bevor Lf8/Sg8 entwickelt sind – Weiß nutzt das ungedeckte Feld b7 und gewinnt das Läuferpaar.",
    moves: ["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "Nc6", "h3", "Bh5", "Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"]
  },
  {
    id: "unconv-english-defense-b6",
    category: "Unkonventionelle Züge",
    eco: "A40",
    name: "Englische Verteidigung (1. d4 e6 2. c4 b6?!)",
    reputation: "Offbeat / Zentrumsverlust",
    badge: "Hypermodernes Fianchetto • Weiß baut d4+e4",
    summary: "Schwarz fianchettiert sofort nach b7, erlaubt Weiß aber mit 3. e4! und 4. Ld3 ein mächtiges Bauernzentrum.",
    moves: ["d4", "e6", "c4", "b6", "e4", "Bb7", "Bd3", "Nc6", "Nf3", "Nb4", "Be2", "Bxe4"]
  },
  {
    id: "unconv-bishops-opening-passive-d3",
    category: "Unkonventionelle Züge",
    eco: "C24",
    name: "Läufereröffnung mit passivem 3. d3?!",
    reputation: "Offbeat / Passiv",
    badge: "Vorsichtiger Aufbau • Schwarz übernimmt Zentrum",
    summary: "Nach 1. e4 e5 2. Lc4 Sf6 spielt Weiß 3. d3 statt 3. d4 – Schwarz bereitet mit ...c6 sofort ...d5! vor.",
    moves: ["e4", "e5", "Bc4", "Nf6", "d3", "c6", "Nf3", "d5", "exd5", "cxd5", "Bb3", "Nc6"]
  },
  {
    id: "unconv-sicilian-closed-nc3-nc6-nc3",
    category: "Unkonventionelle Züge",
    eco: "B23",
    name: "Sizilianisch: 2. Sf3 Sc6 3. Sc3?! (Verzicht auf d4)",
    reputation: "Offbeat / Harmlos",
    badge: "Natürliche Entwicklung • Schwarz gleicht sofort aus",
    summary: "Ohne 3. d4 oder 3. Lb5 kann Schwarz bequem ...g6, ...Lg7 und ...e6/...Sge7 spielen, ohne dass Weiß Druck aufbaut.",
    moves: ["e4", "c5", "Nf3", "Nc6", "Nc3", "g6", "Bb5", "Bg7", "O-O", "e5", "d3", "Nge7"]
  }
];

// ==========================================
// 4. TREE BUILDER & DEEP MASTERCLASS LINES
// ==========================================
class TreeNode {
  constructor(fen, san = null) {
    this.fen = fen;
    this.san = san;
    this.children = {};
    this.encyclopediaData = null;
  }
}

const buildOpeningTree = () => {
  const startGame = new Chess();
  const root = new TreeNode(startGame.fen());
  root.encyclopediaData = CORE_ENCYCLOPEDIA[root.fen];

  const getCleanFen = (fen) => fen.split(' ').slice(0, 4).join(' ');

  const addPath = (movesArray, annotations = {}) => {
    let curr = root;
    const tempGame = new Chess();

    movesArray.forEach((san, index) => {
      try {
        const moveRes = tempGame.move(san);
        if (!moveRes) return;
      } catch (e) {
        return;
      }

      const fullFen = tempGame.fen();
      const cleanFen = getCleanFen(fullFen);

      if (!curr.children[san]) {
        curr.children[san] = new TreeNode(fullFen, san);
      }
      curr = curr.children[san];

      const exactMatch = Object.keys(CORE_ENCYCLOPEDIA).find(k => getCleanFen(k) === cleanFen);
      if (exactMatch && !curr.encyclopediaData) {
        curr.encyclopediaData = CORE_ENCYCLOPEDIA[exactMatch];
      }

      if (annotations[index]) {
        const ann = annotations[index];
        curr.encyclopediaData = {
          name: ann.title,
          reputation: ann.reputation || curr.encyclopediaData?.reputation || "Anerkannte Hauptwaffe",
          explanation: ann.explanation,
          strategicGoals: ann.goals || [
            "Zentrumskontrolle und Figurenaktivität harmonisieren.",
            "Königssicherheit gewährleisten und eigene Bauernhebel vorbereiten."
          ],
          tacticalMotifs: ann.motifs || ["Entwicklungsvorsprung", "Zentrumsdruck"],
          drawbacks: ann.drawbacks || curr.encyclopediaData?.drawbacks || [],
          pawnStructure: ann.structure || curr.encyclopediaData?.pawnStructure || "Dynamische Mittelspielstruktur.",
          famousGames: ann.games || [],
          engineEvaluation: ann.eval !== undefined ? ann.eval : (curr.encyclopediaData?.engineEvaluation ?? 0.2),
          sidelineNotes: {
            ...(curr.encyclopediaData?.sidelineNotes || {}),
            ...(ann.sidelineNotes || {})
          }
        };
      }
    });
  };

  // --- 1. SIZILIANISCH KOMPLEX (OFFEN, GESCHLOSSEN, ANTI-SIZILIANISCH & ALLE SIDELINES) ---
  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Be7", "Qf3", "Qc7", "O-O-O"], {
    9: {
      title: "5... a6 (Najdorf-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Miguel Najdorfs Meisterzug: Kontrolliert b5 gegen Lb5/Sb5, bereitet ...b5 am Damenflügel und ...e5 im Zentrum vor.",
      drawbacks: ["Schwarz verzichtet vorübergehend auf Figurenentwicklung für einen Bauernzug am Flügel – Weiß muss sofort scharf spielen."]
    },
    10: {
      title: "6. Lg5 (Najdorf Hauptvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die klassische und schärfste Fortsetzung gegen Najdorf: Weiß fesselt Sf6 und droht e4-e5."
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6", "f3", "Be7", "Qd2", "O-O", "O-O-O"], {
    10: {
      title: "6. Le3 (Englischer Angriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Moderne Großmeisterwaffe: Weiß stützt d4, zieht nach 6... e5 den Springer nach b3 und startet mit f3, Dd2, 0-0-0 und g4 einen Bauernsturm."
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "f3", "O-O", "Qd2", "Nc6", "Bc4"], {
    9: {
      title: "5... g6 (Sizilianischer Drache)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Der Läufer auf g7 beherrscht die lange Diagonale h8-a1 wie ein Feuer speiender Drache.",
      drawbacks: ["Der vorgeschobene g6-Bauer bietet Weiß im Jugoslawischen Angriff mit f3, Le3, Dd2, 0-0-0 und h4-h5 ein klares Angriffsziel."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "g6", "c4", "Bg7", "Be3", "Nf6", "Nc3"], {
    7: {
      title: "4... g6 (Beschleunigter Drache)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz spart sich ...d6, um später ...d5 in einem einzigen Tempo durchzusetzen.",
      drawbacks: ["Erlaubt Weiß 5. c4! (Maroczy-Bindung), wodurch Weiß das Feld d5 dauerhaft im Griff behält."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5"], {
    9: {
      title: "5... e5 (Sveshnikov-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Dynamisches Meisterwerk: Schwarz akzeptiert bewusst ein schwaches Feld auf d5 und einen rückständigen d6-Bauern, gewinnt aber Tempo und Raum.",
      drawbacks: ["Das Loch auf d5 und der rückständige d6-Bauer erfordern präzises, aktives Figurenspiel, sonst dominiert Weiß die weißen Felder."]
    }
  });

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nc3", "Qc7", "Be3", "a6", "Qd2", "Nf6", "O-O-O"], {
    7: {
      title: "4... Sc6 (Taimanov-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz entwickelt Sc6 und Dc7, verzichtet zunächst auf ...d6 und behält die Option ...Lb4."
    }
  });

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "a6", "Bd3", "Bc5", "Nb3", "Ba7", "O-O", "Nc6"], {
    7: {
      title: "4... a6 (Kan- / Paulsen-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Elastisches Igel-System: Schwarz verhindert Sb5/Lb5 und hält alle Bauern- und Figurenformationen flexibel."
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e6", "g4", "h6", "h4", "Nc6"], {
    9: {
      title: "5... e6 (Scheveninger Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Das 'kleine Zentrum' e6+d6 kontrolliert alle zentralen Einbruchsfelder.",
      drawbacks: ["Erlaubt Weiß im 6. Zug sofort den scharfen Keres-Angriff 6. g4! am Königsflügel."]
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6", "Bg5", "e6", "Qd2", "a6", "O-O-O"], {
    10: {
      title: "6. Lg5 (Richter-Rauzer-Angriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß entwickelt den Läufer aktiv nach g5, droht Lxf6 mit Doppelbauern und rochiert lang.",
      drawbacks: ["Nach 0-0-0 bietet der weiße König auf c1 dem schwarzen Gegenspiel über die c-Linie eine direkte Angriffsfläche."]
    }
  });

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6", "Ndb5", "Bb4", "a3", "Bxc3+", "Nxc3", "d5"], {
    9: {
      title: "5... Sc6 (Vierspringer-Sizilianisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz provoziert Sdb5, fesselt Sc3 mit ...Lb4 und schlägt rechtzeitig mit ...d5 im Zentrum zurück.",
      drawbacks: ["Schwarz gibt meist sein Läuferpaar auf c3 ab, um das Zentrum mit ...d5 zu befreien."]
    }
  });

  // Geschlossenes Sizilianisch, Grand Prix & Anti-Sizilianisch
  addPath(["e4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "f4", "e6", "Nf3", "Nge7", "O-O", "O-O"], {
    4: {
      title: "3. g3 (Geschlossenes Sizilianisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fianchettiert den Königsläufer, hält das Zentrum geschlossen und bereitet einen Königsangriff mit d3, f4 und Sf3 vor."
    }
  });

  addPath(["e4", "c5", "Nc3", "Nc6", "Nge2", "g6", "d4", "cxd4", "Nxd4", "Bg7", "Be3", "Nf6", "Bc4", "O-O"], {
    4: {
      title: "3. Sge2 (Chameleon-System)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß hält sich die Option offen, jederzeit überraschend mit d4 ins offene Sizilianisch zu wechseln."
    }
  });

  addPath(["e4", "c5", "Nc3", "Nc6", "f4", "g6", "Nf3", "Bg7", "Bb5", "Nd4", "O-O", "a6"], {
    4: {
      title: "3. f4 (Grand-Prix-Angriff)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Direkter Königsflügel-Angriff mit f4, Sf3, Lb5/Lc4 und De1-h4.",
      drawbacks: ["Schwächt die Königsdiagonale e1-h4; wenn Schwarz mit ...e6, ...Sge7 und ...d5 im Zentrum kontert, verpufft der Flügelsturm."]
    }
  });

  addPath(["e4", "c5", "c3", "Nf6", "e5", "Nd5", "d4", "cxd4", "Nf3", "Nc6", "cxd4", "d6"], {
    2: {
      title: "2. c3 (Alapin-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß bereitet d4 vor, um einen starken Zentrumsbauern auf d4 zu behaupten.",
      drawbacks: ["Nimmt dem eigenen Damenspringer das beste Feld c3 und erlaubt Schwarz mit 2... Sf6 oder 2... d5 schnelles Gegenspiel."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "c3", "Nf6", "e5", "Nd5", "d4", "cxd4", "cxd4", "d6"], {
    4: {
      title: "3. c3 (Verzögertes Alapin)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß spart sich 2. c3 auf und erzwingt nach 2... Sc6 ein volles Bauernzentrum mit d4.",
      drawbacks: ["Nach 3... Sf6 4. e5 Sd5 kann Schwarz den e5-Bauern mit ...d6 und ...Lg4 unter Druck setzen."]
    }
  });

  addPath(["e4", "c5", "d4", "cxd4", "c3", "dxc3", "Nxc3", "Nc6", "Nf3", "d6", "Bc4", "e6", "O-O"], {
    4: {
      title: "3. c3 (Smith-Morra-Gambit)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß opfert einen Bauern für offene c- und d-Linien und blitzschnelle Figurenentwicklung.",
      drawbacks: ["Bei genauer Verteidigung (z.B. ...a6, ...Sge7, ...Sg6, ...Le7) behält Schwarz seinen Mehrbauern bis ins Endspiel."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "Bb5", "g6", "O-O", "Bg7", "Re1", "Nf6", "c3", "O-O"], {
    4: {
      title: "3. Lb5 (Rossolimo-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß vermeidet das offene Sizilianisch, droht Lxc6 mit Doppelbauern und kontrolliert e5.",
      drawbacks: ["Weiß gibt oft früh sein Läuferpaar ab, um die schwarze Bauernstruktur zu beschädigen."]
    }
  });

  // Alle Sizilianisch Sidelines & Fragwürdige/Widerlegte Fallen
  addPath(["e4", "c5", "Nf3", "d6", "Bb5+", "Bd7", "Bxd7+", "Qxd7", "O-O", "Nc6", "c3", "Nf6"], {
    4: {
      title: "3. Lb5+ (Moskauer Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Anti-Najdorf-System: Weiß gibt früh Schach, tauscht die weißfeldrigen Läufer und baut mit c3 + d4 ein starkes Zentrum auf.",
      drawbacks: ["Nach dem Läufertausch auf d7 hat Schwarz keine Probleme mehr mit seinem sonst oft passiven Damenläufer."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb5", "d6", "N1c3", "a6", "Na3", "b5"], {
    7: {
      title: "4... e5 (Kalashnikov-Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Scharfer Verwandter des Sveshnikov: Schwarz vertreibt Sd4 sofort im 4. Zug und expandiert mit ...a6 und ...b5.",
      drawbacks: ["Hinterlässt genau wie im Sveshnikov das schwache Feld d5 und den rückständigen d6-Bauern."]
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Qxd4", "Nc6", "Bb5", "Bd7", "Bxc6", "Bxc6"], {
    6: {
      title: "4. Dxd4 (Chekhover-Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß nimmt mit der Dame zurück und errichtet nach 4... Sc6 5. Lb5 Ld7 6. Lxc6 Lxc6 eine Maroczy-Struktur mit c4.",
      drawbacks: ["Weiß verliert ein Tempo durch den frühen Damenzug und gibt früh das Läuferpaar auf c6 ab."]
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "f3", "e5", "Nb3", "Be6"], {
    8: {
      title: "5. f3 (Prins-Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß deckt e4 prophylaktisch und bereitet c4 vor.",
      drawbacks: ["5. f3 nimmt dem Springer das Feld f3 und schwächt die Diagonale e1-h4 etwas."]
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bd7", "Be2", "Nc6"], {
    9: {
      title: "5... Ld7 (Kupreichik-Variante)",
      reputation: "Offbeat / Überraschungswaffe",
      explanation: "Überraschungswaffe, die die c-Linie sofort räumt und f6 gegen Lg5 deckt.",
      drawbacks: ["Der Läufer auf d7 steht zunächst etwas passiv und nimmt dem Springer das Rückzugsfeld d7."]
    }
  });

  addPath(["e4", "c5", "b4", "cxb4", "a3", "d5", "exd5", "Qxd5", "Nf3", "e5", "axb4", "Bxb4"], {
    2: {
      title: "2. b4?! (Flügelgambit / Wing Gambit)",
      reputation: "Fragwürdig / Widerlegt",
      explanation: "Weiß opfert den b-Bauern, um den schwarzen c5-Bauern aus der Mitte wegzulenken.",
      drawbacks: ["Wird durch 2... cxb4 3. a3 d5! sofort widerlegt: Schwarz befreit sein Zentrum mit Tempo und behält einen gesunden Mehrbauern."],
      eval: -0.75
    }
  });

  addPath(["e4", "c5", "Bc4", "e6", "Nc3", "a6", "a4", "Nc6", "Nf3", "Nge7", "d4", "cxd4", "Nxd4"], {
    2: {
      title: "2. Lc4?! (Bowdler-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Einer der häufigsten Clubspieler-Züge gegen Sizilianisch – der Läufer zielt auf f7.",
      drawbacks: ["Nach 2... e6! beißt der Läufer auf Granit. Schwarz spielt ...a6, ...Sc6, ...Sge7 und ...d5 und gewinnt ein volles Tempo gegen Lc4."],
      eval: -0.35
    }
  });

  addPath(["e4", "c5", "b3", "Nc6", "Bb2", "e5", "Bb5", "d6", "Ne2", "Nf6"], {
    2: {
      title: "2. b3?! (Snyder-Variante)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß fianchettiert sofort auf b2, um e5 unter Kontrolle zu nehmen.",
      drawbacks: ["Übt keinerlei Druck auf das Zentrum aus – nach 2... Sc6 und ...e5 prallt der Läufer auf b2 an einer festen Bauernkette ab."],
      eval: -0.2
    }
  });

  addPath(["e4", "c5", "a3", "Nc6", "b4", "cxb4", "axb4", "Nxb4", "c3", "Nc6", "d4", "d5"], {
    2: {
      title: "2. a3?! (Mengarini-Variante)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß bereitet b2-b4 vor, ohne dabei eine Figur zu entwickeln.",
      drawbacks: ["Kostet wertvolle Zeit im Zentrum – Schwarz entwickelt sich mit ...Sc6 und ...d5 mühelos und übernimmt die Initiative."],
      eval: -0.45
    }
  });

  addPath(["e4", "c5", "c4", "Nc6", "Nc3", "g6", "g3", "Bg7", "Bg2", "d6", "Nge2", "e6"], {
    2: {
      title: "2. c4?! (Staunton-Cochrane-Variante)",
      reputation: "Fragwürdig / Schwaches d4",
      explanation: "Weiß verhindert ...d5, errichtet aber eine symmetrische Bauernstruktur mit c4 und e4.",
      drawbacks: ["Schwächt das zentrale Schlüsselfeld d4 irreversibel – kein weißer Bauer kann d4 je wieder verteidigen."],
      eval: -0.4
    }
  });

  addPath(["e4", "c5", "f4", "d5", "exd5", "Nf6", "Bb5+", "Bd7", "Bxd7+", "Qxd7", "c4", "e6"], {
    2: {
      title: "2. f4?! (McDonnell-Angriff)",
      reputation: "Fragwürdig / Gegenschlag ...d5!",
      explanation: "Weiß will sofort einen Grand-Prix-Angriff starten, ohne vorher 2. Sc3 zu spielen.",
      drawbacks: ["Ohne den Springer auf c3 kontrolliert Weiß d5 nicht – Schwarz kontert sofort mit 2... d5! und steht klar bequemer."],
      eval: -0.5
    }
  });

  addPath(["e4", "c5", "Ne2", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6"], {
    2: {
      title: "2. Se2?! (Keres-System)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß will c3 und d4 spielen, ohne den Springer nach f3 zu stellen.",
      drawbacks: ["Blockiert den eigenen Läufer auf f1 und gibt Schwarz freie Hand bei der Entwicklung."],
      eval: -0.15
    }
  });

  addPath(["e4", "c5", "Nf3", "Nf6", "e5", "Nd5", "Nc3", "e6", "Nxd5", "exd5", "d4", "Nc6"], {
    3: {
      title: "2... Sf6?! (Nimzowitsch-Sizilianisch)",
      reputation: "Fragwürdig / Isolierter d5-Bauer",
      explanation: "Schwarz lockt den weißen Bauern nach e5 wie in der Aljechin-Verteidigung.",
      drawbacks: ["Nach 3. e5 Nd5 4. Nc3 e6 5. Nxd5 exd5 6. d4 entsteht ein isolierter Doppelbauer auf d5/d6, den Weiß leicht blockiert."],
      eval: 0.65
    }
  });

  addPath(["e4", "c5", "Nf3", "a6", "c4", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb3", "Nf6"], {
    3: {
      title: "2... a6?! (O'Kelly-Variante)",
      reputation: "Offbeat / Tricksystem",
      explanation: "Spekuliert auf 3. d4 cxd4 4. Sxd4 Sf6 5. Sc3 e5!, was Schwarz ein verbessertes Sveshnikov ohne ...Sc6 gäbe.",
      drawbacks: ["Weiß umgeht die Falle mit 3. c4! (Maroczy-Bindung) oder 3. c3! und bestraft den frühen Flügelzug 2... a6."],
      eval: 0.45
    }
  });

  addPath(["e4", "c5", "Nf3", "g6", "d4", "cxd4", "Qxd4", "Nf6", "e5", "Nc6", "Qa4", "Nd5"], {
    3: {
      title: "2... g6?! (Hyper-Beschleunigter Drache)",
      reputation: "Fragwürdig / Frühes Dxd4",
      explanation: "Schwarz will sofort ...Lg7 spielen, ohne vorher ...d6 oder ...Sc6 einzuschalten.",
      drawbacks: ["Da kein Springer auf c6 steht, schlägt Weiß nach 3. d4 cxd4 mit 4. Qxd4! zurück und greift sofort den Turm auf h8 an."],
      eval: 0.6
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "e5", "Nb5", "a6", "Nd6+", "Bxd6", "Qxd6"], {
    9: {
      title: "5... a6?! (Löwenthal-Variante)",
      reputation: "Fragwürdig / Verlust des Läuferpaars",
      explanation: "Schwarz vertreibt den Springer sofort mit ...a6 statt ...d6 wie im Kalashnikov.",
      drawbacks: ["Nach 6. Nd6+ Bxd6 7. Qxd6 verliert Schwarz seinen wichtigsten Läufer und bleibt auf dauerhaft schwachen schwarzen Feldern sitzen."],
      eval: 0.85
    }
  });

  addPath(["e4", "c5", "Nf3", "b6", "d4", "cxd4", "Nxd4", "Bb7", "Nc3", "a6", "Bd3", "e6"], {
    3: {
      title: "2... b6?! (Katalimov-Variante)",
      reputation: "Fragwürdig / Raumverlust",
      explanation: "Schwarz fianchettiert den Damenläufer sofort nach b7.",
      drawbacks: ["Überlässt Weiß mühelos das Zentrum und entwickelt am Königsflügel zu langsam."],
      eval: 0.7
    }
  });

  addPath(["e4", "c5", "Nf3", "e5", "Nxe5", "Qe7", "d4", "d6", "Nf3", "Qxe4+", "Be2", "cxd4"], {
    3: {
      title: "2... e5?! (Jalalabad-Variante)",
      reputation: "Stark fragwürdig / Bauernverlust",
      explanation: "Ein berüchtigter Online-Trick: Schwarz opfert e5, um nach 3. Sxe5 De7 4. d4 d6 den Bauern auf e4 zurückzuholen.",
      drawbacks: ["Nach 5. Nf3 Qxe4+ 6. Be2! hat Weiß einen riesigen Entwicklungsvorsprung und jagt die exponierte schwarze Dame."],
      eval: 1.25
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bb4", "Nxc6", "bxc6", "Qd4"], {
    9: {
      title: "5... Lb4?! (Fesselungs-Variante)",
      reputation: "Fragwürdig / Königsfeld-Schwäche",
      explanation: "Schwarz fesselt Sc3, anstatt 5... d6, 5... e5 oder 5... e6 zu spielen.",
      drawbacks: ["Nach 6. Nxc6 bxc6 7. Qd4! oder 7. Bd3 wird der Läufer auf b4 zum Angriffsziel und g7 bleibt ungedeckt."],
      eval: 0.75
    }
  });

  // --- 2. RUY LOPEZ & OFFENE SPIELE ---
  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O", "h3", "Nb8"], {
    5: { title: "3... a6 (Morphy-Verteidigung)", explanation: "Die Hauptvariante der Spanischen Partie. Schwarz befragt den Läufer sofort und gewinnt die Option ...b5." },
    17: { title: "9... Sb8! (Das Breyer-System)", explanation: "Der Springer zieht nach d7, um den c5-Vorstoß vorzubereiten und Platz für die Läufer zu schaffen." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5", "Qxd8+", "Kxd8"], {
    5: {
      title: "3... Sf6 (Berliner Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die 'Berliner Mauer': Schwarz greift e4 an und strebt ein extrem zähes Endspiel mit Läuferpaar an.",
      drawbacks: ["Schwarz verzichtet auf das Rochaderecht (König landet auf d8) und nimmt Doppelbauern auf c6/c7 in Kauf."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5", "exd5", "Nxd5", "Nxe5", "Nxe5", "Rxe5", "c6"], {
    15: {
      title: "8... d5! (Marshall-Angriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Frank Marshalls berühmtes Bauernopfer! Schwarz öffnet die e-Linie und entfesselt alle Figuren auf den weißen König.",
      drawbacks: ["Schwarz ist dauerhaft einen Bauern im Rückstand – wenn Weiß alle Angriffswellen abwehrt, entscheidet der Mehrbauer."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Nxe4", "d4", "b5", "Bb3", "d5", "dxe5", "Be6"], {
    9: {
      title: "5... Sxe4 (Offene Spanische Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Statt 5... Le7 zu spielen, greift Schwarz sofort im Zentrum zu und aktiviert alle Figuren mit ...b5, ...d5 und ...Le6.",
      drawbacks: ["Die schwarzen Bauern am Damenflügel (a6/b5/c5) werden oft vorgerückt und können im Endspiel anfällig werden."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6", "O-O", "Bg4", "h3", "h5"], {
    6: {
      title: "4. Lxc6 (Spanische Abtauschvariante)",
      reputation: "Anerkannte Sideline",
      explanation: "Bobby Fischers Spezialwaffe! Weiß ruiniert die schwarze Bauernstruktur und zielt auf ein gewonnenes Bauernendspiel.",
      drawbacks: ["Weiß gibt schon im 4. Zug freiwillig sein starkes Läuferpaar auf."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "f5", "Nc3", "fxe4", "Nxe4", "d5", "Nxe5", "dxe4", "Nxc6", "Qg5"], {
    5: {
      title: "3... f5?! (Schliemann- / Jaenisch-Gambit)",
      reputation: "Zweifelhaft / Riskant",
      explanation: "Schwarz kontert am Flügel statt im Zentrum.",
      drawbacks: ["Schwächt die Diagonale a2-g8 und entblößt den schwarzen König vor der Rochade; 4. d3! oder 4. Nc3! sichert Weiß klaren Vorteil."],
      eval: 0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nd4", "Nxd4", "exd4", "O-O", "Bc5", "d3", "c6", "Ba4", "Ne7"], {
    5: {
      title: "3... Sd4?! (Bird-Verteidigung)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz zieht denselben Springer zweimal, um den spanischen Läufer abzutauschen.",
      drawbacks: ["Kostet wertvolle Entwicklungszeit und hinterlässt einen leicht angreifbaren Bauern auf d4."],
      eval: 0.65
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nge7", "Nc3", "g6", "d4", "exd4", "Nxd4", "Bg7"], {
    5: {
      title: "3... Sge7?! (Cozio-Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Deckt Sc6 mit dem Königsspringer ab.",
      drawbacks: ["Blockiert den eigenen schwarzfeldrigen Läufer auf f8 und überlässt Weiß mühelos das Zentrum."],
      eval: 0.7
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "d6", "d4", "Bd7", "Nc3", "Nf6", "O-O", "Be7"], {
    5: {
      title: "3... d6?! (Steinitz-Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Schwarz hält das Zentrum fest, gibt aber freiwillig viel Raum auf.",
      drawbacks: ["Der Läufer auf f8 bleibt hinter dem d6-Bauern eingesperrt und Schwarz leidet dauerhaft unter Platzmangel."],
      eval: 0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "a6"], {
    6: { title: "4. c3 (Giuoco Piano Aufbau)", explanation: "Weiß bereitet d3/d4 vor und schafft ein Rückzugsfeld auf c2 für den Läufer." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O"], {
    6: {
      title: "4. b4! (Evans-Gambit)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß opfert den b-Bauern, um mit c3 und d4 sofort das Zentrum zu überrennen.",
      drawbacks: ["Weiß liegt dauerhaft einen Bauern zurück – gibt Schwarz den Bauern im richtigen Moment zurück, gleicht das Endspiel aus."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6", "Be2", "h6"], {
    9: {
      title: "5... Sa5! (Zweispringerspiel: Polerio-Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die korrekte Widerlegung von 4. Sg5: Schwarz opfert einen Bauern, vertreibt Lc4 und übernimmt die Initiative.",
      drawbacks: ["Schwarz liegt einen Bauern zurück und muss aktiv weiterspielen."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7", "Qf3+", "Ke6", "Nc3", "Ne7"], {
    9: {
      title: "5... Sxd5?! 6. Sxf7! (Fried Liver / Leberwurst-Angriff)",
      reputation: "Stark fragwürdig / Taktische Falle",
      explanation: "Klassischer Anfängerfehler: Schwarz nimmt den Bauern auf d5 zurück und läuft direkt in das Springeropfer auf f7.",
      drawbacks: ["Nach 6. Nxf7! Kxf7 7. Qf3+ Ke6 8. Nc3 wird der schwarze König in der Brettmitte von allen weißen Figuren attackiert."],
      eval: 1.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Bxf7+", "Ke7", "Bd5", "Rf8", "O-O"], {
    7: {
      title: "4... Lc5?! (Traxler-Gegenangriff)",
      reputation: "Zweifelhaft / Taktische Falle",
      explanation: "Schwarz ignoriert den Angriff auf f7 und opfert selbst auf f2.",
      drawbacks: ["Schlägt Weiß ruhig mit 5. Bxf7+! Ke7 6. Bd5!, steht Weiß mit gesundem Mehrbauern klar auf Gewinn."],
      eval: 1.1
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Be7", "d4", "d6", "dxe5", "dxe5", "Qxd8+", "Bxd8"], {
    5: {
      title: "3... Le7?! (Ungarische Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Schwarz spielt extrem vorsichtig, um weder ...Lc5 noch 4. Sg5 zuzulassen.",
      drawbacks: ["Verzichtet völlig auf Gegendruck gegen e4 und erlaubt Weiß mit 4. d4 müheloses Raumübergewicht."],
      eval: 0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "f5", "d4", "fxe4", "Nxe5", "d5", "Bb5", "Bd7"], {
    5: {
      title: "3... f5?! (Rousseau-Gambit)",
      reputation: "Fragwürdig / Königsflügel offen",
      explanation: "Schwarz greift e4 sofort mit dem f-Bauern an.",
      drawbacks: ["Öffnet die Diagonale h5-e8 viel zu früh – nach 4. d4! steht Weiß klar im Vorteil."],
      eval: 0.9
    }
  });

  addPath(["e4", "e5", "Nf3", "f6", "Nxe5", "fxe5", "Qh5+", "Ke7", "Qxe5+", "Kf7", "Bc4+", "d5", "Bxd5+"], {
    3: {
      title: "2... f6?! (Damiano-Verteidigung)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Fataler Eröffnungsfehler, der die Königsdiagonale e8-h5 aufreißt.",
      drawbacks: ["Widerlegt durch 3. Nxe5! fxe5 4. Qh5+! (4... g6 5. Qxe5+ gewinnt den Turm h8; 4... Ke7 führt zum Matt)."],
      eval: 2.8
    }
  });

  addPath(["e4", "e5", "Nf3", "f5", "Nxe5", "Qf6", "d4", "d6", "Nc4", "fxe4", "Nc3", "Qg6"], {
    3: {
      title: "2... f5?! (Lettisches Gambit)",
      reputation: "Fragwürdig / Widerlegt",
      explanation: "Ein umgekehrtes Königsgambit mit einem Minder-Tempo.",
      drawbacks: ["Öffnet die Königsstellung viel zu früh; nach 3. Nxe5! hat Weiß riesigen Entwicklungsvorsprung."],
      eval: 1.4
    }
  });

  addPath(["e4", "e5", "Nf3", "d5", "exd5", "e4", "Qe2", "Nf6", "Nc3", "Be7", "Nxe4", "O-O"], {
    3: {
      title: "2... d5?! (Elefantengambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Schwarz greift e4 sofort mit d5 an, verliert aber nach 3. exd5 e4 4. Qe2! einen gesunden Zentrumsbauern.",
      drawbacks: ["Schwarz erhält für den geopferten Bauern weder Entwicklungsvorsprung noch nachhaltige Angriffschancen."],
      eval: 1.35
    }
  });

  addPath(["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5"], {
    2: {
      title: "2. f4 (Königsgambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Weiß opfert den f-Bauern für schnelle Entwicklung und offene f-Linie.",
      drawbacks: ["Schwächt bereits im 2. Zug die eigene Königsstellung (Diagonale e1-h4)."],
      eval: -0.25
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5", "Bd3", "Nc6"], {
    3: {
      title: "2... Sf6 (Russische Verteidigung / Petrow)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Eine der solidesten Eröffnungen der Welt: Schwarz greift sofort e4 an.",
      drawbacks: ["Sehr symmetrische Bauernstruktur – für Schwarz schwer, gegen einen soliden Gegner auf Gewinn zu spielen."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7"], {
    4: {
      title: "3. d4 (Schottische Partie)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß sprengt das Zentrum im 3. Zug und erhält sofort freien Raum.",
      drawbacks: ["Weiß klärt die Zentrumsspannung früh, sodass Schwarz im Zentrum keine dauerhaften Schwächen behält."]
    }
  });

  addPath(["e4", "e5", "Nf3", "d6", "d4", "Nd7", "Bc4", "c6", "O-O", "Be7", "a4", "Ngf6"], {
    3: {
      title: "2... d6 (Philidor-Verteidigung: Hanham-System)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz hält e5 mit d6 und Sd7 eisern fest.",
      drawbacks: ["Der Läufer f8 entwickelt sich passiv über e7 und Weiß genießt deutlich mehr Raum."]
    }
  });

  addPath(["e4", "e5", "Nf3", "d6", "d4", "f5", "dxe5", "fxe4", "Ng5", "d5", "e6", "Nh6"], {
    5: {
      title: "3... f5?! (Philidor-Gegengambit)",
      reputation: "Fragwürdig / Riskant",
      explanation: "Schwarz greift e4 überraschend mit dem f-Bauern an.",
      drawbacks: ["Mit 4. dxe5 fxe4 5. Ng5 d5 6. e6! treibt Weiß einen gefährlichen Keil ins schwarze Lager und droht Dh5+."],
      eval: 1.15
    }
  });

  addPath(["e4", "e5", "Nc3", "Nf6", "Bc4", "Nxe4", "Qh5", "Nd6", "Bb3", "Nc6", "Nb5", "g6", "Qf3", "f5"], {
    5: {
      title: "3... Sxe4! (Wiener Partie: Frankenstein-Dracula)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Schwarz schlägt auf e4, lässt Dh5 zu und kontert mit ...g6 und ...f5.",
      drawbacks: ["Beide Könige stehen auf Messers Schneide – ein einziger ungenauer Zug führt sofort zum Matt."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bb5", "Bb4", "O-O", "O-O", "d3", "d6"], {
    6: {
      title: "4. Lb5 (Spanisches Vierspringerspiel)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß entwickelt erst alle Springer und geht dann in eine ruhige Spanisch-Struktur über.",
      drawbacks: ["Durch den frühen Zug Sc3 kann Weiß den d4-Bauern nicht mehr mit c2-c3 stützen."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Nxe5", "Nxe5", "d4", "Ng6", "e5", "Ng8"], {
    6: {
      title: "4. Sxe5?! (Halloween-Gambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Weiß opfert einen ganzen Springer für einen Bauern, um die schwarzen Springer zurückzutreiben.",
      drawbacks: ["Nach 4... Nxe5 5. d4 Ng6 6. e5 Ng8! gibt Schwarz die Figuren ruhig zurück und bleibt mit einer ganzen Mehrfigur klar auf Gewinn."],
      eval: -1.75
    }
  });

  addPath(["e4", "e5", "d4", "exd4", "c3", "dxc3", "Bc4", "cxb2", "Bxb2", "d5", "Bxd5", "Nf6"], {
    4: {
      title: "3. c3 (Nordisches Gambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Weiß opfert zwei Bauern, um beide Läufer auf b2 und c4 gegen den schwarzen Königsflügel zu richten.",
      drawbacks: ["Mit 5... d5! 6. Bxd5 Nf6 7. Bxf7+ Kxf7 gibt Schwarz einen Bauern zurück, tauscht Damen und steht im Endspiel klar besser."],
      eval: -0.45
    }
  });

  // --- 3. FRANZÖSISCH, CARO-KANN, SKANDINAVISCH, PIRC, MODERNE, ALJECHIN, OWENS ---
  addPath(["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6", "a3", "c4"], {
    4: {
      title: "3. e5 (Französisch: Vorstoßvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fixiert das Zentrum und gewinnt Raum am Königsflügel.",
      drawbacks: ["Das weiße Zentrum (d4/e5) ist unbeweglich und steht unter Dauerbeschuss durch ...c5, ...Nc6, ...Qb6 und ...f6."]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7", "Qg4"], {
    5: {
      title: "3... Lb4 (Französisch: Winawer-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz tauscht auf c3 und greift die Damenflügel-Struktur an, während Weiß mit Dg4 den Königsflügel stürmt.",
      drawbacks: ["Schwarz gibt seinen wichtigen schwarzfeldrigen Läufer ab, was auf den dunklen Feldern Lücken hinterlässt."]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nd2", "Nf6", "e5", "Nfd7", "Bd3", "c5", "c3", "Nc6"], {
    4: {
      title: "3. Sd2 (Französisch: Tarrasch-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß deckt e4 ohne Fesselung durch ...Lb4 zuzulassen.",
      drawbacks: ["Der Springer auf d2 blockiert vorübergehend den eigenen Läufer auf c1."]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Be7", "e5", "Nfd7", "Bxe7", "Qxe7", "f4", "O-O"], {
    6: {
      title: "4. Lg5 (Französisch: Klassische Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fesselt den Springer und baut nach ...Le7 5. e5 Sfd7 mit f4 ein starkes Zentrum auf.",
      drawbacks: ["Nach dem Läufertausch auf e7 kann Schwarz die weiße Bauernkette mit ...c5 und ...f6 gezielt aufbrechen."]
    }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nd7", "Nf3", "Ngf6", "Nxf6+", "Nxf6"], {
    5: {
      title: "3... dxe4 (Französisch: Rubinstein-Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz löst die Spannung im Zentrum sofort auf und baut eine extrem solide Stellung ohne Doppelbauern auf.",
      drawbacks: ["Weiß behält einen dauerhaften Raumvorteil im Zentrum und angenehmes Figurenspiel."]
    }
  });

  addPath(["e4", "e6", "Nf3", "d5", "e5", "c5", "b4", "cxb4", "a3", "Nc6", "axb4", "Bxb4"], {
    6: {
      title: "4. b4?! (Französisches Flügelgambit)",
      reputation: "Fragwürdig / Bauernverlust",
      explanation: "Weiß versucht, den schwarzen c5-Bauern vom Angriff auf d4 abzulenken.",
      drawbacks: ["Schwarz nimmt mit 4... cxb4 ruhig an – Weiß hat keine echte Kompensation für den verlorenen Bauern."],
      eval: -0.6
    }
  });

  addPath(["e4", "e6", "Qe2", "c5", "Nf3", "Nc6", "g3", "g6", "Bg2", "Bg7", "O-O", "Nge7"], {
    2: {
      title: "2. De2?! (Chigorin-Aufbau gegen Französisch)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß verhindert 2... d5 wegen exd5.",
      drawbacks: ["Die Dame auf e2 blockiert den eigenen Läufer auf f1, sodass Weiß ihn fianchettieren muss."],
      eval: -0.1
    }
  });

  addPath(["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"], {
    7: {
      title: "4... Lf5 (Caro-Kann: Klassische Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz entwickelt den Damenläufer vor ...e6 nach f5.",
      drawbacks: ["Schwarz verliert einige Tempi durch die Läuferzüge Lc8-f5-g6-h7."]
    }
  });

  addPath(["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5", "Be3", "cxd4"], {
    4: {
      title: "3. e5 (Caro-Kann: Vorstoßvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß gewinnt Raum, während Schwarz seinen Läufer aktiv nach f5 stellt und mit ...c5 kontert.",
      drawbacks: ["Anders als im Französischen hat Schwarz seinen weißfeldrigen Läufer bereits außerhalb der Kette aktiviert."]
    }
  });

  addPath(["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6", "Nf3", "Bb4"], {
    6: {
      title: "4. c4 (Caro-Kann: Panov-Angriff)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß verwandelt die ruhige Struktur in einen dynamischen Isolani-Kampf.",
      drawbacks: ["Der weiße d4-Bauer wird oft isoliert und kann im Endspiel zum Angriffsziel werden."]
    }
  });

  addPath(["e4", "c6", "d4", "d5", "f3", "dxe4", "fxe4", "e5", "Nf3", "Bg4", "Bc4", "Nd7"], {
    4: {
      title: "3. f3 (Caro-Kann: Fantasy-Variante)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß deckt e4 mit dem f-Bauern und öffnet die halboffene f-Linie.",
      drawbacks: ["3. f3 schwächt die Königsdiagonale e1-h4 und nimmt dem Springer das Feld f3."]
    }
  });

  addPath(["e4", "c6", "Bc4", "d5", "exd5", "cxd5", "Bb3", "Nc6", "Nf3", "Nf6", "d4", "Bg4"], {
    2: {
      title: "2. Lc4?! (Caro-Kann: Hillbilly-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß entwickelt den Läufer nach c4, übersieht aber, dass Schwarz ohnehin ...d5 spielen wollte.",
      drawbacks: ["Schwarz spielt sofort 2... d5!, gewinnt ein volles Entwicklungstempo gegen den Läufer und übernimmt das Zentrum."],
      eval: -0.45
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"], {
    5: {
      title: "3... Da5 (Skandinavisch: Hauptvariante)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz stellt die Dame sicher nach a5 und baut eine solide Caro-Kann-Struktur mit c6 und e6 auf.",
      drawbacks: ["Die frühe Damenentwicklung erlaubt Weiß zunächst einen kleinen Entwicklungsvorsprung."]
    }
  });

  addPath(["e4", "d5", "exd5", "Nf6", "d4", "Nxd5", "Nf3", "Bg4", "Be2", "e6", "O-O", "Be7"], {
    3: {
      title: "2... Sf6 (Skandinavisch: Moderne Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz vermeidet frühe Damenzüge und entwickelt sofort seinen Springer.",
      drawbacks: ["Weiß kann mit c2-c4 ein Tempo gegen den Springer auf d5 gewinnen."]
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qe5+", "Be2", "Bg4", "d4", "Bxe2", "Ngxe2", "Qa5"], {
    5: {
      title: "3... De5+?! (Skandinavisch: Patzer-Schach)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz gibt ein scheinbar aktives Schach im Zentrum.",
      drawbacks: ["Nach 4. Be2 und später Nf3 / d4 wird die Dame auf e5 erneut zum Angriffsziel und verliert weitere Entwicklungstempi."],
      eval: 0.75
    }
  });

  addPath(["e4", "d6", "d4", "Nf6", "Nc3", "g6", "f4", "Bg7", "Nf3", "O-O", "Bd3", "Na6"], {
    6: {
      title: "4. f4 (Pirc: Österreichischer Angriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß übernimmt mit d4, e4 und f4 das Zentrum und bereitet e5 oder Königsangriff vor.",
      drawbacks: ["Das breite weiße Zentrum kann von Schwarz mit ...c5, ...Na6-c7 und ...e5 unterminiert werden."]
    }
  });

  addPath(["e4", "g6", "d4", "Bg7", "Nc3", "d6", "Be3", "a6", "Qd2", "b5", "f3", "Nd7"], {
    1: {
      title: "1... g6 (Moderne Verteidigung)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz fianchettiert sofort den Königsläufer und startet am Damenflügel mit ...a6 und ...b5 eine Gegenoffensive.",
      drawbacks: ["Überlässt Weiß zunächst das gesamte Zentrum und erfordert präzises Timing bei den Bauernhebeln."]
    }
  });

  addPath(["e4", "Nf6", "e5", "Nd5", "d4", "d6", "c4", "Nb6", "f4", "dxe5", "fxe5", "Nc6", "Be3", "Bf5"], {
    8: {
      title: "5. f4 (Aljechin: Vierbauernangriff)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß baut eine beeindruckende Vierbauern-Front auf c4, d4, e5 und f4 auf.",
      drawbacks: ["Die weiße Bauernfront ist stark vorgeprescht und wird sofort durch 5... dxe5 6. fxe5 Nc6 und ...Bf5 angegriffen."]
    }
  });

  addPath(["e4", "Nf6", "Nc3", "d5", "exd5", "Nxd5", "Bc4", "Nb6", "Bb3", "Nc6", "Nf3", "Bf5"], {
    2: {
      title: "2. Sc3?! (Aljechin: Verzicht auf e5)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß weicht den Aljechin-Theorien aus, indem es e4 deckt statt 2. e5 zu ziehen.",
      drawbacks: ["Erlaubt Schwarz sofort 2... d5! – Schwarz löst alle Eröffnungsprobleme im 2. Zug und gleicht mühelos aus."],
      eval: -0.15
    }
  });

  addPath(["e4", "b6", "d4", "Bb7", "Bd3", "e6", "Nf3", "c5", "c3", "Nf6", "Qe2", "Be7"], {
    1: {
      title: "1... b6?! (Owens Verteidigung)",
      reputation: "Fragwürdig / Zentrumsverlust",
      explanation: "Schwarz fianchettiert sofort auf b7, um Druck auf e4 auszuüben.",
      drawbacks: ["Weiß baut mit 2. d4 und 3. Ld3 ein ideales Bauernzentrum auf, gegen das der Läufer auf b7 abprallt."],
      eval: 0.7
    }
  });

  // --- 4. DAMENGAMBIT, INDISCH & FLANKENSPIELE ---
  addPath(["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"], {
    13: { title: "7... b6! (Tartakower-Variante)", explanation: "Schwarz fianchettiert Lc8 nach b7, um den wichtigen Punkt e4 zu kontrollieren." }
  });

  addPath(["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6"], {
    7: { title: "4... dxc4 (Hauptvariante Slawisch)", explanation: "Schwarz nimmt auf c4 und entwickelt den Läufer aktiv nach f5." }
  });

  addPath(["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5", "Bd3", "Bb7"], {
    7: {
      title: "4... e6 (Semi-Slawisch: Meraner Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz bildet das solide Dreieck c6-d5-e6, nimmt auf c4 und expandiert mit ...b5 und ...Lb7.",
      drawbacks: ["Der weißfeldrige Läufer auf c8 ist zunächst eingesperrt und wird erst durch ...b5 und ...Lb7 befreit."]
    }
  });

  addPath(["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4", "c5", "O-O", "a6"], {
    3: {
      title: "2... dxc4 (Angenommenes Damengambit)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz nimmt den Bauern an und sprengt das weiße Zentrum mit ...c5 und ...a6/...b5.",
      drawbacks: ["Schwarz gibt die direkte Kontrolle über d5 ab und erlaubt Weiß zunächst freie Entwicklung im Zentrum."]
    }
  });

  addPath(["d4", "d5", "c4", "e6", "Nc3", "c5", "cxd5", "exd5", "Nf3", "Nc6", "g3", "Nf6", "Bg2", "Be7"], {
    5: {
      title: "3... c5 (Tarrasch-Verteidigung)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz befreit sein Spiel sofort mit ...c5, selbst wenn dabei ein isolierter Damenbauer auf d5 entsteht.",
      drawbacks: ["Der isolierte Bauer auf d5 kann im Endspiel zur Schwäche werden, wenn Weiß ihn blockiert und abtauscht."]
    }
  });

  addPath(["d4", "d5", "c4", "e5", "dxe5", "d4", "Nf3", "Nc6", "g3", "Bg4", "Bg2", "Qd7"], {
    3: {
      title: "2... e5?! (Albin-Gegengambit)",
      reputation: "Fragwürdig / Blitz-Falle",
      explanation: "Schwarz opfert einen Bauern für den Keil d4 (und hofft auf die Lasker-Falle).",
      drawbacks: ["Wenn Weiß den Keil auf d4 ruhig ignoriert und mit 4. Nf3 Nc6 5. g3! Bg2 fianchettiert, entscheidet der Mehrbauer."],
      eval: 0.85
    }
  });

  addPath(["d4", "d5", "c4", "Nf6", "cxd5", "Nxd5", "Nf3", "Bf5", "Nbd2", "Nf6", "Qb3", "Qc8"], {
    3: {
      title: "2... Sf6?! (Marshall-Verteidigung im Damengambit)",
      reputation: "Fragwürdig / Zentrumsverlust",
      explanation: "Schwarz deckt d5 mit dem Springer statt mit 2... e6 oder 2... c6.",
      drawbacks: ["Nach 3. cxd5 Nxd5 verliert Schwarz den letzten Zentrumsbauern und Weiß errichtet mit 4. Nf3 und e2-e4 ein übermächtiges Zentrum."],
      eval: 0.9
    }
  });

  addPath(["d4", "d5", "c4", "Nc6", "Nc3", "Nf6", "cxd5", "Nxd5", "Nf3", "Bg4", "e4", "Bxf3", "gxf3"], {
    3: {
      title: "2... Sc6?! (Chigorin-Verteidigung)",
      reputation: "Offbeat / Zweifelhaft",
      explanation: "Schwarz setzt auf schnelle Figurenaktivität statt auf Bauernketten.",
      drawbacks: ["Der Springer auf c6 blockiert den wichtigen c-Bauern; Weiß erhält langfristig das Läuferpaar und die bessere Struktur."],
      eval: 0.65
    }
  });

  addPath(["d4", "d5", "c4", "Bf5", "cxd5", "Bxb1", "Qa4+", "Qd7", "Qxd7+", "Nxd7", "Rxb1"], {
    3: {
      title: "2... Lf5?! (Baltische Verteidigung)",
      reputation: "Fragwürdig / Schwaches b7",
      explanation: "Schwarz entwickelt seinen Damenläufer sofort vor ...e6.",
      drawbacks: ["Nach 3. cxd5 Bxb1 4. Qa4+! muss Schwarz die Damen tauschen und verliert das Läuferpaar."],
      eval: 0.75
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "dxc4", "Nf3", "Be7", "O-O", "O-O", "Qc2", "a6"], {
    4: {
      title: "3. g3 (Katalanische Eröffnung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Der Läufer auf g2 dominiert die lange Diagonale h1-a8 und übt enormen Druck auf den schwarzen Damenflügel aus.",
      drawbacks: ["Wenn Schwarz den Bauern auf c4 mit ...b5 und ...Lb7 behaupten kann, muss Weiß präzise Kompensation beweisen."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "e3", "O-O", "Bd3", "d5", "Nf3", "c5"], {
    5: {
      title: "3... Lb4 (Nimzo-Indische Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz fesselt Sc3, verhindert e4 und spielt hochflexibel auf Doppelbauern oder Zentrumsblockade.",
      drawbacks: ["Schwarz gibt oft sein Läuferpaar auf c3 ab, um die weiße Bauernstruktur am Damenflügel zu verdoppeln."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nf3", "b6", "g3", "Ba6", "b3", "Bb4+", "Bd2", "Be7"], {
    5: {
      title: "3... b6 (Damenindische Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Da Weiß 3. Sf3 statt 3. Sc3 gespielt hat, fianchettiert Schwarz sofort nach b7/a6 und kontrolliert e4.",
      drawbacks: ["Schwarz verzichtet auf die Besetzung des Zentrums mit ...d5 und spielt zunächst auf Ausgleich."]
    }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6"], {
    11: {
      title: "6... e5 (Königsindisch: Mar del Plata)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Das Zentrum schließt sich nach d5, Weiß greift am Damenflügel an und Schwarz startet mit ...f5-f4 einen Mattangriff.",
      drawbacks: ["Weiß ist am Damenflügel (c5/b4) oft sehr schnell – ein Wettlauf auf Leben und Tod."]
    }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f4", "O-O", "Nf3", "c5", "d5", "e6"], {
    8: {
      title: "5. f4 (Königsindisch: Vierbauernangriff)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß erobert maximalen Raum mit c4, d4, e4 und f4.",
      drawbacks: ["Das breite Bauernzentrum ist überdehnt und wird von Schwarz sofort mit 6... c5! und ...e6 untergraben."]
    }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "d5", "cxd5", "Nxd5", "e4", "Nxc3", "bxc3", "Bg7", "Bc4", "c5"], {
    5: {
      title: "3... d5 (Grünfeld-Indische Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz erlaubt Weiß ein breites Zentrum (c3/d4/e4), um es mit Lg7, ...c5 und ...Sc6 zu zertrümmern.",
      drawbacks: ["Wenn Schwarz das weiße Zentrum nicht rechtzeitig sprengen kann, überrollt Weiß das Brett mit d4-d5."]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "Nf3", "Bg7"], {
    5: {
      title: "3... e6 (Moderne Benoni-Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz akzeptiert einen rückständigen d6-Bauern, erhält dafür aber eine Mehrheit am Damenflügel und den Läufer auf g7.",
      drawbacks: ["Weiß besitzt ein starkes Bauernzentrum (d5/e4) und kann mit e4-e5 zum Königsangriff ansetzen."]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "bxa6", "Bxa6", "Nc3", "d6", "e4", "Bxf1", "Kxf1", "g6"], {
    5: {
      title: "3... b5 (Benko- / Wolga-Gambit)",
      reputation: "Anerkannte Sideline",
      explanation: "Rein positionelles Bauernopfer: Schwarz öffnet die a- und b-Linie für seine Türme bis ins Endspiel.",
      drawbacks: ["Weiß behält einen gesunden Mehrbauern – wenn Weiß den Damenflügel konsolidiert, entscheidet der Bauer im Endspiel."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e5", "dxe5", "Ng4", "Bf4", "Nc6", "Nf3", "Bb4+", "Nbd2", "Qe7", "a3"], {
    3: {
      title: "2... e5?! (Budapester Gambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Schwarz opfert den e-Bauern, um den Springer nach g4 zu bringen und e5 zurückzuerobern.",
      drawbacks: ["Gegen ruhiges 3. dxe5 Ng4 4. Bf4 Nc6 5. Nf3 Bb4+ 6. Nbd2 gibt Weiß den Bauern kontrolliert zurück und behält das Läuferpaar."],
      eval: 0.55
    }
  });

  addPath(["d4", "e5", "dxe5", "Nc6", "Nf3", "Qe7", "Bf4", "Qb4+", "Bd2", "Qxb2", "Nc3", "Bb4", "Rb1", "Qa3", "Nd5"], {
    1: {
      title: "1... e5?! (Englund-Gambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Online-Trick: Schwarz opfert e5 und lockt die weiße Dame/Läufer nach d2, um auf b2 zuzuschlagen.",
      drawbacks: ["Kennt Weiß 6. Nc3! Bb4 7. Rb1 Qa3 8. Nd5!, bleibt Weiß einen klaren Bauern vorn und droht Sxc7+ sowie Txb4."],
      eval: 1.85
    }
  });

  addPath(["d4", "f5", "g3", "Nf6", "Bg2", "g6", "Nf3", "Bg7", "O-O", "O-O", "c4", "d6", "Nc3", "Nc6"], {
    1: {
      title: "1... f5 (Holländisch: Leningrader System)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz kämpft kompromisslos um e4 und bereitet mit ...g6, ...Lg7 und ...Sc6 den Vorstoß ...e5 vor.",
      drawbacks: ["Der Zug 1... f5 schwächt die Königsdiagonale e8-h5 und hinterlässt oft ein Loch auf e6."]
    }
  });

  addPath(["d4", "f5", "c4", "Nf6", "g3", "e6", "Bg2", "d5", "Nf3", "c6", "O-O", "Bd6", "b3", "Qe7"], {
    9: {
      title: "5... c6 (Holländisch: Stonewall-Aufbau)",
      reputation: "Anerkannte Sideline",
      explanation: "Die Bauernkette c6-d5-e6-f5 riegelt das Zentrum ab und sichert Schwarz einen starken Vorposten auf e4.",
      drawbacks: ["Alle Zentrumsbauern stehen auf weißen Feldern – das Feld e5 und der weißfeldrige Läufer auf c8 sind dauerhaft schwach."]
    }
  });

  addPath(["d4", "f5", "e4", "fxe4", "Nc3", "Nf6", "Bg5", "Nc6", "d5", "Ne5", "Qd4", "Nf7"], {
    2: {
      title: "2. e4?! (Staunton-Gambit gegen Holländisch)",
      reputation: "Fragwürdig / Zweifelhaft",
      explanation: "Weiß opfert sofort den e-Bauern, um die geschwächte Königsdiagonale anzugreifen.",
      drawbacks: ["Mit 2... fxe4 3. Nc3 Nf6 4. Bg5 Nc6! behält Schwarz ein felsenfestes Zentrum und einen gesunden Mehrbauern."],
      eval: -0.45
    }
  });

  addPath(["d4", "d5", "Nf3", "Nf6", "Bf4", "c5", "e3", "Nc6", "c3", "e6", "Nbd2", "Bd6"], {
    4: {
      title: "3. Lf4 (Londoner System)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß entwickelt Lf4 außerhalb der Bauernkette c3-d4-e3 und kontrolliert e5.",
      drawbacks: ["Der frühe Läuferzug nach f4 lässt den eigenen Damenflügel (b2) etwas empfindlich gegen frühes ...Db6."]
    }
  });

  addPath(["d4", "d5", "Nc3", "Nf6", "Bf4", "c5", "e3", "cxd4", "exd4", "a6", "Nf3", "Nc6"], {
    2: {
      title: "2. Sc3 (Jobava-London)",
      reputation: "Offbeat / Zweischneidig",
      explanation: "Aggressivere Variante des Londoner Systems mit Nb5-Drohungen.",
      drawbacks: ["Der Springer auf c3 blockiert den c-Bauern – Weiß kann keine solide Pyramide c3-d4-e3 mehr aufbauen."],
      eval: 0.0
    }
  });

  addPath(["d4", "Nf6", "Bg5", "Ne4", "Bf4", "c5", "f3", "Qa5+", "c3", "Nf6", "d5", "Qb6"], {
    2: {
      title: "2. Lg5 (Trompowsky-Angriff)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß umgeht sämtliche Indischen Theorien und greift sofort Sf6 an.",
      drawbacks: ["Der Läufer wird auf g5 oft von ...Ne4 befragt und muss mehrfach ziehen."]
    }
  });

  addPath(["d4", "d5", "Nf3", "Nf6", "e3", "e6", "Bd3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "O-O", "O-O"], {
    4: {
      title: "3. e3 (Colle-System)",
      reputation: "Anerkannte Sideline",
      explanation: "Ein ruhiges, harmonisches Aufbausystem, das den Durchbruch e3-e4 vorbereitet.",
      drawbacks: ["Weiß sperrt seinen Damenläufer auf c1 zunächst ein und überlässt Schwarz Zeit für bequemen Ausgleich."]
    }
  });

  addPath(["d4", "d5", "e4", "dxe4", "Nc3", "Nf6", "f3", "exf3", "Nxf3", "Bg4", "h3", "Bxf3", "Qxf3", "c6"], {
    2: {
      title: "2. e4?! (Blackmar-Diemer-Gambit)",
      reputation: "Fragwürdig / Taktisches Gambit",
      explanation: "Weiß opfert den e4-Bauern und schlägt mit f3 zurück, um die f-Linie für Angriff zu öffnen.",
      drawbacks: ["Gegen solide Entwicklung wie 4... Bg4 5. h3 Bxf3 6. Qxf3 c6! behält Schwarz seinen Mehrbauern ohne Schwächen."],
      eval: -0.55
    }
  });

  addPath(["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"], {
    0: {
      title: "1. c4 (Englische Eröffnung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß kontrolliert d5 von der Flanke und spielt nach 1... e5 ein Sizilianisch mit Mehrtempo.",
      drawbacks: ["Führt oft zu tiefen strategischen Manöverschlachten statt zu schnellen taktischen Entscheidungen."]
    }
  });

  addPath(["Nf3", "d5", "c4", "d4", "b4", "f6", "e3", "e5", "c5", "a5", "Qa4+", "Bd7"], {
    2: {
      title: "2. c4 (Réti-Eröffnung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fordert d5 von der Flanke aus heraus und attackiert nach 2... d4 sofort mit 3. b4! den Damenflügel.",
      drawbacks: ["Verzichtet auf direkte Besetzung des Zentrums mit Bauern im frühen Stadium."]
    }
  });

  addPath(["Nf3", "d5", "g3", "Nf6", "Bg2", "c6", "O-O", "Bg4", "d3", "Nbd7", "Nbd2", "e5", "e4", "Bd6"], {
    2: {
      title: "2. g3 (Königsindischer Angriff / KIA)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Universelles System mit g3, Lg2, 0-0, d3, Sbd2 und e4.",
      drawbacks: ["Sehr schemenhaft – gegen flexible schwarze Aufbauten muss Weiß aktiv am Königsflügel durchbrechen."]
    }
  });

  addPath(["f4", "d5", "Nf3", "Nf6", "e3", "g6", "Be2", "Bg7", "O-O", "O-O", "d3", "c5"], {
    0: {
      title: "1. f4 (Bird-Eröffnung)",
      reputation: "Offbeat / Flankenspiel",
      explanation: "Weiß besetzt sofort e5-Kontrolle vom Flügel aus.",
      drawbacks: ["Der frühe Zug f2-f4 schwächt die eigene Königsdiagonale e1-h4."]
    }
  });

  addPath(["f4", "e5", "fxe5", "d6", "exd6", "Bxd6", "Nf3", "g5", "g3", "g4", "Nh4", "Ne7"], {
    1: {
      title: "1... e5?! (Froms Gambit)",
      reputation: "Zweifelhaft / Taktische Falle",
      explanation: "Schwarz opfert sofort einen Bauern, um die durch 1. f4 geschwächte Diagonale h4-e1 anzugreifen.",
      drawbacks: ["Weiß kann 1... e5 komplett umgehen, indem es 2. e4! spielt und in ein vorteilhaftes Königsgambit überleitet."],
      eval: 0.35
    }
  });

  addPath(["b3", "e5", "Bb2", "Nc6", "e3", "Nf6", "Bb5", "Bd6", "Na3", "O-O"], {
    0: {
      title: "1. b3 (Larsen-Eröffnung)",
      reputation: "Offbeat / Hypermodern",
      explanation: "Weiß fianchettiert den Damenläufer nach b2 und nimmt sofort den Punkt e5 unter Beschuss.",
      drawbacks: ["Überlässt Schwarz mit 1... e5 und ...d5 zunächst das volle Bauernzentrum."]
    }
  });

  addPath(["b4", "e5", "Bb2", "Bxb4", "Bxe5", "Nf6", "Nf3", "O-O", "e3", "d5"], {
    0: {
      title: "1. b4?! (Sokolsky / Orang-Utan-Eröffnung)",
      reputation: "Fragwürdig / Flankenzug",
      explanation: "Weiß versucht, am Damenflügel Raum zu gewinnen und Lb2 zu fianchettieren.",
      drawbacks: ["Der Bauer auf b4 ist ungedeckt und kostet Weiß nach 1... e5 2. Lb2 Lxb4 wertvolle Entwicklungstempi im Zentrum."],
      eval: -0.25
    }
  });

  addPath(["g4", "d5", "Bg2", "Bxg4", "c4", "c6", "cxd5", "cxd5", "Qb3", "e6", "Qxb7", "Nd7"], {
    0: {
      title: "1. g4?! (Grob-Angriff)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Ein berüchtigter Provokationszug: Weiß will Lg2 spielen und auf b7 drücken.",
      drawbacks: ["Zerstört die eigene Königsflügel-Struktur bereits im 1. Zug; nach 1... d5! 2. Bg2 Bxg4 steht Schwarz klar auf Gewinn."],
      eval: -1.3
    }
  });

  // --- 5. LOGISCH AUSSEHENDE UNKONVENTIONELLE ZÜGE (CLUBSPIELER-ABWEICHUNGEN) ---
  addPath(["e4", "e5", "Qh5", "Nc6", "Bc4", "g6", "Qf3", "Nf6", "Ne2", "Bg7", "d3", "O-O"], {
    2: {
      title: "2. Dh5?! (Früher Damenausflug / Parham-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Sieht für Einsteiger extrem gefährlich aus, weil gleichzeitig e5 und f7 bedroht werden.",
      drawbacks: ["Nach 2... Nc6! (deckt e5) und 3. Bc4 g6! 4. Qf3 Nf6! gewinnt Schwarz mehrere Entwicklungstempi gegen die exponierte Dame."],
      eval: -0.45
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d3", "Nf6", "Be2", "d5", "exd5", "Nxd5", "O-O", "Be7"], {
    4: {
      title: "3. d3?! (Passives Zentrum im Offenen Spiel)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß deckt e4 übervorsichtig und will ruhig entwickeln.",
      drawbacks: ["Sperrt den eigenen Läufer f1 ein und überlässt Schwarz sofort den bequemen Gegenstoß 3... d5! mit vollem Ausgleich."],
      eval: -0.15
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bc4", "Nxe4", "Nxe4", "d5", "Bd3", "dxe4", "Bxe4"], {
    6: {
      title: "4. Lc4?! (Italienisches Vierspringerspiel – Gabel-Falle)",
      reputation: "Fragwürdig / Zentrumsgabel-Trick",
      explanation: "Sieht wie harmonische Entwicklung aller vier Leichtfiguren aus.",
      drawbacks: ["Erlaubt Schwarz sofort das Scheinopfer 4... Nxe4! 5. Nxe4 d5!, wodurch Schwarz das Zentrum mit Tempo übernimmt."],
      eval: -0.35
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Bc5", "c3", "Nf6", "O-O", "O-O", "d4", "Bb6"], {
    5: {
      title: "3... Lc5?! (Cordel-Verteidigung im Spanier)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz ignoriert die Spannung auf c6/e5 und entwickelt den Läufer aktiv nach c5.",
      drawbacks: ["Weiß nutzt den exponierten Läufer auf c5 sofort als Zielscheibe für 4. c3! und 5. d4!."],
      eval: 0.45
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "Bc4", "Nf6", "Nc3", "e6", "O-O", "Be7", "d4", "cxd4", "Nxd4"], {
    4: {
      title: "3. Lc4?! (Verzögerter Bowdler-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß zielt scheinbar logisch auf f7, anstatt das Zentrum mit 3. d4 zu öffnen.",
      drawbacks: ["Nach 3... Nf6 und 4... e6! steht der Läufer auf c4 völlig wirkungslos und verliert später Zeit gegen ...a6/...b5 oder ...d5."],
      eval: -0.3
    }
  });

  addPath(["e4", "c5", "d3", "Nc6", "Nf3", "g6", "g3", "Bg7", "Bg2", "e6", "O-O", "Nge7"], {
    2: {
      title: "2. d3?! (Passives Sizilianisch ohne Sc3)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß will e4 decken und fianchettieren, ohne vorher 2. Sc3 zu ziehen.",
      drawbacks: ["Ohne den Springer auf c3 fehlt Weiß jede Kontrolle über d5 – Schwarz baut mit ...Nc6, ...g6, ...Bg7 und ...d5 mühelos Gegenspiel auf."],
      eval: -0.15
    }
  });

  addPath(["e4", "e6", "Nf3", "d5", "Nc3", "d4", "Ne2", "c5", "Ng3", "Nc6", "Bc4", "Nf6"], {
    4: {
      title: "3. Sc3?! (Französisch: Erlaubt 3... d4!)",
      reputation: "Fragwürdig / Raumverlust",
      explanation: "Weiß deckt e4 mit dem Springer, anstatt 3. e5 oder 3. exd5 zu spielen.",
      drawbacks: ["Schwarz stößt sofort 3... d4! vor, vertreibt den Springer vom besten Feld c3 und gewinnt wichtigen Raum im Zentrum."],
      eval: -0.35
    }
  });

  addPath(["d4", "d5", "Bf4", "c5", "e3", "Nc6", "c3", "Qb6", "Qb3", "c4", "Qc2", "Bf5"], {
    2: {
      title: "2. Lf4?! (Frühes London vor 2. Sf3)",
      reputation: "Offbeat / Empfindliches b2",
      explanation: "Weiß entwickelt Lf4 sofort im 2. Zug.",
      drawbacks: ["Da der Damenflügel ungedeckt ist, kann Schwarz sofort mit 2... c5! und 3... Qb6! den Bauern b2 und d4 unter Druck setzen."],
      eval: -0.15
    }
  });

  addPath(["d4", "d5", "Nc3", "Nf6", "Bf4", "c6", "e3", "Bf5", "Nf3", "e6", "Bd3", "Bxd3"], {
    2: {
      title: "2. Sc3?! (Symmetrischer Springerzug im Damenbauernspiel)",
      reputation: "Fragwürdig / Blockiert c-Bauern",
      explanation: "Ein typischer natürlicher Zug, der aber das wichtigste Prinzip in d4-Spielen verletzt.",
      drawbacks: ["Der Springer auf c3 blockiert dauerhaft den eigenen c2-Bauern, sodass Weiß das schwarze d5-Zentrum nicht mehr mit c2-c4 angreifen kann."],
      eval: -0.2
    }
  });

  addPath(["d4", "Nf6", "Nc3", "d5", "Bg5", "Bf5", "f3", "c5", "e4", "dxe4", "d5", "exf3"], {
    2: {
      title: "2. Sc3?! (Veresov-Versuch gegen Indisch)",
      reputation: "Offbeat / Blockiert c-Bauern",
      explanation: "Weiß bereitet 3. e4 vor.",
      drawbacks: ["Schwarz verhindert e4 sofort mit 2... d5! und nutzt aus, dass Weiß c2-c4 nicht mehr spielen kann."],
      eval: -0.2
    }
  });

  addPath(["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "Nc6", "h3", "Bh5", "Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"], {
    5: {
      title: "3... Lg4?! (Frühe Fesselung & Legal-Matt-Falle)",
      reputation: "Fragwürdig / Schwaches b7",
      explanation: "Schwarz fesselt Sf3, bevor der Königsflügel entwickelt ist.",
      drawbacks: ["Lässt b7 ungedeckt und führt bei unvorsichtigem Spiel direkt in das berühmte Seekadetten-Matt (Legal-Matt) mit Sxe5!."],
      eval: 0.7
    }
  });

  addPath(["d4", "e6", "c4", "b6", "e4", "Bb7", "Bd3", "Nc6", "Nf3", "Nb4", "Be2", "Bxe4"], {
    3: {
      title: "2... b6?! (Englische Verteidigung)",
      reputation: "Offbeat / Zentrumsverlust",
      explanation: "Schwarz fianchettiert sofort nach b7, um e4 aus der Ferne anzugreifen.",
      drawbacks: ["Erlaubt Weiß mit 3. e4! ein breites Bauernzentrum (c4 + d4 + e4) und deutlichen Raumvorteil."],
      eval: 0.5
    }
  });

  addPath(["e4", "e5", "Bc4", "Nf6", "d3", "c6", "Nf3", "d5", "exd5", "cxd5", "Bb3", "Nc6"], {
    4: {
      title: "3. d3?! (Passives Läuferspiel)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß spielt ruhig 3. d3 in der Läufereröffnung.",
      drawbacks: ["Schwarz bereitet mit 3... c6 sofort den zentralen Gegenschlag 4... d5! mit Tempo gegen Lc4 vor."],
      eval: -0.2
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "Nc3", "g6", "Bb5", "Bg7", "O-O", "e5", "d3", "Nge7"], {
    4: {
      title: "3. Sc3?! (Verzicht auf d4 gegen 2... Sc6)",
      reputation: "Offbeat / Harmlos",
      explanation: "Weiß entwickelt den zweiten Springer statt 3. d4 oder 3. Lb5 zu spielen.",
      drawbacks: ["Gibt Schwarz alle Zeit der Welt für ...g6, ...Lg7, ...e5 und ...Sge7 ohne jeglichen Zentrumsdruck."],
      eval: -0.1
    }
  });

  return root;
};

// ==========================================
// 5. HISTORISCHE MEISTERPARTIEN (ROTE PFEILE)
// ==========================================
const MASTER_GAMES_DB = [
  {
    id: "fischer-najdorf-1962",
    title: "Fischer vs. Najdorf (Varna 1962)",
    opening: "Sizilianisch Najdorf (6. Lg5)",
    result: "1-0",
    description: "Bobby Fischer demonstriert ein brillantes Angriffskonzept gegen Miguel Najdorf persönlich.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "h3", "Nc6", "g4", "Nxd4", "Qxd4", "e5", "Qd3", "Be7", "g5", "Nd7", "Be3", "Nc5", "Qd2", "Be6", "O-O-O", "O-O", "f3", "Rc8", "Kb1", "Nd7", "h4", "b5", "Bh3", "Bxh3", "Rxh3", "Nb6", "Bxb6", "Qxb6", "Nd5", "Qd8", "f4", "exf4", "Qxf4", "Qd7", "Qf5"],
    comments: {
      10: "Fischers berühmter Zug 6. h3! bereitet g4 vor.",
      12: "7. g4! – Weiß startet den Bauernsturm am Königsflügel ohne Zeitverlust.",
      38: "20. Sd5! – Der Springer besetzt den Traum-Vorposten auf d5 im Herzen der schwarzen Stellung."
    }
  },
  {
    id: "spassky-geller-1968",
    title: "Spassky vs. Geller (1968)",
    opening: "Geschlossenes Sizilianisch (2. Sc3)",
    result: "1-0",
    description: "Boris Spassky zerlegt Efim Geller mit einem lehrbuchreifen Königsflügel-Aufbau im Geschlossenen Sizilianisch.",
    moves: ["e4", "c5", "Nc3", "d6", "g3", "Nc6", "Bg2", "g6", "d3", "Bg7", "f4", "Nf6", "Nf3", "O-O", "O-O", "Rb8", "h3", "b5", "a3", "a5", "Be3", "b4", "axb4", "axb4", "Ne2", "Bb7", "b3", "Ra8", "Rc1", "Ra2", "g4", "Qa8", "Qe1", "Qa6", "Qf2", "Na7", "f5", "Nb5", "fxg6", "hxg6", "Ng5"],
    comments: {
      2: "2. Sc3 – Spassky wählt das Geschlossene Sizilianisch und weicht Gellers offener Theorie aus.",
      10: "6. f4 – Der klassische Hebel im Geschlossenen Sizilianisch.",
      36: "19. f5! – Weiß öffnet die f-Linie direkt gegen den schwarzen König."
    }
  },
  {
    id: "kasparov-anand-1995",
    title: "Kasparov vs. Anand (WM 1995, Partie 10)",
    opening: "Sizilianischer Drache (Jugoslawischer Angriff)",
    result: "1-0",
    description: "Garry Kasparov überrascht Viswanathan Anand im Weltmeisterschaftskampf mit dem Sizilianischen Drachen und einem berüchtigten Turmopfer.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e6", "g4", "h6", "f4", "Nc6", "Qf3", "e5", "Nf5", "g6", "Ng3", "exf4", "Qxf4", "Be6", "O-O-O", "Qe7", "Nd5", "Bxd5", "exd5", "Ne5", "Qa4+", "Qd7", "Qb3", "Nfxg4", "Bd4", "Be7", "h3", "Nf6", "Bxe5", "dxe5", "d6", "Bd8", "Bc4"],
    comments: {
      12: "7. g4! – Kasparov eröffnet sofort die Jagd am Königsflügel.",
      26: "14. Sd5! – Zentrales Blockade- und Angriffsmotiv gegen das schwache Feld d5."
    }
  },
  {
    id: "kasparov-topalov-1999",
    title: "Kasparov vs. Topalov (Wijk aan Zee 1999)",
    opening: "Pirc / Sizilianisch-Struktur",
    result: "1-0",
    description: "Die berühmteste Partie des 20. Jahrhunderts ('Kasparovs Unsterbliche') mit einem legendären Turmopfer auf d4.",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "Qd2", "c6", "f3", "b5", "Nge2", "Nbd7", "Bh6", "Bxh6", "Qxh6", "Bb7", "a3", "e5", "O-O-O", "Qe7", "Kb1", "a6", "Nc1", "O-O-O", "Nb3", "exd4", "Rxd4", "c5", "Rd1", "Nb6", "g3", "Kb8", "Na5", "Ba8", "Bh3", "d5", "Qf4+", "Ka7", "Rhe1", "d4", "Nd5", "Nbxd5", "exd5", "Qd6", "Rxd4"],
    comments: {
      46: "24. Txd4!! – Eines der größten Turmopfer der Schachgeschichte, berechnet bis zum Matt!"
    }
  },
  {
    id: "karpov-kasparov-1985",
    title: "Karpov vs. Kasparov (WM 1985, Partie 16)",
    opening: "Sizilianisch Taimanov / Gambitsystem",
    result: "0-1",
    description: "Kasparovs legendärer Kraken-Springer auf d3 paralysiert Anatoly Karpovs gesamte Armee.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nb5", "d6", "c4", "Nf6", "N1c3", "a6", "Na3", "d5", "cxd5", "exd5", "exd5", "Nb4", "Be2", "Bc5", "O-O", "O-O", "Bf3", "Bf5", "Bg5", "Re8", "Qd2", "b5", "Rad1", "Nd3"],
    comments: {
      15: "8... d5! – Kasparov opfert einen Bauern, um sofort das Zentrum zu sprengen.",
      31: "16... Sd3! – Der berühmte 'Kraken-Springer' auf d3 legt Weiß komplett lahm."
    }
  }
];

const THEORY_ARROW_COLORS = [
  "rgba(34, 197, 94, 0.95)",   // 1st / Main move: Green (#22c55e)
  "rgba(59, 130, 246, 0.85)",   // 2nd / Sideline 1: Blue (#3b82f6)
  "rgba(249, 115, 22, 0.85)",   // 3rd / Sideline 2: Orange (#f97316)
  "rgba(168, 85, 247, 0.85)"    // 4th / Sideline 3: Purple (#a855f7)
];
const MASTER_GAME_ARROW_COLOR = "rgba(239, 68, 68, 0.95)"; // Bright Red (#ef4444)
const ENGINE_ARROW_COLOR = "rgba(6, 182, 212, 0.92)";      // Cyan / Teal (#06b6d4)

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
  masterMoveNotice,
  engineResult,
  principleAnalysis
}) => {
  const [activeTab, setActiveTab] = useState('explanation');

  const data = currentNode?.encyclopediaData;
  const availableMoves = Object.keys(currentNode?.children || {});

  const isMasterFinished = activeMasterGame && masterGameIndex >= activeMasterGame.moves.length;
  const currentMasterComment = activeMasterGame?.comments?.[masterGameIndex];

  const getReputationStyle = (rep) => {
    if (!rep) return 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60';
    if (rep.includes('Widerlegt') || rep.includes('Fragwürdig')) {
      return 'bg-red-950/70 text-red-300 border-red-700/60';
    }
    if (rep.includes('Zweifelhaft') || rep.includes('Offbeat') || rep.includes('Riskant')) {
      return 'bg-amber-950/70 text-amber-300 border-amber-700/60';
    }
    return 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60';
  };

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col h-full w-full">
      {/* Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700/60">
        {activeMasterGame ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                <span>Meisterpartie-Modus</span>
              </span>
              <button 
                onClick={onExitMasterGame}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition-colors"
              >
                Partie beenden
              </button>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              {activeMasterGame.title}
            </h2>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{activeMasterGame.opening}</span>
              <span className="font-mono font-bold text-amber-400">
                Zug {Math.ceil(masterGameIndex / 2)} / {Math.ceil(activeMasterGame.moves.length / 2)}
              </span>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between space-x-2 mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1">
                {data ? <BookOpen className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5 text-cyan-400" />}
                <span>{data ? "Großmeister-Enzyklopädie" : "Offline Live-Analyse & Engine"}</span>
              </span>
              {data?.reputation ? (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getReputationStyle(data.reputation)}`}>
                  {data.reputation}
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-cyan-950/70 text-cyan-300 border-cyan-700/60">
                  100 % Offline aktiv
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight leading-snug">
              {data ? data.name : "Unkonventionelle / Freie Stellung"}
            </h2>
          </div>
        )}
      </div>

      {/* Master Game Notice Banner */}
      {masterMoveNotice && (
        <div className="bg-red-950/90 border-b border-red-800 px-4 py-2 text-xs text-red-200 flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <span>{masterMoveNotice}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto">
        <button
          onClick={() => setActiveTab('explanation')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'explanation'
              ? 'border-amber-400 text-amber-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          <span>Strategie</span>
        </button>

        <button
          onClick={() => setActiveTab('sidelines')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'sidelines'
              ? 'border-blue-400 text-blue-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>Sidelines ({availableMoves.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('tactics')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'tactics'
              ? 'border-emerald-400 text-emerald-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>Taktik</span>
        </button>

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
      <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-5 text-sm">
        
        {/* TAB 1: Strategie */}
        {activeTab === 'explanation' && (
          <div className="space-y-4">
            {!data ? (
              <div className="space-y-4">
                {activeMasterGame ? (
                  <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl text-xs text-slate-300 leading-relaxed">
                    <p>Du befindest dich im <strong>Meisterpartien-Modus</strong> ({activeMasterGame.title}). Folge den roten Pfeilen auf dem Brett!</p>
                  </div>
                ) : (
                  <>
                    {/* Live Principle Analyzer Card */}
                    <div className="bg-cyan-950/30 border border-cyan-700/60 p-4 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-300 flex items-center space-x-1.5">
                          <Activity className="w-4 h-4 text-cyan-400" />
                          <span>Echtzeit-Prinzipien-Check</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            principleAnalysis?.verdictTone === 'danger'
                              ? 'bg-red-950/80 text-red-300 border-red-700'
                              : principleAnalysis?.verdictTone === 'warn'
                              ? 'bg-amber-950/80 text-amber-300 border-amber-700'
                              : 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                          }`}
                        >
                          {principleAnalysis?.verdictBadge || 'Freie Analyse'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {(principleAnalysis?.strategicInsights || []).map((insight, idx) => (
                          <p key={idx} className="text-xs text-slate-200 leading-relaxed">
                            {insight}
                          </p>
                        ))}
                      </div>
                    </div>

                    {principleAnalysis?.pawnStructureSummary && (
                      <div>
                        <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                          Live-Status: Zentrum & Entwicklung
                        </h4>
                        <p className="text-slate-300 bg-slate-800/40 p-3.5 rounded-xl border border-slate-800 text-xs leading-relaxed">
                          {principleAnalysis.pawnStructureSummary}
                        </p>
                      </div>
                    )}

                    {engineResult?.bestMove && (
                      <div
                        onClick={() => onSelectMove(engineResult.bestMove.san)}
                        className="bg-slate-800/70 hover:bg-slate-800 border border-cyan-600/50 p-3.5 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-2.5">
                          <Zap className="w-4 h-4 text-cyan-400" />
                          <div>
                            <div className="text-[11px] text-slate-400 font-bold">
                              Stärkste {engineResult.engineName || 'Stockfish'}-Empfehlung (Tiefe {engineResult.depth})
                            </div>
                            <div className="text-sm font-mono font-extrabold text-white">{engineResult.bestMove.san}</div>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-cyan-400 flex items-center">
                          Ausführen <ChevronRight className="w-4 h-4 ml-0.5" />
                        </span>
                      </div>
                    )}
                  </>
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
        {activeTab === 'sidelines' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold">
              Buch-Züge & Sidelines ab dieser Stellung
            </h4>
            {(() => {
              const noteMap = data?.sidelineNotes || {};
              const allSan = Array.from(new Set([...availableMoves, ...Object.keys(noteMap)]));
              if (allSan.length === 0) {
                return (
                  <div className="space-y-3">
                    <div className="text-xs text-slate-300 bg-slate-800/40 p-4 rounded-xl border border-slate-800 space-y-2 leading-relaxed">
                      <p>Diese Stellung liegt außerhalb des hinterlegten Theoriebuchs. <strong>{engineResult?.engineName || 'Stockfish'}</strong> hat die Stellung live berechnet:</p>
                    </div>
                    {engineResult?.bestMove && (
                      <div
                        onClick={() => onSelectMove(engineResult.bestMove.san)}
                        className="p-3.5 rounded-xl bg-cyan-950/30 hover:bg-cyan-950/50 border border-cyan-600/60 cursor-pointer transition-all"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center space-x-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                            <span className="font-mono font-extrabold text-sm text-white">{engineResult.bestMove.san}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700/60">
                              {engineResult.engineName || 'Stockfish'} • T{engineResult.depth}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-cyan-300 flex items-center">
                            Zug ausführen <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Empfohlene Fortsetzung (Tiefe {engineResult.depth}, Bewertung:{' '}
                          {engineResult.mateIn !== null
                            ? `Matt in ${Math.abs(engineResult.mateIn)}`
                            : `${engineResult.evalScore > 0 ? '+' : ''}${engineResult.evalScore.toFixed(1)}`}
                          ).
                        </p>
                      </div>
                    )}
                  </div>
                );
              }

              return allSan.map((san, idx) => {
                const isInTree = availableMoves.includes(san);
                const note = noteMap[san] || (idx === 0 ? "Hauptfortsetzung im Buch." : "Anerkannte Nebenvariante im Buch.");
                const badgeColor =
                  idx === 0
                    ? "bg-emerald-500"
                    : idx === 1
                    ? "bg-blue-500"
                    : idx === 2
                    ? "bg-orange-500"
                    : "bg-purple-500";

                return (
                  <div
                    key={san}
                    onClick={() => isInTree && onSelectMove(san)}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isInTree
                        ? "bg-slate-800/60 hover:bg-slate-800 border-slate-700/80 cursor-pointer"
                        : "bg-slate-900/50 border-slate-800 opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${badgeColor}`}></span>
                        <span className="font-mono font-extrabold text-sm text-white">{san}</span>
                      </div>
                      {isInTree && (
                        <span className="text-[11px] font-bold text-amber-400 flex items-center">
                          Zug ausführen <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{note}</p>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* TAB 3: Taktik & Nachteile */}
        {activeTab === 'tactics' && (
          <div className="space-y-4">
            {data?.drawbacks && data.drawbacks.length > 0 && (
              <div className="bg-red-950/40 border border-red-700/60 p-4 rounded-xl space-y-2.5">
                <h4 className="text-[11px] uppercase tracking-wider text-red-400 font-extrabold flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span>Nachteile & Widerlegung dieser Variante</span>
                </h4>
                <ul className="space-y-2">
                  {data.drawbacks.map((item, i) => (
                    <li key={i} className="text-xs text-red-100 leading-relaxed flex items-start space-x-2">
                      <span className="text-red-400 font-bold mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Live Tactical Warnings from Offline Analyzer */}
            {principleAnalysis?.tacticalWarnings && principleAnalysis.tacticalWarnings.length > 0 && (
              <div className="bg-cyan-950/30 border border-cyan-700/60 p-4 rounded-xl space-y-2.5">
                <h4 className="text-[11px] uppercase tracking-wider text-cyan-300 font-extrabold flex items-center space-x-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>Offline-Taktik- & Prinzipien-Check</span>
                </h4>
                <ul className="space-y-2">
                  {principleAnalysis.tacticalWarnings.map((warn, i) => (
                    <li key={i} className="text-xs text-slate-200 leading-relaxed flex items-start space-x-2">
                      <span className="text-cyan-400 font-bold mt-0.5">•</span>
                      <span>{warn}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                Strategische & Taktische Ziele
              </h4>
              {data?.strategicGoals && data.strategicGoals.length > 0 ? (
                <ul className="space-y-2">
                  {data.strategicGoals.map((goal, i) => (
                    <li key={i} className="bg-slate-800/50 border border-slate-700/50 p-3 rounded-xl text-xs text-slate-200 flex items-start space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{goal}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400 italic">Nutze oben den Offline-Taktik-Check oder wähle eine Variante im Eröffnungs-Atlas.</p>
              )}
            </div>

            {data?.tacticalMotifs && data.tacticalMotifs.length > 0 && (
              <div>
                <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                  Schlüsselmotive
                </h4>
                <div className="flex flex-wrap gap-2">
                  {data.tacticalMotifs.map((motif, i) => (
                    <span
                      key={i}
                      className="text-xs bg-emerald-950/50 text-emerald-300 border border-emerald-700/50 px-2.5 py-1 rounded-lg font-medium"
                    >
                      {motif}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Meisterpartien */}
        {activeTab === 'games' && (
          <div className="space-y-4">
            {activeMasterGame ? (
              <div className="bg-slate-800/60 border border-red-500/40 p-4 rounded-xl space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">{activeMasterGame.description}</p>
                {currentMasterComment && (
                  <div className="bg-amber-950/40 border border-amber-600/40 p-3 rounded-lg text-xs text-amber-200">
                    <strong>Kommentar:</strong> {currentMasterComment}
                  </div>
                )}
                {isMasterFinished ? (
                  <div className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-700/50 p-3 rounded-lg">
                    Ende der Meisterpartie erreicht ({activeMasterGame.result}).
                  </div>
                ) : (
                  <p className="text-xs text-red-300 font-medium">
                    Folge dem <strong>roten Pfeil</strong> auf dem Brett oder nutze die Tasten unten:
                  </p>
                )}
                <div className="flex items-center space-x-2 pt-1">
                  <button
                    onClick={onPrevMasterMove}
                    disabled={masterGameIndex === 0}
                    className="flex-1 py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-bold flex items-center justify-center space-x-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Vorheriger</span>
                  </button>
                  <button
                    onClick={onNextMasterMove}
                    disabled={isMasterFinished}
                    className="flex-1 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center space-x-1"
                  >
                    <span>Nächster Zug</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold">
                  Historische Großmeisterpartien nachspielen
                </h4>
                {MASTER_GAMES_DB.map((g) => (
                  <div
                    key={g.id}
                    onClick={() => onSelectMasterGame(g)}
                    className="p-3.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/70 cursor-pointer transition-all space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">{g.title}</span>
                      <span className="text-[10px] font-mono bg-slate-900 text-amber-400 px-2 py-0.5 rounded border border-slate-700">
                        {g.result}
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-300/90 font-medium">{g.opening}</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{g.description}</p>
                  </div>
                ))}
              </div>
            )}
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

              <div className="bg-cyan-950/30 border border-cyan-500/40 p-3.5 rounded-xl flex items-start space-x-3">
                <span className="w-4 h-4 rounded-full bg-cyan-400 flex-shrink-0 mt-0.5 shadow-md shadow-cyan-400/40"></span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-cyan-300">Türkiser Pfeil – Stockfish-Empfehlung</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Erscheint automatisch, sobald ein Zug außerhalb des Eröffnungsbuchs gespielt wird, und zeigt den besten Gegenzug von Stockfish (Tiefe 15).
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/40 border border-slate-800 p-3.5 rounded-xl space-y-1.5 text-xs text-slate-300">
              <div className="font-bold text-slate-200">Weitere Brett-Markierungen beim Antippen einer Figur:</div>
              <p>• <span className="text-emerald-400 font-bold">Grüne Punkte:</span> Erlaubte freie Zielfelder.</p>
              <p>• <span className="text-red-400 font-bold">Rote Ringe:</span> Erlaubte Schlagzüge.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 7. MAIN APPLICATION COMPONENT
// ==========================================
export default function App() {
  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => new Chess().fen());
  const [moveHistory, setMoveHistory] = useState([]);
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [showArrows, setShowArrows] = useState(true);
  const [muted, setMuted] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [optionSquares, setOptionSquares] = useState({});

  // Master Game Replay State
  const [activeMasterGame, setActiveMasterGame] = useState(null);
  const [masterGameIndex, setMasterGameIndex] = useState(0);
  const [masterMoveNotice, setMasterMoveNotice] = useState(null);

  // Opening Atlas Modal State
  const [isAtlasOpen, setIsAtlasOpen] = useState(false);
  const [atlasCategory, setAtlasCategory] = useState('Alle');
  const [atlasSearch, setAtlasSearch] = useState('');

  // Responsive Chessboard Sizing
  const boardContainerRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(480);

  useEffect(() => {
    const updateWidth = () => {
      if (boardContainerRef.current) {
        const containerW = boardContainerRef.current.clientWidth;
        const size = Math.max(260, Math.min(540, containerW));
        setBoardWidth(size);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Build Opening Tree once & resolve current position node
  const openingTree = useMemo(() => buildOpeningTree(), []);

  const currentNode = useMemo(() => {
    let node = openingTree;
    for (const san of moveHistory) {
      if (node && node.children && node.children[san]) {
        node = node.children[san];
      } else {
        node = null;
        break;
      }
    }
    if (node) return node;

    const cleanFen = fen.split(' ').slice(0, 4).join(' ');
    const exactMatch = Object.keys(CORE_ENCYCLOPEDIA).find(
      (k) => k.split(' ').slice(0, 4).join(' ') === cleanFen
    );
    if (exactMatch) {
      return {
        fen,
        san: moveHistory[moveHistory.length - 1] || null,
        children: {},
        encyclopediaData: CORE_ENCYCLOPEDIA[exactMatch]
      };
    }
    return null;
  }, [openingTree, moveHistory, fen]);

  // Run Real Stockfish Web Worker + Instant Offline Fallback
  const [engineResult, setEngineResult] = useState(null);
  const [stockfishStatus, setStockfishStatus] = useState('loading'); // 'loading' | 'ready' | 'offline-fallback'
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const stockfishRef = useRef(null);
  const activeSearchFenRef = useRef(fen);

  // Register Offline Service Worker & listen for online/offline switches
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Optional in environments without public/sw.js
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    let cleanupFn = null;

    createStockfishWorker()
      .then((workerBundle) => {
        if (!workerBundle) {
          if (isMounted) setStockfishStatus('offline-fallback');
          return;
        }
        const { worker, cleanup } = workerBundle;
        if (!isMounted) {
          cleanup();
          return;
        }
        cleanupFn = cleanup;
        stockfishRef.current = { worker, ready: false };

        worker.onmessage = (event) => {
          if (!isMounted) return;
          const line = typeof event.data === 'string' ? event.data.trim() : '';
          if (!line) return;

          if (line.startsWith('SF_LOAD_ERROR:')) {
            setStockfishStatus('offline-fallback');
            return;
          }

          if (line === 'uciok') {
            worker.postMessage('setoption name Hash value 32');
            worker.postMessage('isready');
            return;
          }

          if (line === 'readyok') {
            if (stockfishRef.current) stockfishRef.current.ready = true;
            setStockfishStatus('ready');
            const targetFen = activeSearchFenRef.current;
            const checkChess = new Chess(targetFen);
            if (!checkChess.isGameOver()) {
              worker.postMessage('stop');
              worker.postMessage(`position fen ${targetFen}`);
              worker.postMessage('go depth 15');
            }
            return;
          }

          // Parse live UCI info lines (depth, cp/mate score, principal variation)
          if (line.startsWith('info ') && line.includes(' score ')) {
            const depthMatch = line.match(/\bdepth (\d+)/);
            const cpMatch = line.match(/\bscore cp (-?\d+)/);
            const mateMatch = line.match(/\bscore mate (-?\d+)/);
            const pvMatch = line.match(/\bpv ([a-h][1-8])([a-h][1-8])([qrbn])?/);

            const targetFen = activeSearchFenRef.current;
            const turnSign = targetFen.split(' ')[1] === 'w' ? 1 : -1;
            const parsedDepth = depthMatch ? parseInt(depthMatch[1], 10) : 12;

            let nextEval = null;
            let nextMate = null;
            if (mateMatch) {
              nextMate = parseInt(mateMatch[1], 10) * turnSign;
              nextEval = nextMate > 0 ? 99.0 : -99.0;
            } else if (cpMatch) {
              nextEval = Number(((parseInt(cpMatch[1], 10) * turnSign) / 100).toFixed(2));
            }

            let parsedBestMove = null;
            if (pvMatch) {
              try {
                const tempChess = new Chess(targetFen);
                const m = tempChess.move({
                  from: pvMatch[1],
                  to: pvMatch[2],
                  promotion: pvMatch[3] || undefined
                });
                if (m) {
                  parsedBestMove = { from: m.from, to: m.to, san: m.san };
                }
              } catch (e) {
                // ignore transient pv mismatch
              }
            }

            if (nextEval !== null) {
              setEngineResult((prev) => ({
                evalScore: nextEval,
                mateIn: nextMate,
                bestMove: parsedBestMove || prev?.bestMove || null,
                depth: parsedDepth,
                engineName: 'Stockfish'
              }));
            }
            return;
          }

          // Parse final Stockfish bestmove
          if (line.startsWith('bestmove ')) {
            const moveMatch = line.match(/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/);
            if (moveMatch) {
              const targetFen = activeSearchFenRef.current;
              try {
                const tempChess = new Chess(targetFen);
                const m = tempChess.move({
                  from: moveMatch[1],
                  to: moveMatch[2],
                  promotion: moveMatch[3] || undefined
                });
                if (m) {
                  setEngineResult((prev) => ({
                    evalScore: prev?.evalScore ?? 0.0,
                    mateIn: prev?.mateIn ?? null,
                    bestMove: { from: m.from, to: m.to, san: m.san },
                    depth: Math.max(prev?.depth || 15, 15),
                    engineName: 'Stockfish'
                  }));
                }
              } catch (e) {
                // ignore if position changed
              }
            }
          }
        };

        worker.onerror = () => {
          if (isMounted) setStockfishStatus('offline-fallback');
        };

        worker.postMessage('uci');
      })
      .catch(() => {
        if (isMounted) setStockfishStatus('offline-fallback');
      });

    return () => {
      isMounted = false;
      if (cleanupFn) cleanupFn();
      stockfishRef.current = null;
    };
  }, []);

  useEffect(() => {
    activeSearchFenRef.current = fen;

    // 1. Immediate instant evaluation (<5ms) so UI never lags
    try {
      const instantRes = runOfflineEngine(fen);
      setEngineResult(instantRes);
    } catch (e) {
      setEngineResult(null);
    }

    // 2. Dispatch deep search (depth 15) to Stockfish worker if ready
    const sf = stockfishRef.current;
    if (sf && sf.ready) {
      try {
        sf.worker.postMessage('stop');
        const checkChess = new Chess(fen);
        if (!checkChess.isGameOver()) {
          sf.worker.postMessage(`position fen ${fen}`);
          sf.worker.postMessage('go depth 15');
        }
      } catch (e) {
        // keep instant fallback result
      }
    }
  }, [fen]);

  const principleAnalysis = useMemo(() => {
    try {
      return analyzePositionPrinciples(fen, moveHistory, engineResult);
    } catch (e) {
      return null;
    }
  }, [fen, moveHistory, engineResult]);

  // Compute Arrows for Board
  const customArrows = useMemo(() => {
    if (!showArrows) return [];

    // Master game mode: show single red arrow for the next master move
    if (activeMasterGame) {
      if (masterGameIndex < activeMasterGame.moves.length) {
        const nextSan = activeMasterGame.moves[masterGameIndex];
        const temp = new Chess(fen);
        try {
          const m = temp.move(nextSan);
          if (m) {
            return [{ startSquare: m.from, endSquare: m.to, color: MASTER_GAME_ARROW_COLOR }];
          }
        } catch (e) {
          return [];
        }
      }
      return [];
    }

    // Theory tree mode: show colored arrows for book moves
    const childSans = Object.keys(currentNode?.children || {});
    if (childSans.length > 0) {
      const arrows = [];
      childSans.slice(0, 4).forEach((san, idx) => {
        const temp = new Chess(fen);
        try {
          const m = temp.move(san);
          if (m) {
            arrows.push({
              startSquare: m.from,
              endSquare: m.to,
              color: THEORY_ARROW_COLORS[idx] || THEORY_ARROW_COLORS[3]
            });
          }
        } catch (e) {
          // ignore invalid
        }
      });
      return arrows;
    }

    // Off-book mode: show Offline Engine best move in Cyan/Teal
    if (engineResult?.bestMove) {
      return [
        {
          startSquare: engineResult.bestMove.from,
          endSquare: engineResult.bestMove.to,
          color: ENGINE_ARROW_COLOR
        }
      ];
    }

    return [];
  }, [showArrows, activeMasterGame, masterGameIndex, fen, currentNode, engineResult]);

  // Highlight legal target squares on click
  const getMoveOptions = (square) => {
    const moves = game.moves({ square, verbose: true });
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const newSquares = {};
    moves.forEach((move) => {
      const targetPiece = game.get(move.to);
      const sourcePiece = game.get(square);
      const isCapture = targetPiece && sourcePiece && targetPiece.color !== sourcePiece.color;
      newSquares[move.to] = {
        background: isCapture
          ? 'radial-gradient(circle, rgba(239,68,68,.15) 60%, rgba(239,68,68,.85) 68%, transparent 72%)'
          : 'radial-gradient(circle, rgba(34,197,94,.85) 22%, transparent 25%)',
        borderRadius: '50%'
      };
    });
    newSquares[square] = {
      background: 'rgba(250, 204, 21, 0.35)'
    };
    setOptionSquares(newSquares);
    return true;
  };

  // Execute a move (shared by click, drag, and tree button)
  const executeMove = (moveObjOrSan) => {
    const gameCopy = new Chess(game.fen());
    let result = null;
    try {
      result = gameCopy.move(moveObjOrSan);
    } catch (e) {
      return false;
    }
    if (!result) return false;

    // If inside a Master Game, check whether the move matches the master's move
    if (activeMasterGame) {
      const expectedSan = activeMasterGame.moves[masterGameIndex];
      if (expectedSan && result.san !== expectedSan) {
        setMasterMoveNotice(`In der Meisterpartie spielte ${result.color === 'w' ? 'Weiß' : 'Schwarz'} hier ${expectedSan} (du hast ${result.san} gezogen).`);
      } else {
        setMasterMoveNotice(null);
        setMasterGameIndex((prev) => prev + 1);
      }
    }

    setGame(gameCopy);
    setFen(gameCopy.fen());
    setMoveHistory((prev) => [...prev, result.san]);
    setSelectedSquare(null);
    setOptionSquares({});

    if (gameCopy.inCheck()) {
      playChessSound('check', muted);
    } else if (result.captured) {
      playChessSound('capture', muted);
    } else {
      playChessSound('move', muted);
    }
    return true;
  };

  // Click-to-move handler (v5 options signature)
  const handleSquareClick = ({ square }) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setOptionSquares({});
      return;
    }

    if (selectedSquare) {
      const moved = executeMove({
        from: selectedSquare,
        to: square,
        promotion: 'q'
      });
      if (moved) return;
    }

    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      getMoveOptions(square);
    } else {
      setSelectedSquare(null);
      setOptionSquares({});
    }
  };

  // Drag-and-drop handler (v5 options signature)
  const handlePieceDrop = ({ sourceSquare, targetSquare }) => {
    if (!targetSquare) return false;
    return executeMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q'
    });
  };

  // Select book move directly from Sidelines tab
  const handleSelectBookMove = (san) => {
    executeMove(san);
  };

  // Undo last move
  const handleUndo = () => {
    if (moveHistory.length === 0) return;
    const newHistory = moveHistory.slice(0, -1);
    const g = new Chess();
    newHistory.forEach((san) => g.move(san));
    setGame(g);
    setFen(g.fen());
    setMoveHistory(newHistory);
    setSelectedSquare(null);
    setOptionSquares({});
    setMasterMoveNotice(null);
    if (activeMasterGame && masterGameIndex > 0) {
      setMasterGameIndex((prev) => Math.max(0, prev - 1));
    }
  };

  // Reset board to start
  const handleReset = () => {
    const g = new Chess();
    setGame(g);
    setFen(g.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setOptionSquares({});
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  // Load any opening sequence from the Opening Atlas
  const loadOpeningLine = (openingItem) => {
    const g = new Chess();
    const validMoves = [];
    for (const san of openingItem.moves) {
      try {
        const res = g.move(san);
        if (res) validMoves.push(res.san);
        else break;
      } catch (e) {
        break;
      }
    }
    setGame(g);
    setFen(g.fen());
    setMoveHistory(validMoves);
    setSelectedSquare(null);
    setOptionSquares({});
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
    setIsAtlasOpen(false);
    playChessSound('move', muted);
  };

  // Master Game Controls
  const startMasterGame = (masterGame) => {
    const g = new Chess();
    setGame(g);
    setFen(g.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setOptionSquares({});
    setActiveMasterGame(masterGame);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  const nextMasterMove = () => {
    if (!activeMasterGame || masterGameIndex >= activeMasterGame.moves.length) return;
    const nextSan = activeMasterGame.moves[masterGameIndex];
    executeMove(nextSan);
  };

  const prevMasterMove = () => {
    if (!activeMasterGame || masterGameIndex === 0) return;
    const targetIdx = masterGameIndex - 1;
    const g = new Chess();
    const slice = activeMasterGame.moves.slice(0, targetIdx);
    slice.forEach((san) => g.move(san));
    setGame(g);
    setFen(g.fen());
    setMoveHistory(slice);
    setMasterGameIndex(targetIdx);
    setMasterMoveNotice(null);
    setSelectedSquare(null);
    setOptionSquares({});
  };

  const exitMasterGame = () => {
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  // Filtered Atlas Openings
  const filteredAtlas = useMemo(() => {
    return OPENING_CATALOG.filter((item) => {
      const matchesCat = atlasCategory === 'Alle' || item.category === atlasCategory;
      const q = atlasSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.eco.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [atlasCategory, atlasSearch]);

  const evalDisplay = useMemo(() => {
    const score = engineResult?.evalScore ?? currentNode?.encyclopediaData?.engineEvaluation ?? 0.2;
    const mate = engineResult?.mateIn ?? null;
    if (mate !== null) {
      return {
        label: mate === 0 ? 'Matt!' : `M${Math.abs(mate)}`,
        whitePercent: mate > 0 ? 96 : 4,
        advantageWhite: mate >= 0
      };
    }
    const clamped = Math.max(-8, Math.min(8, score));
    const whitePercent = Math.round(50 + (clamped / 8) * 46);
    const formatted = `${score > 0 ? '+' : ''}${score.toFixed(1)}`;
    return {
      label: formatted,
      whitePercent,
      advantageWhite: score >= 0
    };
  }, [engineResult, currentNode]);

  const getAtlasBadgeStyle = (rep) => {
    if (!rep) return 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60';
    if (rep.includes('Widerlegt') || rep.includes('Fragwürdig')) {
      return 'bg-red-950/70 text-red-300 border-red-700/60';
    }
    if (rep.includes('Zweifelhaft') || rep.includes('Offbeat') || rep.includes('Riskant')) {
      return 'bg-amber-950/70 text-amber-300 border-amber-700/60';
    }
    return 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30">
      {/* Top Navigation Bar */}
      <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-3 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-amber-500/20">
              ♞
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                Universal Opening Masterclass
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sizilianisch-Komplex & Welteröffnungen • Großmeister-Trainer
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isOffline && (
              <span className="px-2.5 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 font-bold text-[11px] flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                <span>Offline-Modus</span>
              </span>
            )}
            <button
              onClick={() => setIsAtlasOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Eröffnungs-Atlas ({OPENING_CATALOG.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
        
        {/* Left Board Column */}
        <div className="w-full max-w-[540px] flex flex-col items-center space-y-3" ref={boardContainerRef}>
          
          {/* Top Status & Arrow Legend Bar */}
          <div className="w-full flex items-center justify-between bg-slate-900/80 border border-slate-800 px-3.5 py-2 rounded-xl">
            <div className="flex items-center space-x-2">
              <span
                className={`w-3 h-3 rounded-full border ${
                  game.turn() === 'w'
                    ? 'bg-white border-slate-400'
                    : 'bg-slate-800 border-slate-500'
                }`}
              ></span>
              <span className="text-xs font-bold text-slate-200">
                {game.isCheckmate()
                  ? `Schachmatt! ${game.turn() === 'w' ? 'Schwarz' : 'Weiß'} gewinnt`
                  : game.isDraw()
                  ? 'Remis'
                  : `${game.turn() === 'w' ? 'Weiß' : 'Schwarz'} am Zug`}
              </span>
            </div>

            {/* Color Arrow Legend Indicator */}
            {showArrows && (
              <div className="flex items-center space-x-2 sm:space-x-3 text-[11px] font-medium text-slate-400">
                {activeMasterGame ? (
                  <div className="flex items-center space-x-1.5 bg-red-950/60 border border-red-800/60 px-2 py-0.5 rounded text-red-300 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                    <span>Meisterzug (Rot)</span>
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
                        <span>Sideline</span>
                      </div>
                    )}
                    {Object.keys(currentNode?.children || {}).length > 2 && (
                      <div className="hidden sm:flex items-center space-x-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                      </div>
                    )}
                    {Object.keys(currentNode?.children || {}).length === 0 && engineResult?.bestMove && (
                      <div className="flex items-center space-x-1.5 bg-cyan-950/60 border border-cyan-700/60 px-2 py-0.5 rounded text-cyan-300 font-bold">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                        <span>{engineResult.engineName === 'Stockfish' ? 'Stockfish' : 'Engine'} ({engineResult.bestMove.san})</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Live Stockfish / Offline Evaluation Bar */}
          <div className="w-full bg-slate-900/90 border border-slate-800 px-3 py-2 rounded-xl flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 flex-shrink-0">
              <Cpu className={`w-3.5 h-3.5 ${stockfishStatus === 'ready' ? 'text-emerald-400' : 'text-cyan-400'}`} />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                {stockfishStatus === 'ready'
                  ? `Stockfish • T${engineResult?.depth || 15}`
                  : stockfishStatus === 'loading'
                  ? 'Stockfish...'
                  : 'Offline-Engine'}
              </span>
            </div>
            <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700 flex">
              <div
                style={{ width: `${evalDisplay.whitePercent}%` }}
                className="bg-gradient-to-r from-slate-200 to-white transition-all duration-300"
              ></div>
            </div>
            <span
              className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded ${
                evalDisplay.advantageWhite
                  ? 'bg-slate-200 text-slate-950'
                  : 'bg-slate-800 text-slate-200 border border-slate-700'
              }`}
            >
              {evalDisplay.label}
            </span>
          </div>

          {/* Interactive Chessboard (react-chessboard v5 options API) */}
          <div
            style={{ width: boardWidth, height: boardWidth }}
            className="rounded-xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-900"
          >
            <Chessboard
              options={{
                position: fen,
                onPieceDrop: handlePieceDrop,
                onSquareClick: handleSquareClick,
                boardOrientation: boardOrientation,
                arrows: customArrows,
                squareStyles: optionSquares,
                darkSquareStyle: { backgroundColor: '#475569' },
                lightSquareStyle: { backgroundColor: '#cbd5e1' },
                animationDurationInMs: 180
              }}
            />
          </div>

          {/* Board Control Buttons */}
          <div className="w-full grid grid-cols-5 gap-2">
            <button
              onClick={handleReset}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Brett zurücksetzen"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span>Start</span>
            </button>

            <button
              onClick={handleUndo}
              disabled={moveHistory.length === 0}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Letzten Zug zurücknehmen"
            >
              <Undo2 className="w-4 h-4 text-blue-400" />
              <span>Zurück</span>
            </button>

            <button
              onClick={() => setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Brett drehen"
            >
              <Repeat className="w-4 h-4 text-emerald-400" />
              <span>Brett drehen</span>
            </button>

            <button
              onClick={() => setShowArrows((prev) => !prev)}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Theorie-Pfeile ein-/ausblenden"
            >
              {showArrows ? (
                <Eye className="w-4 h-4 text-purple-400" />
              ) : (
                <EyeOff className="w-4 h-4 text-slate-500" />
              )}
              <span>Pfeile</span>
            </button>

            <button
              onClick={() => setMuted((prev) => !prev)}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Ton ein-/ausschalten"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-slate-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-400" />
              )}
              <span>Ton</span>
            </button>
          </div>

          {/* Move History Breadcrumb Bar */}
          <div className="w-full bg-slate-900/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 flex items-center space-x-2 overflow-x-auto">
            <Layers className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <span className="text-slate-500 font-bold flex-shrink-0">Züge:</span>
            {moveHistory.length === 0 ? (
              <span className="text-slate-500 italic">Noch keine Züge – tippe eine Figur an oder wähle im Atlas.</span>
            ) : (
              <div className="flex items-center space-x-1.5 font-mono">
                {moveHistory.map((san, idx) => (
                  <span key={idx} className="whitespace-nowrap">
                    {idx % 2 === 0 && (
                      <span className="text-slate-500 mr-0.5">{Math.floor(idx / 2) + 1}.</span>
                    )}
                    <span className={idx === moveHistory.length - 1 ? 'text-amber-400 font-bold' : 'text-slate-200'}>
                      {san}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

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
            engineResult={engineResult}
            principleAnalysis={principleAnalysis}
          />
        </div>
      </main>

      {/* Opening Atlas Modal */}
      {isAtlasOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center space-x-2.5">
                <Award className="w-6 h-6 text-amber-400" />
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white">
                    Eröffnungs-Atlas & Sideline-Enzyklopädie
                  </h2>
                  <p className="text-xs text-slate-400">
                    Wähle eine Hauptwaffe, eine anerkannte Nebenvariante oder eine zweifelhafte Falle zum Analysieren
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAtlasOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Filter & Search */}
            <div className="p-4 border-b border-slate-800 bg-slate-900/90 space-y-3">
              <div className="flex flex-wrap gap-2">
                {['Alle', 'Sizilianisch', 'Sizilianisch Sidelines', '1. e4 Klassisch', '1. d4 & Flanke', 'Unkonventionelle Züge'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setAtlasCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      atlasCategory === cat
                        ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={atlasSearch}
                  onChange={(e) => setAtlasSearch(e.target.value)}
                  placeholder="Eröffnung, Variante oder ECO-Code suchen (z.B. Najdorf, Geschlossen, Marshall, Albin, B90)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Opening Cards List */}
            <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3 flex-1">
              {filteredAtlas.map((item) => (
                <div
                  key={item.id}
                  onClick={() => loadOpeningLine(item)}
                  className="p-4 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/70 hover:border-amber-500/50 cursor-pointer transition-all flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-amber-400 border border-slate-800">
                        {item.eco} • {item.category}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getAtlasBadgeStyle(item.reputation)}`}>
                        {item.reputation}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-white leading-snug">{item.name}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-400 truncate max-w-[70%]">
                      {item.moves.slice(0, 8).join(' ')}...
                    </span>
                    <span className="text-amber-400 font-bold flex items-center">
                      Auf Brett laden <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}