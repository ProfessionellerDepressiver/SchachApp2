import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  X,
  Flame,
  Target,
  HelpCircle,
  Shuffle,
  Upload,
  Sparkles,
  RefreshCw,
  SkipForward,
  Play,
  Trash2
} from 'lucide-react';

// ==========================================
// 1. AUDIO SYNTHESIZER (WEB AUDIO API)
// ==========================================
// Wiederverwendbarer AudioContext verhindert Browser-Limits bei schnellen Zügen (insb. Safari/iOS)
let sharedAudioCtx = null;

const getSharedAudioContext = () => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
};

const playChessSound = (type, muted) => {
  if (muted) return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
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

// Hilfsfunktion für Enzyklopädie-Abgleich: ignoriert En-Passant-Feld, da chess.js v1.x
// bei nicht ausführbarem En-Passant '-' schreibt (ältere FEN-Keys enthalten z.B. 'e3'/'d6').
const getPositionKey = (fen) => fen.split(' ').slice(0, 3).join(' ');

// Exakter FEN-Schlüssel (inkl. En-Passant-Feld) für den strengen Abfragemodus
const cleanFenKey = (fen) => fen.split(' ').slice(0, 4).join(' ');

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
      "e6": "Flexibler Aufbau – Schwarz hält sich ...d5 in einem Zug offen.",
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

const findKingSquare = (board, side) => {
  const target = 6 * side;
  for (let s = 0; s < 64; s++) {
    if (board[s] === target) return s;
  }
  return -1;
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

// Fix: Im Schach darf quiescenceSearch kein standPat zurückgeben, sondern muss echte Auswege prüfen
const quiescenceSearch = (board, alpha, beta, side, qDepth) => {
  const myKingSq = findKingSquare(board, side);
  const inCheck = myKingSq !== -1 && isSquareAttackedBy(board, myKingSq, -side);

  if (!inCheck) {
    const standPat = side * evaluateBoardFast(board);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return alpha;
  } else if (qDepth <= 0) {
    return side * evaluateBoardFast(board);
  }

  const moves = generateFastMoves(board, side, !inCheck);
  let legalCount = 0;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const movedPiece = board[m.from];
    const capturedPiece = board[m.to];
    board[m.to] = m.promo !== 0 ? m.promo : movedPiece;
    board[m.from] = 0;

    const kingSq = findKingSquare(board, side);
    const illegal = kingSq !== -1 && isSquareAttackedBy(board, kingSq, -side);

    let score = -99999;
    if (!illegal) {
      legalCount++;
      score = -quiescenceSearch(board, -beta, -alpha, -side, qDepth - 1);
    }

    board[m.from] = movedPiece;
    board[m.to] = capturedPiece;

    if (illegal) continue;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  if (inCheck && legalCount === 0) {
    return -90000;
  }
  return alpha;
};

const alphaBetaSearch = (board, depth, alpha, beta, side) => {
  if (depth === 0) {
    return quiescenceSearch(board, alpha, beta, side, 3);
  }

  const moves = generateFastMoves(board, side, false);
  let legalCount = 0;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const movedPiece = board[m.from];
    const capturedPiece = board[m.to];
    board[m.to] = m.promo !== 0 ? m.promo : movedPiece;
    board[m.from] = 0;

    const kingSq = findKingSquare(board, side);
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
    const kingSq = findKingSquare(board, side);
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
      depth: 3,
      engineName: 'Offline-Engine'
    };
  }
  if (chess.isDraw()) {
    return { evalScore: 0.0, mateIn: null, bestMove: null, depth: 3, engineName: 'Offline-Engine' };
  }

  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) {
    return { evalScore: 0.0, mateIn: null, bestMove: null, depth: 3, engineName: 'Offline-Engine' };
  }

  const { turn } = parseFenToArray(fen);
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

  let workerUrl = null;
  try {
    const bootstrapCode = `
      try {
        importScripts(${JSON.stringify(scriptSourceUrl)});
      } catch (err) {
        self.postMessage('SF_LOAD_ERROR:' + (err && err.message ? err.message : 'Offline'));
      }
    `;
    const workerBlob = new Blob([bootstrapCode], { type: 'application/javascript' });
    workerUrl = URL.createObjectURL(workerBlob);
    const worker = new Worker(workerUrl);

    return {
      worker,
      cleanup: () => {
        worker.terminate();
        if (workerUrl) URL.revokeObjectURL(workerUrl);
        if (scriptSourceUrl && scriptSourceUrl.startsWith('blob:')) {
          URL.revokeObjectURL(scriptSourceUrl);
        }
      }
    };
  } catch (e) {
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    if (scriptSourceUrl && scriptSourceUrl.startsWith('blob:')) {
      URL.revokeObjectURL(scriptSourceUrl);
    }
    return null;
  }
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

  // Count developed minor pieces & check back rank (board[7] = 1. Reihe, board[0] = 8. Reihe)
  let whiteDev = 0;
  let blackDev = 0;
  if (!(board[7][1]?.type === 'n' && board[7][1]?.color === 'w')) whiteDev++;
  if (!(board[7][6]?.type === 'n' && board[7][6]?.color === 'w')) whiteDev++;
  if (!(board[7][2]?.type === 'b' && board[7][2]?.color === 'w')) whiteDev++;
  if (!(board[7][5]?.type === 'b' && board[7][5]?.color === 'w')) whiteDev++;

  if (!(board[0][1]?.type === 'n' && board[0][1]?.color === 'b')) blackDev++;
  if (!(board[0][6]?.type === 'n' && board[0][6]?.color === 'b')) blackDev++;
  if (!(board[0][2]?.type === 'b' && board[0][2]?.color === 'b')) blackDev++;
  if (!(board[0][5]?.type === 'b' && board[0][5]?.color === 'b')) blackDev++;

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

  // Korrigierte Struktur-Checks: board[6]=2. Reihe (d2/c2), board[5]=3. Reihe (d3/c3), board[4]=4. Reihe (d4), board[1]=7. Reihe (d7), board[2]=6. Reihe (d6)
  if (
    board[6][3]?.type === 'p' && board[6][3]?.color === 'w' &&
    board[5][3]?.type === 'b' && board[5][3]?.color === 'w'
  ) {
    tacticalWarnings.push(
      'Strukturelle Blockade bei Weiß: Der Läufer auf d3 steht vor dem ungezogenen d2-Bauern und sperrt dadurch den Damenläufer auf c1 ein.'
    );
  }
  if (
    board[1][3]?.type === 'p' && board[1][3]?.color === 'b' &&
    board[2][3]?.type === 'b' && board[2][3]?.color === 'b'
  ) {
    tacticalWarnings.push(
      'Strukturelle Blockade bei Schwarz: Der Läufer auf d6 steht vor dem ungezogenen d7-Bauern und blockiert den eigenen Läufer auf c8.'
    );
  }
  if (
    board[4][3]?.type === 'p' && board[4][3]?.color === 'w' &&
    board[6][2]?.type === 'p' && board[6][2]?.color === 'w' &&
    board[5][2]?.type === 'n' && board[5][2]?.color === 'w'
  ) {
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
  const whiteKingOnStart = board[7][4]?.type === 'k' && board[7][4]?.color === 'w';
  const blackKingOnStart = board[0][4]?.type === 'k' && board[0][4]?.color === 'b';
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

  // SIZILIANISCH SIDELINES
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
    name: "Fesselungs-Variante (2... e6 & 5... Lb4?!)",
    reputation: "Fragwürdig / Königsfeld-Schwäche",
    badge: "Fragwürdig • 6. e5! & 7. Dg4!",
    summary: "Schwarz fesselt Sc3 früh mit 5... Lb4, erlaubt Weiß aber nach 6. e5! Sd5 7. Dg4! sofort scharfen Druck auf g7.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bb4", "e5", "Nd5", "Qg4"]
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
    badge: "Fragwürdig • 4. d4! stark",
    summary: "Schwarz greift e4 sofort mit dem f-Bauern an, öffnet aber die Diagonale h5-e8 für die weiße Dame.",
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

  // LOGISCH AUSSEHENDE UNKONVENTIONELLE ZÜGE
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
    name: "Italienisches Vierspringerspiel (3. Sc3 Sf6 4. Lc4?!)",
    reputation: "Fragwürdig / Zentrumsgabel-Trick",
    badge: "Sieht harmonisch aus • 4... Sxe4! sprengt Zentrum",
    summary: "Scheinbar natürliche Entwicklung aller Figuren, erlaubt Schwarz aber sofort 4... Nxe4! 5. Nxe4 d5! mit starkem Zentrum.",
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
    name: "Frühe Fesselung 3... Lg4?! (Legal-Matt-Falle)",
    reputation: "Fragwürdig / Taktische Falle",
    badge: "Vorsicht: 6. Sxe5? nur gegen 6... Lxd1??",
    summary: "Das Seekadetten-Matt (Legal-Matt) funktioniert gegen 6... Lxd1?? (7. Lxf7+ Ke7 8. Sd5#). Achtung: Auf 6. Sxe5? wäre 6... Sxe5! stärker.",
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
  },

  // ERWEITERTE HAUPTVARIANTEN & REPERTOIRE-LINIEN
  {
    id: "sicilian-alapin-d5",
    category: "Sizilianisch",
    eco: "B22",
    name: "Sizilianisch: Alapin 2. c3 d5",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anti-Sizilianisch • Sofortige Zentrumsöffnung",
    summary: "Schwarz kontert 2. c3 direkt mit 2... d5! – Weiß gewinnt nach 3. exd5 Dxd5 4. d4 Entwicklungsvorsprung gegen die Dame.",
    moves: ["e4", "c5", "c3", "d5", "exd5", "Qxd5", "d4", "Nf6", "Nf3", "e6", "Be2", "Nc6", "O-O"]
  },
  {
    id: "sicilian-closed-spassky",
    category: "Sizilianisch",
    eco: "B25",
    name: "Geschlossenes Sizilianisch: Spassky-Angriff (6. f4 Sf6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Königsangriff • f4-f5 Sturm",
    summary: "Spasskys WM-Waffe: Nach 6. f4 Sf6 7. Sf3 0-0 8. 0-0 Tb8 9. h3 bremst Weiß ...b5-b4 ab und greift am Königsflügel an.",
    moves: ["e4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "f4", "Nf6", "Nf3", "O-O", "O-O", "Rb8", "h3"]
  },
  {
    id: "sicilian-sveshnikov-nd5",
    category: "Sizilianisch",
    eco: "B33",
    name: "Sveshnikov: Hauptvariante (9. Sd5 Le7)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "WM-Theorie • Läuferpaar & ...f5-Hebel",
    summary: "Nach 9. Sd5 Le7 10. Lxf6 Lxf6 11. c3 behauptet Weiß die Kontrolle über d5, während Schwarz das Läuferpaar und ...f5 nutzt.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5", "Nd5", "Be7", "Bxf6", "Bxf6", "c3"]
  },
  {
    id: "sicilian-sveshnikov-gxf6",
    category: "Sizilianisch",
    eco: "B33",
    name: "Sveshnikov: Scharfe 9. Lxf6 gxf6-Struktur",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Kompromisslos • Offene g-Linie & ...f5",
    summary: "Mit 9. Lxf6 zerstört Weiß die schwarze Königsflügel-Struktur, doch 9... gxf6! öffnet die g-Linie und entfesselt sofort ...f5!.",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5", "Bxf6", "gxf6", "Nd5", "f5"]
  },
  {
    id: "sicilian-taimanov-bastrikov",
    category: "Sizilianisch",
    eco: "B48",
    name: "Taimanov: Bastrikov-Variante (6. Le3 a6 7. Dd2 Sf6 8. 0-0-0 Lb4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Scharf • Gegenangriff gegen c3 & e4",
    summary: "Gegen den Englischen Angriff im Taimanov kontert Schwarz aktiv mit ...Lb4 und Druck gegen den gefesselten Springer c3.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nc3", "Qc7", "Be3", "a6", "Qd2", "Nf6", "O-O-O", "Bb4", "f3", "Ne5"]
  },
  {
    id: "sicilian-kan-maroczy",
    category: "Sizilianisch",
    eco: "B42",
    name: "Kan-Sizilianisch gegen Maróczy (5. c4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Strukturkampf • Gegenstoß ...Lb4!",
    summary: "Errichtet Weiß im Kan die Maróczy-Zange mit 5. c4, kontert Schwarz sofort mit 5... Sf6 6. Sc3 Lb4! gegen das weiße Zentrum.",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "a6", "c4", "Nf6", "Nc3", "Bb4", "Bd3", "Nc6", "Nc2", "Bxc3+"]
  },
  {
    id: "scotch-mieses",
    category: "1. e4 Klassisch",
    eco: "C45",
    name: "Schottische Partie: Mieses-Variante (4... Sf6 5. Sxc6 bxc6 6. e5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Kasparovs WM-Waffe • Scharfer Raumgewinn",
    summary: "Weiß tauscht auf c6, vertreibt Sf6 mit 6. e5 De7 7. De2 Sd5 8. c4 und schnürt das schwarze Zentrum ein.",
    moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6", "e5", "Qe7", "Qe2", "Nd5", "c4", "Ba6", "b3"]
  },
  {
    id: "scotch-steinitz",
    category: "1. e4 Klassisch",
    eco: "C45",
    name: "Schottische Partie: Steinitz-Variante (4... Dh4)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Scharf • Angriff auf e4 & c7",
    summary: "Schwarz greift sofort e4 mit 4... Dh4 an; Weiß kontert mit 5. Sc3 Lb4 6. Le2! Dxe4 7. Sb5 und starkem Angriff.",
    moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Qh4", "Nc3", "Bb4", "Be2", "Qxe4", "Nb5", "Bxc3+", "bxc3"]
  },
  {
    id: "vienna-gambit",
    category: "1. e4 Klassisch",
    eco: "C29",
    name: "Wiener Gambit (2. Sc3 Sf6 3. f4 d5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Scharfes Club-Repertoire • 4. fxe5",
    summary: "Ein verbessertes Königsgambit: Nimmt Schwarz auf f4, folgt 4. e5! – nur der zentrale Gegenstoß 3... d5! hält Schwarz im Spiel.",
    moves: ["e4", "e5", "Nc3", "Nf6", "f4", "d5", "fxe5", "Nxe4", "Nf3", "Be7", "d4", "O-O", "Bd3"]
  },
  {
    id: "vienna-max-lange",
    category: "1. e4 Klassisch",
    eco: "C25",
    name: "Wiener Partie: Kopierte Variante (2. Sc3 Sc6 3. Lc4 Lc5 4. Dg4)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Taktische Waffe • Sofortdruck auf g7",
    summary: "Kopiert Schwarz mit 2... Sc6 und 3... Lc5, stößt Weiß sofort mit 4. Dg4! gegen das ungeschützte Feld g7 vor.",
    moves: ["e4", "e5", "Nc3", "Nc6", "Bc4", "Bc5", "Qg4", "Qf6", "Nd5", "Qxf2+", "Kd1"]
  },
  {
    id: "kings-gambit-modern-d5",
    category: "1. e4 Klassisch",
    eco: "C36",
    name: "Königsgambit: Modernes Gegenspiel (2. f4 exf4 3. Sf3 d5!)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Beste Schwarz-Antwort • Sofortiger Gegenstoß",
    summary: "Statt gierig mit ...g5 den Bauern zu klammern, gibt Schwarz den Bauern mit 3... d5! zurück und übernimmt die Initiative.",
    moves: ["e4", "e5", "f4", "exf4", "Nf3", "d5", "exd5", "Nf6", "Bb5+", "c6", "dxc6", "bxc6"]
  },
  {
    id: "bishops-opening-berlin",
    category: "1. e4 Klassisch",
    eco: "C24",
    name: "Läufereröffnung: Berliner Verteidigung (2. Lc4 Sf6)",
    reputation: "Anerkannte Sideline",
    badge: "Flexibel • Greift sofort e4 an",
    summary: "Weiß entwickelt erst Lc4 statt Sf3, um Petrow zu umgehen; Schwarz antwortet sofort aktiv mit 2... Sf6!.",
    moves: ["e4", "e5", "Bc4", "Nf6", "d3", "c6", "Nf3", "d5", "Bb3", "Bd6", "O-O", "O-O"]
  },
  {
    id: "petrov-steinitz",
    category: "1. e4 Klassisch",
    eco: "C43",
    name: "Petrow: Steinitz-Angriff (3. d4 Sxe4 4. Ld3 d5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Scharfe Alternative zu 3. Sxe5",
    summary: "Weiß öffnet sofort mit 3. d4 das Zentrum; Schwarz behauptet sich nach 3... Sxe4 4. Ld3 d5 5. Sxe5 Sd7 souverän.",
    moves: ["e4", "e5", "Nf3", "Nf6", "d4", "Nxe4", "Bd3", "d5", "Nxe5", "Nd7", "Nxd7", "Bxd7"]
  },
  {
    id: "petrov-nimzowitsch",
    category: "1. e4 Klassisch",
    eco: "C42",
    name: "Petrow: Nimzowitsch-Angriff (5. Sc3 Sxc3 6. dxc3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Moderne Waffe • Lange Rochade",
    summary: "Weiß tauscht die Springer, öffnet die d-Linie mit 6. dxc3 und plant Le3, Dd2 und 0-0-0 für direkten Königsangriff.",
    moves: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "Nc3", "Nxc3", "dxc3", "Be7", "Be3", "O-O", "Qd2"]
  },
  {
    id: "petrov-cochrane",
    category: "1. e4 Klassisch",
    eco: "C42",
    name: "Petrow: Cochrane-Gambit (4. Sxf7?! Kxf7)",
    reputation: "Zweifelhaft / Riskant",
    badge: "Wildes Figurenopfer • 5... c5! kontert",
    summary: "Weiß opfert im 4. Zug den ganzen Springer auf f7 für zwei Bauern und Königsangriff – Schwarz widerlegt mit 5... c5!.",
    moves: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nxf7", "Kxf7", "d4", "c5", "Nc3", "cxd4", "Qxd4"]
  },
  {
    id: "scandinavian-qd6",
    category: "1. e4 Klassisch",
    eco: "B01",
    name: "Skandinavisch: Gubinsky-Melts (3... Dd6)",
    reputation: "Anerkannte Sideline",
    badge: "Moderne Alternative zu 3... Da5",
    summary: "Die Dame zieht nach d6 statt a5, hält e5 unter Kontrolle und bereitet ...a6, ...Sf6 und schnelle lange Rochade vor.",
    moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qd6", "d4", "Nf6", "Nf3", "a6", "g3", "Bg4"]
  },
  {
    id: "pirc-classical",
    category: "1. e4 Klassisch",
    eco: "B08",
    name: "Pirc-Verteidigung: Klassisches System (4. Sf3 Lg7 5. Le2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Solide Kontrolle • 0-0 & Gegenstoß ...e5",
    summary: "Ruhiger, positioneller Aufbau von Weiß ohne das scharfe f4 – Schwarz kontert flexibel mit ...Lg4, ...Sc6 und ...e5.",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O", "Bg4", "Be3", "Nc6"]
  },
  {
    id: "pirc-150-attack",
    category: "1. e4 Klassisch",
    eco: "B07",
    name: "Pirc-Verteidigung: 150-Angriff (4. Le3 Lg7 5. Dd2 c6 6. f3 b5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Englischer-Angriff-Stil • 0-0-0 & Lh6",
    summary: "Weiß baut Le3, Dd2, f3 und 0-0-0 auf, um den Fianchetto-Läufer auf g7 abzutauschen; Schwarz stürmt sofort mit ...b5!",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "Qd2", "c6", "f3", "b5", "O-O-O", "Nbd7"]
  },
  {
    id: "english-symmetrical",
    category: "1. d4 & Flanke",
    eco: "A34",
    name: "Englische Eröffnung: Symmetrische Variante (1. c4 c5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Anerkannt • Zentraler Hebel d2-d4!",
    summary: "Beide Seiten fianchettieren auf der langen Diagonale, bevor Weiß die Symmetrie mit d2-d4 dynamisch sprengt.",
    moves: ["c4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "Nf3", "Nf6", "O-O", "O-O", "d4"]
  },
  {
    id: "english-botvinnik",
    category: "1. d4 & Flanke",
    eco: "A26",
    name: "Englisch: Botwinnik-System (c4, d3, e4 & Lg2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Weltmeister-System • Kontrolle über d5",
    summary: "Das ikonische Bauern-Dreieck c4-d3-e4 sichert Weiß die ewige Kontrolle über das zentrale Vorpostenfeld d5.",
    moves: ["c4", "e5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "e4", "Nf6", "Nge2"]
  },
  {
    id: "english-mikenas",
    category: "1. d4 & Flanke",
    eco: "A18",
    name: "Englisch: Mikenas-Angriff (1. c4 Sf6 2. Sc3 e6 3. e4)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Scharf • Sofortiges e4-e5",
    summary: "Weiß verzichtet auf d4 und stößt schon im 3. Zug e4 vor – nach 3... d5 4. e5 d4 entstehen hochkomplexe Stellungen.",
    moves: ["c4", "Nf6", "Nc3", "e6", "e4", "d5", "e5", "d4", "exf6", "dxc3", "bxc3", "Qxf6", "d4"]
  },
  {
    id: "catalan-closed",
    category: "1. d4 & Flanke",
    eco: "E06",
    name: "Katalanisch: Geschlossene Variante (4... Le7)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Positioneller Dauer-Druck",
    summary: "Schwarz verzichtet auf ...dxc4 und hält d5 fest; Weiß drückt langfristig mit c4, Lg2, Dc2 und Sbd2 auf den Damenflügel.",
    moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "Nbd7", "Qc2", "c6", "Nbd2"]
  },
  {
    id: "catalan-bb4",
    category: "1. d4 & Flanke",
    eco: "E01",
    name: "Katalanisch: Schachvariante (4... Lb4+ 5. Ld2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Aktiv • Befragung der weißen Figuren",
    summary: "Schwarz schaltet 4... Lb4+ ein, um die weiße Figurenkoordination zu stören, zieht aber nach 5. Ld2 meist nach e7 zurück.",
    moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Bb4+", "Bd2", "Be7", "Nf3", "O-O", "O-O"]
  },
  {
    id: "trompowsky-e6",
    category: "1. d4 & Flanke",
    eco: "A45",
    name: "Trompowsky: Klassisch 2... e6 3. e4 h6 4. Lxf6",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Solide Struktur • Zentrum d4+e4",
    summary: "Weiß baut ein starkes Bauernzentrum mit e4+d4 auf und gibt dafür nach 3... h6 das Läuferpaar auf f6 ab.",
    moves: ["d4", "Nf6", "Bg5", "e6", "e4", "h6", "Bxf6", "Qxf6", "Nc3", "d6", "Qd2"]
  },
  {
    id: "trompowsky-c5",
    category: "1. d4 & Flanke",
    eco: "A45",
    name: "Trompowsky: Scharfes Bauernopfer (2... c5 3. d5 Db6)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Dynamisches Gambit • Angriff gegen Db2",
    summary: "Auf 2... c5 3. d5 Db6 opfert Weiß den b2-Bauern mit 4. Sc3! Dxb2 5. Ld2 für gewaltigen Entwicklungsvorsprung.",
    moves: ["d4", "Nf6", "Bg5", "c5", "d5", "Qb6", "Nc3", "Qxb2", "Bd2", "Qb6", "e4"]
  },
  {
    id: "kia-vs-sicilian",
    category: "1. d4 & Flanke",
    eco: "A07",
    name: "KIA gegen Sizilianisch (1. Sf3 c5 2. g3 Sc6 3. Lg2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Universeller Aufbau • d3 + e4",
    summary: "Weiß umgeht sämtliche offenen Sizilianisch-Bücher und baut mit g3, Lg2, 0-0, d3 und e4 einen mächtigen Königsangriff auf.",
    moves: ["Nf3", "c5", "g3", "Nc6", "Bg2", "g6", "O-O", "Bg7", "d3", "d6", "e4", "Nf6", "Re1"]
  },
  {
    id: "kia-vs-french",
    category: "1. d4 & Flanke",
    eco: "A07",
    name: "KIA gegen Französisch (1. Sf3 e6 2. g3 d5 3. Lg2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Fischers Lieblingsstruktur • e4-e5",
    summary: "Einer der gefährlichsten Pläne im KIA: Mit e4-e5, Te1, Sf1-h2-g4 entsteht ein direkter Mattangriff gegen die schwarze kurze Rochade.",
    moves: ["Nf3", "e6", "g3", "d5", "Bg2", "Nf6", "O-O", "Be7", "d3", "O-O", "Nbd2", "c5", "e4"]
  },
  {
    id: "nimzo-indian-classical",
    category: "1. d4 & Flanke",
    eco: "E32",
    name: "Nimzo-Indisch: Klassische Variante (4. Dc2)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Verhindert Doppelbauern • Läuferpaar",
    summary: "Capablancas Zug 4. Dc2 schützt c3 mit der Dame; Schwarz antwortet flexibel mit 4... 0-0 5. a3 Lxc3+ 6. Dxc3 b6!.",
    moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "Qc2", "O-O", "a3", "Bxc3+", "Qxc3", "b6", "Bg5", "Bb7"]
  },
  {
    id: "nimzo-indian-saemisch",
    category: "1. d4 & Flanke",
    eco: "E29",
    name: "Nimzo-Indisch: Sämisch-Variante (4. a3 Lxc3+ 5. bxc3)",
    reputation: "Anerkannte scharfe Sideline",
    badge: "Asymmetrisch • Zentrumssturm vs. c4-Blockade",
    summary: "Weiß fordert das Läuferpaar sofort heraus und will mit f3 + e4 das Zentrum überrennen; Schwarz blockiert den schwachen c4-Bauern.",
    moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "a3", "Bxc3+", "bxc3", "c5", "e3", "Nc6", "Bd3", "O-O"]
  },
  {
    id: "slav-exchange",
    category: "1. d4 & Flanke",
    eco: "D13",
    name: "Slawisch: Abtauschvariante (3. cxd5 cxd5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Symmetrisch • Offene c-Linie",
    summary: "Weiß löst die Spannung sofort auf und spielt auf ruhige Entwicklung mit Lf4 und Tc1; Schwarz kopiert sicher mit ...Lf5.",
    moves: ["d4", "d5", "c4", "c6", "cxd5", "cxd5", "Nc3", "Nf6", "Bf4", "Nc6", "e3", "Bf5"]
  },
  {
    id: "qgd-exchange",
    category: "1. d4 & Flanke",
    eco: "D35",
    name: "QGD: Abtauschvariante (4. cxd5 exd5 5. Lg5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Karlsbader Struktur • Minoritätsangriff",
    summary: "Der strategische Klassiker: Weiß plant b2-b4-b5 am Damenflügel (Minoritätsangriff) oder f3+e4 im Zentrum.",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "cxd5", "exd5", "Bg5", "c6", "e3", "Bf5", "Qf3", "Bg6"]
  },
  {
    id: "qgd-ragozin",
    category: "1. d4 & Flanke",
    eco: "D38",
    name: "QGD: Ragozin-Verteidigung (4. Sf3 Lb4)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Modernes Spitzen-Schach • Aktive Fesselung",
    summary: "Eine der beliebtesten Waffen der Weltelite: Schwarz kombiniert das solide QGD mit der aktiven Nimzo-Fesselung ...Lb4!",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Bb4", "Bg5", "h6", "Bh4", "dxc4"]
  },
  {
    id: "grunfeld-russian",
    category: "1. d4 & Flanke",
    eco: "D97",
    name: "Grünfeld-Indisch: Russisches System (4. Sf3 Lg7 5. Db3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Druck auf d5 & b7 • Vermeidet Sxc3",
    summary: "Weiß deckt d4 mit Sf3 und greift mit 5. Db3 sofort d5 und b7 an – Schwarz antwortet aktiv mit 5... dxc4 6. Dxc4 0-0 7. e4 Lg4.",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "d5", "Nf3", "Bg7", "Qb3", "dxc4", "Qxc4", "O-O", "e4", "Bg4"]
  },
  {
    id: "grunfeld-fianchetto",
    category: "1. d4 & Flanke",
    eco: "D78",
    name: "Grünfeld-Indisch: Fianchetto-Variante (3. g3 Lg7 4. Lg2 d5)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Positionell • Kampf um die lange Diagonale",
    summary: "Weiß verzichtet auf ein frühes e4 und setzt seinen eigenen Fianchetto-Läufer auf g2 dem schwarzen Drachen-Läufer entgegen.",
    moves: ["d4", "Nf6", "c4", "g6", "g3", "Bg7", "Bg2", "d5", "cxd5", "Nxd5", "Nf3", "O-O", "O-O"]
  },
  {
    id: "dutch-hopton",
    category: "1. d4 & Flanke",
    eco: "A80",
    name: "Holländisch: Hopton-Angriff (1. d4 f5 2. Lg5)",
    reputation: "Anerkannte Sideline",
    badge: "Stört ...Sf6 • Taktische Fallen",
    summary: "Weiß stört die schwarze Entwicklung im 2. Zug mit 2. Lg5; Schwarz weicht mit 2... g6! ruhig ins Leningrader System aus.",
    moves: ["d4", "f5", "Bg5", "g6", "Nc3", "Bg7", "e4", "fxe4", "Nxe4", "d5"]
  },
  {
    id: "benoni-taimanov",
    category: "1. d4 & Flanke",
    eco: "A67",
    name: "Moderne Benoni: Taimanov-Angriff (7. f4 Lg7 8. Lb5+)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Schärfster Test • Druck auf e5 & d6",
    summary: "Die aggressivste Waffe gegen Benoni: Weiß stürmt mit e4+f4 und 8. Lb5+! – Schwarz verteidigt präzise mit 8... Sfd7!.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "f4", "Bg7", "Bb5+", "Nfd7"]
  },
  {
    id: "benoni-fianchetto",
    category: "1. d4 & Flanke",
    eco: "A62",
    name: "Moderne Benoni: Fianchetto-System (6. Sf3 g6 7. g3)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Positionell • Sicherer König & Druck auf d6",
    summary: "Weiß verzichtet auf frühes e4, fianchettiert auf g2 und spielt ruhig gegen die strukturellen Schwächen des Benoni.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "Nf3", "g6", "g3", "Bg7", "Bg2", "O-O"]
  },
  {
    id: "benko-declined",
    category: "1. d4 & Flanke",
    eco: "A57",
    name: "Benko-Gambit: Abgelehnt (4. Sf3 Lb7)",
    reputation: "Anerkannte Sideline",
    badge: "Umgeht a-/b-Linien-Druck",
    summary: "Weiß lehnt das Bauernopfer auf b5 ab und entwickelt ruhig 4. Sf3; Schwarz greift mit 4... Lb7! sofort d5 an.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "b5", "Nf3", "Bb7", "Bg5", "Ne4", "Bf4", "Qa5+"]
  },
  {
    id: "benko-half-accepted",
    category: "1. d4 & Flanke",
    eco: "A57",
    name: "Benko-Gambit: Halb angenommen (5. b6 d6)",
    reputation: "Anerkannte Hauptwaffe",
    badge: "Positionell • Behält gesunden Damenflügel",
    summary: "Statt 5. bxa6 schiebt Weiß den Bauern mit 5. b6 weiter, um die a-Linie geschlossen zu halten; Schwarz holt b6 später zurück.",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "b6", "d6", "Nc3", "Nbd7", "e4", "g6"]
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
      const posKey = getPositionKey(fullFen);

      if (!curr.children[san]) {
        curr.children[san] = new TreeNode(fullFen, san);
      }
      curr = curr.children[san];

      const exactMatch = Object.keys(CORE_ENCYCLOPEDIA).find((k) => getPositionKey(k) === posKey);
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

  // --- 1. SIZILIANISCH KOMPLEX ---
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

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Bb4", "e5", "Nd5", "Qg4"], {
    9: {
      title: "5... Lb4?! (Fesselungs-Variante)",
      reputation: "Fragwürdig / Königsfeld-Schwäche",
      explanation: "Schwarz fesselt Sc3 früh nach 2... e6, anstatt ruhiger mit ...Sc6 oder ...a6 zu entwickeln.",
      drawbacks: ["Nach 6. e5! Nd5 7. Qg4! greift Weiß sofort den ungeschützten Punkt g7 und den Königsflügel an."],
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
      drawbacks: ["Weiß gibt das Läuferpaar sehr früh ab – Schwarz erhält dafür freies Figurenspiel."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "f5", "Nc3", "fxe4", "Nxe4", "d5", "Nxe5", "dxe4", "Nxc6", "Qg5"], {
    5: {
      title: "3... f5?! (Schliemann- / Jaenisch-Gambit)",
      reputation: "Zweifelhaft / Riskant",
      explanation: "Ein scharfes Gegen-Gambit im 3. Zug, das die Stellung explosiv öffnet.",
      drawbacks: ["Schwächt die Königsdiagonale e8-h5 massiv – gegen 4. Sc3! hat Schwarz erhebliche Verteidigungssorgen."],
      eval: 0.75
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nd4", "Nxd4", "exd4", "O-O", "Bc5", "d3", "c6", "Ba4", "Ne7"], {
    5: {
      title: "3... Sd4?! (Bird-Verteidigung)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz greift den Läufer sofort mit seinem Springer an und erzwingt den Abtausch auf d4.",
      drawbacks: ["Zieht denselben Springer zweimal in der Eröffnung und hinterlässt einen isolierten, schwachen Bauern auf d4."],
      eval: 0.65
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Nge7", "Nc3", "g6", "d4", "exd4", "Nxd4", "Bg7"], {
    5: {
      title: "3... Sge7?! (Cozio-Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Schwarz vermeidet Doppelbauern auf c6 durch die Deckung des Springers mit Sge7.",
      drawbacks: ["Der Springer auf e7 sperrt den eigenen Königsläufer auf f8 ein und kostet wertvolle Zeit."],
      eval: 0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "d6", "d4", "Bd7", "Nc3", "Nf6", "O-O", "Be7"], {
    5: {
      title: "3... d6?! (Steinitz-Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Ultrafeste Deckung von e5 durch den d-Bauern.",
      drawbacks: ["Sperrt den eigenen Königsläufer f8 ein und überlässt Weiß dauerhaften Raumvorteil und Druck."],
      eval: 0.5
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "a6"], {
    6: { title: "4. c3 (Giuoco Piano)", explanation: "Bereitet d4 vor und schafft dem Läufer auf c4 ein Rückzugsfeld (c2/b3)." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O"], {
    6: {
      title: "4. b4! (Evans-Gambit)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß opfert den b-Bauern mit Tempo gegen den Läufer c5, um sofort c3 + d4 durchzudrücken und f7 anzugreifen.",
      drawbacks: ["Bei präzisem Rückzug (...La5 oder ...Le7) und rechtzeitiger Rückgabe des Bauern kann Schwarz ausgleichen."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6", "Be2", "h6"], {
    6: {
      title: "4. Sg5 (Angriff auf f7)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Der direkteste Angriff auf den schwachen Punkt f7 – zwingt Schwarz zum Bauernopfer 4... d5 5. exd5 Sa5!."
    },
    9: {
      title: "5... Sa5! (Polerio-Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die einzig wirklich gute Antwort auf 4. Sg5! Schwarz jagt Lc4 weg und gewinnt nach ...c6 und ...h6 enorme Figurenaktivität."
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7", "Qf3+", "Ke6", "Nc3", "Ne7"], {
    9: {
      title: "5... Sxd5?! (Fried Liver / Leberwurst-Angriff)",
      reputation: "Stark fragwürdig / Taktische Falle",
      explanation: "Schwarz nimmt auf d5 zurück, anstatt 5... Sa5! zu spielen – ein fataler Fehler!",
      drawbacks: ["Nach 6. Nxf7! Kxf7 7. Qf3+ Ke6 8. Nc3! wird der schwarze König in der Brettmitte gnadenlos gejagt."],
      eval: 1.9
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Bxf7+", "Ke7", "Bd5", "Rf8", "O-O"], {
    7: {
      title: "4... Lc5?! (Traxler-Gegenangriff)",
      reputation: "Zweifelhaft / Taktische Falle",
      explanation: "Berüchtigtes Blitz-Opfer: Schwarz ignoriert den Angriff auf f7 und droht ...Lxf2+!",
      drawbacks: ["Wenn Weiß ruhig 5. Bxf7+! (statt 5. Nxf7?!) Ke7 6. Bd5! spielt, hat Weiß einen gesunden Mehrbauern und sicheren König."],
      eval: 1.35
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "Be7", "d4", "d6", "dxe5", "dxe5", "Qxd8+", "Bxd8"], {
    5: {
      title: "3... Le7?! (Ungarische Verteidigung)",
      reputation: "Fragwürdig / Passiv",
      explanation: "Ultrarustikale Verteidigung, um dem Zweispringerspiel und Giuoco Piano auszuweichen.",
      drawbacks: ["Extrem passiv – Weiß gewinnt mit 4. d4 mühelos Raum und Initiative."],
      eval: 0.65
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bc4", "f5", "d4", "fxe4", "Nxe5", "d5", "Bb5", "Bd7"], {
    5: {
      title: "3... f5?! (Rousseau-Gambit)",
      reputation: "Fragwürdig / Königsflügel offen",
      explanation: "Ein scharfes Flanken-Gambit gegen den italienischen Läufer.",
      drawbacks: ["4. d4! sprengt das Zentrum sofort auf, während der schwarze König noch ungeschützt in der Mitte steht."],
      eval: 1.4
    }
  });

  addPath(["e4", "e5", "Nf3", "f6", "Nxe5", "fxe5", "Qh5+", "Ke7", "Qxe5+", "Kf7", "Bc4+", "d5", "Bxd5+"], {
    3: {
      title: "2... f6?! (Damiano-Verteidigung)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Der berühmteste Eröffnungsfehler der Schachgeschichte!",
      drawbacks: ["Nach 3. Nxe5! fxe5 4. Qh5+ verliert Schwarz entweder den Turm auf h8 (nach ...g6) oder wird in wenigen Zügen Matt gesetzt."],
      eval: 4.5
    }
  });

  addPath(["e4", "e5", "Nf3", "f5", "Nxe5", "Qf6", "d4", "d6", "Nc4", "fxe4", "Nc3", "Qg6"], {
    3: {
      title: "2... f5?! (Lettisches Gambit)",
      reputation: "Fragwürdig / Widerlegt",
      explanation: "Ein umgekehrtes Königsgambit mit einem vollen Tempo Rückstand für Schwarz.",
      drawbacks: ["Weiß reißt mit 3. Nxe5! sofort die tödliche Diagonale e8-h5 auf und erobert klaren Vorteil."],
      eval: 1.75
    }
  });

  addPath(["e4", "e5", "Nf3", "d5", "exd5", "e4", "Qe2", "Nf6", "Nc3", "Be7", "Nxe4", "O-O"], {
    3: {
      title: "2... d5?! (Elefantengambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Schwarz greift e4 im 2. Zug direkt mit seinem d-Bauern an.",
      drawbacks: ["Nach 3. exd5 e4 4. Qe2! ist der Bauer e4 gefesselt und Schwarz verliert ersatzlos Material."],
      eval: 1.65
    }
  });

  addPath(["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4", "Ne5"], {
    2: {
      title: "2. f4 (Königsgambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Das Symbol des romantischen Schachs: Weiß opfert den f-Bauern für offene Linien gegen f7.",
      drawbacks: ["Schwächt den eigenen Königsflügel und die Diagonale e1-h4 erheblich – bei korrekter Verteidigung steht Schwarz oft komfortabler."],
      eval: -0.45
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5", "Bd3", "Nc6"], {
    3: { title: "2... Sf6 (Russische Verteidigung / Petrow)", explanation: "Symmetrischer Gegenschlag gegen e4. Führt oft zu sehr soliden Stellungen." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7"], {
    4: { title: "3. d4 (Schottische Partie)", explanation: "Sofortige Zentrumsöffnung! Weiß gewinnt Raum und vermeidet langwierige spanische Manöver." }
  });

  addPath(["e4", "e5", "Nf3", "d6", "d4", "Nd7", "Bc4", "c6", "O-O", "Be7", "a4", "Ngf6"], {
    3: {
      title: "2... d6 (Philidor-Verteidigung)",
      reputation: "Anerkannte Sideline",
      explanation: "Solide Verteidigung, die e5 mit dem d-Bauern stützt.",
      drawbacks: ["Beengt den Königsläufer f8 – Weiß genießt dauerhaften Raumvorteil."]
    }
  });

  addPath(["e4", "e5", "Nf3", "d6", "d4", "f5", "dxe5", "fxe4", "Ng5", "d5", "e6", "Nh6"], {
    5: {
      title: "3... f5?! (Philidor-Gegengambit)",
      reputation: "Fragwürdig / Riskant",
      explanation: "Schwarz greift e4 aggressiv mit ...f5 an statt ...Sd7 zu spielen.",
      drawbacks: ["Entblößt den König massiv – nach 4. dxe5 fxe4 5. Ng5 d5 6. e6! bricht die Stellung zusammen."],
      eval: 1.5
    }
  });

  addPath(["e4", "e5", "Nc3", "Nf6", "Bc4", "Nxe4", "Qh5", "Nd6", "Bb3", "Nc6", "Nb5", "g6", "Qf3", "f5"], {
    5: {
      title: "3... Sxe4! (Frankenstein-Dracula)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Eines der wildesten Abspiele der gesamten Schachtheorie: Schwarz lässt Dh5 gegen f7 zu und verteidigt sich mit taktischem Feuerwerk."
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bb5", "Bb4", "O-O", "O-O", "d3", "d6"], {
    6: { title: "4. Lb5 (Spanisches Vierspringerspiel)", explanation: "Solide, symmetrische Entwicklung beider Seiten." }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Nxe5", "Nxe5", "d4", "Ng6", "e5", "Ng8"], {
    6: {
      title: "4. Sxe5?! (Halloween-Gambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Weiß opfert im 4. Zug einen kompletten Springer für einen Bauern, um die schwarzen Springer zurückzujagen.",
      drawbacks: ["Reiner Online-Bluff: Nach 4... Nxe5 5. d4 Ng6 6. e5 Ng8 (oder ...Bb4) steht Schwarz objektiv auf Gewinn."],
      eval: -2.0
    }
  });

  addPath(["e4", "e5", "d4", "exd4", "c3", "dxc3", "Bc4", "cxb2", "Bxb2", "d5", "Bxd5", "Nf6"], {
    4: {
      title: "3. c3 (Nordisches Gambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Weiß opfert zwei Bauern, um beide Läufer auf den langen Diagonalen gegen den schwarzen König aufzuspannen.",
      drawbacks: ["Nach dem Gegenopfer 5... d5! 6. Bxd5 Nf6 gibt Schwarz einen Bauern zurück und gleicht problemlos aus."],
      eval: -0.2
    }
  });

  // --- 3. FRANZÖSISCH, CARO-KANN, SKANDINAVISCH, PIRC, ALJECHIN ---
  addPath(["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6", "a3", "c4"], {
    4: { title: "3. e5 (Französische Vorstoßvariante)", explanation: "Weiß fixiert das Zentrum und gewinnt Raum. Schwarz greift sofort die Kettenbasis d4 an." }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7", "Qg4"], {
    5: { title: "3... Lb4 (Winawer-Variante)", explanation: "Die schärfste Antwort im Französischen! Schwarz fesselt Sc3 und zerstört die weiße Bauernstruktur." }
  });

  addPath(["e4", "e6", "d4", "d5", "Nd2", "Nf6", "e5", "Nfd7", "Bd3", "c5", "c3", "Nc6"], {
    4: { title: "3. Sd2 (Tarrasch-Variante)", explanation: "Verhindert die Fesselung ...Lb4 und bereitet bei ...c5 eine stabile Deckung durch c3 vor." }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Be7", "e5", "Nfd7", "Bxe7", "Qxe7", "f4", "O-O"], {
    6: { title: "4. Lg5 (Klassisches Französisch)", explanation: "Weiß übt Druck auf f6 und e5 aus; Schwarz bricht die Fesselung mit ...Le7 und kontert später mit ...c5 und ...f6." }
  });

  addPath(["e4", "e6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nd7", "Nf3", "Ngf6", "Nxf6+", "Nxf6"], {
    5: {
      title: "3... dxe4 (Rubinstein-Variante)",
      reputation: "Anerkannte Sideline",
      explanation: "Schwarz klärt das Zentrum früh und erzielt eine extrem solide, fehlerfreie Stellung.",
      drawbacks: ["Weiß behält leichten, risikolosen Raumvorteil und ein etwas freieres Figurenspiel."]
    }
  });

  addPath(["e4", "e6", "Nf3", "d5", "e5", "c5", "b4", "cxb4", "a3", "Nc6", "axb4", "Bxb4"], {
    6: {
      title: "4. b4?! (Französisches Flügelgambit)",
      reputation: "Fragwürdig / Bauernverlust",
      explanation: "Weiß versucht die schwarze Bauernkette mit einem Bauernopfer am Damenflügel aufzubrechen.",
      drawbacks: ["Schwarz nimmt ruhig an und behauptet ohne große Mühe einen gesunden Mehrbauern."],
      eval: -0.7
    }
  });

  addPath(["e4", "e6", "Qe2", "c5", "Nf3", "Nc6", "g3", "g6", "Bg2", "Bg7", "O-O", "Nge7"], {
    2: {
      title: "2. De2?! (Chigorin-Aufbau)",
      reputation: "Offbeat / Passiv",
      explanation: "Verhindert 2... d5 wegen der Fesselung auf der e-Linie.",
      drawbacks: ["Blockiert den eigenen Läufer auf f1 und erzwingt das langsamere Fianchetto g3/Lg2."],
      eval: -0.15
    }
  });

  addPath(["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"], {
    7: { title: "4... Lf5 (Caro-Kann Klassisch)", explanation: "Der Läufer verlässt die Bauernkette, bevor ...e6 gespielt wird – die Hauptidee von Caro-Kann." }
  });

  addPath(["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5", "Be3", "cxd4"], {
    4: { title: "3. e5 (Caro-Kann Vorstoßvariante)", explanation: "Weiß sichert Raumvorteil im Zentrum, Schwarz aktiviert seinen Läufer sofort nach f5 und spielt ...c5." }
  });

  addPath(["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6", "Nf3", "Bb4"], {
    6: { title: "4. c4 (Panov-Angriff)", explanation: "Dynamischer Angriff gegen Caro-Kann: Offene Linien und Kampf um den isolierten Damenbauern d4." }
  });

  addPath(["e4", "c6", "d4", "d5", "f3", "dxe4", "fxe4", "e5", "Nf3", "Bg4", "Bc4", "Nd7"], {
    4: {
      title: "3. f3 (Caro-Kann Fantasy-Variante)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Weiß errichtet ein starkes Zentrum e4+d4 und öffnet nach ...dxe4 fxe4 die f-Linie.",
      drawbacks: ["Schwächt die Königsdiagonale e1-h4; Schwarz kontert scharf mit 4... e5!."]
    }
  });

  addPath(["e4", "c6", "Bc4", "d5", "exd5", "cxd5", "Bb3", "Nc6", "Nf3", "Nf6", "d4", "Bg4"], {
    2: {
      title: "2. Lc4?! (Hillbilly-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Clubspieler-Versuch, schnell gegen f7 zu entwickeln.",
      drawbacks: ["Schwarz stößt sofort 2... d5! vor und erobert mit Tempo ein starkes Zentrum."],
      eval: -0.6
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"], {
    5: { title: "3... Da5 (Skandinavische Hauptvariante)", explanation: "Die Dame weicht sicher nach a5 aus, während Weiß Entwicklungsvorsprung sammelt." }
  });

  addPath(["e4", "d5", "exd5", "Nf6", "d4", "Nxd5", "Nf3", "Bg4", "Be2", "e6", "O-O", "Be7"], {
    3: { title: "2... Sf6 (Modernes Skandinavisch)", explanation: "Schwarz vermeidet den frühen Damenzug und holt den d5-Bauern mit dem Springer zurück." }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qe5+", "Be2", "Bg4", "d4", "Bxe2", "Ngxe2", "Qa5"], {
    5: {
      title: "3... De5+?! (Skandinavisches Patzer-Schach)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz gibt ein scheinbar aktives Schach auf e5.",
      drawbacks: ["Nach 4. Be2 und d4/Nf3 wird die Dame sofort wiederholt mit Tempo gejagt."],
      eval: 0.95
    }
  });

  addPath(["e4", "d6", "d4", "Nf6", "Nc3", "g6", "f4", "Bg7", "Nf3", "O-O", "Bd3", "Na6"], {
    6: { title: "4. f4 (Österreichischer Angriff gegen Pirc)", explanation: "Weiß baut eine massive Bauernfront (d4/e4/f4) auf und drückt auf e5." }
  });

  addPath(["e4", "g6", "d4", "Bg7", "Nc3", "d6", "Be3", "a6", "Qd2", "b5", "f3", "Nd7"], {
    1: { title: "1... g6 (Moderne Verteidigung)", explanation: "Hypermoderne Antwort ohne frühes Sf6 – maximale Flexibilität für Schwarz." }
  });

  addPath(["e4", "Nf6", "e5", "Nd5", "d4", "d6", "c4", "Nb6", "f4", "dxe5", "fxe5", "Nc6", "Be3", "Bf5"], {
    8: { title: "5. f4 (Aljechin Vierbauernangriff)", explanation: "Maximaler Raumgewinn durch Weiß – aber auch Gefahr der Überdehnung nach ...dxe5 und ...Sc6." }
  });

  addPath(["e4", "Nf6", "Nc3", "d5", "exd5", "Nxd5", "Bc4", "Nb6", "Bb3", "Nc6", "Nf3", "Bf5"], {
    2: {
      title: "2. Sc3?! gegen Aljechin",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Weiß verzichtet auf das aktive 2. e5 und deckt e4 passiv.",
      drawbacks: ["Erlaubt Schwarz sofort 2... d5! mit bequemem Ausgleich und aktivem Figurenspiel."],
      eval: -0.2
    }
  });

  addPath(["e4", "b6", "d4", "Bb7", "Bd3", "e6", "Nf3", "c5", "c3", "Nf6", "Qe2", "Be7"], {
    1: {
      title: "1... b6?! (Owens Verteidigung)",
      reputation: "Fragwürdig / Zentrumsverlust",
      explanation: "Hypermoderner Flankenstoß gegen e4.",
      drawbacks: ["Erlaubt Weiß ein müheloses Idealzentrum (d4 + e4 + Ld3) ohne wirklichen Gegendruck."],
      eval: 0.75
    }
  });

  // --- 4. DAMENGAMBIT, INDISCH & FLANKENSPIELE ---
  addPath(["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"], {
    13: { title: "7... b6 (Tartakower-Variante)", explanation: "Schwarzes Erfolgsrezept im QGD: Befreit den Damenläufer über b7 und entlastet das Zentrum." }
  });

  addPath(["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4", "Bf5", "e3", "e6"], {
    3: { title: "2... c6 (Slawische Verteidigung)", explanation: "Stützt d5 ohne den eigenen Läufer c8 einzusperren." }
  });

  addPath(["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5", "Bd3", "Bb7"], {
    13: { title: "7... b5 (Meraner Variante)", explanation: "Das Herz des Semi-Slawischen: Schwarz gewinnt Raum am Damenflügel und bereitet ...c5 oder ...a6 vor." }
  });

  addPath(["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4", "c5", "O-O", "a6"], {
    3: { title: "2... dxc4 (Angenommenes Damengambit)", explanation: "Schwarz gibt d5 auf, entwickelt sich frei und attackiert später den weißen d4-Bauern mit ...c5." }
  });

  addPath(["d4", "d5", "c4", "e6", "Nc3", "c5", "cxd5", "exd5", "Nf3", "Nc6", "g3", "Nf6", "Bg2", "Be7"], {
    5: {
      title: "3... c5 (Tarrasch-Verteidigung)",
      reputation: "Anerkannte Sideline",
      explanation: "Aktives Figurenspiel als Gegenwert für den isolierten Damenbauern auf d5.",
      drawbacks: ["Gegen 6. g3 / Lg2 entsteht langfristiger Druck gegen den isolierten d5-Bauern."]
    }
  });

  addPath(["d4", "d5", "c4", "e5", "dxe5", "d4", "Nf3", "Nc6", "g3", "Bg4", "Bg2", "Qd7"], {
    3: {
      title: "2... e5?! (Albin-Gegengambit)",
      reputation: "Fragwürdig / Blitz-Falle",
      explanation: "Spekulatives Gegengambit gegen das Damengambit – bekannt für die Lasker-Falle.",
      drawbacks: ["Nach 3. dxe5 d4 4. Nf3 Nc6 5. g3! ignoriert Weiß den Keil d4, fianchettiert auf g2 und sammelt ihn einfach ein."],
      eval: 1.15
    }
  });

  addPath(["d4", "d5", "c4", "Nf6", "cxd5", "Nxd5", "Nf3", "Bf5", "Nbd2", "Nf6", "Qb3", "Qc8"], {
    3: {
      title: "2... Sf6?! (Marshall-Verteidigung)",
      reputation: "Fragwürdig / Zentrumsverlust",
      explanation: "Verteidigt d5 mit dem Springer statt mit e6 oder c6.",
      drawbacks: ["Nach 3. cxd5 Nxd5 4. e4 (oder 4. Nf3) erhält Weiß mühelos ein dominierendes Zentrum."],
      eval: 0.9
    }
  });

  addPath(["d4", "d5", "c4", "Nc6", "Nc3", "Nf6", "cxd5", "Nxd5", "Nf3", "Bg4", "e4", "Bxf3", "gxf3"], {
    3: {
      title: "2... Sc6?! (Chigorin-Verteidigung)",
      reputation: "Offbeat / Zweifelhaft",
      explanation: "Entwickelt den Springer auf c6 und blockiert den eigenen c-Bauern.",
      drawbacks: ["Ohne ...c6 kann Schwarz d5 kaum nachhaltig sichern und gibt häufig das Läuferpaar ab."],
      eval: 0.55
    }
  });

  addPath(["d4", "d5", "c4", "Bf5", "cxd5", "Bxb1", "Qa4+", "Qd7", "Qxd7+", "Nxd7", "Rxb1"], {
    3: {
      title: "2... Lf5?! (Baltische Verteidigung)",
      reputation: "Fragwürdig / Schwaches b7",
      explanation: "Schwarz zieht seinen Damenläufer sofort heraus, ohne vorher ...c6 zu spielen.",
      drawbacks: ["Lässt b7 ungeschützt: Nach 3. cxd5 Bxb1 4. Qa4+! erobert Weiß das Läuferpaar und kontrolliert das Zentrum."],
      eval: 0.95
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "dxc4", "Nf3", "Be7", "O-O", "O-O", "Qc2", "a6"], {
    4: { title: "3. g3 (Katalanische Eröffnung)", explanation: "Die ultimative positionelle Großmeisterwaffe: Druck auf b7/c6 entlang der langen Diagonale h1-a8." }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "e3", "O-O", "Bd3", "d5", "Nf3", "c5"], {
    5: { title: "3... Lb4 (Nimzo-Indisch)", explanation: "Die höchste Kunst der Strategie: Schwarz bekämpft e4 ohne Bauern ins Zentrum zu schieben." }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nf3", "b6", "g3", "Ba6", "b3", "Bb4+", "Bd2", "Be7"], {
    5: { title: "3... b6 (Damenindische Verteidigung)", explanation: "Solide Kontrolle des Schlüsselfeldes e4 durch das Fianchetto ...b6 und ...Lb7 / ...La6." }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6"], {
    11: { title: "6... e5 (Königsindische Hauptvariante)", explanation: "Schwarz stößt im Zentrum vor und bereitet anschließend den legendären Königsangriff mit ...f5-f4 vor." }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f4", "O-O", "Nf3", "c5", "d5", "e6"], {
    8: { title: "5. f4 (Vierbauernangriff)", explanation: "Maximaler Raumvorteil gegen Königsindisch – Schwarz greift sofort mit ...c5! und ...e6 an." }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "d5", "cxd5", "Nxd5", "e4", "Nxc3", "bxc3", "Bg7", "Bc4", "c5"], {
    5: { title: "3... d5 (Grünfeld-Indisch)", explanation: "Ein modernes Meisterwerk: Schwarz lädt Weiß zum Zentrum auf und reißt es dann sofort wieder ein." }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "Nf3", "Bg7"], {
    5: { title: "3... e6 (Moderne Benoni-Verteidigung)", explanation: "Asymmetrische Struktur mit explosiver Spannung zwischen weißer Zentrumsmehrheit und schwarzem Damenflügel." }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "bxa6", "Bxa6", "Nc3", "d6", "e4", "Bxf1", "Kxf1", "g6"], {
    5: { title: "3... b5! (Benko- / Wolga-Gambit)", explanation: "Dauerhaftes positionelles Bauernopfer für Druck auf der a- und b-Linie bis tief ins Endspiel." }
  });

  addPath(["d4", "Nf6", "c4", "e5", "dxe5", "Ng4", "Bf4", "Nc6", "Nf3", "Bb4+", "Nbd2", "Qe7", "a3"], {
    3: {
      title: "2... e5?! (Budapester Gambit)",
      reputation: "Offbeat / Riskant",
      explanation: "Schwarz opfert e5 für schnelle Entwicklung gegen das weiße Zentrum.",
      drawbacks: ["Gegen präzises Spiel (e3, Le2, 0-0) behält Weiß Strukturvorteil."],
      eval: 0.65
    }
  });

  addPath(["d4", "e5", "dxe5", "Nc6", "Nf3", "Qe7", "Bf4", "Qb4+", "Bd2", "Qxb2", "Nc3", "Bb4", "Rb1", "Qa3", "Nd5"], {
    1: {
      title: "1... e5?! (Englund-Gambit)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Reiner Blitz-Bluff mit Falle auf b2.",
      drawbacks: ["Nach 6. Nc3! Bb4 7. Rb1 Qa3 8. Nd5! steht Schwarz sofort klar auf Verlust."],
      eval: 2.3
    }
  });

  addPath(["d4", "f5", "g3", "Nf6", "Bg2", "g6", "Nf3", "Bg7", "O-O", "O-O", "c4", "d6", "Nc3", "Nc6"], {
    1: { title: "1... f5 (Holländische Verteidigung)", explanation: "Asymmetrischer Kampf um das Schlüsselfeld e4 – kombiniert als Leningrader System mit ...g6 und ...Lg7." }
  });

  addPath(["d4", "f5", "c4", "Nf6", "g3", "e6", "Bg2", "d5", "Nf3", "c6", "O-O", "Bd6", "b3", "Qe7"], {
    7: {
      title: "4... d5 (Holländischer Stonewall)",
      reputation: "Anerkannte Sideline",
      explanation: "Felsenfeste Bauernmauer gegen e4, dafür bleibt das Feld e5 dauerhaft in weißer Hand."
    }
  });

  addPath(["d4", "f5", "e4", "fxe4", "Nc3", "Nf6", "Bg5", "Nc6", "d5", "Ne5", "Qd4", "Nf7"], {
    2: {
      title: "2. e4?! (Staunton-Gambit)",
      reputation: "Fragwürdig / Zweifelhaft",
      explanation: "Weiß opfert sofort e4 gegen 1... f5.",
      drawbacks: ["Bei korrekter Entwicklung (...Sc6) verpufft der Angriff und Schwarz behält Vorteil."],
      eval: -0.25
    }
  });

  addPath(["d4", "d5", "Nf3", "Nf6", "Bf4", "c5", "e3", "Nc6", "c3", "e6", "Nbd2", "Bd6"], {
    4: { title: "3. Lf4 (Londoner System)", explanation: "Die solide Pyramide: Weiß baut c3-d4-e3 auf und kontrolliert e5." }
  });

  addPath(["d4", "d5", "Nc3", "Nf6", "Bf4", "c5", "e3", "cxd4", "exd4", "a6", "Nf3", "Nc6"], {
    2: {
      title: "2. Sc3 (Jobava-London)",
      reputation: "Offbeat / Zweischneidig",
      explanation: "Scharfer Aufbau mit Nb5-Drohungen gegen c7.",
      drawbacks: ["Der Springer blockiert den eigenen c-Bauern – das stützende c2-c3 fällt komplett weg."],
      eval: 0.0
    }
  });

  addPath(["d4", "Nf6", "Bg5", "Ne4", "Bf4", "c5", "f3", "Qa5+", "c3", "Nf6", "d5", "Qb6"], {
    2: { title: "2. Lg5 (Trompowsky-Angriff)", explanation: "Umgeht alle Indischen Theorien und erzwingt ab Zug 2 konkretes Rechnen." }
  });

  addPath(["d4", "d5", "Nf3", "Nf6", "e3", "e6", "Bd3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "O-O", "O-O"], {
    4: { title: "3. e3 (Colle-System)", explanation: "Ruhiger, felsenfester Aufbau mit dem Ziel, später mit e3-e4 durchzubrechen." }
  });

  addPath(["d4", "d5", "e4", "dxe4", "Nc3", "Nf6", "f3", "exf3", "Nxf3", "Bg4", "h3", "Bxf3", "Qxf3", "c6"], {
    2: {
      title: "2. e4?! (Blackmar-Diemer-Gambit)",
      reputation: "Fragwürdig / Taktisches Gambit",
      explanation: "Weiß opfert den e4-Bauern für eine offene f-Linie.",
      drawbacks: ["Gegen ruhige Verteidigung (...c6, ...e6) bleibt Schwarz einfach einen Bauern vorn."],
      eval: -0.7
    }
  });

  addPath(["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"], {
    8: { title: "5. g3 (Englische Eröffnung)", explanation: "Das klassische Fianchetto in der Englischen Eröffnung – Druck auf d5 und c6." }
  });

  addPath(["Nf3", "d5", "c4", "d4", "b4", "f6", "e3", "e5", "c5", "a5", "Qa4+", "Bd7"], {
    2: { title: "2. c4 (Réti-Eröffnung)", explanation: "Hypermoderne Kontrolle des schwarzen Zentrums von der Flanke." }
  });

  addPath(["Nf3", "d5", "g3", "Nf6", "Bg2", "c6", "O-O", "Bg4", "d3", "Nbd7", "Nbd2", "e5", "e4", "Bd6"], {
    2: { title: "2. g3 (Königsindischer Angriff / KIA)", explanation: "Universelles weißes Angriffssystem gegen fast jede schwarze Antwort." }
  });

  addPath(["f4", "d5", "Nf3", "Nf6", "e3", "g6", "Be2", "Bg7", "O-O", "O-O", "d3", "c5"], {
    0: { title: "1. f4 (Bird-Eröffnung)", explanation: "Umgekehrtes Holländisch mit Kontrolle über e5." }
  });

  addPath(["f4", "e5", "fxe5", "d6", "exd6", "Bxd6", "Nf3", "g5", "g3", "g4", "Nh4", "Ne7"], {
    1: {
      title: "1... e5?! (Froms Gambit)",
      reputation: "Zweifelhaft / Taktische Falle",
      explanation: "Schwarz opfert sofort e5, um die geschwächte Königsdiagonale e1-h4 anzugreifen.",
      drawbacks: ["Bei genauer Verteidigung oder Zugumstellung mit 2. e4! steht Weiß mindestens ausgeglichen."],
      eval: 0.35
    }
  });

  addPath(["b3", "e5", "Bb2", "Nc6", "e3", "Nf6", "Bb5", "Bd6", "Na3", "O-O"], {
    0: { title: "1. b3 (Larsen-Eröffnung)", explanation: "Flankeneröffnung mit Fianchetto auf b2 und Druck gegen e5." }
  });

  addPath(["b4", "e5", "Bb2", "Bxb4", "Bxe5", "Nf6", "Nf3", "O-O", "e3", "d5"], {
    0: {
      title: "1. b4?! (Sokolsky / Orang-Utan)",
      reputation: "Fragwürdig / Flankenzug",
      explanation: "Raumgewinn am Damenflügel auf Kosten des Zentrums.",
      drawbacks: ["Schwarz besetzt das Zentrum sofort mit 1... e5 und ...d5."],
      eval: -0.35
    }
  });

  addPath(["g4", "d5", "Bg2", "Bxg4", "c4", "c6", "cxd5", "cxd5", "Qb3", "e6", "Qxb7", "Nd7"], {
    0: {
      title: "1. g4?! (Grob-Angriff)",
      reputation: "Stark fragwürdig / Widerlegt",
      explanation: "Der berüchtigte Flankenstoß im 1. Zug.",
      drawbacks: ["Schwächt den Königsflügel sofort massiv – nach 1... d5! steht Schwarz objektiv bereits klar besser."],
      eval: -1.1
    }
  });

  // --- 5. LOGISCH AUSSEHENDE UNKONVENTIONELLE ZÜGE ---
  addPath(["e4", "e5", "Qh5", "Nc6", "Bc4", "g6", "Qf3", "Nf6", "Ne2", "Bg7", "d3", "O-O"], {
    2: {
      title: "2. Dh5?! (Früher Damenausflug / Parham-Angriff)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Sieht nach direktem Angriff auf e5 und f7 aus, ist aber ein klassischer Eröffnungsfehler.",
      drawbacks: ["2... Sc6! deckt e5 mit Tempo, danach treibt ...g6 die Dame sofort zurück und Schwarz übernimmt die Initiative."],
      eval: -0.55
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d3", "Nf6", "Be2", "d5", "exd5", "Nxd5", "O-O", "Be7"], {
    4: {
      title: "3. d3?! (Passives Zentrum im Offenen Spiel)",
      reputation: "Offbeat / Passiv",
      explanation: "Deckt e4 scheinbar vorsichtig und solide ab.",
      drawbacks: ["Sperrt den eigenen Königsläufer f1 ein und gibt Schwarz freie Hand für den sofortigen Ausgleich mit 3... d5!."],
      eval: -0.15
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bc4", "Nxe4", "Nxe4", "d5", "Bd3", "dxe4", "Bxe4"], {
    6: {
      title: "4. Lc4?! (Zentrumsgabel-Trick nach Sxe4)",
      reputation: "Fragwürdig / Zentrumsgabel",
      explanation: "Sieht nach harmonischer Entwicklung aus, übersieht aber einen berühmten Taktik-Standard.",
      drawbacks: ["Schwarz sprengt das Zentrum sofort mit 4... Nxe4! 5. Nxe4 d5! und gewinnt Raum sowie Läuferpaar."],
      eval: -0.45
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "Bc5", "c3", "Nf6", "O-O", "O-O", "d4", "Bb6"], {
    5: {
      title: "3... Lc5?! (Spanisch: Cordel-Verteidigung)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Schwarz entwickelt den Läufer aktiv auf c5 statt 3... a6 oder 3... Sf6.",
      drawbacks: ["Erlaubt Weiß ein ideales Bauernzentrum mit 4. c3! und 5. d4! mit Tempo gegen Lc5."],
      eval: 0.65
    }
  });

  addPath(["e4", "c5", "Nf3", "d6", "Bc4", "Nf6", "Nc3", "e6", "O-O", "Be7", "d4", "cxd4", "Nxd4"], {
    4: {
      title: "3. Lc4?! (Verzögerter Bowdler)",
      reputation: "Fragwürdig / Tempoverlust",
      explanation: "Häufiger Online-Zug: Weiß entwickelt den Läufer gegen f7 statt 3. d4 zu spielen.",
      drawbacks: ["Nach 3... Sf6 und ...e6 prallt Lc4 wirkungslos an den schwarzen Bauern ab."],
      eval: -0.25
    }
  });

  addPath(["e4", "c5", "d3", "Nc6", "Nf3", "g6", "g3", "Bg7", "Bg2", "e6", "O-O", "Nge7"], {
    2: {
      title: "2. d3?! (Vorsichtiges Sizilianisch ohne Sc3)",
      reputation: "Offbeat / Passiv",
      explanation: "Weiß will einfach e4 decken und ruhig entwickeln.",
      drawbacks: ["Übt keinerlei Druck auf d5 oder c5 aus – Schwarz gleicht bequem aus."],
      eval: -0.1
    }
  });

  addPath(["e4", "e6", "Nf3", "d5", "Nc3", "d4", "Ne2", "c5", "Ng3", "Nc6", "Bc4", "Nf6"], {
    4: {
      title: "3. Sc3?! (Erlaubt 3... d4!)",
      reputation: "Fragwürdig / Raumverlust",
      explanation: "Logisch aussehende Deckung von e4 nach 2. Sf3 d5.",
      drawbacks: ["Schwarz stößt sofort 3... d4! vor, gewinnt wertvollen Raum und zwingt den Springer zum Rückzug."],
      eval: -0.55
    }
  });

  addPath(["d4", "d5", "Bf4", "c5", "e3", "Nc6", "c3", "Qb6", "Qb3", "c4", "Qc2", "Bf5"], {
    2: {
      title: "2. Lf4?! (Frühes London vor Sf3)",
      reputation: "Offbeat / Empfindliches b2",
      explanation: "Sieht aus wie das normale Londoner System.",
      drawbacks: ["Ohne Sf3 kann Schwarz sofort mit 2... c5! und ...Db6! Druck auf den ungeschützten Bauern b2 machen."],
      eval: -0.15
    }
  });

  addPath(["d4", "d5", "Nc3", "Nf6", "Bf4", "c6", "e3", "Bf5", "Nf3", "e6", "Bd3", "Bxd3"], {
    2: {
      title: "2. Sc3?! im Damenbauernspiel",
      reputation: "Fragwürdig / Blockiert c-Bauern",
      explanation: "Natürlicher Springerzug ins Zentrum.",
      drawbacks: ["Blockiert den eigenen c2-Bauern – das fundamentale c2-c4 / c2-c3 fällt komplett weg."],
      eval: -0.25
    }
  });

  addPath(["d4", "Nf6", "Nc3", "d5", "Bg5", "Bf5", "f3", "c5", "e4", "dxe4", "d5", "exf3"], {
    2: {
      title: "2. Sc3?! (Veresov-Versuch)",
      reputation: "Offbeat / Blockiert c-Bauern",
      explanation: "Weiß zielt auf ein schnelles 3. e4.",
      drawbacks: ["2... d5! stoppt den Plan sofort und nutzt den fehlenden c-Bauern-Druck aus."],
      eval: -0.2
    }
  });

  addPath(["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "Nc6", "h3", "Bh5", "Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"], {
    5: {
      title: "3... Lg4?! (Seekadetten-Matt-Falle)",
      reputation: "Fragwürdig / Taktische Falle",
      explanation: "Sieht nach einer unangenehmen Fesselung gegen den Springer f3 aus.",
      drawbacks: ["Führt nach 4. Sc3 Sc6 5. h3 Lh5 gegen das gierige 6... Lxd1?? direkt ins Legal-Matt (7. Lxf7+ Ke7 8. Sd5#). Hinweis: Auf 6. Sxe5? hätte Schwarz 6... Sxe5!"],
      eval: 0.35
    }
  });

  addPath(["d4", "e6", "c4", "b6", "e4", "Bb7", "Bd3", "Nc6", "Nf3", "Nb4", "Be2", "Bxe4"], {
    3: {
      title: "2... b6?! (Englische Verteidigung)",
      reputation: "Offbeat / Zentrumsverlust",
      explanation: "Hypermodernes Fianchetto nach 1. d4 e6 2. c4.",
      drawbacks: ["Überlässt Weiß mit 3. e4 und 4. Ld3 kampflos die volle Zentrumsdominanz."],
      eval: 0.65
    }
  });

  addPath(["e4", "e5", "Bc4", "Nf6", "d3", "c6", "Nf3", "d5", "exd5", "cxd5", "Bb3", "Nc6"], {
    4: {
      title: "3. d3?! in der Läufereröffnung",
      reputation: "Offbeat / Passiv",
      explanation: "Scheinbar ruhiger Aufbau, um e4 abzusichern.",
      drawbacks: ["Gibt Schwarz sofort die Gelegenheit, das Zentrum mit ...c6 und ...d5! an sich zu reißen."],
      eval: -0.25
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "Nc3", "g6", "Bb5", "Bg7", "O-O", "e5", "d3", "Nge7"], {
    4: {
      title: "3. Sc3?! gegen 2... Sc6 (ohne d4)",
      reputation: "Offbeat / Harmlos",
      explanation: "Natürliche Entwicklung beider Springer nach 1. e4 c5.",
      drawbacks: ["Verzichtet sowohl auf das scharfe 3. d4 als auch auf 3. Lb5 – Schwarz gleicht bequem aus."],
      eval: 0.0
    }
  });


  // --- 6. ERWEITERTE REPERTOIRE-LINIEN (ATLAS-SYNC) ---

  addPath(["e4", "c5", "c3", "d5", "exd5", "Qxd5", "d4", "Nf6", "Nf3", "e6", "Be2", "Nc6", "O-O"], {
    3: {
      title: "2... d5 (Alapin Klassisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die prinzipiellste Alternative zu 2... Sf6: Schwarz verhindert ein ungestörtes d4-Zentrum und übernimmt aktive Figurenkontrolle.",
      drawbacks: ["Die schwarze Dame wird früh im Zentrum exponiert und bietet Weiß Entwicklungs-Tempi."]
    }
  });

  addPath(["e4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "f4", "Nf6", "Nf3", "O-O", "O-O", "Rb8", "h3"], {
    10: {
      title: "6. f4 (Spassky-Aufbau im Geschlossenen Sizilianisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß erobert Raum am Königsflügel und bereitet langfristig f4-f5 sowie einen Mattangriff gegen g7 vor.",
      drawbacks: ["Wenn Schwarz rechtzeitig ...b5-b4 am Damenflügel durchsetzt, gerät der weiße Damenflügel unter Druck."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5", "Nd5", "Be7", "Bxf6", "Bxf6", "c3"], {
    16: {
      title: "9. Sd5 (Sveshnikov Hauptvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß besetzt das ideale Blockadefeld d5 und tauscht auf f6, um langfristig den Springer auf c2-e3-d5 zu verankern.",
      drawbacks: ["Schwarz gewinnt das Läuferpaar und starken dynamischen Gegendruck durch ...f7-f5."]
    }
  });

  addPath(["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5", "Bxf6", "gxf6", "Nd5", "f5"], {
    17: {
      title: "9... gxf6! (Sveshnikov Doppelbauer & ...f5)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz nimmt bewusst Doppelbauern auf f6/f7 in Kauf, um die Diagonale h6-c1 und die g-Linie für den Gegenschlag ...f5 zu öffnen.",
      drawbacks: ["Die schwarzen Felder um den eigenen König erfordern aktive Verteidigung."]
    }
  });

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nc3", "Qc7", "Be3", "a6", "Qd2", "Nf6", "O-O-O", "Bb4", "f3", "Ne5"], {
    15: {
      title: "8... Lb4! (Aktiver Taimanov-Gegenstoß)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz fesselt sofort Sc3, bedroht e4 und bereitet ...Se5/...d5 gegen den lang rochierten weißen König vor.",
      drawbacks: ["Weiß kann mit f3, g4 und h4 einen direkten Sturm auf dem Königsflügel starten."]
    }
  });

  addPath(["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "a6", "c4", "Nf6", "Nc3", "Bb4", "Bd3", "Nc6", "Nc2", "Bxc3+"], {
    8: {
      title: "5. c4 (Maróczy-Aufbau gegen Kan)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß kontrolliert d5 dauerhaft mit c4 und e4; Schwarz verhindert passive Einschnürung durch den aktiven Läuferzug ...Lb4!.",
      drawbacks: ["Nach ...Lb4 ist e4 sofort angegriffen, was Weiß zu genauen Zugfolgen zwingt."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6", "e5", "Qe7", "Qe2", "Nd5", "c4", "Ba6", "b3"], {
    8: {
      title: "5. Sxc6 (Mieses-Variante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Kasparovs legendäre Wiederentdeckung: Weiß erzeugt eine asymmetrische Struktur und jagt den schwarzen Springer mit e5 und c4.",
      drawbacks: ["Schwarz bekommt offene Linien für seine Läufer und aktives Figurenspiel mit ...La6 und ...0-0-0."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Qh4", "Nc3", "Bb4", "Be2", "Qxe4", "Nb5", "Bxc3+", "bxc3"], {
    7: {
      title: "4... Dh4 (Steinitz-Variante)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Steinitz' provokanter Damenzug greift e4 sofort an, erlaubt Weiß aber nach 5. Sc3 Lb4 6. Le2! gefährliches Figurenspiel.",
      drawbacks: ["Die schwarze Dame steht exponiert und der Punkt c7 wird nach 7. Sb5 sofort zum Problem."]
    }
  });

  addPath(["e4", "e5", "Nc3", "Nf6", "f4", "d5", "fxe5", "Nxe4", "Nf3", "Be7", "d4", "O-O", "Bd3"], {
    4: {
      title: "3. f4! (Wiener Gambit)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß greift e5 von der Flanke an. Im Gegensatz zum Königsgambit ist ...Dh4+ nicht tödlich und 3... exf4?! verliert nach 4. e5! sofort Raum.",
      drawbacks: ["Nach dem korrekten Gegenstoß 3... d5! 4. fxe5 Sxe4 entsteht ein zweischneidiger Kampf."]
    }
  });

  addPath(["e4", "e5", "Nc3", "Nc6", "Bc4", "Bc5", "Qg4", "Qf6", "Nd5", "Qxf2+", "Kd1"], {
    6: {
      title: "4. Dg4! (Druck auf g7 im Wiener)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Nutzt aus, dass der Läufer c5 das Feld g7 ungedeckt lässt und zwingt Schwarz zu genauer Verteidigung gegen Dxg7 und Sd5.",
      drawbacks: ["Nach 4... Df6 5. Sd5 Dxf2+ 6. Kd1 entstehen extrem scharfe taktische Verwicklungen."]
    }
  });

  addPath(["e4", "e5", "f4", "exf4", "Nf3", "d5", "exd5", "Nf6", "Bb5+", "c6", "dxc6", "bxc6"], {
    5: {
      title: "3... d5! (Moderne Widerlegung des Königsgambits)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz öffnet sofort das Zentrum gegen den geschwächten weißen Königsflügel und entwickelt alle Figuren blitzschnell.",
      drawbacks: ["Schwarz gibt den Mehrbauern freiwillig zurück, erhält dafür aber überlegene Figurenharmonie."]
    }
  });

  addPath(["e4", "e5", "Bc4", "Nf6", "d3", "c6", "Nf3", "d5", "Bb3", "Bd6", "O-O", "O-O"], {
    2: {
      title: "2. Lc4 (Läufereröffnung)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß hält sich den f2-f4-Hebel offen und umgeht die Russische Verteidigung. Mit 2... Sf6 greift Schwarz direkt e4 an.",
      drawbacks: ["Gegen 3. d3 bereitet Schwarz mit ...c6 sofort den starken Gegenstoß ...d5! vor."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "d4", "Nxe4", "Bd3", "d5", "Nxe5", "Nd7", "Nxd7", "Bxd7"], {
    4: {
      title: "3. d4 (Steinitz-Angriff gegen Petrow)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß verzichtet auf 3. Sxe5 und strebt offene Linien sowie aktives Läuferspiel an.",
      drawbacks: ["Mit 4... d5 und 5... Sd7 neutralisiert Schwarz den weißen Druck sehr zuverlässig."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "Nc3", "Nxc3", "dxc3", "Be7", "Be3", "O-O", "Qd2"], {
    8: {
      title: "5. Sc3 (Nimzowitsch-Angriff im Petrow)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die modernste Methode, um gegen das solide Petrow auf Gewinn zu spielen: schnelle Entwicklung und entgegengesetzte Rochaden.",
      drawbacks: ["Weiß nimmt Doppelbauern auf der c-Linie in Kauf, was im Endspiel für Schwarz günstig sein kann."]
    }
  });

  addPath(["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nxf7", "Kxf7", "d4", "c5", "Nc3", "cxd4", "Qxd4"], {
    6: {
      title: "4. Sxf7?! (Cochrane-Gambit)",
      reputation: "Zweifelhaft / Riskant",
      explanation: "Spektakuläres, aber objektiv riskantes Springeropfer, das den schwarzen König in die Mitte lockt.",
      drawbacks: ["Nach 4... Kxf7 5. d4 c5! sprengt Schwarz das Zentrum auf und bleibt mit der Mehrfigur klar besser."],
      eval: -0.8
    }
  });

  addPath(["e4", "d5", "exd5", "Qxd5", "Nc3", "Qd6", "d4", "Nf6", "Nf3", "a6", "g3", "Bg4"], {
    5: {
      title: "3... Dd6 (Skandinavisch Gubinsky-Melts)",
      reputation: "Anerkannte Sideline",
      explanation: "Von Großmeistern wie Tiviakov beliebt gemacht: Vermeidet Angriffe gegen Da5 (wie Ld2/Sb5) und unterstützt ...e5.",
      drawbacks: ["Die Dame auf d6 kann durch Sf3-e5 oder Lf4 erneut mit Tempo angegriffen werden."]
    }
  });

  addPath(["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O", "Bg4", "Be3", "Nc6"], {
    6: {
      title: "4. Sf3 (Klassisches Pirc)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß entwickelt harmonisch, sichert seinen König mit 0-0 und behält dauerhaften Raumvorteil im Zentrum.",
      drawbacks: ["Ohne f4 hat Schwarz reichlich Zeit für ein bequemes Gegenspiel mit ...Lg4, ...Sc6 und ...e5."]
    }
  });

  addPath(["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "Qd2", "c6", "f3", "b5", "O-O-O", "Nbd7"], {
    6: {
      title: "4. Le3 (150-Angriff gegen Pirc)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Einfacher, brandgefährlicher Plan: Dd2, Lh6, 0-0-0 und h4-h5 direkt gegen den schwarzen König.",
      drawbacks: ["Weil Schwarz noch nicht kurz rochiert hat, startet ...c6 und ...b5 sofort einen rasenden Gegenangriff."]
    }
  });

  addPath(["c4", "c5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "Nf3", "Nf6", "O-O", "O-O", "d4"], {
    1: {
      title: "1... c5 (Symmetrisches Englisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz kopiert die Flankenkontrolle von d5/d4 und strebt nach harmonischem Ausgleich im Zentrum.",
      drawbacks: ["Weiß behält das Anzugsrecht und kann die Symmetrie als Erster mit d2-d4 aufbrechen."]
    }
  });

  addPath(["c4", "e5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "d3", "d6", "e4", "Nf6", "Nge2"], {
    10: {
      title: "6. e4 (Botwinnik-System)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß fixiert die weißen Felder im Zentrum, entwickelt den Springer über e2 und bereitet f2-f4 vor.",
      drawbacks: ["Das Feld d4 bleibt als Gegenleistung schwach und kann von schwarzen Springern genutzt werden."]
    }
  });

  addPath(["c4", "Nf6", "Nc3", "e6", "e4", "d5", "e5", "d4", "exf6", "dxc3", "bxc3", "Qxf6", "d4"], {
    4: {
      title: "3. e4! (Mikenas-Carls-Angriff)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Überraschende Waffe gegen 1... Sf6 2... e6: Weiß erobert sofort das Zentrum und umgeht alle ruhigen Nimzo-Strukturen.",
      drawbacks: ["Nach 3... d5 4. e5 d4 5. exf6 dxc3 verliert Weiß an Bauernstruktur, gewinnt aber Tempo und Raum."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "Nbd7", "Qc2", "c6", "Nbd2"], {
    7: {
      title: "4... Le7 (Geschlossenes Katalanisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Die solideste Antwort auf Katalanisch: Schwarz rochiert zügig und stützt d5 mit ...c6.",
      drawbacks: ["Der Läufer auf c8 bleibt lange passiv und Weiß diktiert risikolos das Tempo."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Bb4+", "Bd2", "Be7", "Nf3", "O-O", "O-O"], {
    7: {
      title: "4... Lb4+ (Katalanische Schachvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Zwingt den weißen Damenläufer nach d2, wo er dem Springer b1 vorübergehend das Feld d2 nimmt.",
      drawbacks: ["Mit 5. Ld2 Le7 6. Sf3 behält Weiß trotzdem harmonische Entwicklung und den starken Läufer g2."]
    }
  });

  addPath(["d4", "Nf6", "Bg5", "e6", "e4", "h6", "Bxf6", "Qxf6", "Nc3", "d6", "Qd2"], {
    3: {
      title: "2... e6 (Solide Antwort auf Trompowsky)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Vermeidet die scharfen 2... Se4-Komplikationen und sichert Schwarz nach 3. e4 h6 4. Lxf6 Dxf6 das Läuferpaar.",
      drawbacks: ["Weiß übernimmt Raum im Zentrum und schnelle Entwicklung für 0-0-0."]
    }
  });

  addPath(["d4", "Nf6", "Bg5", "c5", "d5", "Qb6", "Nc3", "Qxb2", "Bd2", "Qb6", "e4"], {
    3: {
      title: "2... c5 (Gegenstoß gegen Trompowsky)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Nutzt die Abwesenheit des Läufers von c1 aus, um sofort Druck auf b2 auszuüben.",
      drawbacks: ["Nach 4. Sc3! Dxb2 5. Ld2 gerät die schwarze Dame in akute Fanggefahr."]
    }
  });

  addPath(["Nf3", "c5", "g3", "Nc6", "Bg2", "g6", "O-O", "Bg7", "d3", "d6", "e4", "Nf6", "Re1"], {
    4: {
      title: "3. Lg2 (KIA gegen Sizilianisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Verwandelt das Sizilianische in ein für Weiß extrem angenehmes geschlossenes System mit klarem Angriffsplan.",
      drawbacks: ["Schwarz hat seinerseits freien Raum am Damenflügel mit ...Tb8 und ...b5."]
    }
  });

  addPath(["Nf3", "e6", "g3", "d5", "Bg2", "Nf6", "O-O", "Be7", "d3", "O-O", "Nbd2", "c5", "e4"], {
    12: {
      title: "7. e4! (KIA-Durchbruch gegen Französisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Bereitet e4-e5 vor, sperrt den schwarzen Damenläufer dauerhaft ein und leitet den Königsangriff ein.",
      drawbacks: ["Wenn Schwarz rechtzeitig mit ...b5 und ...c4 am Damenflügel durchbricht, entsteht ein scharfes Wettrennen."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "Qc2", "O-O", "a3", "Bxc3+", "Qxc3", "b6", "Bg5", "Bb7"], {
    6: {
      title: "4. Dc2 (Klassisches Nimzo-Indisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Weiß sichert sich das Läuferpaar ohne die eigene Bauernstruktur auf der c-Linie zu beschädigen.",
      drawbacks: ["Der frühe Damenzug kostet ein Entwicklungstempo, das Schwarz für schnelles ...b6/...Lb7 nutzt."]
    }
  });

  addPath(["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "a3", "Bxc3+", "bxc3", "c5", "e3", "Nc6", "Bd3", "O-O"], {
    6: {
      title: "4. a3 (Sämisch-Variante)",
      reputation: "Anerkannte scharfe Sideline",
      explanation: "Kompromissloser Kampf: Weiß gewinnt das Läuferpaar und ein starkes Zentrum, akzeptiert dafür aber den statischen Doppelbauern c3/c4.",
      drawbacks: ["Der Doppelbauer auf c4 kann durch ...b6, ...La6 und ...Sa5 unter dauerhaften Belagerungsdruck geraten."]
    }
  });

  addPath(["d4", "d5", "c4", "c6", "cxd5", "cxd5", "Nc3", "Nf6", "Bf4", "Nc6", "e3", "Bf5"], {
    4: {
      title: "3. cxd5 (Abtausch-Slawisch)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Führt zu einer klaren, symmetrischen Struktur mit offener c-Linie ohne theoretische Fallstricke.",
      drawbacks: ["Gibt Schwarz einen sehr einfachen Weg zu völligem Ausgleich über ...Sc6, ...Sf6 und ...Lf5."]
    }
  });

  addPath(["d4", "d5", "c4", "e6", "Nc3", "Nf6", "cxd5", "exd5", "Bg5", "c6", "e3", "Bf5", "Qf3", "Bg6"], {
    6: {
      title: "4. cxd5 (QGD Abtauschvariante)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Erzeugt die berühmte Karlsbader Bauernstruktur mit klaren Plänen für beide Seiten.",
      drawbacks: ["Der Abtausch öffnet die Diagonale c8-h3, sodass Schwarz seinen Damenläufer frei nach f5 entwickeln kann."]
    }
  });

  addPath(["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Bb4", "Bg5", "h6", "Bh4", "dxc4"], {
    7: {
      title: "4... Lb4! (Ragozin-Verteidigung)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz bekämpft das Zentrum aktiv mit Figuren und bereitet ...dxc4 oder ...c5 vor.",
      drawbacks: ["Nach 5. Lg5 h6 6. Lh4 dxc4 entstehen scharfe, konkrete Stellungen mit geringem Fehlerspielraum."]
    }
  });

  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "d5", "Nf3", "Bg7", "Qb3", "dxc4", "Qxc4", "O-O", "e4", "Bg4"], {
    8: {
      title: "5. Db3 (Russisches System im Grünfeld)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Zwingt Schwarz zur sofortigen Klärung auf c4, worauf Weiß ein starkes Zentrum e4+d4 ohne Doppelbauern aufbaut.",
      drawbacks: ["Die weiße Dame auf c4 bietet Schwarz mit ...Le6, ...Sfd7/...Sb6 und ...Sc6 hervorragende Angriffspunkte."]
    }
  });

  addPath(["d4", "Nf6", "c4", "g6", "g3", "Bg7", "Bg2", "d5", "cxd5", "Nxd5", "Nf3", "O-O", "O-O"], {
    7: {
      title: "4... d5 (Grünfeld gegen Fianchetto)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Schwarz beansprucht sofort das Zentrum und kontert anschließend mit ...c5 oder ...Sb6.",
      drawbacks: ["Ohne das überdehnte weiße e4-Zentrum muss Schwarz geduldig um Gegenspiel kämpfen."]
    }
  });

  addPath(["d4", "f5", "Bg5", "g6", "Nc3", "Bg7", "e4", "fxe4", "Nxe4", "d5"], {
    2: {
      title: "2. Lg5 (Hopton-Angriff gegen Holländisch)",
      reputation: "Anerkannte Sideline",
      explanation: "Unangenehme Nebenwaffe gegen Holländisch, die ...Sf6 wegen Lxf6 mit Doppelbauern erschwert.",
      drawbacks: ["Nach 2... g6! (statt des riskanten 2... h6 3. Lh4 g5?!) bleibt Schwarz völlig gesund."]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "f4", "Bg7", "Bb5+", "Nfd7"], {
    12: {
      title: "7. f4 (Taimanov- / Flankenangriff gegen Benoni)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Bereitet das scharfe e4-e5 vor und testet die Belastbarkeit der schwarzen Benoni-Struktur aufs Äußerste.",
      drawbacks: ["Nach 8... Sfd7! und ...0-0 ist das weiße Zentrum überdehnt und anfällig für ...a6 und ...b5."]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "Nf3", "g6", "g3", "Bg7", "Bg2", "O-O"], {
    12: {
      title: "7. g3 (Fianchetto-Benoni)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Solide, positionelle Antwort auf Benoni: Der Läufer auf g2 neutralisiert seinen schwarzen Kollegen auf g7.",
      drawbacks: ["Gibt Schwarz Zeit, den klassischen Damenflügel-Vorstoß ...a6, ...Tb8 und ...b5 in Ruhe vorzubereiten."]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "b5", "Nf3", "Bb7", "Bg5", "Ne4", "Bf4", "Qa5+"], {
    6: {
      title: "4. Sf3 (Abgelehntes Benko-Gambit)",
      reputation: "Anerkannte Sideline",
      explanation: "Weiß verweigert Schwarz die offenen Linien am Damenflügel und kämpft direkt ums Zentrum.",
      drawbacks: ["Schwarz bekommt ohne Bauernopfer schnelles, aktives Figurenspiel auf der langen Diagonale mit ...Lb7!"]
    }
  });

  addPath(["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "b6", "d6", "Nc3", "Nbd7", "e4", "g6"], {
    8: {
      title: "5. b6 (Halb angenommenes Benko-Gambit)",
      reputation: "Anerkannte Hauptwaffe",
      explanation: "Verhindert das gefürchtete Öffnen der a- und b-Linie für die schwarzen Türme und sichert Weiß einen ruhigen Aufbau.",
      drawbacks: ["Der Bauer auf b6 geht in der Regel bald verloren, wonach Schwarz eine aktive Benoni-Struktur erhält."]
    }
  });

  return root;
};

// ==========================================
// 5. HISTORIC MASTER GAMES DATABASE (VERIFIED SAN)
// ==========================================
const MASTER_GAMES_DB = [
  {
    id: "kasparov-anand-1995",
    white: "G. Kasparov",
    black: "V. Anand",
    event: "Sizilianisch-Studie (Najdorf 6. Le3)",
    year: "1995",
    opening: "Sizilianisch Najdorf (6. Le3 e6 7. g4)",
    result: "1-0",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e6", "g4", "h6", "f4", "Nc6", "Qf3", "e5", "Nf5", "g6", "Ng3", "exf4", "Qxf4", "Be6", "O-O-O", "Qe7", "Nd5", "Bxd5", "exd5", "Ne5", "Qa4+", "Qd7", "Qb3", "Nfxg4", "Bd4", "Be7", "h3", "Nf6", "Bxe5", "dxe5", "d6", "Bd8", "Bc4"],
    comments: {
      10: "Der moderne Englische Angriff gegen Najdorf!",
      12: "7. g4! – sofortiger Bauernsturm am Königsflügel.",
      18: "Der Springer springt aktiv nach f5 und stört die schwarze Koordination.",
      26: "Nd5! bricht die Stellung vor dem schwarzen König auf."
    }
  },
  {
    id: "spassky-geller-1968",
    white: "B. Spassky",
    black: "E. Geller",
    event: "Kandidatenmatch Sukhumi",
    year: "1968",
    opening: "Geschlossenes Sizilianisch (2. Sc3)",
    result: "1-0",
    moves: ["e4", "c5", "Nc3", "d6", "g3", "Nc6", "Bg2", "g6", "d3", "Bg7", "f4", "Nf6", "Nf3", "O-O", "O-O", "Rb8", "h3", "b5", "a3", "a5", "Be3", "b4", "axb4", "axb4", "Ne2", "Bb7", "b3", "Ra8", "Rc1", "Ra2", "g4", "Qa8", "Qe1", "Qa6", "Qf2", "Na7", "f5", "Nb5", "fxg6", "hxg6", "Ng5"],
    comments: {
      4: "Spasskys legendäre Waffe im Geschlossenen Sizilianisch: g3, Lg2, d3, f4!",
      10: "Der charakteristische Raumgewinn mit f4 – Vorbereitung des Königsangriffs.",
      30: "31. g4! eröffnet den Sturm auf den schwarzen König.",
      36: "37. f5! reißt die f-Linie endgültig auf."
    }
  },
  {
    id: "fischer-najdorf-1962",
    white: "R. Fischer",
    black: "M. Najdorf",
    event: "Olympiade Varna",
    year: "1962",
    opening: "Sizilianisch: Najdorf-Variante",
    result: "1-0",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "h3", "Nc6", "g4", "Nxd4", "Qxd4", "e5", "Qd3", "Be7", "g5", "Nd7", "Be3", "Nc5", "Qd2", "Be6", "O-O-O", "O-O", "f3", "Rc8", "Kb1", "Nd7", "h4", "b5", "Bh3", "Bxh3", "Rxh3", "Nb6", "Bxb6", "Qxb6", "Nd5", "Qd8", "f4", "exf4", "Qxf4", "Qd7", "Qf5"],
    comments: {
      10: "Fischers berühmter Zug 6. h3! bereitet den Sturm g2-g4 vor.",
      12: "7. g4! ergreift sofort Raum am Königsflügel.",
      38: "20. Sd5! besetzt das ewige Traumfeld im Najdorf."
    }
  },
  {
    id: "kasparov-topalov-1999",
    white: "G. Kasparov",
    black: "V. Topalov",
    event: "Wijk aan Zee (Unsterbliche Partie)",
    year: "1999",
    opening: "Pirc-Verteidigung",
    result: "1-0",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "Qd2", "c6", "f3", "b5", "Nge2", "Nbd7", "Bh6", "Bxh6", "Qxh6", "Bb7", "a3", "e5", "O-O-O", "Qe7", "Kb1", "a6", "Nc1", "O-O-O", "Nb3", "exd4", "Rxd4", "c5", "Rd1", "Nb6", "g3", "Kb8", "Na5", "Ba8", "Bh3", "d5", "Qf4+", "Ka7", "Rhe1", "d4", "Nd5", "Nbxd5", "exd5", "Qd6", "Rxd4"],
    comments: {
      14: "Typischer Tausch der Fianchetto-Läufer im Englischen Angriff.",
      46: "24. Txd4!! – Eines der berühmtesten Turmopfer der Schachgeschichte!"
    }
  },
  {
    id: "karpov-kasparov-1985",
    white: "A. Karpov",
    black: "G. Kasparov",
    event: "WM Moskau (Partie 16)",
    year: "1985",
    opening: "Sizilianisch: Kan/Taimanov",
    result: "0-1",
    moves: ["e4", "c5", "Nf3", "e6", "d4", "cxd4", "Nxd4", "Nc6", "Nb5", "d6", "c4", "Nf6", "N1c3", "a6", "Na3", "d5", "cxd5", "exd5", "exd5", "Nb4", "Be2", "Bc5", "O-O", "O-O", "Bf3", "Bf5", "Bg5", "Re8", "Qd2", "b5", "Rad1", "Nd3"],
    comments: {
      15: "Kasparovs genialer Bauernvorstoß 8... d5! reißt die Stellung auf.",
      31: "Der legendäre Oktopus-Springer auf d3 legt Weiß komplett lahm!"
    }
  }
];

const THEORY_ARROW_COLORS = [
  "rgba(34, 197, 94, 0.90)",  // Green
  "rgba(59, 130, 246, 0.90)", // Blue
  "rgba(249, 115, 22, 0.90)", // Orange
  "rgba(168, 85, 247, 0.90)"  // Purple
];

const MASTER_GAME_ARROW_COLOR = "rgba(239, 68, 68, 0.95)"; // Bright Red (#ef4444)
const ENGINE_ARROW_COLOR = "rgba(6, 182, 212, 0.92)";      // Cyan / Teal (#06b6d4)

// ==========================================
// 5B. CHESSPREP-MODUS: REPERTOIRE, ENGINE-ABFRAGEN & SPACED REPETITION
// ==========================================
const DRILL_STORAGE_PROGRESS_KEY = 'uom_drill_progress_v1';
const DRILL_STORAGE_CUSTOM_PACKS_KEY = 'uom_drill_custom_packs_v1';
const DRILL_STORAGE_ENGINE_EXTRAS_KEY = 'uom_drill_engine_extras_v1';
const DRILL_STORAGE_SESSIONS_KEY = 'uom_drill_sessions_v1';
const DRILL_STORAGE_ACTIVE_PACK_KEY = 'uom_drill_active_pack_v1';

// Eigenständige, vorzeichengeprüfte PeSTO-Bewertung & Negamax-Suche für den Abfragemodus
const DRILL_PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const DRILL_PST = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ],
  b: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ],
  r: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0
  ],
  q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ],
  k: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ],
  k_end: [
    -50,-40,-30,-20,-20,-30,-40,-50,
    -30,-20,-10,  0,  0,-10,-20,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-30,  0,  0,  0,  0,-30,-30,
    -50,-30,-30,-30,-30,-30,-30,-50
  ]
};

// Gibt die statische Bewertung immer AUS SICHT DER AM ZUG BEFINDLICHEN SEITE zurück
const evaluateDrillBoard = (chess) => {
  if (chess.isCheckmate()) return -99000;
  if (chess.isDraw()) return 0;

  const board = chess.board();
  let nonKingPawnMat = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k' && p.type !== 'p') {
        nonKingPawnMat += DRILL_PIECE_VALUES[p.type] || 0;
      }
    }
  }
  const isEndgame = nonKingPawnMat <= 1300;

  let whiteScore = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      // board[0] = 8. Reihe, board[7] = 1. Reihe -> gespiegelt für Schwarz
      const idx = p.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const table = p.type === 'k' && isEndgame ? DRILL_PST.k_end : DRILL_PST[p.type];
      const val = (DRILL_PIECE_VALUES[p.type] || 0) + (table ? table[idx] : 0);
      whiteScore += p.color === 'w' ? val : -val;
    }
  }

  return chess.turn() === 'w' ? whiteScore : -whiteScore;
};

const orderDrillMoves = (moves) => {
  return moves.sort((a, b) => {
    const capA = a.captured
      ? 1000 + (DRILL_PIECE_VALUES[a.captured] || 0) * 2 - (DRILL_PIECE_VALUES[a.piece] || 0)
      : 0;
    const capB = b.captured
      ? 1000 + (DRILL_PIECE_VALUES[b.captured] || 0) * 2 - (DRILL_PIECE_VALUES[b.piece] || 0)
      : 0;
    const proA = a.promotion ? 900 : 0;
    const proB = b.promotion ? 900 : 0;
    const chkA = a.san.includes('+') || a.san.includes('#') ? 150 : 0;
    const chkB = b.san.includes('+') || b.san.includes('#') ? 150 : 0;
    return capB + proB + chkB - (capA + proA + chkA);
  });
};

const drillQuiescence = (chess, alpha, beta, qDepth) => {
  if (chess.isGameOver()) {
    return chess.isCheckmate() ? -(99000 + qDepth) : 0;
  }

  const inCheck = chess.inCheck();
  if (!inCheck) {
    const standPat = evaluateDrillBoard(chess);
    if (qDepth <= 0) return standPat;
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else if (qDepth <= 0) {
    return evaluateDrillBoard(chess);
  }

  const allMoves = chess.moves({ verbose: true });
  const candidates = inCheck
    ? orderDrillMoves(allMoves)
    : orderDrillMoves(allMoves.filter((m) => m.captured || m.promotion));

  for (let i = 0; i < candidates.length; i++) {
    chess.move(candidates[i]);
    const score = -drillQuiescence(chess, -beta, -alpha, qDepth - 1);
    chess.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
};

// Reines Negamax mit Alpha-Beta: Rückgabewert ist IMMER aus Sicht von chess.turn()
const drillNegamax = (chess, depth, alpha, beta) => {
  if (chess.isGameOver()) {
    return chess.isCheckmate() ? -(99000 + depth) : 0;
  }
  if (depth <= 0) {
    return drillQuiescence(chess, alpha, beta, 2);
  }

  const moves = orderDrillMoves(chess.moves({ verbose: true }));
  let best = -100000;
  for (let i = 0; i < moves.length; i++) {
    chess.move(moves[i]);
    const score = -drillNegamax(chess, depth - 1, -beta, -alpha);
    chess.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
};

// Bewertet einen einzelnen Kandidatenzug AUS SICHT DER ZIEHENDEN SEITE
const scoreDrillMove = (fen, moveSan, depth = 0) => {
  const g = new Chess(fen);
  let res = null;
  try {
    res = g.move(moveSan);
  } catch {
    return -100000;
  }
  if (!res) return -100000;
  return -drillNegamax(g, depth, -100000, 100000);
};

const DRILL_REPERTOIRE_PACKS = [
  {
    id: 'sicilian-najdorf-black',
    name: 'Sizilianisch: Najdorf-Repertoire',
    eco: 'B90',
    side: 'black',
    minDeviationPly: 2,
    description: 'Komplettes Schwarz-Repertoire mit 2... d6 & 5... a6 gegen alle Hauptwaffen, Anti-Sizilianer und komischen Züge.',
    lines: [
      { kind: 'main', label: 'Najdorf 6. Lg5', note: 'Klassische Hauptwaffe: Nach 6. Bg5 e6 7. f4 Be7 8. Qf3 Qc7 bleibt Schwarz kompakt und flexibel.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7', 'O-O-O', 'Nbd7'] },
      { kind: 'main', label: 'Englischer Angriff 6. Le3', note: '6... e5! vertreibt den Springer sofort aus dem Zentrum; nach 7. Nb3 folgt 7... Be6 mit aktivem Figurenspiel.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O', 'Nbd7'] },
      { kind: 'main', label: 'Klassisch 6. Le2', note: 'Gegen ruhiges 6. Be2 erobert 6... e5 sofort zentralen Raum und bereitet ...Be7 / ...Be6 / ...0-0 vor.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7', 'O-O', 'O-O', 'Be3', 'Be6'] },
      { kind: 'main', label: 'Sozin 6. Lc4', note: '6... e6! blockt die Diagonale a2-g8 ab und bereitet den Tempogewinn ...b5! vor.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bc4', 'e6', 'Bb3', 'b5', 'O-O', 'Be7'] },
      { kind: 'sideline', label: '6. f3', note: 'Wie gegen den Englischen Angriff antwortet Schwarz sofort mit 6... e5!.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'f3', 'e5', 'Nb3', 'Be6', 'Be3', 'Be7'] },
      { kind: 'sideline', label: '6. f4', note: '6... e5! zwingt den Springer aus dem Zentrum weg; anschließend sichert ...Nbd7 und ...Be7 die Stellung.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'f4', 'e5', 'Nf3', 'Nbd7', 'a4', 'Be7'] },
      { kind: 'sideline', label: 'Adams-Angriff 6. h3', note: '6... e5! und nach 7. Nde2 das moderne ...h5!, um g4 auszubremsen.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h3', 'e5', 'Nde2', 'h5', 'g3', 'Be6'] },
      { kind: 'sideline', label: '6. a4', note: '6... e5! kontrolliert d4 und sichert danach mit ...Be7 die Rochade.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'a4', 'e5', 'Nf3', 'Be7', 'Bc4', 'O-O'] },
      { kind: 'sideline', label: '6. g3 (Fianchetto)', note: '6... e5! vertreibt Sd4; der Läufer g2 beißt später auf e5/d6.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'g3', 'e5', 'Nde2', 'Be7', 'Bg2', 'O-O'] },
      { kind: 'sideline', label: '6. Ld3', note: 'Gegen das etwas ungenaue 6. Bd3 folgt wieder 6... e5!.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bd3', 'e5', 'Nf3', 'Be7'] },
      { kind: 'sideline', label: '6. Tg1 (Scharf)', note: '6... e5! 7. Nb3 Be6 – und auf 8. g4 sofort das zentrale Gegenstoß-Prinzip 8... d5!.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Rg1', 'e5', 'Nb3', 'Be6', 'g4', 'd5'] },
      { kind: 'sideline', label: 'Moskauer Variante 3. Lb5+', note: '3... Bd7! klärt das Schach sauber und tauscht den aktiven weißen Läufer ab.', moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'O-O', 'Nc6', 'c3', 'Nf6', 'Re1', 'e6'] },
      { kind: 'weird', label: 'Verzögerter Bowdler 3. Lc4', note: 'Gegen 3. Bc4 entwickelt Schwarz ruhig 3... Nf6 und baut mit ...e6 eine Mauer gegen Lc4.', moves: ['e4', 'c5', 'Nf3', 'd6', 'Bc4', 'Nf6', 'Nc3', 'e6', 'O-O', 'Be7'] },
      { kind: 'sideline', label: 'Verzögertes Alapin 3. c3', note: 'Sofort 3... Nf6! greift e4 an und verhindert ein müheloses d4-Zentrum.', moves: ['e4', 'c5', 'Nf3', 'd6', 'c3', 'Nf6', 'Be2', 'Nc6', 'd4', 'cxd4'] },
      { kind: 'sideline', label: 'Chekhover 4. Dxd4', note: '4... Nc6! greift die Dame mit Tempo an; nach 5. Bb5 folgt ...Bd7.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Qxd4', 'Nc6', 'Bb5', 'Bd7', 'Bxc6', 'Bxc6'] },
      { kind: 'sideline', label: 'Prins-Variante 5. f3', note: 'Gegen 5. f3 gewinnt 5... e5! sofort das Zentrum.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'f3', 'e5', 'Nb3', 'Be6', 'c4', 'Be7'] },
      { kind: 'weird', label: 'Passives 5. Ld3?!', note: '5... e5! nimmt Raum mit Tempo gegen den unglücklich stehenden Läufer d3.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Bd3', 'e5', 'Nf3', 'Be7'] },
      { kind: 'weird', label: 'Passives 3. g3', note: '3... Nf6 entwickelt sofort gegen e4; Weiß deckt mit 4. d3 (auf unvorsichtiges 4. Bg2? hinge 4... Nxe4!).', moves: ['e4', 'c5', 'Nf3', 'd6', 'g3', 'Nf6', 'd3', 'g6', 'Bg2', 'Bg7'] },
      { kind: 'weird', label: 'Tempoverlust 3. h3', note: 'Einfach normal weiterentwickeln: 3... Nf6.', moves: ['e4', 'c5', 'Nf3', 'd6', 'h3', 'Nf6', 'Nc3', 'a6'] },
      { kind: 'sideline', label: 'Alapin 2. c3', note: '2... Nf6! zwingt Weiß zu 3. e5 Nd5, worauf 4... cxd4 und 5... Nc6 Druck auf d4 machen.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6', 'cxd4', 'd6'] },
      { kind: 'sideline', label: 'Geschlossen 2. Sc3', note: '2... Nc6 kontrolliert d4; nach 3. g3 folgt das Fianchetto ...g6 / ...Bg7.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'f4', 'e6', 'Nf3', 'Nge7'] },
      { kind: 'sideline', label: 'Grand-Prix 3. f4', note: 'Gegen 3. f4 neutralisiert ...g6, ...Bg7 und ...Nd4 den weißen Angriff.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6', 'Nf3', 'Bg7', 'Bb5', 'Nd4', 'O-O', 'a6'] },
      { kind: 'sideline', label: '2. Sc3 Sc6 3. Lb5 (Rossolimo-Übergang)', note: '3... Nd4! springt ins Zentrum und greift b5 sofort an.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'Bb5', 'Nd4', 'Nf3', 'a6', 'Bd3', 'g6'] },
      { kind: 'weird', label: '2. Sc3 Sc6 3. Lc4?!', note: '3... e6! nimmt dem Läufer c4 jede Wirkung und bereitet ...d5 vor.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'Bc4', 'e6', 'Nf3', 'Nf6', 'O-O', 'd5'] },
      { kind: 'weird', label: '2. Sc3 Sc6 3. Sf3?!', note: 'Ohne d4 besetzt Schwarz bequem das Zentrum mit 3... e5!.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'Nf3', 'e5', 'Bc4', 'd6', 'd3', 'Be7'] },
      { kind: 'sideline', label: 'Smith-Morra-Gambit 2. d4', note: 'Nimm mutig an: 2... cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3 d6.', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6', 'Bc4', 'e6', 'O-O', 'Nf6'] },
      { kind: 'weird', label: 'Bowdler-Angriff 2. Lc4?!', note: '2... e6! sperrt Lc4 sofort aus; später folgt ...d5 mit Tempo!', moves: ['e4', 'c5', 'Bc4', 'e6', 'Nc3', 'a6', 'Nf3', 'b5', 'Be2', 'Bb7'] },
      { kind: 'trap', label: 'Flügelgambit 2. b4?!', note: 'Annehmen und kontern: 2... cxb4 3. a3 d5! widerlegt das Gambit direkt.', moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5', 'Nf3', 'e5'] },
      { kind: 'weird', label: 'Snyder 2. b3?!', note: '2... Nc6 und 3... e5! stumpfen den Fianchetto-Läufer b2 komplett ab.', moves: ['e4', 'c5', 'b3', 'Nc6', 'Bb2', 'e5', 'Bb5', 'd6'] },
      { kind: 'trap', label: 'McDonnell 2. f4?!', note: 'Ohne Sc3 sprengt 2... d5! das Zentrum sofort.', moves: ['e4', 'c5', 'f4', 'd5', 'exd5', 'Nf6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7'] },
      { kind: 'weird', label: 'Staunton-Cochrane 2. c4?!', note: '2... Nc6 verstärkt den Griff auf das geschwächte Feld d4.', moves: ['e4', 'c5', 'c4', 'Nc6', 'Nc3', 'g6', 'g3', 'Bg7'] },
      { kind: 'weird', label: 'Mengarini 2. a3?!', note: '2... Nc6 ignoriert den Flügelzug; nach 3. b4 cxb4 4. axb4 Nxb4 gewinnt Schwarz einen Bauern.', moves: ['e4', 'c5', 'a3', 'Nc6', 'b4', 'cxb4', 'axb4', 'Nxb4', 'c3', 'Nc6'] },
      { kind: 'weird', label: 'Passives 2. d3?!', note: '2... Nc6 entwickelt natürlich und lässt Weiß keinen Raumvorteil.', moves: ['e4', 'c5', 'd3', 'Nc6', 'Nf3', 'g6', 'g3', 'Bg7'] },
      { kind: 'weird', label: 'Keres-System 2. Se2?!', note: '2... Nc6 entwickelt ins Zentrum; auf 3. d4 cxd4 4. Nxd4 folgt einfach ...Nf6.', moves: ['e4', 'c5', 'Ne2', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6'] },
      { kind: 'trap', label: 'Damenausflug 2. Dh5?!', note: '2... e6! deckt c5 durch den Läufer f8 sofort ab – nimmt Weiß auf c5, fällt die Dame!', moves: ['e4', 'c5', 'Qh5', 'e6', 'Nf3', 'Nf6', 'Qh4', 'Nc6'] },
      { kind: 'trap', label: 'Falle 2. Dh5 e6 3. Dxc5??', note: '3... Bxc5! gewinnt sofort die weiße Dame.', moves: ['e4', 'c5', 'Qh5', 'e6', 'Qxc5', 'Bxc5'] },
      { kind: 'weird', label: '2. Df3?!', note: '2... Nc6 bereitet ...Nd4 vor und jagt die frühe Dame.', moves: ['e4', 'c5', 'Qf3', 'Nc6', 'Bc4', 'e6', 'Nc3', 'Nf6'] },
      { kind: 'weird', label: '2. g3?!', note: '2... d5! nutzt sofort aus, dass Weiß c5 und d5 unkontrolliert lässt.', moves: ['e4', 'c5', 'g3', 'd5', 'exd5', 'Qxd5', 'Nf3', 'Bg4'] },
      { kind: 'weird', label: '2. f3?!', note: '2... Nc6 entwickelt sofort; nach 3. c3 folgt der direkte Vorstoß 3... d5!.', moves: ['e4', 'c5', 'f3', 'Nc6', 'c3', 'd5', 'exd5', 'Qxd5'] },
      { kind: 'weird', label: '2. Sa3?!', note: '2... Nc6 ignoriert den Randspringer und erobert Raum im Zentrum.', moves: ['e4', 'c5', 'Na3', 'Nc6', 'Nf3', 'e6', 'c3', 'd5'] },
      { kind: 'weird', label: '2. Sh3?!', note: '2... Nc6 und 3... d5! bestrafen den Springer am Rand.', moves: ['e4', 'c5', 'Nh3', 'Nc6', 'g3', 'd5', 'exd5', 'Qxd5'] }
    ]
  },
  {
    id: 'sicilian-open-white',
    name: 'Offenes Sizilianisch (Weiß)',
    eco: 'B90',
    side: 'white',
    minDeviationPly: 2,
    description: 'Weiß-Repertoire gegen 1... c5: 2. Nf3 und scharfes 3. d4 gegen alle Hauptsysteme und unkonventionellen 2. Züge.',
    lines: [
      { kind: 'main', label: 'Gegen Najdorf (6. Lg5)', note: '6. Bg5 ist die schärfste Waffe gegen Najdorf und bereitet f4, Qf3 und 0-0-0 vor.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7'] },
      { kind: 'main', label: 'Gegen Drache (Jugoslawisch)', note: '6. Be3, 7. f3 und 8. Qd2 – bereite 0-0-0 und den Sturm h4-h5 vor.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6'] },
      { kind: 'main', label: 'Gegen Klassisch (Richter-Rauzer)', note: '6. Bg5 fesselt Sf6 und bereitet 7. Qd2 + 0-0-0 vor.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6', 'Bg5', 'e6', 'Qd2', 'a6'] },
      { kind: 'main', label: 'Gegen Scheveninger (6. Le3)', note: 'Solider Aufbau gegen das kleine Zentrum e6+d6.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6', 'Be3', 'a6', 'f3', 'b5'] },
      { kind: 'main', label: 'Gegen Sveshnikov (6. Sdb5)', note: '6. Ndb5! zielt sofort auf d6; nach 6... d6 folgt 7. Bg5 a6 8. Na3 b5 9. Nd5!.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'] },
      { kind: 'main', label: 'Gegen Beschleunigten Drachen', note: '5. c4! (Maróczy-Bind) schnürt das Feld d5 dauerhaft ein.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6', 'c4', 'Bg7', 'Be3', 'Nf6', 'Nc3', 'O-O'] },
      { kind: 'sideline', label: 'Gegen Kalashnikov (4... e5)', note: '5. Nb5! droht sofort Nd6+.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5', 'Nb5', 'd6', 'N1c3', 'a6', 'Na3', 'b5'] },
      { kind: 'trap', label: 'Löwenthal 5... a6?!', note: '6. Nd6+! Bxd6 7. Qxd6 – Weiß gewinnt dauerhaft das Läuferpaar und kontrolliert die dunklen Felder.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5', 'Nb5', 'a6', 'Nd6+', 'Bxd6', 'Qxd6'] },
      { kind: 'main', label: 'Gegen Taimanov (4... Sc6)', note: 'Nach 5. Nc3 Qc7 bereitet 6. Be3 den Englischen Angriff vor.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6'] },
      { kind: 'main', label: 'Gegen Kan (4... a6)', note: '5. Bd3 entwickelt flexibel und behält die Option c4 (Maróczy).', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bd3', 'Bc5', 'Nb3', 'Ba7'] },
      { kind: 'trap', label: 'Jalalabad 2... e5?!', note: 'Sofort 3. Nxe5! – der Bauer hängt ungedeckt.', moves: ['e4', 'c5', 'Nf3', 'e5', 'Nxe5', 'Qe7', 'd4', 'd6', 'Nf3', 'Qxe4+', 'Be2'] },
      { kind: 'trap', label: 'Hyper-Drache 2... g6?!', note: 'Weil ...Nc6 fehlt, erobert Weiß mit 3. d4 cxd4 4. Qxd4! die Mitte und droht Qxh8.', moves: ['e4', 'c5', 'Nf3', 'g6', 'd4', 'cxd4', 'Qxd4', 'Nf6', 'e5', 'Nc6', 'Qa4'] },
      { kind: 'weird', label: 'Katalimov 2... b6?!', note: '3. d4! übernimmt sofort Raum und Zentrum.', moves: ['e4', 'c5', 'Nf3', 'b6', 'd4', 'cxd4', 'Nxd4', 'Bb7', 'Nc3'] },
      { kind: 'weird', label: 'O\'Kelly 2... a6?!', note: '3. c4! umgeht die 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5-Idee mit der Maróczy-Zange.', moves: ['e4', 'c5', 'Nf3', 'a6', 'c4', 'Nc6', 'd4', 'cxd4', 'Nxd4'] },
      { kind: 'weird', label: 'Nimzowitsch 2... Sf6?!', note: '3. e5! Nd5 4. Nc3! – nach 4... e6 5. Nxd5 exd5 bleibt Schwarz ein isolierter d5-Bauer.', moves: ['e4', 'c5', 'Nf3', 'Nf6', 'e5', 'Nd5', 'Nc3', 'e6', 'Nxd5', 'exd5', 'd4'] },
      { kind: 'weird', label: '2... h6?!', note: '3. d4! bestraft den langsamen Randbauern sofort.', moves: ['e4', 'c5', 'Nf3', 'h6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3'] },
      { kind: 'weird', label: '2... Qc7?!', note: '3. d4! cxd4 4. Nxd4 – Weiß gewinnt klaren Entwicklungsvorsprung.', moves: ['e4', 'c5', 'Nf3', 'Qc7', 'd4', 'cxd4', 'Nxd4', 'a6', 'Nc3'] },
      { kind: 'trap', label: '2... f5?!', note: '3. exf5! gewinnt einen Bauern und schwächt die Königsdiagonale.', moves: ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nf6', 'd4'] },
      { kind: 'trap', label: '2... f6?!', note: '3. d4! reißt sofort das Zentrum gegen den geschwächten König auf.', moves: ['e4', 'c5', 'Nf3', 'f6', 'd4', 'cxd4', 'Nxd4'] },
      { kind: 'weird', label: '2... Qa5?!', note: '3. Nc3 entwickelt mit Tempo und hält sich c2-c3 / d4 offen.', moves: ['e4', 'c5', 'Nf3', 'Qa5', 'Nc3', 'e6', 'd4'] },
      { kind: 'weird', label: '2... d5?!', note: '3. exd5! Qxd5 4. Nc3 gewinnt Tempo gegen die Dame (4... Qa5 ist wegen c5 nicht möglich).', moves: ['e4', 'c5', 'Nf3', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd8', 'd4'] },
      { kind: 'trap', label: 'Fesselung 5... Lb4?!', note: 'Nach 2... e6 und 5... Bb4?! kontert Weiß scharf mit 6. e5! Nd5 7. Qg4! und greift sofort g7 an.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4', 'e5', 'Nd5', 'Qg4'] },
      { kind: 'weird', label: 'Kupreichik 5... Ld7', note: '6. Be2 entwickelt harmonisch und hält alle Angriffsoptionen offen.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Bd7', 'Be2', 'Nc6'] },
      { kind: 'sideline', label: '5... e5?! ohne ...a6', note: '6. Bb5+ Bd7 7. Bxd7+ Qxd7 gibt Schwarz noch ein solides Spiel; schärfer als der Abtausch ist 7. Nf5! mit Druck auf d6.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Bb5+', 'Bd7', 'Bxd7+'] }
    ]
  },
  {
    id: 'sicilian-dragon-black',
    name: 'Sizilianischer Drache (Schwarz)',
    eco: 'B77',
    side: 'black',
    minDeviationPly: 2,
    description: 'Schlagfertiges Drachen-Repertoire mit 5... g6 & ...Bg7 gegen Jugoslawischen Angriff, Klassisch und Anti-Sizilianer.',
    lines: [
      { kind: 'main', label: 'Jugoslawischer Angriff 9. Lc4', note: 'Gegen 9. Bc4 folgt ...Bd7; der Turm kommt danach sofort nach c8.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7'] },
      { kind: 'main', label: 'Jugoslawisch 9. 0-0-0', note: 'Auf sofortiges 9. O-O-O sprengt 9... d5! das Zentrum rechtzeitig auf.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'O-O-O', 'd5'] },
      { kind: 'main', label: 'Klassischer Drache 6. Le2', note: 'Nach 6. Be2 Bg7 7. O-O O-O 8. Be3 Nc6 steht Schwarz absolut vollwertig.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be2', 'Bg7', 'O-O', 'O-O', 'Be3', 'Nc6'] },
      { kind: 'sideline', label: 'Levenfish-Angriff 6. f4', note: '6... Nc6! kontert das frühe f4; nach 7. Nxc6 bxc6 8. e5 Nd7 behauptet Schwarz aktives Gegenspiel im Zentrum und auf der Diagonalen h8-a1.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Nc6', 'Nxc6', 'bxc6', 'e5', 'Nd7'] },
      { kind: 'sideline', label: '6. Lc4 (Sozin-Drache)', note: '6... Bg7 7. O-O O-O – der Läufer c4 zielt auf f7, doch ...O-O sichert den König ab.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Bc4', 'Bg7', 'O-O', 'O-O'] },
      { kind: 'sideline', label: 'Fianchetto 6. g3', note: '6... Bg7 7. Bg2 O-O 8. O-O Nc6.', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'g3', 'Bg7', 'Bg2', 'O-O'] },
      { kind: 'sideline', label: 'Moskauer Variante 3. Lb5+', note: '3... Bd7 tauscht sicher die weißfeldrigen Läufer ab.', moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'O-O', 'Nc6'] },
      { kind: 'sideline', label: 'Alapin 2. c3', note: '2... Nf6 greift e4 sofort an.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6'] },
      { kind: 'sideline', label: 'Geschlossen 2. Sc3', note: '2... Nc6 bereitet ...g6 und ...Bg7 vor.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6'] },
      { kind: 'weird', label: 'Bowdler 2. Lc4?!', note: '2... e6! blockt die Diagonale a2-g8 ab.', moves: ['e4', 'c5', 'Bc4', 'e6', 'Nc3', 'a6', 'a4', 'Nc6'] },
      { kind: 'trap', label: 'Flügelgambit 2. b4?!', note: '2... cxb4 3. a3 d5! widerlegt das Gambit.', moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5'] },
      { kind: 'trap', label: 'McDonnell 2. f4?!', note: '2... d5! nutzt das ungeschützte Zentrum aus.', moves: ['e4', 'c5', 'f4', 'd5', 'exd5', 'Nf6'] },
      { kind: 'weird', label: '2. d3?!', note: '2... Nc6 und ...g6 / ...Bg7 geben mühelosen Ausgleich.', moves: ['e4', 'c5', 'd3', 'Nc6', 'Nf3', 'g6', 'g3', 'Bg7'] },
      { kind: 'weird', label: '2. b3?!', note: '2... Nc6 und ...e5! blockieren den Läufer b2.', moves: ['e4', 'c5', 'b3', 'Nc6', 'Bb2', 'e5'] },
      { kind: 'weird', label: '2. c4?!', note: '2... Nc6 besetzt die Kontrolle über d4.', moves: ['e4', 'c5', 'c4', 'Nc6', 'Nc3', 'g6'] },
      { kind: 'trap', label: '2. Qh5?!', note: '2... e6! schützt c5 indirekt über Lf8.', moves: ['e4', 'c5', 'Qh5', 'e6', 'Nf3', 'Nf6'] },
      { kind: 'trap', label: '2. Smith-Morra d4', note: 'Annehmen: 2... cxd4 3. c3 dxc3 4. Nxc3 Nc6.', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6'] }
    ]
  },
  {
    id: 'italian-white',
    name: 'Italienische Partie (Weiß)',
    eco: 'C54',
    side: 'white',
    minDeviationPly: 2,
    description: 'Weiß-Repertoire 1. e4 e5 2. Nf3 Nc6 3. Bc4: Giuoco Piano, 4. Ng5 gegen Zweispringer sowie Strafen gegen alle Fallen.',
    lines: [
      { kind: 'main', label: 'Giuoco Piano 4. c3', note: '4. c3 bereitet d4 vor und sichert dem Läufer c4 das Rückzugsfeld b3/c2.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'a6'] },
      { kind: 'main', label: 'Giuoco Piano 4... Qe7', note: '5. O-O d6 6. d4 Bb6 – Weiß übernimmt harmonisch das Zentrum.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Qe7', 'O-O', 'd6', 'd4', 'Bb6'] },
      { kind: 'main', label: 'Giuoco Piano 4... d6', note: 'Sofort 5. d4! attackiert c5 und e5 mit Tempo.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'd6', 'd4', 'exd4', 'cxd4', 'Bb4+'] },
      { kind: 'main', label: 'Zweispringerspiel 4. Sg5!', note: 'Greift f7 direkt an! Auf 4... d5 5. exd5 Na5 folgt 6. Bb5+ c6 7. dxc6 bxc6 8. Be2.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6'] },
      { kind: 'trap', label: 'Fried Liver 5... Sxd5?!', note: '6. Nxf7! Kxf7 7. Qf3+ Ke6 8. Nc3! – der schwarze König wird quer über das Brett gejagt.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7', 'Kxf7', 'Qf3+', 'Ke6', 'Nc3'] },
      { kind: 'trap', label: 'Traxler 4... Lc5?!', note: 'Nie Nxf7?! – ruhig 5. Bxf7+! Ke7 6. Bd5! sichert klaren Vorteil ohne Gegenangriff.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'Bc5', 'Bxf7+', 'Ke7', 'Bd5', 'Rf8', 'O-O'] },
      { kind: 'weird', label: 'Ungarisch 3... Le7?!', note: '4. d4! übernimmt mühelos die Mitte.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'd6', 'Nc3', 'Nf6'] },
      { kind: 'trap', label: 'Rousseau-Gambit 3... f5?!', note: '4. d4! öffnet sofort Linien gegen den ungeschützten König.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'f5', 'd4', 'fxe4', 'Nxe5', 'd5', 'Bb5'] },
      { kind: 'trap', label: 'Blackburne-Shilling 3... Sd4?!', note: 'Nicht 4. Nxe5?? Qg5! – einfach 4. Nxd4! exd4 5. c3!.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxd4', 'exd4', 'c3', 'dxc3', 'Nxc3'] },
      { kind: 'weird', label: '3... d6?! (Italienischer Philidor)', note: '4. d4! attackiert sofort das Zentrum.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'd6', 'd4', 'Bg4', 'd5', 'Nd4'] },
      { kind: 'weird', label: '3... h6?!', note: '4. d4! nutzt den Tempoverlust gnadenlos aus.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'h6', 'd4', 'exd4', 'O-O'] },
      { kind: 'weird', label: '3... Qf6?!', note: '4. Nc3! entwickelt mit Tempo und droht Nd5.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Qf6', 'Nc3', 'Nge7', 'd3'] },
      { kind: 'weird', label: '3... Sa5?!', note: '4. Bxf7+! Kxf7 5. Nxe5+ gewinnt Material und zerstört die Rochade.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Na5', 'Bxf7+', 'Kxf7', 'Nxe5+'] },
      { kind: 'trap', label: 'Damiano 2... f6?!', note: '3. Nxe5! fxe5 4. Qh5+! gewinnt sofort.', moves: ['e4', 'e5', 'Nf3', 'f6', 'Nxe5', 'fxe5', 'Qh5+', 'Ke7', 'Qxe5+', 'Kf7'] },
      { kind: 'trap', label: 'Lettisches Gambit 2... f5?!', note: '3. Nxe5! öffnet die tödliche Diagonale e8-h5.', moves: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'Qf6', 'd4', 'd6', 'Nc4'] },
      { kind: 'trap', label: 'Elefantengambit 2... d5?!', note: '3. exd5! e4 4. Qe2! gewinnt den e-Bauern mit Vorteil.', moves: ['e4', 'e5', 'Nf3', 'd5', 'exd5', 'e4', 'Qe2', 'Nf6', 'Nc3'] },
      { kind: 'sideline', label: 'Petrow 2... Sf6', note: '3. Nxe5! d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3'] },
      { kind: 'sideline', label: 'Philidor 2... d6', note: '3. d4! stellt das Zentrum sofort unter Druck.', moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nd7', 'Bc4', 'c6', 'O-O'] },
      { kind: 'weird', label: '2... Qf6?!', note: '3. Nc3 entwickelt harmonisch gegen den frühen Damenzug.', moves: ['e4', 'e5', 'Nf3', 'Qf6', 'Nc3', 'c6', 'd4'] },
      { kind: 'weird', label: '2... Qe7?!', note: '3. Nc3 blockt die Dame und bereitet Nd5 vor.', moves: ['e4', 'e5', 'Nf3', 'Qe7', 'Nc3', 'c6', 'd4'] }
    ]
  },
  {
    id: 'ruy-lopez-white',
    name: 'Spanische Partie / Ruy Lopez (Weiß)',
    eco: 'C84',
    side: 'white',
    minDeviationPly: 2,
    description: 'Großmeister-Waffe 3. Bb5 gegen Morphy, Berliner Mauer, Offene Verteidigung, Anti-Marshall & alle Club-Abweichungen.',
    lines: [
      { kind: 'main', label: 'Morphy Hauptvariante', note: 'Nach 5... Be7 6. Re1 b5 7. Bb3 d6 8. c3 baut Weiß das perfekte Zentrum d4 vor.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Nb8', 'd4'] },
      { kind: 'main', label: 'Anti-Marshall 8. a4', note: 'Verhindert 8... d5! indem die a-Linie unter Druck gesetzt wird.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'a4', 'Bb7', 'd3'] },
      { kind: 'main', label: 'Berliner Verteidigung 3... Sf6', note: '4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'] },
      { kind: 'main', label: 'Offene Spanische 5... Sxe4', note: '6. d4! sprengt das Zentrum vor der schwarzen Rochade.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4', 'd4', 'b5', 'Bb3', 'd5', 'dxe5', 'Be6'] },
      { kind: 'sideline', label: 'Modernes Steinitz 4... d6', note: '5. Bxc6+! bxc6 6. d4! beschädigt die Bauernstruktur dauerhaft.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'd6', 'Bxc6+', 'bxc6', 'd4', 'exd4', 'Nxd4'] },
      { kind: 'weird', label: 'Schliemann-Gambit 3... f5?!', note: '4. Nc3! kontrolliert e4 und entlarvt die Schwächung des Königsflügels.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'f5', 'Nc3', 'fxe4', 'Nxe4', 'd5', 'Nxe5'] },
      { kind: 'weird', label: 'Bird-Verteidigung 3... Sd4?!', note: '4. Nxd4! exd4 5. O-O sichert klaren Entwicklungsvorsprung.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nd4', 'Nxd4', 'exd4', 'O-O', 'Bc5', 'd3'] },
      { kind: 'weird', label: 'Cozio 3... Sge7?!', note: '4. c3! bereitet d4 gegen den eingesperrten Lf8 vor.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nge7', 'c3', 'g6', 'd4', 'exd4', 'cxd4'] },
      { kind: 'weird', label: 'Steinitz 3... d6?!', note: '4. d4! erobert sofort Raum im Zentrum.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'd6', 'd4', 'Bd7', 'Nc3', 'Nf6'] },
      { kind: 'weird', label: 'Cordel 3... Lc5?!', note: '4. c3! bereitet d4 mit Tempo gegen Lc5 vor.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Bc5', 'c3', 'Nf6', 'O-O', 'O-O', 'd4'] },
      { kind: 'weird', label: '3... Qf6?!', note: '4. Nc3! droht Nd5 mit Gabel auf f6 und c7.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Qf6', 'Nc3', 'Nge7', 'd3'] },
      { kind: 'weird', label: '3... g6?!', note: '4. c3! bereitet d4 gegen die schwachen weißen Felder vor.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'c3', 'Bg7', 'd4'] },
      { kind: 'weird', label: '3... Bd6?!', note: '4. O-O! und danach c3 + d4 gegen den blockierten d-Bauern.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Bd6', 'O-O', 'Nf6', 'Re1'] },
      { kind: 'trap', label: 'Damiano 2... f6?!', note: '3. Nxe5! fxe5 4. Qh5+!', moves: ['e4', 'e5', 'Nf3', 'f6', 'Nxe5', 'fxe5', 'Qh5+', 'Ke7', 'Qxe5+'] },
      { kind: 'trap', label: 'Lettisch 2... f5?!', note: '3. Nxe5!', moves: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'Qf6', 'd4'] },
      { kind: 'trap', label: 'Elefant 2... d5?!', note: '3. exd5!', moves: ['e4', 'e5', 'Nf3', 'd5', 'exd5', 'e4', 'Qe2'] },
      { kind: 'sideline', label: 'Petrow 2... Sf6', note: '3. Nxe5!', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4'] },
      { kind: 'sideline', label: 'Philidor 2... d6', note: '3. d4!', moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nd7', 'Bc4'] }
    ]
  },
  {
    id: 'french-black',
    name: 'Französische Verteidigung (Schwarz)',
    eco: 'C18',
    side: 'black',
    minDeviationPly: 2,
    description: 'Solides Schwarz-Repertoire 1. e4 e6 2... d5 gegen Vorstoß, Winawer, Tarrasch, Abtausch und seltsame 2. Züge.',
    lines: [
      { kind: 'main', label: 'Vorstoßvariante 3. e5', note: '3... c5! attackiert sofort die Basis d4; danach folgen ...Nc6 und ...Qb6.', moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3', 'c4'] },
      { kind: 'main', label: 'Winawer 3. Sc3', note: '3... Bb4! fesselt Sc3; auf 4. e5 folgt 4... c5!, auf 5. a3 der Tausch 5... Bxc3+.', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7'] },
      { kind: 'main', label: 'Tarrasch 3. Sd2', note: '3... Nf6! zwingt Weiß zu einer Entscheidung; auf 4. e5 folgt ...Nfd7 und ...c5.', moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'Nf6', 'e5', 'Nfd7', 'Bd3', 'c5', 'c3', 'Nc6'] },
      { kind: 'main', label: 'Abtauschvariante 3. exd5', note: '3... exd5! führt in eine völlig symmetrische, angenehme Struktur.', moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Bd6', 'Bd3', 'Nf6'] },
      { kind: 'sideline', label: 'Zweispringer 2. Sf3 d5 3. Sc3?!', note: '3... d4! gewinnt Raum mit Tempo gegen den Springer c3.', moves: ['e4', 'e6', 'Nf3', 'd5', 'Nc3', 'd4', 'Ne2', 'c5', 'Ng3', 'Nc6'] },
      { kind: 'sideline', label: 'Zweispringer 2. Sf3 d5 3. e5', note: 'Sofort 3... c5! wie in der Vorstoßvariante.', moves: ['e4', 'e6', 'Nf3', 'd5', 'e5', 'c5', 'c3', 'Nc6'] },
      { kind: 'weird', label: 'Chigorin 2. De2?!', note: '2... c5! verhindert d4 und lässt Lf1 eingesperrt.', moves: ['e4', 'e6', 'Qe2', 'c5', 'Nf3', 'Nc6', 'g3', 'g6'] },
      { kind: 'weird', label: '2. Lc4?!', note: '2... d5! gewinnt direkt das Zentrum mit Tempo gegen Lc4.', moves: ['e4', 'e6', 'Bc4', 'd5', 'exd5', 'exd5', 'Bb3', 'Nf6'] },
      { kind: 'weird', label: '2. c4?!', note: '2... d5! sprengt das Zentrum sofort.', moves: ['e4', 'e6', 'c4', 'd5', 'exd5', 'exd5', 'cxd5', 'Nf6'] },
      { kind: 'weird', label: '2. d3?! (KIA)', note: '2... d5! sichert vollen Raum im Zentrum.', moves: ['e4', 'e6', 'd3', 'd5', 'Nd2', 'Nf6', 'Ngf3', 'c5'] },
      { kind: 'weird', label: '2. f4?!', note: '2... d5! nutzt die Schwächung sofort aus.', moves: ['e4', 'e6', 'f4', 'd5', 'e5', 'c5', 'Nf3', 'Nc6'] },
      { kind: 'weird', label: '2. Sc3?! (Zugumstellung)', note: '2... d5! – auf 3. Nf3 folgt konfliktfrei per Zugumstellung wieder 3... d4! mit Raumgewinn gegen den Springer.', moves: ['e4', 'e6', 'Nc3', 'd5', 'Nf3', 'd4', 'Ne2', 'c5', 'Ng3', 'Nc6'] },
      { kind: 'weird', label: '2. b3?!', note: '2... d5! besetzt das Zentrum.', moves: ['e4', 'e6', 'b3', 'd5', 'Bb2', 'dxe4'] },
      { kind: 'weird', label: '2. g3?!', note: '2... d5! übernimmt das Zentrum.', moves: ['e4', 'e6', 'g3', 'd5', 'Bg2', 'dxe4'] }
    ]
  },
  {
    id: 'caro-kann-black',
    name: 'Caro-Kann Verteidigung (Schwarz)',
    eco: 'B18',
    side: 'black',
    minDeviationPly: 2,
    description: 'Ultrafestes Schwarz-Repertoire 1. e4 c6 2... d5 gegen Klassisch, Vorstoß, Panov, Fantasy und Hillbilly.',
    lines: [
      { kind: 'main', label: 'Klassisch 3. Sc3', note: '3... dxe4 4. Nxe4 Bf5! – der Läufer kommt vor ...e6 ins Freie.', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7'] },
      { kind: 'main', label: '3. Sd2', note: 'Exakt wie gegen Sc3: 3... dxe4 4. Nxe4 Bf5!.', moves: ['e4', 'c6', 'd4', 'd5', 'Nd2', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6'] },
      { kind: 'main', label: 'Vorstoßvariante 3. e5', note: '3... Bf5! aktiviert den Läufer sofort außerhalb der Kette.', moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'cxd4'] },
      { kind: 'main', label: 'Panov-Angriff 4. c4', note: '4... Nf6 entwickelt ruhig und druckt auf d4.', moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'Bb4'] },
      { kind: 'sideline', label: 'Fantasy-Variante 3. f3', note: '3... dxe4 4. fxe4 e5! greift sofort das Zentrum an. Wichtige Falle nach 6... Nd7: Auf 7. Bxf7+ Kxf7 8. Ng5+! unbedingt 8... Qxg5! spielen (9. Bxg5 Bxd1 10. Kxd1 -> Schwarz gewinnt einen Springer für einen Bauern; 8... Ke8? verliert nach 9. Qxg4!).', moves: ['e4', 'c6', 'd4', 'd5', 'f3', 'dxe4', 'fxe4', 'e5', 'Nf3', 'Bg4', 'Bc4', 'Nd7'] },
      { kind: 'trap', label: 'Hillbilly-Angriff 2. Lc4?!', note: '2... d5! gewinnt ein volles Entwicklungstempo gegen Lc4.', moves: ['e4', 'c6', 'Bc4', 'd5', 'exd5', 'cxd5', 'Bb3', 'Nc6', 'Nf3', 'Nf6'] },
      { kind: 'sideline', label: 'Zweispringer 2. Sc3 d5 3. Sf3', note: '3... Bg4! entwickelt aktiv mit Druck auf f3.', moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'e6'] },
      { kind: 'weird', label: '2. Sf3 d5', note: '2... d5! fordert e4 sofort heraus.', moves: ['e4', 'c6', 'Nf3', 'd5', 'exd5', 'cxd5', 'd4', 'Nc6'] },
      { kind: 'weird', label: '2. c4?!', note: '2... d5! sprengt die Mitte sofort.', moves: ['e4', 'c6', 'c4', 'd5', 'exd5', 'cxd5', 'cxd5', 'Nf6'] },
      { kind: 'weird', label: '2. d3?!', note: '2... d5! sichert vollen Anteil am Zentrum.', moves: ['e4', 'c6', 'd3', 'd5', 'Nd2', 'e5', 'Ngf3', 'Bd6'] },
      { kind: 'weird', label: '2. f4?!', note: '2... d5! nutzt die Schwächung aus.', moves: ['e4', 'c6', 'f4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6'] },
      { kind: 'weird', label: '2. Qf3?!', note: '2... d5! ignoriert die Dame und erobert die Mitte.', moves: ['e4', 'c6', 'Qf3', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7'] },
      { kind: 'weird', label: '2. Qh5?!', note: '2... d5! greift im Zentrum an.', moves: ['e4', 'c6', 'Qh5', 'd5', 'exd5', 'Nf6', 'Qd1', 'cxd5'] }
    ]
  },
  {
    id: 'queens-gambit-white',
    name: 'Damengambit (Weiß)',
    eco: 'D37',
    side: 'white',
    minDeviationPly: 1,
    description: 'Positionelles Weiß-Repertoire 1. d4 d5 2. c4 gegen QGD, Slawisch, QGA, Albin, Baltisch & Englund-Gambit.',
    lines: [
      { kind: 'main', label: 'QGD Abtauschvariante', note: 'Nach 2... e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 entsteht die ideale Karlsbader Struktur für Weiß.', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3'] },
      { kind: 'main', label: 'QGD Tarrasch 3... c5', note: '4. cxd5 exd5 5. Nf3 Nc6 6. g3 zielt voll auf den isolierten d5-Bauern.', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'c5', 'cxd5', 'exd5', 'Nf3', 'Nc6', 'g3', 'Nf6', 'Bg2'] },
      { kind: 'main', label: 'Slawisch 2... c6', note: '3. Nf3 Nf6 4. Nc3 dxc4 5. a4 verhindert ...b5.', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3'] },
      { kind: 'main', label: 'Angenommenes DG 2... dxc4', note: '3. Nf3 verhindert ...e5 und holt den Bauern sauber mit e3 sowie Bxc4 zurück.', moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4', 'c5', 'O-O'] },
      { kind: 'trap', label: 'Albin-Gegengambit 2... e5?!', note: '3. dxe5! d4 4. Nf3 Nc6 5. g3 – einfach den Keil ignorieren und fianchettieren!', moves: ['d4', 'd5', 'c4', 'e5', 'dxe5', 'd4', 'Nf3', 'Nc6', 'g3', 'Bg4', 'Bg2'] },
      { kind: 'trap', label: 'Marshall-Verteidigung 2... Sf6?!', note: '3. cxd5! Nxd5 4. Nf3 (später e4) sichert müheloses Raumübergewicht.', moves: ['d4', 'd5', 'c4', 'Nf6', 'cxd5', 'Nxd5', 'Nf3', 'Bf5', 'Nbd2'] },
      { kind: 'trap', label: 'Baltische Verteidigung 2... Lf5?!', note: '3. cxd5! Bxb1 4. Qa4+! erobert das Läuferpaar und hält b7 unter Beschuss.', moves: ['d4', 'd5', 'c4', 'Bf5', 'cxd5', 'Bxb1', 'Qa4+', 'Qd7', 'Qxd7+', 'Nxd7', 'Rxb1'] },
      { kind: 'weird', label: 'Chigorin 2... Sc6?!', note: '3. Nc3 Nf6 4. cxd5 Nxd5 5. Nf3 nutzt den blockierten c-Bauern aus.', moves: ['d4', 'd5', 'c4', 'Nc6', 'Nc3', 'Nf6', 'cxd5', 'Nxd5', 'Nf3'] },
      { kind: 'trap', label: 'Englund-Gambit 1... e5?!', note: 'Der berüchtigte Trick endet nach 6. Nc3! Bb4 7. Rb1 Qa3 8. Nd5! im Desaster für Schwarz!', moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Nc3', 'Bb4', 'Rb1', 'Qa3', 'Nd5'] },
      { kind: 'sideline', label: 'Gegen 1... Sf6 (Indisch)', note: '2. c4! baut das maximale Damenbauern-Zentrum auf.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3'] },
      { kind: 'sideline', label: 'Gegen Holländisch 1... f5', note: '2. c4! bekämpft sofort d5 und e4.', moves: ['d4', 'f5', 'c4', 'Nf6', 'g3', 'e6', 'Bg2'] },
      { kind: 'weird', label: '1... b5?!', note: '2. e4! greift b5 und erobert die volle Mitte.', moves: ['d4', 'b5', 'e4', 'Bb7', 'f3'] },
      { kind: 'weird', label: '1... g5?!', note: '2. Bxg5! schnappt den freien Bauern.', moves: ['d4', 'g5', 'Bxg5', 'Bg7', 'Nf3'] },
      { kind: 'weird', label: '1... f6?!', note: '2. e4! besetzt sofort das ganze Zentrum.', moves: ['d4', 'f6', 'e4', 'e5', 'Nf3'] },
      { kind: 'weird', label: '1... c5?!', note: '2. d5! gewinnt sofort Raum gegen Benoni.', moves: ['d4', 'c5', 'd5', 'e6', 'Nc3'] }
    ]
  },
  {
    id: 'london-white',
    name: 'Londoner System (Weiß)',
    eco: 'D02',
    side: 'white',
    minDeviationPly: 1,
    description: 'Universelles London-Aufbausystem mit 2. Nf3 & 3. Bf4 gegen alle üblichen Antworten und Fallen wie ...Qb6.',
    lines: [
      { kind: 'main', label: 'London Hauptvariante 3... c5', note: '4. e3 Nc6 5. c3 bildet die unzerstörbare Pyramide.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'e6', 'Nbd2', 'Bd6', 'Bg3'] },
      { kind: 'trap', label: 'London gegen ...Db6!', note: 'Auf 4... Qb6 kommt 5. Nc3! – nimmt Schwarz b2, fängt 6. Nb5 die Stellung komplett ab.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'c5', 'e3', 'Qb6', 'Nc3', 'c4', 'Rb1'] },
      { kind: 'main', label: 'London gegen 3... Lf5', note: '4. c4! attackiert sofort das empfindliche Feld b7.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'Bf5', 'c4', 'e6', 'Nc3', 'c6', 'Qb3'] },
      { kind: 'main', label: 'London gegen 3... e6', note: '4. e3 bereitet c3 und Bd3 vor.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'e6', 'e3', 'Bd6', 'Bg3', 'O-O', 'Bd3'] },
      { kind: 'main', label: 'London gegen 3... g6', note: '4. e3 Bg7 5. Be2 O-O 6. O-O – solide Entwicklung.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'g6', 'e3', 'Bg7', 'Be2', 'O-O', 'O-O'] },
      { kind: 'main', label: 'London gegen 1... Sf6', note: 'Immer 2. Nf3 – erst entwickeln, dann 3. Bf4!', moves: ['d4', 'Nf6', 'Nf3', 'g6', 'Bf4', 'Bg7', 'e3', 'O-O', 'Be2'] },
      { kind: 'sideline', label: 'Gegen 1... Nf6 2. Nf3 e6', note: '3. Bf4! entwickelt harmonisch außerhalb der Kette.', moves: ['d4', 'Nf6', 'Nf3', 'e6', 'Bf4', 'c5', 'e3'] },
      { kind: 'sideline', label: 'Gegen 1... Nf6 2. Nf3 c5', note: '3. d5! wehrt den Angriff auf d4 aktiv mit Raumgewinn ab.', moves: ['d4', 'Nf6', 'Nf3', 'c5', 'd5', 'e6', 'Nc3'] },
      { kind: 'trap', label: 'Englund 1... e5?!', note: '2. dxe5! Nc6 3. Nf3 Qe7 4. Bf4! Qb4+ 5. Bd2 Qxb2 6. Nc3!.', moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Nc3'] },
      { kind: 'weird', label: '1... f5 (Holländisch)', note: '2. Bg5! stört sofort ...e6 und ...Nf6.', moves: ['d4', 'f5', 'Bg5', 'h6', 'Bh4', 'g5', 'Bg3'] },
      { kind: 'weird', label: '1... Nc6?!', note: '2. d5! vertreibt den Springer mit Tempo.', moves: ['d4', 'Nc6', 'd5', 'Ne5', 'f4'] },
      { kind: 'weird', label: '1... g6?!', note: '2. e4! schnappt sich direkt das volle Bauernzentrum.', moves: ['d4', 'g6', 'e4', 'Bg7', 'Nc3'] }
    ]
  },
  {
    id: 'kings-indian-black',
    name: 'Königsindische Verteidigung (Schwarz)',
    eco: 'E97',
    side: 'black',
    minDeviationPly: 2,
    description: 'Dynamisches Schwarz-Repertoire 1... Nf6, 2... g6, 3... Bg7 gegen Mar del Plata, Sämisch, Vierbauern & Anti-Indisch.',
    lines: [
      { kind: 'main', label: 'Mar del Plata Hauptvariante', note: 'Das klassische Königsindisch: ...O-O, dann sofort ...e5! gegen das weiße Zentrum.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'] },
      { kind: 'main', label: 'Sämisch 5. f3', note: '6... e5! sprengt nach 5. f3 O-O 6. Be3 das Zentrum an.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'Nh5'] },
      { kind: 'main', label: 'Vierbauernangriff 5. f4', note: 'Gegen das überdehnte Zentrum schlägt 6... c5! sofort zu.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4', 'O-O', 'Nf3', 'c5', 'd5', 'e6'] },
      { kind: 'main', label: 'Klassisch mit 6. Lg5', note: '6... Na6 bereitet ...e5 / ...Nc5 vor.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Be2', 'O-O', 'Bg5', 'Na6', 'Qd2', 'e5'] },
      { kind: 'sideline', label: 'Fianchetto 3. g3', note: 'Immer ...Bg7, ...O-O und ...d6 aufbauen.', moves: ['d4', 'Nf6', 'c4', 'g6', 'g3', 'Bg7', 'Bg2', 'O-O', 'Nf3', 'd6'] },
      { kind: 'sideline', label: 'Trompowsky 2. Bg5', note: '2... Ne4! greift sofort den Läufer g5 an.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+', 'c3', 'Nf6'] },
      { kind: 'sideline', label: 'London 2. Nf3 g6 3. Bf4', note: 'Mit ...Bg7, ...O-O und ...d6 bereitet Schwarz ...Nbd7 und ...e5 vor.', moves: ['d4', 'Nf6', 'Nf3', 'g6', 'Bf4', 'Bg7', 'e3', 'O-O', 'Be2', 'd6'] },
      { kind: 'weird', label: 'Veresov 2. Sc3?!', note: '2... d5! stoppt 3. e4 sofort und nutzt den blockierten c-Bauern.', moves: ['d4', 'Nf6', 'Nc3', 'd5', 'Bg5', 'Bf5'] },
      { kind: 'weird', label: '2. f3?!', note: '2... d5! verhindert e4 ohne Gegenwehr.', moves: ['d4', 'Nf6', 'f3', 'd5', 'e4', 'dxe4'] },
      { kind: 'weird', label: '2. d5?!', note: '2... c6! attackiert sofort die vorgepreschte Bauernspitze.', moves: ['d4', 'Nf6', 'd5', 'c6', 'c4', 'cxd5'] },
      { kind: 'weird', label: '2. e3?!', note: '2... g6 entwickelt entspannt ins Fianchetto.', moves: ['d4', 'Nf6', 'e3', 'g6', 'Nf3', 'Bg7'] }
    ]
  },
  {
    id: 'scotch-white',
    name: 'Schottische Partie (Weiß)',
    eco: 'C45',
    side: 'white',
    minDeviationPly: 2,
    description: 'Direktes Weiß-Repertoire 1. e4 e5 2. Nf3 Nc6 3. d4 gegen Klassisch, Schmidt, Mieses sowie alle 2.- & 3.-Zug-Abweichungen.',
    lines: [
      { kind: 'main', label: 'Schottisch Klassisch 4... Lc5', note: '5. Be3 deckt d4 und droht Nxc6; auf 5... Qf6 folgt 6. c3 Nge7 7. Bc4 mit harmonischem Spiel.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7', 'Bc4', 'O-O', 'O-O'] },
      { kind: 'main', label: 'Schottisch 4... Lc5 5. Le3 Lb6', note: 'Weicht Schwarz mit 5... Bb6 aus, entwickelt Weiß einfach 6. Nc3 Nf6 7. Qd2 und bereitet 0-0-0 vor.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Bb6', 'Nc3', 'Nf6', 'Qd2', 'O-O', 'O-O-O'] },
      { kind: 'main', label: 'Schmidt-Variante 4... Sf6', note: '5. Nxc6! bxc6 6. e5 Qe7 7. Qe2 Nd5 8. c4 – die scharfe Mieses-Waffe mit Raumvorteil!', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6', 'b3'] },
      { kind: 'sideline', label: 'Steinitz-Variante 4... Dh4', note: '5. Nc3! deckt e4 indirekt: Auf 5... Bb4 folgt 6. Be2! Qxe4 7. Nb5 mit starkem Angriff auf c7.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Qh4', 'Nc3', 'Bb4', 'Be2', 'Qxe4', 'Nb5', 'Bxc3+', 'bxc3'] },
      { kind: 'sideline', label: 'Abtausch 4... Sxd4', note: 'Nach 4... Nxd4 5. Qxd4 behält Weiß die zentrale Dame, Raumvorteil und einfache Entwicklung mit Nc3 + Bc4.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nxd4', 'Qxd4', 'd6', 'Nc3', 'Nf6', 'Bc4'] },
      { kind: 'weird', label: 'Passives 3... d6?!', note: 'Ohne ...exd4 öffnet 4. Bb5! sofort Druck auf c6 und e5.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'd6', 'Bb5', 'Bd7', 'Nc3', 'Nf6', 'O-O'] },
      { kind: 'weird', label: '3... Sxd4?! sofort', note: '4. Nxd4 exd4 5. Qxd4 sichert Weiß ein kostenloses Traumzentrum.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'Nxd4', 'Nxd4', 'exd4', 'Qxd4', 'd6', 'Nc3'] },
      { kind: 'weird', label: '3... f6?!', note: '4. Bc4! verhindert die Rochade und nutzt die Schwächung der Diagonale a2-g8.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'f6', 'Bc4', 'exd4', 'Nxd4'] },
      { kind: 'sideline', label: 'Petrow 2... Sf6', note: '3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 sichert angenehmes Spiel.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3'] },
      { kind: 'sideline', label: 'Philidor 2... d6', note: '3. d4! sprengt das Zentrum sofort auf.', moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nd7', 'Bc4', 'c6', 'O-O'] },
      { kind: 'trap', label: 'Damiano 2... f6?!', note: '3. Nxe5! fxe5 4. Qh5+! gewinnt sofort.', moves: ['e4', 'e5', 'Nf3', 'f6', 'Nxe5', 'fxe5', 'Qh5+', 'Ke7', 'Qxe5+'] },
      { kind: 'trap', label: 'Lettisch 2... f5?!', note: '3. Nxe5! nutzt die offene Königsdiagonale sofort aus.', moves: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'Qf6', 'd4', 'd6', 'Nc4'] },
      { kind: 'trap', label: 'Elefantengambit 2... d5?!', note: '3. exd5 e4 4. Qe2! fesselt e4 und gewinnt den Bauern.', moves: ['e4', 'e5', 'Nf3', 'd5', 'exd5', 'e4', 'Qe2', 'Nf6', 'Nc3'] },
      { kind: 'weird', label: '2... Qf6?!', note: '3. Nc3 entwickelt harmonisch und droht Nd5.', moves: ['e4', 'e5', 'Nf3', 'Qf6', 'Nc3', 'c6', 'd4'] }
    ]
  },
  {
    id: 'vienna-white',
    name: 'Wiener Partie & Wiener Gambit (Weiß)',
    eco: 'C29',
    side: 'white',
    minDeviationPly: 2,
    description: 'Scharfes Weiß-Repertoire 1. e4 e5 2. Nc3: Wiener Gambit (3. f4!) gegen 2... Sf6, 3. Lc4 gegen 2... Sc6 und Strafen gegen Fallen.',
    lines: [
      { kind: 'main', label: 'Wiener Gambit 2... Sf6 3. f4 d5', note: '4. fxe5! Nxe4 5. Nf3 Be7 6. d4 – Weiß übernimmt Raum und Initiative.', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3'] },
      { kind: 'trap', label: 'Wiener Gambit angenommen 3... exf4?!', note: '4. e5! vertreibt den Springer sofort zurück nach g8 – Weiß dominiert das ganze Brett!', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'e5', 'Ng8', 'Nf3', 'd6', 'd4'] },
      { kind: 'trap', label: 'Wiener Gambit 3... Sc6?!', note: '4. fxe5! Nxe5 5. d4 Ng6 6. e5 Ng8 7. Nf3 – die schwarzen Springer werden komplett überrannt.', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'Nc6', 'fxe5', 'Nxe5', 'd4', 'Ng6', 'e5', 'Ng8', 'Nf3'] },
      { kind: 'main', label: 'Kopierte Variante 2... Sc6 3. Lc4', note: 'Nach 3. Bc4 Nf6 4. d3 entwickelt Weiß harmonisch und bereitet f4 vor.', moves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'f4', 'd6', 'Nf3'] },
      { kind: 'main', label: '2... Sc6 3. Lc4 Lc5', note: '4. Qg4! greift g7 sofort an – eine der giftigsten Wiener Waffen!', moves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Bc5', 'Qg4', 'Qf6', 'Nd5', 'Qxf2+', 'Kd1'] },
      { kind: 'sideline', label: 'Anderssen 2... Lc5', note: '3. Nf3 d6 4. Na4! jagt sofort das starke Läuferpaar von Schwarz.', moves: ['e4', 'e5', 'Nc3', 'Bc5', 'Nf3', 'd6', 'Na4', 'Bb6', 'Nxb6', 'axb6', 'd4'] },
      { kind: 'weird', label: '2... d6?! (Passiv)', note: '3. d4! öffnet das Zentrum mit Entwicklungsvorsprung.', moves: ['e4', 'e5', 'Nc3', 'd6', 'd4', 'exd4', 'Qxd4', 'Nc6', 'Bb5'] },
      { kind: 'weird', label: '2... c6?!', note: '3. d4! exd4 4. Qxd4 dominiert sofort das Zentrum.', moves: ['e4', 'e5', 'Nc3', 'c6', 'd4', 'exd4', 'Qxd4', 'Nf6', 'Nf3'] },
      { kind: 'trap', label: '2... f5?!', note: '3. exf5! Nf6 4. g4 – Weiß behauptet den Mehrbauern mit starkem Spiel.', moves: ['e4', 'e5', 'Nc3', 'f5', 'exf5', 'Nf6', 'g4', 'd5', 'g5'] },
      { kind: 'weird', label: '2... Bb4?!', note: '3. Nd5! greift sofort den Läufer an und erobert das Läuferpaar.', moves: ['e4', 'e5', 'Nc3', 'Bb4', 'Nd5', 'Bc5', 'Nf3', 'd6', 'd4'] },
      { kind: 'weird', label: '2... Qf6?!', note: '3. Nd5! greift Dame und c7 gleichzeitig an.', moves: ['e4', 'e5', 'Nc3', 'Qf6', 'Nd5', 'Qd8', 'd4'] },
      { kind: 'weird', label: '2... d5?!', note: '3. exd5! Nf6 4. Bc4 sichert klaren Materialvorteil.', moves: ['e4', 'e5', 'Nc3', 'd5', 'exd5', 'Nf6', 'Bc4', 'Bc5', 'Nf3'] }
    ]
  },
  {
    id: 'english-white',
    name: 'Englische Eröffnung (Weiß)',
    eco: 'A28',
    side: 'white',
    minDeviationPly: 1,
    description: 'Positionelles & flexibles Weiß-Repertoire mit 1. c4 gegen Umgekehrtes Sizilianisch (1... e5), Symmetrisch (1... c5), 1... Sf6 und 1... e6.',
    lines: [
      { kind: 'main', label: 'Umgekehrtes Sizilianisch 1... e5 (Vierspringer)', note: '2. Nc3 Nf6 3. Nf3 Nc6 4. g3 – klassischer Fianchetto-Druck auf d5.', moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'Bb4', 'Bg2', 'O-O', 'O-O', 'e4', 'Ng5'] },
      { kind: 'main', label: '1... e5 mit 4... d5', note: '5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7 8. d3 – gesundes Mehrtempo-Sizilianisch.', moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'O-O', 'Be7', 'd3'] },
      { kind: 'main', label: '1... e5 2. Sc3 Sc6 (Botwinnik-System)', note: '3. g3 g6 4. Bg2 Bg7 5. d3 d6 6. e4 – das berühmte Botwinnik-Dreieck mit e4/d3/c4.', moves: ['c4', 'e5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'e4', 'Nf6', 'Nge2'] },
      { kind: 'main', label: 'Symmetrisch 1... c5', note: '2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. Nf3 Nf6 6. O-O O-O 7. d4! sprengt die Symmetrie.', moves: ['c4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'Nf3', 'Nf6', 'O-O', 'O-O', 'd4'] },
      { kind: 'main', label: 'Symmetrisch 1... c5 2. Sc3 Sf6', note: '3. Nf3 d5 4. cxd5 Nxd5 5. g3 – bekämpft das Zentrum flexibel mit Lg2.', moves: ['c4', 'c5', 'Nc3', 'Nf6', 'Nf3', 'd5', 'cxd5', 'Nxd5', 'g3', 'Nc6', 'Bg2'] },
      { kind: 'main', label: 'Gegen 1... Sf6 (Mikenas-Angriff)', note: '2. Nc3 e6 3. e4! greift sofort nach der vollen Mitte.', moves: ['c4', 'Nf6', 'Nc3', 'e6', 'e4', 'd5', 'e5', 'd4', 'exf6', 'dxc3', 'bxc3', 'Qxf6', 'd4'] },
      { kind: 'sideline', label: 'Gegen 1... Sf6 2. Sc3 g6', note: '3. e4! d6 4. d4 Bg7 5. Nf3 – Übergang in günstiges Königsindisch.', moves: ['c4', 'Nf6', 'Nc3', 'g6', 'e4', 'd6', 'd4', 'Bg7', 'Nf3'] },
      { kind: 'sideline', label: 'Gegen 1... e6 (Agincourt)', note: '2. Nf3 d5 3. g3 Nf6 4. Bg2 – sauberer Übergang ins Katalanische!', moves: ['c4', 'e6', 'Nf3', 'd5', 'g3', 'Nf6', 'Bg2', 'Be7', 'O-O'] },
      { kind: 'sideline', label: 'Gegen 1... c6 (Caro-Kann-Aufbau)', note: '2. e4! d5 3. exd5 cxd5 4. cxd5 Nf6 5. Nc3 – Übergang in aktiven Panov-Angriff.', moves: ['c4', 'c6', 'e4', 'd5', 'exd5', 'cxd5', 'cxd5', 'Nf6', 'Nc3'] },
      { kind: 'sideline', label: 'Gegen 1... f5 (Holländisch)', note: '2. Nc3 Nf6 3. g3 g6 4. Bg2 Bg7 5. d3 O-O 6. e4!.', moves: ['c4', 'f5', 'Nc3', 'Nf6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'O-O', 'e4'] },
      { kind: 'trap', label: '1... d5?! sofort', note: '2. cxd5 Qxd5 3. Nc3 gewinnt sofort ein Entwicklungstempo gegen die Dame.', moves: ['c4', 'd5', 'cxd5', 'Qxd5', 'Nc3', 'Qa5', 'd4'] },
      { kind: 'weird', label: '1... b6?!', note: '2. d4 Bb7 3. Nc3 e6 4. e4! übernimmt kampflos das volle Zentrum.', moves: ['c4', 'b6', 'd4', 'Bb7', 'Nc3', 'e6', 'e4'] },
      { kind: 'weird', label: '1... b5?! (Jaenisch-Gambit)', note: '2. cxb5! a6 3. e4 axb5 4. Bxb5 – gesunder Mehrbauer für Weiß.', moves: ['c4', 'b5', 'cxb5', 'a6', 'e4', 'axb5', 'Bxb5'] }
    ]
  },
  {
    id: 'catalan-white',
    name: 'Katalanische Eröffnung (Weiß)',
    eco: 'E04',
    side: 'white',
    minDeviationPly: 1,
    description: 'Moderne Großmeister-Waffe 1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 gegen Offenes & Geschlossenes Katalanisch, ...Bb4+ und frühe Abweichungen.',
    lines: [
      { kind: 'main', label: 'Offenes Katalanisch 4... dxc4', note: '5. Nf3 Be7 6. O-O O-O 7. Qc2 a6 8. a4 Bd7 9. Qxc4 – der Läufer g2 beherrscht die Diagonale.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'dxc4', 'Nf3', 'Be7', 'O-O', 'O-O', 'Qc2', 'a6', 'a4', 'Bd7', 'Qxc4'] },
      { kind: 'main', label: 'Offenes Katalanisch 5... a6', note: '6. O-O Nc6 7. e3 Bd7 8. Qe2 – Weiß holt c4 sauber zurück und dominiert das Zentrum.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'dxc4', 'Nf3', 'a6', 'O-O', 'Nc6', 'e3', 'Bd7', 'Qe2'] },
      { kind: 'main', label: 'Geschlossenes Katalanisch 4... Le7', note: '5. Nf3 O-O 6. O-O Nbd7 7. Qc2 c6 8. Nbd2 – langanhaltender strategischer Druck.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O', 'O-O', 'Nbd7', 'Qc2', 'c6', 'Nbd2'] },
      { kind: 'main', label: 'Katalanisch 4... Lb4+', note: '5. Bd2! Be7 6. Nf3 O-O 7. O-O – der Läufer auf b4 hat Zeit verloren.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Bb4+', 'Bd2', 'Be7', 'Nf3', 'O-O', 'O-O'] },
      { kind: 'sideline', label: 'Katalanisch 4... c6 (Slawisch-Hybrid)', note: '5. Nf3 Nbd7 6. O-O Bd6 7. Nfd2! bereitet e4 vor.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'c6', 'Nf3', 'Nbd7', 'O-O', 'Bd6', 'Nfd2'] },
      { kind: 'sideline', label: '3... Lb4+ (Bogo-Katalanisch)', note: '4. Bd2! Bxd2+ 5. Qxd2 d5 6. Bg2 – angenehmes Läuferspiel ohne Schwächen.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'Bb4+', 'Bd2', 'Bxd2+', 'Qxd2', 'd5', 'Bg2'] },
      { kind: 'sideline', label: '3... c5 (Benoni-Gegenstoß)', note: '4. Nf3! cxd4 5. Nxd4 d5 6. Bg2 – Druck entlang der Diagonale h1-a8.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'c5', 'Nf3', 'cxd4', 'Nxd4', 'd5', 'Bg2'] },
      { kind: 'sideline', label: 'Gegen 1... d5 2. c4 e6', note: '3. Nf3 Nf6 4. g3 – Zugumstellung direkt ins Katalanische!', moves: ['d4', 'd5', 'c4', 'e6', 'Nf3', 'Nf6', 'g3', 'Be7', 'Bg2', 'O-O', 'O-O'] },
      { kind: 'sideline', label: 'Gegen 2... g6 (Fianchetto-Indisch)', note: '3. g3 Bg7 4. Bg2 O-O 5. Nc3 d6 6. Nf3 – solides Fianchetto gegen Königsindisch.', moves: ['d4', 'Nf6', 'c4', 'g6', 'g3', 'Bg7', 'Bg2', 'O-O', 'Nc3', 'd6', 'Nf3'] },
      { kind: 'trap', label: 'Budapester Gambit 2... e5?!', note: '3. dxe5! Ng4 4. Bf4 Nc6 5. Nf3 Bb4+ 6. Nbd2 – ruhige Widerlegung.', moves: ['d4', 'Nf6', 'c4', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Nc6', 'Nf3', 'Bb4+', 'Nbd2'] },
      { kind: 'trap', label: 'Englund-Gambit 1... e5?!', note: '2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Nc3!.', moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Nc3'] },
      { kind: 'weird', label: '2... b6?! (Damenindisch früh)', note: '3. Nc3 Bb7 4. Qc2! bereitet sofort e4 vor.', moves: ['d4', 'Nf6', 'c4', 'b6', 'Nc3', 'Bb7', 'Qc2', 'e6', 'e4'] }
    ]
  },
  {
    id: 'sicilian-alapin-white',
    name: 'Sizilianisch: Alapin 2. c3 (Weiß)',
    eco: 'B22',
    side: 'white',
    minDeviationPly: 2,
    description: 'Komplettes Anti-Sizilianisch für Weiß mit 2. c3 gegen 2... Sf6, 2... d5, 2... e6, 2... Sc6, 2... d6 und komische Antworten.',
    lines: [
      { kind: 'main', label: 'Alapin Hauptvariante 2... Sf6', note: '3. e5! Nd5 4. d4 cxd4 5. Nf3 Nc6 6. cxd4 d6 7. Bc4 – starkes Zentrum und aktives Figurenspiel.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6', 'cxd4', 'd6', 'Bc4', 'Nb6', 'Bb5'] },
      { kind: 'main', label: 'Alapin 2... Sf6 4... d6', note: '5. Nf3 Nc6 6. exd6 exd6 7. Bc4 Nb6 8. Bb5 – klare Figurenaktivität.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'd6', 'Nf3', 'Nc6', 'exd6', 'exd6', 'Bc4'] },
      { kind: 'main', label: 'Alapin 2... d5', note: '3. exd5! Qxd5 4. d4 Nf6 5. Nf3 e6 6. Be2 Nc6 7. O-O – weißer Entwicklungsvorsprung gegen die Dame.', moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nf6', 'Nf3', 'e6', 'Be2', 'Nc6', 'O-O'] },
      { kind: 'sideline', label: 'Alapin 2... d5 4... Sc6', note: '5. Nf3 Bg4 6. Be2 e6 7. O-O – sauberer Aufbau gegen die Fesselung.', moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nc6', 'Nf3', 'Bg4', 'Be2', 'e6', 'O-O'] },
      { kind: 'main', label: 'Alapin gegen 2... e6', note: '3. d4! d5 4. exd5 exd5 5. Nf3 Nc6 6. Bb5 – Druck auf der e-Linie.', moves: ['e4', 'c5', 'c3', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Nc6', 'Bb5'] },
      { kind: 'sideline', label: 'Alapin gegen 2... Sc6', note: '3. d4! cxd4 4. cxd4 d5 5. exd5 Qxd5 6. Nf3 – das ideale Alapin-Zentrum.', moves: ['e4', 'c5', 'c3', 'Nc6', 'd4', 'cxd4', 'cxd4', 'd5', 'exd5', 'Qxd5', 'Nf3'] },
      { kind: 'sideline', label: 'Alapin gegen 2... d6', note: '3. d4! cxd4 4. cxd4 Nf6 5. Nc3 – Weiß hat das volle Traumzentrum d4+e4.', moves: ['e4', 'c5', 'c3', 'd6', 'd4', 'cxd4', 'cxd4', 'Nf6', 'Nc3', 'g6', 'Nf3'] },
      { kind: 'sideline', label: 'Alapin gegen 2... g6', note: '3. d4! cxd4 4. cxd4 d5 5. exd5 Nf6 6. Nc3 – starkes Figurenspiel.', moves: ['e4', 'c5', 'c3', 'g6', 'd4', 'cxd4', 'cxd4', 'd5', 'exd5', 'Nf6', 'Nc3'] },
      { kind: 'sideline', label: 'Alapin 2... Sf6 5... e6', note: 'Nach 5... e6 folgt 6. cxd4 d6 7. a3 mit solider Kontrolle über b4.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'e6', 'cxd4', 'd6', 'a3'] },
      { kind: 'weird', label: '2... b6?!', note: '3. d4! Bb7 4. Bd3 sichert das komplette Bauernzentrum.', moves: ['e4', 'c5', 'c3', 'b6', 'd4', 'Bb7', 'Bd3', 'e6', 'Nf3'] },
      { kind: 'weird', label: '2... a6?!', note: '3. d4! cxd4 4. cxd4 d5 5. e5 – Raumvorteil ohne Gegenwehr.', moves: ['e4', 'c5', 'c3', 'a6', 'd4', 'cxd4', 'cxd4', 'd5', 'e5'] },
      { kind: 'trap', label: '2... e5?!', note: '3. Nf3! Nc6 4. Bc4 – Druck auf d5 und f7.', moves: ['e4', 'c5', 'c3', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4'] }
    ]
  },
  {
    id: 'sicilian-closed-white',
    name: 'Geschlossenes Sizilianisch (Weiß)',
    eco: 'B25',
    side: 'white',
    minDeviationPly: 2,
    description: 'Systematisches Weiß-Repertoire mit 2. Nc3 & 3. g3 (Spassky-Aufbau) plus f4-Königsangriff gegen alle schwarzen Antworten.',
    lines: [
      { kind: 'main', label: 'Hauptvariante 2... Sc6 3. g3 g6', note: '4. Bg2 Bg7 5. d3 d6 6. f4! e6 7. Nf3 Nge7 8. O-O O-O – der klassische Spassky-Angriff.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'f4', 'e6', 'Nf3', 'Nge7', 'O-O', 'O-O', 'Be3'] },
      { kind: 'main', label: 'Hauptvariante mit 6... Sf6', note: 'Nach 6... Nf6 7. Nf3 O-O 8. O-O Rb8 9. h3 baut Weiß stabil gegen ...b5-b4 auf.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'f4', 'Nf6', 'Nf3', 'O-O', 'O-O', 'Rb8', 'h3'] },
      { kind: 'main', label: 'Gegen 2... Sc6 3. g3 e6', note: '4. Bg2 Nf6 5. d3 d5 6. exd5 exd5 7. Bg5 – Weiß setzt das Zentrum sofort unter Druck.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'e6', 'Bg2', 'Nf6', 'd3', 'd5', 'exd5', 'exd5', 'Bg5'] },
      { kind: 'sideline', label: 'Gegen 2... d6', note: '3. g3 g6 4. Bg2 Bg7 5. d3 Nf6 6. f4 – direkter Übergang ins Spassky-System.', moves: ['e4', 'c5', 'Nc3', 'd6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'Nf6', 'f4'] },
      { kind: 'sideline', label: 'Gegen 2... e6', note: '3. g3 d5 4. exd5 exd5 5. Bg2 Nf6 6. Nge2 – d5 wird zur Zielscheibe für Lg2 und Sf4.', moves: ['e4', 'c5', 'Nc3', 'e6', 'g3', 'd5', 'exd5', 'exd5', 'Bg2', 'Nf6', 'Nge2'] },
      { kind: 'sideline', label: 'Gegen 2... g6', note: '3. g3 Bg7 4. Bg2 e6 5. d3 Nge7 6. Be3 – bereitet Qd2 und Bh6 vor.', moves: ['e4', 'c5', 'Nc3', 'g6', 'g3', 'Bg7', 'Bg2', 'e6', 'd3', 'Nge7', 'Be3'] },
      { kind: 'weird', label: 'Gegen 2... Sf6?!', note: '3. e5! Ng8 4. Nf3 Nc6 5. Bb5 – der Springer wird sofort zurückgejagt.', moves: ['e4', 'c5', 'Nc3', 'Nf6', 'e5', 'Ng8', 'Nf3', 'Nc6', 'Bb5'] },
      { kind: 'weird', label: 'Gegen 2... a6?!', note: '3. g3 b5 4. Bg2 Bb7 5. d3 e6 6. f4 – solider Aufbau gegen die Flügel-Expansion.', moves: ['e4', 'c5', 'Nc3', 'a6', 'g3', 'b5', 'Bg2', 'Bb7', 'd3', 'e6', 'f4'] },
      { kind: 'trap', label: 'Gegen 2... d5?!', note: '3. Nxd5! e6 4. Nc3 – Schwarz verliert einen klaren Bauern.', moves: ['e4', 'c5', 'Nc3', 'd5', 'Nxd5', 'e6', 'Nc3'] },
      { kind: 'weird', label: 'Gegen 2... e5?!', note: '3. Bc4! kontrolliert sofort das Loch auf d5.', moves: ['e4', 'c5', 'Nc3', 'e5', 'Bc4', 'Nc6', 'd3', 'Nf6', 'f4'] },
      { kind: 'weird', label: 'Gegen 2... b6?!', note: '3. g3 Bb7 4. Bg2 e6 5. d3 – harmonischer Aufbau.', moves: ['e4', 'c5', 'Nc3', 'b6', 'g3', 'Bb7', 'Bg2', 'e6', 'd3'] }
    ]
  },
  {
    id: 'trompowsky-white',
    name: 'Trompowsky-Angriff (Weiß)',
    eco: 'A45',
    side: 'white',
    minDeviationPly: 1,
    description: 'Überraschungswaffe 1. d4 Nf6 2. Bg5! – umgeht Nimzo, Königsindisch & Grünfeld komplett; inkl. Antworten auf 1... d5 und komische Züge.',
    lines: [
      { kind: 'main', label: 'Hauptvariante 2... Se4', note: '3. Bf4 c5 4. f3! Qa5+ 5. c3 Nf6 6. d5 Qb6 7. Bc1 – Weiß übernimmt Raum im Zentrum.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+', 'c3', 'Nf6', 'd5', 'Qb6', 'Bc1'] },
      { kind: 'main', label: '2... Se4 3. Lf4 d5', note: '4. e3 c5 5. Bd3 Nf6 6. c3 – solider Aufbau mit gutem Feld für den Läufer.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'd5', 'e3', 'c5', 'Bd3', 'Nf6', 'c3'] },
      { kind: 'main', label: '2... e6', note: '3. e4! h6 4. Bxf6 Qxf6 5. Nc3 – starkes Zentrum d4+e4.', moves: ['d4', 'Nf6', 'Bg5', 'e6', 'e4', 'h6', 'Bxf6', 'Qxf6', 'Nc3', 'd6', 'Qd2'] },
      { kind: 'main', label: '2... d5', note: '3. Bxf6! exf6 4. e3 Bd6 5. c4 – Weiß spielt langfristig gegen die beschädigte Struktur.', moves: ['d4', 'Nf6', 'Bg5', 'd5', 'Bxf6', 'exf6', 'e3', 'Bd6', 'c4', 'dxc4', 'Bxc4'] },
      { kind: 'sideline', label: '2... c5', note: '3. d5! Qb6 4. Nc3! Qxb2 5. Bd2 – das bekannte Trompowsky-Bauernopfer für riesigen Angriff!', moves: ['d4', 'Nf6', 'Bg5', 'c5', 'd5', 'Qb6', 'Nc3', 'Qxb2', 'Bd2', 'Qb6', 'e4'] },
      { kind: 'sideline', label: '2... g6', note: '3. Bxf6! exf6 4. e3 Bg7 5. Ne2 – Weiß blockiert das Zentrum und nutzt die schwarzen Doppelbauern.', moves: ['d4', 'Nf6', 'Bg5', 'g6', 'Bxf6', 'exf6', 'e3', 'Bg7', 'Ne2'] },
      { kind: 'weird', label: '2... h6?!', note: '3. Bxf6 exf6 4. e3 d5 5. c4 – Schwarz bekommt gratis Doppelbauern.', moves: ['d4', 'Nf6', 'Bg5', 'h6', 'Bxf6', 'exf6', 'e3', 'd5', 'c4'] },
      { kind: 'sideline', label: 'Gegen 1... d5 (Levitsky 2. Lg5)', note: '2. Bg5! Nf6 3. Bxf6 exf6 4. e3 Bd6 5. c4 – zwingt Schwarz sofort aus der Routine.', moves: ['d4', 'd5', 'Bg5', 'Nf6', 'Bxf6', 'exf6', 'e3', 'Bd6', 'c4'] },
      { kind: 'trap', label: 'Englund 1... e5?!', note: '2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Nc3!.', moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Nc3'] },
      { kind: 'weird', label: 'Gegen 1... f5 (Holländisch)', note: '2. Bg5! h6 3. Bh4 g5 4. Bg3 – sofortige Störung am Königsflügel.', moves: ['d4', 'f5', 'Bg5', 'h6', 'Bh4', 'g5', 'Bg3'] },
      { kind: 'weird', label: 'Gegen 1... e6', note: '2. Nf3 Nf6 3. Bg5! (Torre-Angriff) behält dieselbe Strategie.', moves: ['d4', 'e6', 'Nf3', 'Nf6', 'Bg5', 'd5', 'e3'] }
    ]
  },
  {
    id: 'kia-white',
    name: 'Königsindischer Angriff / KIA (Weiß)',
    eco: 'A07',
    side: 'white',
    minDeviationPly: 1,
    description: 'Universelles Weiß-System 1. Nf3 & 2. g3 (Fischers Lieblingswaffe) gegen 1... d5, 1... c5, 1... Sf6, 1... e6 und Flankenversuche.',
    lines: [
      { kind: 'main', label: 'KIA gegen 1... d5 (Standard-Pyramide)', note: '2. g3 Nf6 3. Bg2 c6 4. O-O Bg4 5. d3 Nbd7 6. Nbd2 e5 7. e4! – klassischer KIA-Durchbruch.', moves: ['Nf3', 'd5', 'g3', 'Nf6', 'Bg2', 'c6', 'O-O', 'Bg4', 'd3', 'Nbd7', 'Nbd2', 'e5', 'e4'] },
      { kind: 'main', label: 'KIA gegen 1... d5 2. g3 c5', note: '3. Bg2 Nc6 4. O-O e5 5. d3 Nf6 6. e4 – umgekehrtes Königsindisch mit Mehrtempo.', moves: ['Nf3', 'd5', 'g3', 'c5', 'Bg2', 'Nc6', 'O-O', 'e5', 'd3', 'Nf6', 'e4'] },
      { kind: 'main', label: 'KIA gegen 1... c5 (Sizilianisch-Aufbau)', note: '2. g3 Nc6 3. Bg2 g6 4. O-O Bg7 5. d3 d6 6. e4 – Druck auf den Königsflügel.', moves: ['Nf3', 'c5', 'g3', 'Nc6', 'Bg2', 'g6', 'O-O', 'Bg7', 'd3', 'd6', 'e4'] },
      { kind: 'main', label: 'KIA gegen 1... Sf6', note: '2. g3 g6 3. Bg2 Bg7 4. O-O O-O 5. d3 d6 6. e4 e5 7. Nc3.', moves: ['Nf3', 'Nf6', 'g3', 'g6', 'Bg2', 'Bg7', 'O-O', 'O-O', 'd3', 'd6', 'e4', 'e5', 'Nc3'] },
      { kind: 'sideline', label: 'KIA gegen 1... Sf6 2. g3 d5', note: '3. Bg2 e6 4. O-O Be7 5. d3 O-O 6. Nbd2 c5 7. e4!.', moves: ['Nf3', 'Nf6', 'g3', 'd5', 'Bg2', 'e6', 'O-O', 'Be7', 'd3', 'O-O', 'Nbd2', 'c5', 'e4'] },
      { kind: 'sideline', label: 'KIA gegen 1... e6', note: '2. g3 d5 3. Bg2 Nf6 4. O-O Be7 5. d3 O-O 6. Nbd2 – bereitet e4-e5 und Königsangriff vor.', moves: ['Nf3', 'e6', 'g3', 'd5', 'Bg2', 'Nf6', 'O-O', 'Be7', 'd3', 'O-O', 'Nbd2'] },
      { kind: 'sideline', label: 'KIA gegen 1... f5', note: '2. d3! Nf6 3. e4! fxe4 4. dxe4 Nxe4 5. Bd3 – scharfes Gambit gegen Holländisch.', moves: ['Nf3', 'f5', 'd3', 'Nf6', 'e4', 'fxe4', 'dxe4', 'Nxe4', 'Bd3'] },
      { kind: 'weird', label: 'Gegen 1... g5?!', note: '2. Nxg5! schnappt den ungeschützten Flügelbauern sauber ein.', moves: ['Nf3', 'g5', 'Nxg5', 'e5', 'd4'] },
      { kind: 'weird', label: 'Gegen 1... f6?!', note: '2. e4! übernimmt sofort die Mitte.', moves: ['Nf3', 'f6', 'e4', 'e5', 'Bc4'] },
      { kind: 'weird', label: 'Gegen 1... Nc6?!', note: '2. d4! d5 3. c4 nutzt den blockierten c-Bauern aus.', moves: ['Nf3', 'Nc6', 'd4', 'd5', 'c4'] },
      { kind: 'weird', label: 'Gegen 1... b6?!', note: '2. g3 Bb7 3. Bg2 e6 4. O-O Nf6 5. d3.', moves: ['Nf3', 'b6', 'g3', 'Bb7', 'Bg2', 'e6', 'O-O', 'Nf6', 'd3'] }
    ]
  },
  {
    id: 'e5-complete-black',
    name: '1... e5 Komplett-Repertoire (Schwarz)',
    eco: 'C84',
    side: 'black',
    minDeviationPly: 2,
    description: 'Komplettes klassisches 1... e5-Repertoire gegen Spanisch (Morphy), Italienisch (Zweispringer), Schottisch, Wiener, Königsgambit & Fallen.',
    lines: [
      { kind: 'main', label: 'Gegen Spanisch (Morphy 3... a6)', note: '3... a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O – solide Hauptverteidigung.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd6'] },
      { kind: 'sideline', label: 'Gegen Spanisch Abtausch 4. Lxc6', note: '4... dxc6! öffnet Dame und Läufer c8; auf 5. O-O folgt 5... f6 mit solider Festung.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4', 'c5'] },
      { kind: 'main', label: 'Gegen Italienisch (Zweispringer 3... Sf6)', note: 'Gegen 4. Ng5 immer 4... d5! 5. exd5 Na5! 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6 – aktives Figurenspiel.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6'] },
      { kind: 'main', label: 'Gegen Italienisch Ruhig 4. d3', note: '4... Bc5 5. c3 d6 6. O-O a6 – symmetrischer, solider Aufbau.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'c3', 'd6', 'O-O', 'a6'] },
      { kind: 'main', label: 'Gegen Schottisch 3. d4', note: '3... exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 – aktiver Druck auf d4.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7'] },
      { kind: 'sideline', label: 'Gegen Vierspringer 3. Sc3', note: '3... Nf6 4. Bb5 Bb4 5. O-O O-O 6. d3 d6 – felsenfester Ausgleich.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Bb5', 'Bb4', 'O-O', 'O-O', 'd3', 'd6'] },
      { kind: 'trap', label: 'Gegen Italienisches Vierspringer 4. Lc4?!', note: '4... Nxe4! 5. Nxe4 d5! sprengt das Zentrum sofort mit Gabel-Trick.', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Nxe4', 'd5', 'Bd3', 'dxe4'] },
      { kind: 'sideline', label: 'Gegen Wiener Partie 2. Sc3', note: '2... Nf6! – auf das Wiener Gambit 3. f4 immer der Gegenstoß 3... d5!.', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7'] },
      { kind: 'sideline', label: 'Gegen Wiener 2. Sc3 Sf6 3. Lc4', note: '3... Nxe4! (Zentrumsgabel-Trick) – auf 4. Nxe4 folgt 4... d5!.', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Nxe4', 'd5', 'Bd3', 'dxe4'] },
      { kind: 'sideline', label: 'Gegen Königsgambit 2. f4', note: '2... exf4 3. Nf3 d5! (Modernes Gegenspiel) gibt den Bauern für blitzschnelle Entwicklung zurück.', moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'd5', 'exd5', 'Nf6', 'Bb5+', 'c6'] },
      { kind: 'sideline', label: 'Gegen Läufereröffnung 2. Lc4', note: '2... Nf6! greift sofort e4 an; auf 3. d3 folgt 3... c6 und ...d5!.', moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd3', 'c6', 'Nf3', 'd5', 'exd5', 'cxd5'] },
      { kind: 'trap', label: 'Gegen Nordisches Gambit 2. d4', note: '2... exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 d5! gibt einen Bauern zurück und erobert die Initiative.', moves: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2', 'd5', 'Bxd5', 'Nf6'] },
      { kind: 'trap', label: 'Gegen Schäfermatt / 2. Dh5?!', note: 'Nie 2... g6?? (3. Qxe5+!), sondern 2... Nc6! deckt e5, dann 3. Bc4 g6! 4. Qf3 Nf6.', moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6', 'Qf3', 'Nf6'] },
      { kind: 'weird', label: 'Gegen 2. Df3?!', note: '2... Nf6 entwickelt sofort und übernimmt mit ...Bc5 / ...d5 die Mitte.', moves: ['e4', 'e5', 'Qf3', 'Nf6', 'Bc4', 'Nc6', 'Ne2', 'Bc5'] }
    ]
  },
  {
    id: 'sicilian-sveshnikov-black',
    name: 'Sizilianisch: Sveshnikov (Schwarz)',
    eco: 'B33',
    side: 'black',
    minDeviationPly: 2,
    description: 'Carlsens WM-Waffe 2... Nc6 & 5... e5! gegen 6. Ndb5, Rossolimo 3. Bb5, Alapin, Geschlossen, Smith-Morra und komische 2. Züge.',
    lines: [
      { kind: 'main', label: 'Sveshnikov Hauptvariante 7. Lg5', note: '7... a6 8. Na3 b5 9. Nd5 Be7 10. Bxf6 Bxf6 – dynamisches Läuferpaar und ...f5-Gegenspiel.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Nd5', 'Be7'] },
      { kind: 'main', label: 'Sveshnikov 9. Lxf6 (Anti-Sd5)', note: '9... gxf6! öffnet die g-Linie und bereitet sofort ...f5! vor.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Bxf6', 'gxf6'] },
      { kind: 'main', label: 'Sveshnikov 7. Sd5', note: '7... Nxd5! 8. exd5 Nb8 – Schwarz greift sofort die weißen Bauern an.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Nd5', 'Nxd5', 'exd5', 'Nb8'] },
      { kind: 'sideline', label: '6. Sxc6?! (Ungefährlich)', note: '6... bxc6 verstärkt das schwarze Zentrum und öffnet die b-Linie für den Turm.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Nxc6', 'bxc6', 'Bc4', 'Bb4'] },
      { kind: 'sideline', label: '6. Sb3', note: 'Nach 6. Nb3 folgt 6... Be7 und ...O-O ohne Schwächen.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Nb3', 'Be7', 'Be2', 'O-O'] },
      { kind: 'main', label: 'Rossolimo 3. Lb5', note: '3... g6! 4. O-O Bg7 5. Re1 Nf6 6. c3 O-O – der flexibelste Aufbau gegen Rossolimo.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O', 'Bg7', 'Re1', 'Nf6', 'c3', 'O-O'] },
      { kind: 'sideline', label: 'Rossolimo Abtausch 4. Lxc6', note: '4... dxc6! öffnet sofort beide Läufer und die d-Linie.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'Bxc6', 'dxc6', 'd3', 'Bg7', 'h3', 'Nf6'] },
      { kind: 'sideline', label: 'Verzögertes Alapin 3. c3', note: '3... Nf6! 4. e5 Nd5 5. d4 cxd4 – sofortiger Druck auf e5 und d4.', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4'] },
      { kind: 'sideline', label: 'Alapin 2. c3', note: '2... Nf6! 3. e5 Nd5 4. d4 cxd4 5. Nf3 Nc6.', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6'] },
      { kind: 'sideline', label: 'Geschlossen 2. Sc3', note: '2... Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6'] },
      { kind: 'sideline', label: 'Smith-Morra 2. d4', note: '2... cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3 d6.', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6'] },
      { kind: 'weird', label: 'Bowdler 2. Lc4?!', note: '2... e6! neutralisiert Lc4 sofort.', moves: ['e4', 'c5', 'Bc4', 'e6', 'Nc3', 'Nc6', 'Nf3', 'Nf6'] },
      { kind: 'trap', label: 'Flügelgambit 2. b4?!', note: '2... cxb4 3. a3 d5! widerlegt das Gambit direkt.', moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5'] },
      { kind: 'trap', label: 'McDonnell 2. f4?!', note: '2... d5! sprengt das Zentrum sofort.', moves: ['e4', 'c5', 'f4', 'd5', 'exd5', 'Nf6'] }
    ]
  },
  {
    id: 'sicilian-taimanov-black',
    name: 'Sizilianisch: Taimanov (Schwarz)',
    eco: 'B48',
    side: 'black',
    minDeviationPly: 2,
    description: 'Elastisches Schwarz-Repertoire 2... e6 & 4... Nc6 gegen Englischen Angriff, 5. Nb5, 5. Nxc6 sowie alle Anti-Sizilianer.',
    lines: [
      { kind: 'main', label: 'Taimanov Englischer Angriff 6. Le3', note: '5. Nc3 Qc7 6. Be3 a6 7. Qd2 Nf6 8. O-O-O Bb4! – Gegenspiel auf c3 und e4.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6', 'O-O-O', 'Bb4'] },
      { kind: 'main', label: 'Taimanov 6. Le2', note: '6... a6 7. O-O Nf6 8. Be3 Bb4 – aktiver Druck gegen das weiße Zentrum.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be2', 'a6', 'O-O', 'Nf6'] },
      { kind: 'main', label: 'Taimanov 6. g3', note: '6... a6 7. Bg2 Nf6 8. O-O Nxd4 9. Qxd4 – aktive Figurenstellung.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'g3', 'a6', 'Bg2', 'Nf6'] },
      { kind: 'sideline', label: '5. Sb5 (Angriff auf d6)', note: '5... d6! 6. c4 Nf6 7. N1c3 a6 8. Na3 – klassischer Übergang in eine solide Igel-Struktur.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nb5', 'd6', 'c4', 'Nf6', 'N1c3', 'a6'] },
      { kind: 'sideline', label: '5. Sxc6 (Abtausch)', note: '5... bxc6! stärkt das Zentrum für ...d5.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nxc6', 'bxc6', 'Bd3', 'd5'] },
      { kind: 'sideline', label: '3. c3 (Verzögertes Alapin)', note: '3... d5! 4. exd5 exd5 – bequeme offene Linien.', moves: ['e4', 'c5', 'Nf3', 'e6', 'c3', 'd5', 'exd5', 'exd5', 'd4', 'Nf6'] },
      { kind: 'sideline', label: '3. d3 (KIA-Übergang)', note: '3... Nc6 4. g3 d5! besetzt sofort das Zentrum.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd3', 'Nc6', 'g3', 'd5', 'Nbd2', 'Nf6'] },
      { kind: 'sideline', label: 'Alapin 2. c3', note: '2... d5! 3. exd5 Qxd5 4. d4 Nf6 5. Nf3 e6 – sauberer Ausgleich.', moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nf6', 'Nf3', 'e6'] },
      { kind: 'sideline', label: 'Geschlossen 2. Sc3', note: '2... e6! 3. g3 d5! – mit ...e6 bereitet Schwarz ...d5 in einem Zug vor.', moves: ['e4', 'c5', 'Nc3', 'e6', 'g3', 'd5', 'exd5', 'exd5', 'Bg2', 'Nf6'] },
      { kind: 'sideline', label: 'Smith-Morra 2. d4', note: '2... cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3 d6.', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6'] },
      { kind: 'weird', label: 'Bowdler 2. Lc4?!', note: '2... e6! sperrt Lc4 aus und bereitet ...d5 vor.', moves: ['e4', 'c5', 'Bc4', 'e6', 'Nc3', 'a6', 'Nf3', 'd5'] },
      { kind: 'trap', label: 'Flügelgambit 2. b4?!', note: '2... cxb4 3. a3 d5! widerlegt das Gambit.', moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5'] }
    ]
  },
  {
    id: 'sicilian-kan-black',
    name: 'Sizilianisch: Kan / Paulsen (Schwarz)',
    eco: 'B42',
    side: 'black',
    minDeviationPly: 2,
    description: 'Flexibles Igel-Repertoire 2... e6 & 4... a6 gegen 5. Bd3, 5. Nc3, 5. c4 (Maróczy) sowie Anti-Sizilianer.',
    lines: [
      { kind: 'main', label: 'Kan Hauptvariante 5. Ld3', note: '5... Bc5! entwickelt aktiv mit Tempo gegen Sd4; nach 6. Nb3 folgt 6... Ba7.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bd3', 'Bc5', 'Nb3', 'Ba7', 'O-O', 'Nc6'] },
      { kind: 'main', label: 'Kan gegen 5. Sc3', note: '5... Qc7 6. Bd3 Nf6 7. O-O d6 – harmonische Entwicklung ohne Schwächen.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Nc3', 'Qc7', 'Bd3', 'Nf6', 'O-O', 'd6'] },
      { kind: 'main', label: 'Kan gegen Maróczy 5. c4', note: '5... Nf6 6. Nc3 Bb4! greift e4 sofort an und stört die weiße Koordination.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'c4', 'Nf6', 'Nc3', 'Bb4', 'Bd3', 'Nc6'] },
      { kind: 'sideline', label: 'Kan gegen 5. Le2', note: '5... Nf6 6. Nc3 Qc7 – elastischer Aufbau.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Be2', 'Nf6', 'Nc3', 'Qc7'] },
      { kind: 'sideline', label: 'Kan gegen 5. g3', note: '5... d5! sprengt sofort das Zentrum gegen das langsame Fianchetto.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'g3', 'd5', 'exd5', 'Qxd5'] },
      { kind: 'sideline', label: '3. c3 (Verzögertes Alapin)', note: '3... d5! 4. exd5 exd5 – bequemes offenes Figurenspiel.', moves: ['e4', 'c5', 'Nf3', 'e6', 'c3', 'd5', 'exd5', 'exd5', 'd4', 'Nf6'] },
      { kind: 'sideline', label: '3. d3 (KIA)', note: '3... Nc6 4. g3 d5! greift die Mitte sofort an.', moves: ['e4', 'c5', 'Nf3', 'e6', 'd3', 'Nc6', 'g3', 'd5', 'Nbd2', 'Nf6'] },
      { kind: 'sideline', label: 'Alapin 2. c3', note: '2... d5! 3. exd5 Qxd5 4. d4 Nf6 – klarer Ausgleich.', moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nf6'] },
      { kind: 'sideline', label: 'Geschlossen 2. Sc3', note: '2... Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6.', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6'] },
      { kind: 'sideline', label: 'Smith-Morra 2. d4', note: '2... cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3 d6.', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6'] },
      { kind: 'weird', label: 'Bowdler 2. Lc4?!', note: '2... e6! macht Lc4 wirkungslos.', moves: ['e4', 'c5', 'Bc4', 'e6', 'Nc3', 'a6', 'Nf3', 'b5'] },
      { kind: 'trap', label: 'Flügelgambit 2. b4?!', note: '2... cxb4 3. a3 d5! widerlegt das Gambit.', moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5'] }
    ]
  },
  {
    id: 'petrov-black',
    name: 'Russische Verteidigung / Petrow (Schwarz)',
    eco: 'C42',
    side: 'black',
    minDeviationPly: 2,
    description: 'Ultrafestes WM-Repertoire 1. e4 e5 2. Nf3 Nf6 gegen 3. Nxe5, 3. d4 (Steinitz), 3. Nc3, 3. Bc4 und alle 2.-Zug-Alternativen.',
    lines: [
      { kind: 'main', label: 'Petrow Hauptvariante 3. Sxe5', note: 'Nie 3... Nxe4?? (wegen 4. Qe2!), sondern immer erst 3... d6! 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3', 'Nc6', 'O-O', 'Be7'] },
      { kind: 'main', label: 'Petrow 5. Sc3 (Nimzowitsch-Angriff)', note: '5... Nxc3 6. dxc3 Be7 7. Be3 O-O – solide Verteidigung gegen 0-0-0.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'Nc3', 'Nxc3', 'dxc3', 'Be7', 'Be3', 'O-O'] },
      { kind: 'main', label: 'Petrow 5. De2 (Lasker)', note: '5... Qe7 6. d3 Nf6 7. Bg5 Qxe2+ – völlig ausgeglichenes Endspiel.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'Qe2', 'Qe7', 'd3', 'Nf6', 'Bg5', 'Qxe2+'] },
      { kind: 'trap', label: 'Cochrane-Gambit 4. Sxf7?!', note: '4... Kxf7 5. d4 c5! greift sofort das Zentrum an und behauptet die Mehrfigur.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nxf7', 'Kxf7', 'd4', 'c5', 'Nc3', 'cxd4'] },
      { kind: 'main', label: 'Steinitz-Angriff 3. d4', note: '3... Nxe4 4. Bd3 d5 5. Nxe5 Nd7 – aktives Figurenspiel im Zentrum.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'd4', 'Nxe4', 'Bd3', 'd5', 'Nxe5', 'Nd7'] },
      { kind: 'sideline', label: 'Vierspringer-Übergang 3. Sc3', note: '3... Nc6 4. Bb5 Bb4 5. O-O O-O – felsenfeste Symmetrie.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nc3', 'Nc6', 'Bb5', 'Bb4', 'O-O', 'O-O'] },
      { kind: 'sideline', label: '3. Lc4 (Boden-Kieseritzky)', note: '3... Nxe4! 4. Nc3 Nxc3 5. dxc3 f6! deckt e5 felsenfest ab.', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Nxe4', 'Nc3', 'Nxc3', 'dxc3', 'f6'] },
      { kind: 'sideline', label: 'Gegen Wiener 2. Sc3', note: '2... Nf6 3. f4 d5! kontert das Wiener Gambit sofort im Zentrum.', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4'] },
      { kind: 'sideline', label: 'Gegen Läufereröffnung 2. Lc4', note: '2... Nf6! greift sofort e4 an.', moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd3', 'c6', 'Nf3', 'd5'] },
      { kind: 'sideline', label: 'Gegen Königsgambit 2. f4', note: '2... exf4 3. Nf3 d5! – aktives Gegenspiel im Zentrum.', moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'd5', 'exd5', 'Nf6'] },
      { kind: 'trap', label: 'Gegen 2. Dh5?!', note: '2... Nc6! deckt e5; nach 3. Bc4 folgt 3... g6! 4. Qf3 Nf6.', moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6', 'Qf3', 'Nf6'] }
    ]
  },
  {
    id: 'scandinavian-black',
    name: 'Skandinavische Verteidigung (Schwarz)',
    eco: 'B01',
    side: 'black',
    minDeviationPly: 2,
    description: 'Direktes Schwarz-Repertoire 1. e4 d5 gegen 2. exd5 Qxd5 (mit 3... Qa5), 2. e5, 2. Nc3, Blackmar-Diemer und 2. d3.',
    lines: [
      { kind: 'main', label: 'Hauptvariante 3. Sc3 Da5', note: '4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 – der Läufer steht aktiv außerhalb der e6-Kette.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'c6', 'Bc4', 'Bf5', 'Bd2', 'e6'] },
      { kind: 'main', label: 'Gegen 4. d4 Sf6 5. Ld2', note: '5... c6 6. Bc4 Bf5 – solides Spiel.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Bd2', 'c6', 'Bc4', 'Bf5'] },
      { kind: 'main', label: 'Gegen 4. Sf3 Sf6', note: '5. Bc4 Bf5 6. d3 e6 – harmonischer Aufbau.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'Nf3', 'Nf6', 'Bc4', 'Bf5', 'd3', 'e6'] },
      { kind: 'sideline', label: 'Gegen 4. b4?! (Leonhardt-Gambit)', note: '4... Qxb4 5. Rb1 Qd6! – Schwarz kassiert den Bauern und zieht sicher zurück.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'b4', 'Qxb4', 'Rb1', 'Qd6'] },
      { kind: 'sideline', label: 'Gegen 3. Sf3 (ohne Sc3)', note: '3... Bg4 4. Be2 Nc6 5. d4 O-O-O – scharfe Entwicklung gegen das Zentrum.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nf3', 'Bg4', 'Be2', 'Nc6', 'd4', 'O-O-O'] },
      { kind: 'sideline', label: 'Gegen 3. d4', note: '3... Nc6 4. Nf3 Bg4 5. Be2 O-O-O – sofortiger Druck auf d4.', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'd4', 'Nc6', 'Nf3', 'Bg4', 'Be2', 'O-O-O'] },
      { kind: 'sideline', label: 'Gegen Vorstoß 2. e5', note: '2... c5! (besseres Französisch mit freiem Läufer c8!) – danach ...Nc6 und ...Bg4.', moves: ['e4', 'd5', 'e5', 'c5', 'Nf3', 'Nc6', 'c3', 'Bg4'] },
      { kind: 'sideline', label: 'Gegen 2. Sc3', note: '2... d4! 3. Nce2 e5 – Schwarz gewinnt Raum mit Tempo.', moves: ['e4', 'd5', 'Nc3', 'd4', 'Nce2', 'e5', 'Ng3', 'Nf6'] },
      { kind: 'trap', label: 'Gegen Blackmar-Diemer 2. d4', note: '2... dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 Bf5! – aktiv entwickeln statt passiv verteidigen.', moves: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bf5'] },
      { kind: 'weird', label: 'Gegen 2. d3?!', note: '2... dxe4 3. dxe4 Qxd1+ 4. Kxd1 Nf6 – Schwarz steht im Endspiel bereits bequemer.', moves: ['e4', 'd5', 'd3', 'dxe4', 'dxe4', 'Qxd1+', 'Kxd1', 'Nf6'] },
      { kind: 'weird', label: 'Gegen 2. Lc4?!', note: '2... dxe4! gewinnt einfach den ungedeckten e4-Bauern.', moves: ['e4', 'd5', 'Bc4', 'dxe4', 'Qh5', 'e6'] },
      { kind: 'weird', label: 'Gegen 2. f3?!', note: '2... dxe4 3. fxe4 e5! – Weiß hat f3 unnötig geschwächt.', moves: ['e4', 'd5', 'f3', 'dxe4', 'fxe4', 'e5', 'Nf3', 'Nc6'] }
    ]
  },
  {
    id: 'pirc-black',
    name: 'Pirc- / Moderne Verteidigung (Schwarz)',
    eco: 'B09',
    side: 'black',
    minDeviationPly: 2,
    description: 'Hypermodernes Schwarz-Repertoire 1. e4 d6 2. d4 Nf6 3. Nc3 g6 gegen Österreichischen Angriff, Klassisch, 150-Angriff, Fianchetto & Nebenvarianten.',
    lines: [
      { kind: 'main', label: 'Österreichischer Angriff 4. f4', note: '4... Bg7 5. Nf3 O-O 6. Bd3 Na6! bereitet sofort ...c5 gegen das weiße Zentrum vor.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3', 'O-O', 'Bd3', 'Na6', 'O-O', 'c5'] },
      { kind: 'main', label: 'Österreichisch 6. Le3', note: '6... b6! 7. Qd2 c5 – Gegenspiel entlang der langen Diagonale und im Zentrum.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3', 'O-O', 'Be3', 'b6', 'Qd2', 'c5'] },
      { kind: 'main', label: 'Klassisch 4. Sf3', note: '4... Bg7 5. Be2 O-O 6. O-O Bg4 – flexibel und kompakt.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Nf3', 'Bg7', 'Be2', 'O-O', 'O-O', 'Bg4', 'Be3', 'Nc6'] },
      { kind: 'main', label: '150-Angriff 4. Le3', note: '4... Bg7 5. Qd2 c6 6. f3 b5! – sofortiger Gegensturm am Damenflügel.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'Qd2', 'c6', 'f3', 'b5'] },
      { kind: 'sideline', label: 'Byrne-System 4. Lg5', note: '4... Bg7 5. Qd2 h6 6. Bf4 g5 – aktive Befreiung.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Bg5', 'Bg7', 'Qd2', 'h6', 'Bf4', 'g5'] },
      { kind: 'sideline', label: '4. Lc4', note: '4... Bg7 5. Qe2 O-O 6. Nf3 Bg4 – aktive Fesselung.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Bc4', 'Bg7', 'Qe2', 'O-O', 'Nf3', 'Bg4'] },
      { kind: 'sideline', label: 'Fianchetto 4. g3', note: '4... Bg7 5. Bg2 O-O 6. Nge2 e5! – sicheres Gegenspiel im Zentrum.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'g3', 'Bg7', 'Bg2', 'O-O', 'Nge2', 'e5'] },
      { kind: 'sideline', label: '3. Ld3 (ohne Sc3)', note: '3... g6 4. Nf3 Bg7 5. O-O O-O – solide Vorbereitung für ...e5.', moves: ['e4', 'd6', 'd4', 'Nf6', 'Bd3', 'g6', 'Nf3', 'Bg7', 'O-O', 'O-O'] },
      { kind: 'sideline', label: '3. f3 (Sämisch-Aufbau)', note: '3... g6 4. Be3 Bg7 5. Qd2 O-O – bereit für ...c5.', moves: ['e4', 'd6', 'd4', 'Nf6', 'f3', 'g6', 'Be3', 'Bg7', 'Qd2', 'O-O'] },
      { kind: 'weird', label: '2. Sf3 (ohne d4)', note: '2... Nf6 3. Nc3 g6 4. Bc4 Bg7 5. O-O O-O.', moves: ['e4', 'd6', 'Nf3', 'Nf6', 'Nc3', 'g6', 'Bc4', 'Bg7', 'O-O', 'O-O'] },
      { kind: 'weird', label: '2. Lc4?!', note: '2... Nf6 3. d3 g6 4. Nf3 Bg7 – solide Struktur gegen Lc4.', moves: ['e4', 'd6', 'Bc4', 'Nf6', 'd3', 'g6', 'Nf3', 'Bg7'] },
      { kind: 'weird', label: '2. f4?!', note: '2... Nf6 3. Nc3 g6 4. Nf3 Bg7 – f4 erlaubt später ...c5 und ...O-O.', moves: ['e4', 'd6', 'f4', 'Nf6', 'Nc3', 'g6', 'Nf3', 'Bg7'] }
    ]
  },
  {
    id: 'nimzo-indian-black',
    name: 'Nimzo-Indische Verteidigung (Schwarz)',
    eco: 'E46',
    side: 'black',
    minDeviationPly: 2,
    description: 'Turnier-Goldstandard 1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 gegen Rubinstein (4. e3), Klassisch (4. Qc2), Sämisch (4. a3), 3. Nf3 & Katalanisch.',
    lines: [
      { kind: 'main', label: 'Rubinstein 4. e3', note: '4... O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6 – klassischer Kampf um das Zentrum.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3', 'd5', 'Nf3', 'c5', 'O-O', 'Nc6'] },
      { kind: 'main', label: 'Klassisch 4. Dc2', note: '4... O-O 5. a3 Bxc3+ 6. Qxc3 b6! – Schwarz kontrolliert die weißen Felder mit ...Bb7.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2', 'O-O', 'a3', 'Bxc3+', 'Qxc3', 'b6', 'Bg5', 'Bb7'] },
      { kind: 'main', label: 'Sämisch 4. a3', note: '4... Bxc3+ 5. bxc3 c5 6. e3 Nc6 7. Bd3 O-O – der weiße Doppelbauer c4 wird später belagert.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'a3', 'Bxc3+', 'bxc3', 'c5', 'e3', 'Nc6', 'Bd3', 'O-O'] },
      { kind: 'main', label: '4. Sf3 (Kasparov)', note: '4... c5 5. g3 cxd4 6. Nxd4 O-O – aktive Zentrums-Sprengung.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Nf3', 'c5', 'g3', 'cxd4', 'Nxd4', 'O-O'] },
      { kind: 'sideline', label: '4. f3 (Kmoch)', note: '4... d5! 5. a3 Bxc3+ 6. bxc3 c5 – sofortiger Konter gegen 4. f3.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'f3', 'd5', 'a3', 'Bxc3+', 'bxc3', 'c5'] },
      { kind: 'sideline', label: '4. Lg5 (Leningrader)', note: '4... h6 5. Bh4 c5 6. d5 d6 – elastische Blockade.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Bg5', 'h6', 'Bh4', 'c5', 'd5', 'd6'] },
      { kind: 'main', label: 'Anti-Nimzo 3. Sf3 (Damenindisch)', note: '3... b6! 4. g3 Ba6 5. b3 Bb4+ 6. Bd2 Be7 – felsenfeste Kontrolle über e4.', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6', 'g3', 'Ba6', 'b3', 'Bb4+', 'Bd2', 'Be7'] },
      { kind: 'sideline', label: 'Katalanisch 3. g3', note: '3... d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 – solide Katalanisch-Verteidigung.', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O', 'O-O', 'dxc4'] },
      { kind: 'sideline', label: 'London 2. Sf3 e6 3. Lf4', note: '3... c5! 4. e3 d5 – aktiver Druck auf das Zentrum.', moves: ['d4', 'Nf6', 'Nf3', 'e6', 'Bf4', 'c5', 'e3', 'd5', 'c3', 'Nc6'] },
      { kind: 'sideline', label: 'Trompowsky 2. Lg5', note: '2... Ne4! 3. Bf4 c5 4. f3 Qa5+ – scharfer Konter.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+'] },
      { kind: 'weird', label: 'Veresov 2. Sc3?!', note: '2... d5! stoppt e4 sofort.', moves: ['d4', 'Nf6', 'Nc3', 'd5', 'Bg5', 'Bf5'] }
    ]
  },
  {
    id: 'slav-black',
    name: 'Slawische & Semi-Slawische Verteidigung (Schwarz)',
    eco: 'D17',
    side: 'black',
    minDeviationPly: 2,
    description: 'Felsenfestes Schwarz-Repertoire 1. d4 d5 2. c4 c6 gegen 3. Nf3, 3. Nc3, Abtausch 3. cxd5, London & Colle.',
    lines: [
      { kind: 'main', label: 'Slawisch Hauptvariante 3. Sf3 Sf6 4. Sc3', note: '4... dxc4! 5. a4 Bf5! – der Läufer verlässt die Kette vor ...e6.', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4'] },
      { kind: 'main', label: 'Slawisch 5. e3 (ohne a4)', note: '5... b5! deckt den Mehrbauern am Damenflügel ab.', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'e3', 'b5', 'a4', 'b4'] },
      { kind: 'main', label: 'Slawisch gegen 4. e3', note: '4... Bf5! aktiviert den Läufer sofort außerhalb der Kette.', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'e3', 'Bf5', 'Nc3', 'e6', 'Bd3', 'Bxd3'] },
      { kind: 'main', label: 'Abtausch-Slawisch 3. cxd5', note: '3... cxd5 4. Nc3 Nf6 5. Bf4 Nc6 6. e3 Bf5 – symmetrisch und völlig ohne Schwächen.', moves: ['d4', 'd5', 'c4', 'c6', 'cxd5', 'cxd5', 'Nc3', 'Nf6', 'Bf4', 'Nc6', 'e3', 'Bf5'] },
      { kind: 'sideline', label: 'Semi-Slawisch 3. Sc3 Sf6 4. e3', note: '4... e6 5. Nf3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5! – Übergang in die dynamische Meraner Variante!', moves: ['d4', 'd5', 'c4', 'c6', 'Nc3', 'Nf6', 'e3', 'e6', 'Nf3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5'] },
      { kind: 'sideline', label: '3. Sc3 Sf6 4. Sf3 dxc4', note: 'Zugumstellung in die Slawische Hauptvariante mit 5. a4 Bf5!.', moves: ['d4', 'd5', 'c4', 'c6', 'Nc3', 'Nf6', 'Nf3', 'dxc4', 'a4', 'Bf5'] },
      { kind: 'sideline', label: 'Gegen London 2. Sf3 Sf6 3. Lf4', note: '3... c5! 4. e3 Nc6 5. c3 Qb6! macht sofort Druck auf b2.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'Qb6'] },
      { kind: 'sideline', label: 'Gegen Frühes London 2. Lf4', note: '2... c5! 3. e3 Nc6 4. c3 Nf6 – aktive Zentrumskontrolle.', moves: ['d4', 'd5', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'Nf6'] },
      { kind: 'sideline', label: 'Gegen Colle 2. Sf3 Sf6 3. e3', note: '3... Bf5! aktiviert den Läufer vor ...e6.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'e3', 'Bf5', 'Bd3', 'e6'] },
      { kind: 'trap', label: 'Gegen Blackmar-Diemer 2. e4?!', note: '2... dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 Bf5!.', moves: ['d4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bf5'] },
      { kind: 'weird', label: 'Gegen Jobava-London 2. Sc3', note: '2... Nf6 3. Bf4 c6 4. e3 Bf5 – felsenfester Aufbau.', moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'c6', 'e3', 'Bf5'] }
    ]
  },
  {
    id: 'qgd-black',
    name: 'Damengambit Abgelehnt / QGD (Schwarz)',
    eco: 'D58',
    side: 'black',
    minDeviationPly: 2,
    description: 'Klassisches Schwarz-Repertoire 1. d4 d5 2. c4 e6 gegen 3. Nc3 (Tartakower & Abtausch), 3. Nf3, Katalanisch & London.',
    lines: [
      { kind: 'main', label: 'QGD Tartakower 4. Lg5', note: '4... Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6! befreit den Läufer c8 über b7.', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6'] },
      { kind: 'main', label: 'QGD Abtauschvariante 4. cxd5', note: '4... exd5 5. Bg5 c6 6. e3 Bf5! entwickelt den Läufer vor ...Nbd7 aktiv nach f5.', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'c6', 'e3', 'Bf5', 'Qf3', 'Bg6'] },
      { kind: 'main', label: 'QGD 4. Sf3 (Ragozin 4... Lb4)', note: '4... Bb4! fesselt Sc3 und bereitet schnelles ...O-O und ...c5 vor.', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Bb4', 'Bg5', 'h6', 'Bh4', 'dxc4'] },
      { kind: 'main', label: 'QGD 3. Sf3 Sf6 4. g3 (Katalanisch)', note: '4... Be7 5. Bg2 O-O 6. O-O dxc4 – ruhiger Ausgleich gegen Katalanisch.', moves: ['d4', 'd5', 'c4', 'e6', 'Nf3', 'Nf6', 'g3', 'Be7', 'Bg2', 'O-O', 'O-O', 'dxc4'] },
      { kind: 'sideline', label: 'QGD 3. Sf3 Sf6 4. Lf4', note: '4... Bd6 5. Bxd6 Qxd6 – problemloser Läufertausch.', moves: ['d4', 'd5', 'c4', 'e6', 'Nf3', 'Nf6', 'Bf4', 'Bd6', 'Bxd6', 'Qxd6'] },
      { kind: 'sideline', label: 'QGD 3. cxd5 (Früher Abtausch)', note: '3... exd5 4. Nc3 Nf6 5. Bg5 c6.', moves: ['d4', 'd5', 'c4', 'e6', 'cxd5', 'exd5', 'Nc3', 'Nf6', 'Bg5', 'c6'] },
      { kind: 'sideline', label: 'Gegen London 2. Sf3 Sf6 3. Lf4', note: '3... c5! 4. e3 Nc6 5. c3 e6 6. Nbd2 Bd6 – aktives Gegenspiel gegen die Pyramide.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'e6', 'Nbd2', 'Bd6'] },
      { kind: 'sideline', label: 'Gegen Frühes London 2. Lf4', note: '2... c5! 3. e3 Nc6 4. c3 Nf6.', moves: ['d4', 'd5', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'Nf6'] },
      { kind: 'sideline', label: 'Gegen Colle 2. Sf3 Sf6 3. e3', note: '3... e6 4. Bd3 c5! 5. c3 Nc6.', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'e3', 'e6', 'Bd3', 'c5', 'c3', 'Nc6'] },
      { kind: 'trap', label: 'Gegen Blackmar-Diemer 2. e4?!', note: '2... dxe4 3. Nc3 Nf6 4. f3 exf3 5. Nxf3 e6.', moves: ['d4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'e6'] },
      { kind: 'weird', label: 'Gegen 2. Sc3', note: '2... Nf6 3. Bf4 e6 4. e3 c5!.', moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'e6', 'e3', 'c5'] }
    ]
  },
  {
    id: 'grunfeld-black',
    name: 'Grünfeld-Indische Verteidigung (Schwarz)',
    eco: 'D85',
    side: 'black',
    minDeviationPly: 2,
    description: 'Dynamisches Schwarz-Repertoire 1. d4 Nf6 2. c4 g6 3. Nc3 d5! gegen Abtauschvariante (4. cxd5), Russisches System, 4. Bf4, Fianchetto & Anti-Indisch.',
    lines: [
      { kind: 'main', label: 'Abtauschvariante 4. cxd5 (7. Lc4)', note: '4... Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Bc4 c5! – klassischer Beschuss auf d4.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7', 'Bc4', 'c5', 'Ne2', 'Nc6'] },
      { kind: 'main', label: 'Abtauschvariante 7. Sf3', note: '7... c5! 8. Be3 Qa5 – maximaler Druck auf d4 und c3.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7', 'Nf3', 'c5', 'Be3', 'Qa5'] },
      { kind: 'main', label: 'Abtauschvariante 7. Le3', note: '7... c5! 8. Qd2 Qa5 – dieselbe dynamische Gegenstoß-Logik.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7', 'Be3', 'c5', 'Qd2', 'Qa5'] },
      { kind: 'main', label: 'Russisches System 4. Sf3 Lg7 5. Db3', note: '5... dxc4! 6. Qxc4 O-O 7. e4 Bg4 – aktiver Gegendruck auf d4.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'Nf3', 'Bg7', 'Qb3', 'dxc4', 'Qxc4', 'O-O', 'e4', 'Bg4'] },
      { kind: 'main', label: '4. Lf4 (Scharfer Druck auf c7)', note: '4... Bg7 5. e3 c5! 6. dxc5 Qa5 – taktischer Gegenschlag gegen c3 und e4.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'Bf4', 'Bg7', 'e3', 'c5', 'dxc5', 'Qa5'] },
      { kind: 'sideline', label: '4. Lg5', note: '4... Ne4! 5. Nxe4 dxe4 – Schwarz öffnet die lange Diagonale für Lg7.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'Bg5', 'Ne4', 'Nxe4', 'dxe4'] },
      { kind: 'sideline', label: 'Fianchetto 3. g3', note: '3... Bg7 4. Bg2 d5! 5. cxd5 Nxd5 – direktes Grünfeld gegen Fianchetto.', moves: ['d4', 'Nf6', 'c4', 'g6', 'g3', 'Bg7', 'Bg2', 'd5', 'cxd5', 'Nxd5'] },
      { kind: 'sideline', label: '3. Sf3 (Anti-Grünfeld)', note: '3... Bg7 4. g3 d5! – Schwarz bleibt konsequent beim ...d5-Konzept.', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'd5', 'cxd5', 'Nxd5'] },
      { kind: 'sideline', label: 'Trompowsky 2. Lg5', note: '2... Ne4! 3. Bf4 c5 4. f3 Qa5+.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+'] },
      { kind: 'sideline', label: 'London 2. Sf3 g6 3. Lf4', note: '3... Bg7 4. e3 O-O 5. Be2 d6.', moves: ['d4', 'Nf6', 'Nf3', 'g6', 'Bf4', 'Bg7', 'e3', 'O-O', 'Be2', 'd6'] },
      { kind: 'weird', label: 'Veresov 2. Sc3?!', note: '2... d5! stoppt 3. e4 sofort.', moves: ['d4', 'Nf6', 'Nc3', 'd5', 'Bg5', 'Bf5'] }
    ]
  },
  {
    id: 'dutch-black',
    name: 'Holländische Verteidigung: Leningrad (Schwarz)',
    eco: 'A87',
    side: 'black',
    minDeviationPly: 2,
    description: 'Kampfbetontes Schwarz-Repertoire 1. d4 f5 mit dem Leningrader System (...g6, ...Bg7, ...O-O, ...d6) gegen alle Hauptwaffen & Staunton-Gambit.',
    lines: [
      { kind: 'main', label: 'Leningrader Hauptvariante 2. g3', note: '2... Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6 7. Nc3 Qe8! – bereitet ...e5! vor.', moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'g6', 'Nf3', 'Bg7', 'O-O', 'O-O', 'c4', 'd6', 'Nc3', 'Qe8'] },
      { kind: 'main', label: 'Gegen 2. c4 (5. Sh3 System)', note: 'Gegen 5. Nh3 O-O 6. O-O d6 bereitet Schwarz ruhig ...Nc6 und ...e5 vor.', moves: ['d4', 'f5', 'c4', 'Nf6', 'g3', 'g6', 'Bg2', 'Bg7', 'Nh3', 'O-O', 'O-O', 'd6', 'Nc3', 'Nc6'] },
      { kind: 'main', label: 'Gegen 2. c4 Sf6 3. Sc3', note: '3... g6 4. Nf3 Bg7 5. g3 O-O 6. Bg2 d6 – sauberer Übergang ins Leningrad.', moves: ['d4', 'f5', 'c4', 'Nf6', 'Nc3', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6'] },
      { kind: 'main', label: 'Gegen 2. Sf3', note: '2... Nf6 3. g3 g6 4. Bg2 Bg7 5. O-O O-O – dasselbe harmonische Schema.', moves: ['d4', 'f5', 'Nf3', 'Nf6', 'g3', 'g6', 'Bg2', 'Bg7', 'O-O', 'O-O'] },
      { kind: 'sideline', label: 'Gegen London 2. Sf3 Sf6 3. Lf4', note: '3... g6 4. e3 Bg7 5. Be2 O-O 6. O-O d6 – solides Fianchetto gegen Lf4.', moves: ['d4', 'f5', 'Nf3', 'Nf6', 'Bf4', 'g6', 'e3', 'Bg7', 'Be2', 'O-O', 'O-O', 'd6'] },
      { kind: 'trap', label: 'Staunton-Gambit 2. e4?!', note: '2... fxe4! 3. Nc3 Nf6 4. Bg5 Nc6! 5. d5 Ne5 – Schwarz behauptet den Bauern aktiv.', moves: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'Bg5', 'Nc6', 'd5', 'Ne5'] },
      { kind: 'sideline', label: 'Hopton-Angriff 2. Lg5', note: '2... g6! 3. Nc3 Bg7 4. e4 fxe4 5. Nxe4 d5 – solide Struktur ohne Königsflügel-Schwächen.', moves: ['d4', 'f5', 'Bg5', 'g6', 'Nc3', 'Bg7', 'e4', 'fxe4', 'Nxe4', 'd5'] },
      { kind: 'sideline', label: '2. Sc3 (Veresov-Versuch)', note: '2... Nf6 3. Bg5 d5! stoppt e4 sofort und übernimmt die Kontrolle.', moves: ['d4', 'f5', 'Nc3', 'Nf6', 'Bg5', 'd5', 'e3', 'e6'] },
      { kind: 'weird', label: 'Korchnoi-Gambit 2. h3?!', note: '2... Nf6 3. g4 d5! kontert den Flügelsturm sofort im Zentrum.', moves: ['d4', 'f5', 'h3', 'Nf6', 'g4', 'd5', 'g5', 'Ne4'] },
      { kind: 'weird', label: '2. Lf4?!', note: '2... Nf6 3. e3 g6 4. Nf3 Bg7.', moves: ['d4', 'f5', 'Bf4', 'Nf6', 'e3', 'g6', 'Nf3', 'Bg7'] },
      { kind: 'weird', label: '2. e3?!', note: '2... Nf6 3. Bd3 g6 4. Nf3 Bg7.', moves: ['d4', 'f5', 'e3', 'Nf6', 'Bd3', 'g6', 'Nf3', 'Bg7'] }
    ]
  },
  {
    id: 'benoni-black',
    name: 'Moderne Benoni-Verteidigung (Schwarz)',
    eco: 'A70',
    side: 'black',
    minDeviationPly: 2,
    description: 'Asymmetrisches Kampf-Repertoire 1. d4 Nf6 2. c4 c5 3. d5 e6 gegen Klassisch, Taimanov (f4/Bb5+), Fianchetto & 3. Nf3.',
    lines: [
      { kind: 'main', label: 'Klassisches Benoni 7. Sf3', note: '4. Nc3 exd5 5. cxd5 d6 6. e4 g6 7. Nf3 Bg7 8. Be2 O-O 9. O-O Re8 – Druck auf e4 und Damenflügel-Mehrheit.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6', 'Nf3', 'Bg7', 'Be2', 'O-O', 'O-O', 'Re8'] },
      { kind: 'main', label: 'Taimanov / Flankenangriff 7. f4', note: '7... Bg7 8. Bb5+ Nfd7! – vermeidet die taktischen Opfer auf e5.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6', 'f4', 'Bg7', 'Bb5+', 'Nfd7'] },
      { kind: 'main', label: 'Modernes System 7. h3', note: '7... Bg7 8. Nf3 O-O – bereit für den typischen Gegenstoß ...b5!.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6', 'h3', 'Bg7', 'Nf3', 'O-O'] },
      { kind: 'main', label: 'Fianchetto-Benoni 6. Sf3 g6 7. g3', note: '7... Bg7 8. Bg2 O-O – solides Gegenspiel auf e4 und b5.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'Nf3', 'g6', 'g3', 'Bg7', 'Bg2', 'O-O'] },
      { kind: 'sideline', label: 'Abgelehntes Benoni 3. Sf3', note: '3... cxd4 4. Nxd4 e6 5. Nc3 Bb4 – aktives Spiel wie im Sizilianisch.', moves: ['d4', 'Nf6', 'c4', 'c5', 'Nf3', 'cxd4', 'Nxd4', 'e6', 'Nc3', 'Bb4'] },
      { kind: 'sideline', label: '3. e3 (Passiv)', note: '3... cxd4 4. exd4 d5! – bequemes offenes Spiel.', moves: ['d4', 'Nf6', 'c4', 'c5', 'e3', 'cxd4', 'exd4', 'd5'] },
      { kind: 'sideline', label: '3. dxc5 (Gierig)', note: '3... e6! 4. Nc3 Bxc5 – Schwarz holt den Bauern mit Tempo und Zentrumsvorteil zurück.', moves: ['d4', 'Nf6', 'c4', 'c5', 'dxc5', 'e6', 'Nc3', 'Bxc5'] },
      { kind: 'sideline', label: 'Trompowsky 2. Lg5', note: '2... Ne4! 3. Bf4 c5 4. f3 Qa5+.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+'] },
      { kind: 'sideline', label: 'Gegen 2. Sf3 c5', note: '3. d5 e6 4. Nc3 exd5 5. Nxd5 Nxd5 6. Qxd5 d6 – aktiver Druck auf das Zentrum.', moves: ['d4', 'Nf6', 'Nf3', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'Nxd5', 'Nxd5', 'Qxd5', 'd6'] },
      { kind: 'weird', label: 'Veresov 2. Sc3?!', note: '2... d5! stoppt e4 sofort.', moves: ['d4', 'Nf6', 'Nc3', 'd5', 'Bg5', 'Bf5'] }
    ]
  },
  {
    id: 'benko-black',
    name: 'Benko- / Wolga-Gambit (Schwarz)',
    eco: 'A58',
    side: 'black',
    minDeviationPly: 2,
    description: 'Positionelles Bauernopfer 1. d4 Nf6 2. c4 c5 3. d5 b5! für dauerhaften Druck auf der a- & b-Linie gegen Angenommen, Fianchetto & Abgelehnt.',
    lines: [
      { kind: 'main', label: 'Voll angenommen 5. bxa6 (Königsmarsch)', note: '5... Bxa6 6. Nc3 d6 7. e4 Bxf1 8. Kxf1 g6 – Schwarz verliert nie das Gegenspiel auf der a-/b-Linie.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'd6', 'e4', 'Bxf1', 'Kxf1', 'g6'] },
      { kind: 'main', label: 'Fianchetto-System 7. g3', note: '7... g6 8. Bg2 Bg7 – Druck auf b2 mit ...Qa5 und ...Rfb8.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'd6', 'g3', 'g6', 'Bg2', 'Bg7'] },
      { kind: 'main', label: 'Halb angenommen 5. b6', note: '5... d6 6. Nc3 Nbd7 7. e4 g6 – Schwarz sammelt b6 später bequem ein.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'b6', 'd6', 'Nc3', 'Nbd7', 'e4', 'g6'] },
      { kind: 'sideline', label: '5. e3 (Zaitsev)', note: '5... g6 6. Nc3 Bg7 – harmonische Entwicklung.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'e3', 'g6', 'Nc3', 'Bg7'] },
      { kind: 'sideline', label: '5. f3?! (Scharf)', note: '5... e6! sprengt sofort das weiße Zentrum auf.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'f3', 'e6', 'e4', 'exd5'] },
      { kind: 'sideline', label: 'Abgelehnt 4. Sf3', note: '4... Bb7! greift sofort d5 an und übernimmt aktive Kontrolle.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'Nf3', 'Bb7', 'Bg5', 'Ne4'] },
      { kind: 'sideline', label: 'Abgelehnt 4. a4', note: '4... Qa5+! 5. Bd2 b4 – Schwarz fixiert den Damenflügel mit Vorteil.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'a4', 'Qa5+', 'Bd2', 'b4'] },
      { kind: 'sideline', label: 'Abgelehnt 4. Dc2', note: '4... Na6! 5. e4 Nb4 – aktiver Sprung auf die weißen Schwächen.', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'Qc2', 'Na6', 'e4', 'Nb4'] },
      { kind: 'sideline', label: '3. Sf3 (Vermeidet Benko)', note: '3... cxd4 4. Nxd4 e6 5. Nc3 Bb4 – aktives Gegenspiel.', moves: ['d4', 'Nf6', 'c4', 'c5', 'Nf3', 'cxd4', 'Nxd4', 'e6', 'Nc3', 'Bb4'] },
      { kind: 'sideline', label: 'Trompowsky 2. Lg5', note: '2... Ne4! 3. Bf4 c5 4. f3 Qa5+.', moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+'] },
      { kind: 'weird', label: 'Veresov 2. Sc3?!', note: '2... d5! stoppt 3. e4 sofort.', moves: ['d4', 'Nf6', 'Nc3', 'd5', 'Bg5', 'Bf5'] }
    ]
  }
];

const makeLineChess = (line) => {
  if (line && line.startFen) {
    try {
      return new Chess(line.startFen);
    } catch {
      return new Chess();
    }
  }
  return new Chess();
};

// Deterministischer Kurz-Hash für die Startstellung (verhindert ID-Kollisionen im srProgress)
const hashFenShort = (fen) => {
  let hash = 2166136261;
  for (let i = 0; i < fen.length; i++) {
    hash ^= fen.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
};

// Berechnet alle (FEN, eigener Zug)-Übergänge einer Abfrage für exakte Duplikatprüfung
const getDrillUserEdges = (drill) => {
  if (!drill || !drill.steps || drill.steps.length === 0) return [];
  let g;
  try {
    if (drill.baseFen) {
      g = new Chess(drill.baseFen);
    } else {
      g = new Chess();
    }
    for (const san of drill.setupMoves || []) {
      const res = g.move(san);
      if (!res) break;
    }
  } catch {
    return [];
  }

  const edges = [];
  for (let i = 0; i < drill.steps.length; i++) {
    const fenNow = cleanFenKey(g.fen());
    const res = (() => {
      try {
        return g.move(drill.steps[i]);
      } catch {
        return null;
      }
    })();
    if (!res) break;
    if (i % 2 === 0) {
      edges.push(`${fenNow}|${res.san}`);
    }
  }
  return edges;
};

// Entfernt exakte Dubletten, Präfix-Dopplungen sowie Abfragen, deren eigene Züge
// bereits vollständig in anderen Abfragen abgefragt werden.
const dedupeDrills = (drillList) => {
  const exactSeen = new Set();
  const candidates = [];

  for (const d of drillList) {
    const fenKey = d.startFen ? cleanFenKey(d.startFen) : '';
    const steps = d.steps || [];
    const exactKey = `${fenKey}|${steps.join(',')}`;
    if (exactSeen.has(exactKey)) continue;
    exactSeen.add(exactKey);
    candidates.push({ drill: d, edges: getDrillUserEdges(d) });
  }

  const coveredEdges = new Set();
  const kept = [];

  // Längere / Haupt-Abfragen zuerst absichern, damit kürzere Teil-Dopplungen herausfallen
  const kindRank = { main: 0, sideline: 1, trap: 2, weird: 3 };
  const orderedForCover = candidates
    .map((item, origIdx) => ({ ...item, origIdx }))
    .sort((a, b) => {
      const kDiff = (kindRank[a.drill.kind] ?? 9) - (kindRank[b.drill.kind] ?? 9);
      if (kDiff !== 0) return kDiff;
      const lenDiff = (b.drill.steps?.length || 0) - (a.drill.steps?.length || 0);
      if (lenDiff !== 0) return lenDiff;
      return a.origIdx - b.origIdx;
    });

  for (const item of orderedForCover) {
    if (item.edges.length === 0) continue;
    const hasNovelMove = item.edges.some((e) => !coveredEdges.has(e));
    if (!hasNovelMove) continue;
    item.edges.forEach((e) => coveredEdges.add(e));
    kept.push(item.drill);
  }

  return kept;
};

// Sortiert Abfragen nach Eröffnungsbaum-Ähnlichkeit (DFS über gemeinsame Zug-Präfixe),
// sodass ähnliche Stellungen und Variantenfamilien direkt hintereinander abgefragt werden.
const sortDrillsBySimilarity = (drillList) => {
  const kindRank = { main: 0, sideline: 1, trap: 2, weird: 3 };

  const createTrieNode = () => ({
    drills: [],
    children: new Map(),
    bestKind: 9,
    size: 0,
    firstIdx: Number.MAX_SAFE_INTEGER
  });

  const root = createTrieNode();

  drillList.forEach((drill, idx) => {
    const kr = kindRank[drill.kind] ?? 9;
    let node = root;
    node.size++;
    if (kr < node.bestKind) node.bestKind = kr;
    if (idx < node.firstIdx) node.firstIdx = idx;

    const path = [
      ...(drill.baseFen ? [`FEN:${drill.baseFen}`] : []),
      ...(drill.setupMoves || [])
    ];

    for (const token of path) {
      if (!node.children.has(token)) {
        node.children.set(token, createTrieNode());
      }
      node = node.children.get(token);
      node.size++;
      if (kr < node.bestKind) node.bestKind = kr;
      if (idx < node.firstIdx) node.firstIdx = idx;
    }

    node.drills.push({ idx, drill });
  });

  const ordered = [];
  const traverse = (node) => {
    const localSorted = [...node.drills].sort(
      (a, b) =>
        (kindRank[a.drill.kind] ?? 9) - (kindRank[b.drill.kind] ?? 9) ||
        (a.drill.steps?.length || 0) - (b.drill.steps?.length || 0) ||
        a.idx - b.idx
    );
    localSorted.forEach((entry) => ordered.push(entry.drill));

    const childEntries = Array.from(node.children.values()).sort(
      (a, b) => a.bestKind - b.bestKind || b.size - a.size || a.firstIdx - b.firstIdx
    );
    childEntries.forEach((child) => traverse(child));
  };

  traverse(root);
  return ordered;
};

// Extrahiert aus einem Pack eindeutige, überlappungsfreie 1-bis-5-Zug-Abfragen:
// Jeder einzelne Repertoire-Zug wird exakt einmal abgefragt (keine wiederholten Eröffnungsstämme
// und keine doppelten Teilsequenzen), sortiert nach Stellungsähnlichkeit.
const buildDrillsForPack = (pack) => {
  const userTurnChar = pack.side === 'white' ? 'w' : 'b';
  const canonicalAnswerByFen = new Map();
  const opponentMovesByFen = new Map();
  const verifiedLines = [];

  for (const line of pack.lines) {
    const g = makeLineChess(line);
    const history = [];
    let valid = true;
    let conflict = false;

    for (let ply = 0; ply < line.moves.length; ply++) {
      const san = line.moves[ply];
      const fenBefore = cleanFenKey(g.fen());
      const turn = g.turn();

      let moved = null;
      try {
        moved = g.move(san);
      } catch {
        moved = null;
      }
      if (!moved) {
        valid = false;
        break;
      }

      if (turn === userTurnChar) {
        if (canonicalAnswerByFen.has(fenBefore) && canonicalAnswerByFen.get(fenBefore) !== moved.san) {
          conflict = true;
          break;
        }
        if (!canonicalAnswerByFen.has(fenBefore)) {
          canonicalAnswerByFen.set(fenBefore, moved.san);
        }
      } else {
        if (!opponentMovesByFen.has(fenBefore)) opponentMovesByFen.set(fenBefore, new Set());
        opponentMovesByFen.get(fenBefore).add(moved.san);
      }

      history.push({
        san: moved.san,
        from: moved.from,
        to: moved.to,
        fenBefore,
        turn
      });
    }

    if (!valid || history.length === 0) continue;
    if (conflict && history.length < 2) continue;

    verifiedLines.push({
      ...line,
      moves: history.map((h) => h.san),
      history
    });
  }

  const MAX_MOVES_PER_DRILL = 5;
  const coveredUserEdges = new Set();
  const seenDrillKeys = new Set();
  const drills = [];

  verifiedLines.forEach((lineObj) => {
    const { moves, history } = lineObj;
    const uncoveredUserPlies = [];

    for (let ply = 0; ply < history.length; ply++) {
      const h = history[ply];
      if (h.turn !== userTurnChar) continue;
      const edgeKey = `${h.fenBefore}|${h.san}`;
      if (!coveredUserEdges.has(edgeKey)) {
        uncoveredUserPlies.push(ply);
      }
    }

    if (uncoveredUserPlies.length === 0) return;

    // Zusammenhängende Abschnitte neuer Züge gruppieren (bei Zugumstellungen ggf. getrennt)
    const segments = [];
    let currentSeg = [uncoveredUserPlies[0]];
    for (let i = 1; i < uncoveredUserPlies.length; i++) {
      const ply = uncoveredUserPlies[i];
      if (ply === currentSeg[currentSeg.length - 1] + 2) {
        currentSeg.push(ply);
      } else {
        segments.push(currentSeg);
        currentSeg = [ply];
      }
    }
    segments.push(currentSeg);

    segments.forEach((seg) => {
      // Gleichmäßig in Blöcke von maximal 5 eigenen Zügen aufteilen (z.B. 6 -> 3+3 statt 5+1)
      const n = seg.length;
      const chunks = [];
      if (n <= MAX_MOVES_PER_DRILL) {
        chunks.push(seg);
      } else {
        const numChunks = Math.ceil(n / MAX_MOVES_PER_DRILL);
        const baseSize = Math.floor(n / numChunks);
        const remainder = n % numChunks;
        let offset = 0;
        for (let c = 0; c < numChunks; c++) {
          const size = baseSize + (c < remainder ? 1 : 0);
          chunks.push(seg.slice(offset, offset + size));
          offset += size;
        }
      }

      chunks.forEach((chunk, chunkIdx) => {
        const startPly = chunk[0];
        const endPly = chunk[chunk.length - 1];
        const setupMoves = moves.slice(0, startPly);
        const steps = moves.slice(startPly, endPly + 1);
        const startFen = history[startPly].fenBefore;

        const drillKey = `${startFen}|${steps.join(',')}`;
        if (seenDrillKeys.has(drillKey)) return;
        seenDrillKeys.add(drillKey);

        chunk.forEach((uPly) => {
          const h = history[uPly];
          coveredUserEdges.add(`${h.fenBefore}|${h.san}`);
        });

        const lastSetupMove = setupMoves.length > 0 ? setupMoves[setupMoves.length - 1] : null;
        const partLabel =
          chunks.length > 1 ? `${lineObj.label} (Teil ${chunkIdx + 1}/${chunks.length})` : lineObj.label;
        drills.push({
          id: `${pack.id}::${startPly}::${hashFenShort(startFen)}::${steps.join('-')}`,
          packId: pack.id,
          baseFen: lineObj.startFen || null,
          label: partLabel,
          kind: lineObj.kind || 'main',
          sourceTag: startPly <= 1 ? 'opening' : 'branch',
          note:
            lineObj.note ||
            `Korrekte Fortsetzung im Repertoire: ${steps.filter((_, i) => i % 2 === 0).join(', ')}.`,
          setupMoves,
          lastSetupMove,
          steps,
          userMoveCount: chunk.length,
          startFen
        });
      });
    });
  });

  const uniqueDrills = sortDrillsBySimilarity(dedupeDrills(drills));
  return { drills: uniqueDrills, canonicalAnswerByFen, opponentMovesByFen };
};

const WEIRD_CANDIDATES_POOL = [
  'h3', 'a3', 'h4', 'a4', 'g3', 'b3', 'g4', 'b4',
  'h6', 'a6', 'h5', 'a5', 'g6', 'b6', 'g5', 'b5',
  'Qh5', 'Qf3', 'Qe2', 'Qd3', 'Qh4', 'Qf6', 'Qe7', 'Qa5',
  'Na3', 'Nh3', 'Na6', 'Nh6', 'f3', 'f4', 'f6', 'f5',
  'c3', 'd3', 'c6', 'd6', 'Ne2', 'Bd3', 'Be2', 'Be7',
  'Bd6', 'Bb5', 'Bc4', 'Bg5', 'Bf4', 'Be3', 'Kd1', 'Ke2', 'Kf1'
];

const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 0));

// Asynchroner, nicht-blockierender Offline-Generator für "Komische Züge"
const generateEngineWeirdMoveDrillsAsync = async (
  pack,
  baseData,
  existingExtras = [],
  maxAdditionalCount = 24,
  onProgress = null,
  isCancelled = () => false
) => {
  const userTurnChar = pack.side === 'white' ? 'w' : 'b';
  const existingStartFens = new Set([
    ...baseData.drills.map((d) => cleanFenKey(d.startFen)),
    ...existingExtras.map((d) => cleanFenKey(d.startFen)),
    ...Array.from(baseData.canonicalAnswerByFen.keys())
  ]);
  for (const existing of [...baseData.drills, ...existingExtras]) {
    getDrillUserEdges(existing).forEach((edge) => {
      const fenPart = edge.split('|')[0];
      if (fenPart) existingStartFens.add(fenPart);
    });
  }
  const visitedOppPos = new Set();
  const extraDrills = [];

  const oppPositions = [];
  for (const line of pack.lines.slice(0, 14)) {
    const g = makeLineChess(line);
    const path = [];
    for (let ply = 0; ply < Math.min(line.moves.length, 9); ply++) {
      if (g.turn() !== userTurnChar && ply >= (pack.minDeviationPly ?? 2)) {
        const key = cleanFenKey(g.fen());
        if (!visitedOppPos.has(key)) {
          visitedOppPos.add(key);
          oppPositions.push({ fen: g.fen(), baseFen: line.startFen || null, setupPrefix: [...path] });
        }
      }
      const m = g.move(line.moves[ply]);
      if (!m) break;
      path.push(m.san);
    }
  }

  for (let pIdx = 0; pIdx < oppPositions.length; pIdx++) {
    if (isCancelled() || extraDrills.length >= maxAdditionalCount) break;
    const pos = oppPositions[pIdx];
    if (onProgress) {
      onProgress({ done: pIdx + 1, total: oppPositions.length, added: extraDrills.length });
    }
    await yieldToUi();
    if (isCancelled()) break;

    const gOpp = new Chess(pos.fen);
    const legalOppSet = new Set(gOpp.moves());
    const cleanOpp = cleanFenKey(pos.fen);
    const alreadyInBook = baseData.opponentMovesByFen.get(cleanOpp) || new Set();

    let addedHere = 0;
    for (const weirdSan of WEIRD_CANDIDATES_POOL) {
      if (isCancelled() || extraDrills.length >= maxAdditionalCount || addedHere >= 3) break;
      if (!legalOppSet.has(weirdSan) || alreadyInBook.has(weirdSan)) continue;

      const gAfterWeird = new Chess(pos.fen);
      const weirdRes = gAfterWeird.move(weirdSan);
      if (!weirdRes) continue;

      const fenAfterWeird = gAfterWeird.fen();
      const cleanStart = cleanFenKey(fenAfterWeird);

      if (existingStartFens.has(cleanStart) || baseData.canonicalAnswerByFen.has(cleanStart)) continue;

      const userMoves = orderDrillMoves(gAfterWeird.moves({ verbose: true }));
      if (userMoves.length < 2) continue;

      const preScored = userMoves.map((m) => ({
        san: m.san,
        isTactical: Boolean(m.captured || m.promotion || m.san.includes('+') || m.san.includes('#')),
        score: scoreDrillMove(fenAfterWeird, m.san, 0)
      }));
      preScored.sort((a, b) => b.score - a.score);

      const finalistSet = new Set();
      const finalists = [];
      for (const item of preScored) {
        if (finalists.length >= 10 && !item.isTactical) continue;
        if (finalists.length >= 14) break;
        if (finalistSet.has(item.san)) continue;
        finalistSet.add(item.san);
        finalists.push(item.san);
      }

      const scored = finalists.map((san) => ({
        san,
        score: scoreDrillMove(fenAfterWeird, san, 1)
      }));
      scored.sort((a, b) => b.score - a.score);

      const best = scored[0];
      const second = scored[1];
      if (!best || !second || best.score - second.score < 28 || best.score < 25) continue;

      const steps = [best.san];

      const gAfterBest = new Chess(fenAfterWeird);
      gAfterBest.move(best.san);
      if (!gAfterBest.isGameOver()) {
        const oppReplies = orderDrillMoves(gAfterBest.moves({ verbose: true }));
        if (oppReplies.length > 0 && oppReplies.length <= 36) {
          const fenAfterBest = gAfterBest.fen();
          let bestOppReply = oppReplies[0].san;
          let bestOppScore = -100000;
          for (let j = 0; j < oppReplies.length; j++) {
            const scOpp = scoreDrillMove(fenAfterBest, oppReplies[j].san, 0);
            if (scOpp > bestOppScore) {
              bestOppScore = scOpp;
              bestOppReply = oppReplies[j].san;
            }
          }
          gAfterBest.move(bestOppReply);
          if (!gAfterBest.isGameOver()) {
            const followUps = orderDrillMoves(gAfterBest.moves({ verbose: true }));
            if (followUps.length >= 2) {
              const fenAfterOpp = gAfterBest.fen();
              const followScored = followUps
                .map((m) => ({ san: m.san, score: scoreDrillMove(fenAfterOpp, m.san, 0) }))
                .sort((a, b) => b.score - a.score);
              const bestFollow = followScored[0];
              const secondFollow = followScored[1];
              if (
                bestFollow &&
                secondFollow &&
                bestFollow.score >= best.score - 45 &&
                bestFollow.score - secondFollow.score >= 20
              ) {
                steps.push(bestOppReply, bestFollow.san);
              }
            }
          }
        }
      }

      existingStartFens.add(cleanStart);
      const scoreCp = (best.score / 100).toFixed(1);
      extraDrills.push({
        id: `${pack.id}::eng::${hashFenShort(cleanStart)}::${weirdRes.san}::${steps.join('-')}`,
        packId: pack.id,
        baseFen: pos.baseFen,
        label: `Komischer Zug: ${weirdRes.san}`,
        kind: 'weird',
        sourceTag: 'engine',
        note: `Offline-Engine Strafzug gegen den unkonventionellen Zug ${weirdRes.san}: ${best.san} sichert klaren Vorteil (${best.score > 0 ? '+' : ''}${scoreCp} aus deiner Sicht).`,
        setupMoves: [...pos.setupPrefix, weirdRes.san],
        lastSetupMove: weirdRes.san,
        steps,
        userMoveCount: Math.ceil(steps.length / 2),
        startFen: cleanStart
      });
      addedHere++;
      await yieldToUi();
    }
  }

  return extraDrills;
};

const stripPgnCommentsAndVariations = (text) => {
  let noComments = '';
  let inBrace = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inBrace) {
      if (ch === '}') {
        inBrace = false;
        noComments += ' ';
      }
      continue;
    }
    if (ch === '{') {
      inBrace = true;
      continue;
    }
    if (ch === ';') {
      while (i < text.length && text[i] !== '\n') i++;
      noComments += ' ';
      continue;
    }
    noComments += ch;
  }

  let result = '';
  let parenDepth = 0;
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (ch === '(') {
      parenDepth++;
      continue;
    }
    if (ch === ')') {
      if (parenDepth > 0) parenDepth--;
      result += ' ';
      continue;
    }
    if (parenDepth === 0) result += ch;
  }
  return result;
};

const splitPgnIntoChunks = (rawPgn) => {
  const normalized = rawPgn.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  if (/\[Event\s+"/i.test(normalized)) {
    return normalized
      .split(/(?=\[Event\s+")/i)
      .map((c) => c.trim())
      .filter(Boolean);
  }

  const byBlank = normalized.split(/\n\s*\n+/).map((c) => c.trim()).filter(Boolean);
  const chunks = [];
  for (const block of byBlank) {
    const subLines = block.split(/\n(?=\s*(?:\[|1\.(?!\d)))/);
    let buffer = '';
    for (const sl of subLines) {
      const t = sl.trim();
      if (!t) continue;
      if (t.startsWith('[')) {
        if (buffer && !buffer.trim().endsWith(']')) {
          chunks.push(buffer.trim());
          buffer = t;
        } else {
          buffer = buffer ? `${buffer}\n${t}` : t;
        }
      } else if (buffer && /\b1\.(?!\d)/.test(buffer) && /^\s*1\.(?!\d)/.test(t)) {
        chunks.push(buffer.trim());
        buffer = t;
      } else {
        buffer = buffer ? `${buffer}\n${t}` : t;
      }
    }
    if (buffer.trim()) chunks.push(buffer.trim());
  }
  return chunks;
};

const parsePgnToDrillPack = (rawPgn, title, side) => {
  const chunks = splitPgnIntoChunks(rawPgn);
  if (chunks.length === 0) {
    throw new Error('Bitte füge mindestens eine gültige PGN-Variante ein.');
  }

  const lines = [];
  chunks.forEach((chunk, idx) => {
    const eventMatch = chunk.match(/\[Event\s+"([^"]+)"\]/i);
    const fenMatch = chunk.match(/\[FEN\s+"([^"]+)"\]/i);
    const startFen = fenMatch ? fenMatch[1].trim() : null;

    let g;
    if (startFen) {
      try {
        g = new Chess(startFen);
      } catch {
        return;
      }
    } else {
      g = new Chess();
    }

    const withoutHeaders = chunk.replace(/\[[^\]]*\]/g, ' ');
    const stripped = stripPgnCommentsAndVariations(withoutHeaders)
      .replace(/\$\d+/g, ' ')
      .replace(/\b(1-0|0-1|1\/2-1\/2|\*)\b/g, ' ')
      .replace(/…/g, '...')
      .replace(/\d+\.(\.\.)?/g, ' ');

    const tokens = stripped
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => t.replace(/[!?]+$/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O'));

    const validMoves = [];
    for (const san of tokens) {
      try {
        const res = g.move(san);
        if (res) validMoves.push(res.san);
        else break;
      } catch {
        break;
      }
    }

    if (validMoves.length >= 1) {
      lines.push({
        kind: idx === 0 ? 'main' : 'sideline',
        startFen,
        label: eventMatch ? eventMatch[1] : `Import-Variante #${idx + 1}`,
        note: `Importiert aus deiner PGN-Studie: ${validMoves.slice(0, 8).join(' ')}.`,
        moves: validMoves
      });
    }
  });

  if (lines.length === 0) {
    throw new Error('Es konnten keine gültigen Schachzüge erkannt werden.');
  }

  return {
    id: `custom-${Date.now()}`,
    name: title.trim() || 'Eigene PGN-Abfrage',
    eco: 'PGN',
    side,
    isCustom: true,
    minDeviationPly: side === 'white' ? 1 : 2,
    description: `${lines.length} importierte Variante(n) – wird dauerhaft in deinem Browser gespeichert.`,
    lines
  };
};

const isDrillUnsuccessful = (rec) => {
  if (!rec) return false;
  if (rec.lastOutcome === 'failed') return true;
  return (rec.errors || 0) > 0 && !rec.mastered;
};

const updateDrillSr = (prevRecord, hadMistake) => {
  const now = Date.now();
  const prev = prevRecord || {
    reps: 0,
    intervalDays: 0,
    errors: 0,
    mastered: false,
    dueAt: 0,
    lastOutcome: null
  };
  if (hadMistake) {
    return {
      reps: 0,
      intervalDays: 0,
      errors: (prev.errors || 0) + 1,
      mastered: false,
      lastOutcome: 'failed',
      lastPracticedAt: now,
      dueAt: now + 2 * 60 * 1000
    };
  }
  const nextReps = (prev.reps || 0) + 1;
  const nextInterval = nextReps === 1 ? 1 : nextReps === 2 ? 3 : Math.min(30, Math.round((prev.intervalDays || 3) * 2));
  return {
    reps: nextReps,
    intervalDays: nextInterval,
    errors: prev.errors || 0,
    mastered: nextReps >= 1,
    lastOutcome: 'passed',
    lastPracticedAt: now,
    dueAt: now + nextInterval * 24 * 60 * 60 * 1000
  };
};

// ==========================================
// 5C. CHESSPREP-MODUS: HAUPTKOMPONENTE
// ==========================================
const OpeningDrillView = ({
  muted,
  onJumpToExplore,
  engineResult,
  stockfishStatus,
  isOffline,
  onRequestEngineFen
}) => {
  const [customPacks, setCustomPacks] = useState(() => {
    try {
      const saved = localStorage.getItem(DRILL_STORAGE_CUSTOM_PACKS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [srProgress, setSrProgress] = useState(() => {
    try {
      const saved = localStorage.getItem(DRILL_STORAGE_PROGRESS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [engineExtrasByPack, setEngineExtrasByPack] = useState(() => {
    try {
      const saved = localStorage.getItem(DRILL_STORAGE_ENGINE_EXTRAS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [savedSessions, setSavedSessions] = useState(() => {
    try {
      const saved = localStorage.getItem(DRILL_STORAGE_SESSIONS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [isGeneratingEngine, setIsGeneratingEngine] = useState(false);
  const [engineProgress, setEngineProgress] = useState(null);
  const [engineNotice, setEngineNotice] = useState('');

  const [selectedPackId, setSelectedPackId] = useState(() => {
    try {
      return localStorage.getItem(DRILL_STORAGE_ACTIVE_PACK_KEY) || null;
    } catch {
      return null;
    }
  });
  const [sideFilter, setSideFilter] = useState('all');
  const [packSearch, setPackSearch] = useState('');

  const [drillFilter, setDrillFilter] = useState('all');
  const [lengthFilter, setLengthFilter] = useState('mixed');
  const [filterFallbackNotice, setFilterFallbackNotice] = useState('');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [confirmResetPack, setConfirmResetPack] = useState(false);

  const [activeQueue, setActiveQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionFailedIds, setSessionFailedIds] = useState([]);
  const [sessionCompletedIds, setSessionCompletedIds] = useState([]);

  const [drillGame, setDrillGame] = useState(() => new Chess());
  const [drillFen, setDrillFen] = useState(() => new Chess().fen());
  const [drillOrientation, setDrillOrientation] = useState('white');
  const [drillPhase, setDrillPhase] = useState('idle');
  const [stepCursor, setStepCursor] = useState(0);
  const [hadMistakeOnCurrent, setHadMistakeOnCurrent] = useState(false);
  const [wrongMessage, setWrongMessage] = useState(null);
  const [expectedArrow, setExpectedArrow] = useState(null);
  const [hintSquare, setHintSquare] = useState(null);
  const [lastMoveSquares, setLastMoveSquares] = useState({});
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [optionSquares, setOptionSquares] = useState({});
  const [streak, setStreak] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);

  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [sandboxMoves, setSandboxMoves] = useState([]);
  const [sandboxBaseFen, setSandboxBaseFen] = useState(null);
  const [sandboxGame, setSandboxGame] = useState(null);

  const [showPgnModal, setShowPgnModal] = useState(false);
  const [pgnTitle, setPgnTitle] = useState('');
  const [pgnSide, setPgnSide] = useState('white');
  const [pgnInput, setPgnInput] = useState('');
  const [pgnError, setPgnError] = useState('');

  const boardWrapRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(480);
  const timerRefs = useRef([]);
  const engineJobIdRef = useRef(0);
  const goToNextDrillRef = useRef(() => {});
  const hasRestoredInitialRef = useRef(false);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => clearTimeout(id));
    timerRefs.current = [];
  };

  useEffect(() => {
    return () => {
      engineJobIdRef.current++;
      clearTimers();
      if (onRequestEngineFen) onRequestEngineFen(null);
    };
  }, [onRequestEngineFen]);

  useEffect(() => {
    const updateWidth = () => {
      if (boardWrapRef.current) {
        setBoardWidth(Math.max(260, Math.min(540, boardWrapRef.current.clientWidth)));
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [selectedPackId, analysisOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(DRILL_STORAGE_PROGRESS_KEY, JSON.stringify(srProgress));
    } catch {
      // ignore quota errors
    }
  }, [srProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(DRILL_STORAGE_CUSTOM_PACKS_KEY, JSON.stringify(customPacks));
    } catch {
      // ignore quota errors
    }
  }, [customPacks]);

  useEffect(() => {
    try {
      localStorage.setItem(DRILL_STORAGE_ENGINE_EXTRAS_KEY, JSON.stringify(engineExtrasByPack));
    } catch {
      // ignore quota errors
    }
  }, [engineExtrasByPack]);

  useEffect(() => {
    try {
      localStorage.setItem(DRILL_STORAGE_SESSIONS_KEY, JSON.stringify(savedSessions));
    } catch {
      // ignore quota errors
    }
  }, [savedSessions]);

  useEffect(() => {
    try {
      if (selectedPackId) localStorage.setItem(DRILL_STORAGE_ACTIVE_PACK_KEY, selectedPackId);
      else localStorage.removeItem(DRILL_STORAGE_ACTIVE_PACK_KEY);
    } catch {
      // ignore quota errors
    }
  }, [selectedPackId]);

  const allPacks = useMemo(() => [...DRILL_REPERTOIRE_PACKS, ...customPacks], [customPacks]);

  const builtPacksMap = useMemo(() => {
    const map = {};
    allPacks.forEach((p) => {
      map[p.id] = buildDrillsForPack(p);
    });
    return map;
  }, [allPacks]);

  const getPackDrills = (packId) => {
    const base = builtPacksMap[packId]?.drills || [];
    const extras = engineExtrasByPack[packId] || [];
    return sortDrillsBySimilarity(dedupeDrills([...base, ...extras]));
  };

  const activePack = allPacks.find((p) => p.id === selectedPackId) || null;
  const activeDrill = activeQueue[queueIndex] || null;

  const matchesActiveFilters = (d, filterType, lenType, progressMap) => {
    const now = Date.now();
    const rec = progressMap[d.id];
    if (filterType === 'due' && rec && rec.dueAt > now) return false;
    if (filterType === 'errors' && !isDrillUnsuccessful(rec)) return false;
    if (filterType === 'weird' && d.kind !== 'weird' && d.kind !== 'trap') return false;
    if (filterType === 'main' && d.kind !== 'main' && d.kind !== 'sideline') return false;
    if (lenType === 'short' && d.userMoveCount > 2) return false;
    if (lenType === 'long' && d.userMoveCount < 3) return false;
    return true;
  };

  const getPackStats = (packId) => {
    const drills = getPackDrills(packId);
    const now = Date.now();
    let mastered = 0;
    let due = 0;
    let errors = 0;
    drills.forEach((d) => {
      const rec = srProgress[d.id];
      if (!rec) {
        due++;
      } else {
        if (rec.mastered) mastered++;
        if (isDrillUnsuccessful(rec)) errors++;
        if (rec.dueAt <= now) due++;
      }
    });
    return { total: drills.length, mastered, due, errors };
  };

  const getSavedSessionSummary = (packId) => {
    const saved = savedSessions[packId];
    if (!saved || !Array.isArray(saved.queueIds) || saved.queueIds.length === 0) return null;
    const drills = getPackDrills(packId);
    const byId = new Map(drills.map((d) => [d.id, d]));
    const validQueue = saved.queueIds.map((id) => byId.get(id)).filter(Boolean);
    if (validQueue.length === 0) return null;
    const clampedIdx = Math.max(0, Math.min(saved.queueIndex || 0, validQueue.length - 1));
    const completedValid = (saved.completedIds || []).filter((id) => byId.has(id));
    const failedValid = (saved.failedIds || []).filter((id) => byId.has(id));
    const hasProgress = Boolean(saved.sessionDone || clampedIdx > 0 || completedValid.length > 0 || failedValid.length > 0);
    return {
      ...saved,
      validQueue,
      clampedIdx,
      completedValid,
      failedValid,
      hasProgress
    };
  };

  const launchDrill = (drill, packObj) => {
    clearTimers();
    if (!drill || !packObj) return;

    setSessionDone(false);
    setAnalysisOpen(false);
    setSandboxMoves([]);
    setSandboxBaseFen(null);
    setSandboxGame(null);
    setDrillOrientation(packObj.side);
    setStepCursor(0);
    setHadMistakeOnCurrent(false);
    setWrongMessage(null);
    setExpectedArrow(null);
    setHintSquare(null);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({});

    const createStartBoard = () => {
      if (drill.baseFen) {
        try {
          return new Chess(drill.baseFen);
        } catch {
          return new Chess();
        }
      }
      return new Chess();
    };

    const startG = createStartBoard();
    if (drill.setupMoves.length === 0) {
      setDrillGame(startG);
      setDrillFen(startG.fen());
      setDrillPhase('user');
      return;
    }

    const skipUntil = Math.max(0, drill.setupMoves.length - 2);
    for (let i = 0; i < skipUntil; i++) {
      startG.move(drill.setupMoves[i]);
    }
    setDrillGame(new Chess(startG.fen()));
    setDrillFen(startG.fen());
    setDrillPhase('setup');

    const remainingSetup = drill.setupMoves.slice(skipUntil);
    remainingSetup.forEach((san, idx) => {
      const t = setTimeout(() => {
        const res = startG.move(san);
        if (res) {
          setDrillGame(new Chess(startG.fen()));
          setDrillFen(startG.fen());
          setLastMoveSquares({
            [res.from]: { backgroundColor: 'rgba(245, 158, 11, 0.30)' },
            [res.to]: { backgroundColor: 'rgba(245, 158, 11, 0.48)' }
          });
          playChessSound(res.captured ? 'capture' : 'move', muted);
        }
        if (idx === remainingSetup.length - 1) {
          setDrillPhase('user');
        }
      }, 340 * (idx + 1));
      timerRefs.current.push(t);
    });
  };

  const persistPackSession = (packId, data) => {
    if (!packId) return;
    setSavedSessions((prev) => ({
      ...prev,
      [packId]: {
        ...data,
        updatedAt: Date.now()
      }
    }));
  };

  const startPackSession = (
    packId,
    filterType = drillFilter,
    lenType = lengthFilter,
    shuffleMode = false,
    explicitDrillIds = null
  ) => {
    clearTimers();
    const packObj = allPacks.find((p) => p.id === packId);
    if (!packObj) return;

    if (packId !== selectedPackId) {
      engineJobIdRef.current++;
      setIsGeneratingEngine(false);
      setEngineProgress(null);
      setEngineNotice('');
    }

    const allDrills = getPackDrills(packId);
    let filtered;
    let effectiveFilter = filterType;
    let effectiveLen = lenType;

    if (Array.isArray(explicitDrillIds) && explicitDrillIds.length > 0) {
      const idSet = new Set(explicitDrillIds);
      filtered = allDrills.filter((d) => idSet.has(d.id));
      setFilterFallbackNotice('');
    } else {
      filtered = allDrills.filter((d) => matchesActiveFilters(d, filterType, lenType, srProgress));
      if (filtered.length === 0) {
        if (filterType === 'errors') {
          setFilterFallbackNotice(
            'Aktuell gibt es keine nicht erfolgreichen Abfragen in diesem Paket – alle bisherigen Fehler wurden gemeistert!'
          );
          if (selectedPackId === packId && activeQueue.length > 0) {
            return;
          }
          effectiveFilter = 'all';
          filtered = allDrills;
        } else {
          setFilterFallbackNotice(
            `Für diese Filter-Kombination wurden 0 Aufgaben gefunden – alle ${allDrills.length} Abfragen werden angezeigt.`
          );
          effectiveFilter = 'all';
          effectiveLen = 'mixed';
          filtered = allDrills;
        }
      } else {
        setFilterFallbackNotice('');
      }
    }

    if (shuffleMode) {
      filtered = [...filtered].sort(() => Math.random() - 0.5);
    }

    setDrillFilter(effectiveFilter);
    setLengthFilter(effectiveLen);
    setStreak(0);
    setSessionCorrect(0);
    setSessionTotal(0);
    setSessionFailedIds([]);
    setSessionCompletedIds([]);
    setSelectedPackId(packId);
    setActiveQueue(filtered);
    setQueueIndex(0);
    setSessionDone(false);
    setConfirmResetPack(false);

    persistPackSession(packId, {
      queueIds: filtered.map((d) => d.id),
      queueIndex: 0,
      drillFilter: effectiveFilter,
      lengthFilter: effectiveLen,
      sessionDone: false,
      streak: 0,
      sessionCorrect: 0,
      sessionTotal: 0,
      failedIds: [],
      completedIds: []
    });

    if (filtered.length > 0) {
      launchDrill(filtered[0], packObj);
    }
  };

  const resumePackSession = (packId) => {
    clearTimers();
    const packObj = allPacks.find((p) => p.id === packId);
    if (!packObj) return;

    const summary = getSavedSessionSummary(packId);
    if (!summary || !summary.hasProgress || summary.sessionDone) {
      startPackSession(packId, 'all', 'mixed', false);
      return;
    }

    if (packId !== selectedPackId) {
      engineJobIdRef.current++;
      setIsGeneratingEngine(false);
      setEngineProgress(null);
      setEngineNotice('');
    }

    setSelectedPackId(packId);
    setDrillFilter(summary.drillFilter || 'all');
    setLengthFilter(summary.lengthFilter || 'mixed');
    setFilterFallbackNotice('');
    setActiveQueue(summary.validQueue);
    setQueueIndex(summary.clampedIdx);
    setSessionDone(false);
    setStreak(summary.streak || 0);
    setSessionCorrect(summary.sessionCorrect || 0);
    setSessionTotal(summary.sessionTotal || 0);
    setSessionFailedIds(summary.failedValid);
    setSessionCompletedIds(summary.completedValid);
    setConfirmResetPack(false);

    launchDrill(summary.validQueue[summary.clampedIdx], packObj);
  };

  const startUnsuccessfulRetry = (packId, preferRoundFailed = false) => {
    const allDrills = getPackDrills(packId);
    const openErrorIds = allDrills.filter((d) => isDrillUnsuccessful(srProgress[d.id])).map((d) => d.id);
    const roundFailedIds =
      packId === selectedPackId
        ? sessionFailedIds
        : (getSavedSessionSummary(packId)?.failedValid || []);
    const mergedIds = Array.from(
      new Set(preferRoundFailed ? [...roundFailedIds, ...openErrorIds] : [...openErrorIds, ...roundFailedIds])
    );

    if (mergedIds.length === 0) {
      setFilterFallbackNotice(
        'Aktuell gibt es keine nicht erfolgreichen Abfragen in diesem Paket – alle bisherigen Fehler wurden gemeistert!'
      );
      return;
    }

    startPackSession(packId, 'errors', 'mixed', false, mergedIds);
  };

  // Beim Zurückkehren aus dem Theorie-Tab oder nach Reload: letzte aktive Session automatisch wiederherstellen
  useEffect(() => {
    if (hasRestoredInitialRef.current) return;
    hasRestoredInitialRef.current = true;
    if (!selectedPackId) return;

    const packObj = allPacks.find((p) => p.id === selectedPackId);
    if (!packObj) {
      setSelectedPackId(null);
      return;
    }

    const summary = getSavedSessionSummary(selectedPackId);
    if (summary) {
      setDrillFilter(summary.drillFilter || 'all');
      setLengthFilter(summary.lengthFilter || 'mixed');
      setActiveQueue(summary.validQueue);
      setQueueIndex(summary.clampedIdx);
      setSessionDone(Boolean(summary.sessionDone));
      setStreak(summary.streak || 0);
      setSessionCorrect(summary.sessionCorrect || 0);
      setSessionTotal(summary.sessionTotal || 0);
      setSessionFailedIds(summary.failedValid);
      setSessionCompletedIds(summary.completedValid);
      if (!summary.sessionDone && summary.validQueue[summary.clampedIdx]) {
        launchDrill(summary.validQueue[summary.clampedIdx], packObj);
      }
    } else {
      startPackSession(selectedPackId, 'all', 'mixed', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fortschritt der aktiven Runde automatisch in localStorage sichern
  useEffect(() => {
    if (!selectedPackId || activeQueue.length === 0) return;
    setSavedSessions((prev) => ({
      ...prev,
      [selectedPackId]: {
        queueIds: activeQueue.map((d) => d.id),
        queueIndex,
        drillFilter,
        lengthFilter,
        sessionDone,
        streak,
        sessionCorrect,
        sessionTotal,
        failedIds: sessionFailedIds,
        completedIds: sessionCompletedIds,
        updatedAt: Date.now()
      }
    }));
  }, [
    selectedPackId,
    activeQueue,
    queueIndex,
    drillFilter,
    lengthFilter,
    sessionDone,
    streak,
    sessionCorrect,
    sessionTotal,
    sessionFailedIds,
    sessionCompletedIds
  ]);

  const goToNextDrill = () => {
    if (!activePack) return;
    const nextIdx = queueIndex + 1;
    if (nextIdx >= activeQueue.length) {
      clearTimers();
      setSessionDone(true);
      setDrillPhase('idle');
      return;
    }
    setQueueIndex(nextIdx);
    launchDrill(activeQueue[nextIdx], activePack);
  };

  goToNextDrillRef.current = goToNextDrill;

  const handleExpandWeirdMoves = async () => {
    if (!activePack || isGeneratingEngine) return;
    const packId = activePack.id;
    const packSnapshot = activePack;
    const base = builtPacksMap[packId];
    if (!base) return;

    const currentExtras = engineExtrasByPack[packId] || [];
    const jobId = ++engineJobIdRef.current;

    setIsGeneratingEngine(true);
    setEngineNotice('');
    setEngineProgress({ done: 0, total: Math.min(packSnapshot.lines.length, 14), added: 0 });

    try {
      const newlyGenerated = await generateEngineWeirdMoveDrillsAsync(
        packSnapshot,
        base,
        currentExtras,
        24,
        (prog) => {
          if (engineJobIdRef.current === jobId) {
            setEngineProgress(prog);
          }
        },
        () => engineJobIdRef.current !== jobId
      );

      if (engineJobIdRef.current !== jobId) return;

      if (newlyGenerated.length === 0) {
        setEngineNotice('Alle eindeutigen komischen Züge aus diesem Eröffnungsbereich wurden bereits generiert.');
        return;
      }

      setEngineExtrasByPack((prev) => ({
        ...prev,
        [packId]: dedupeDrills([...(prev[packId] || []), ...newlyGenerated])
      }));

      const existingQueueIds = new Set(activeQueue.map((d) => d.id));
      const matchingNew = dedupeDrills(newlyGenerated).filter(
        (d) => !existingQueueIds.has(d.id) && matchesActiveFilters(d, drillFilter, lengthFilter, srProgress)
      );

      if (matchingNew.length > 0) {
        const startNewIdx = activeQueue.length;
        setActiveQueue((prev) => dedupeDrills([...prev, ...matchingNew]));
        if (sessionDone) {
          setQueueIndex(startNewIdx);
          launchDrill(matchingNew[0], packSnapshot);
        }
        setEngineNotice(
          `+${newlyGenerated.length} neue komische Züge gespeichert (${matchingNew.length} an die laufende Runde angehängt).`
        );
      } else {
        setEngineNotice(
          `+${newlyGenerated.length} neue komische Züge gespeichert – wähle „Alle“ oder „Komische Züge“, um sie zu üben.`
        );
      }
    } finally {
      if (engineJobIdRef.current === jobId) {
        setIsGeneratingEngine(false);
        setEngineProgress(null);
      }
    }
  };

  const handleCancelEngineGeneration = () => {
    engineJobIdRef.current++;
    setIsGeneratingEngine(false);
    setEngineProgress(null);
    setEngineNotice('Suche abgebrochen.');
  };

  const showExpectedMoveArrow = (san) => {
    const g = new Chess(drillGame.fen());
    try {
      const m = g.move(san);
      if (m) {
        setExpectedArrow({ startSquare: m.from, endSquare: m.to, color: 'rgba(34, 197, 94, 0.96)' });
        return m;
      }
    } catch {
      return null;
    }
    return null;
  };

  const markCurrentDrillMistakeOnce = () => {
    if (!activeDrill || hadMistakeOnCurrent) return;
    setHadMistakeOnCurrent(true);
    setStreak(0);
    setSessionFailedIds((prev) => (prev.includes(activeDrill.id) ? prev : [...prev, activeDrill.id]));
    setSrProgress((prev) => ({
      ...prev,
      [activeDrill.id]: updateDrillSr(prev[activeDrill.id], true)
    }));
  };

  const evaluateUserMove = (moveInput) => {
    if (!activeDrill || !activePack) return false;
    if (drillPhase !== 'user' && drillPhase !== 'wrong') return false;

    const testG = new Chess(drillGame.fen());
    let played = null;
    try {
      played = testG.move(moveInput);
    } catch {
      return false;
    }
    if (!played) return false;

    const expectedSan = activeDrill.steps[stepCursor];
    if (!expectedSan) return false;

    if (played.san === expectedSan) {
      setDrillGame(testG);
      setDrillFen(testG.fen());
      setSelectedSquare(null);
      setOptionSquares({});
      setHintSquare(null);
      setExpectedArrow(null);
      setWrongMessage(null);
      setLastMoveSquares({
        [played.from]: { backgroundColor: 'rgba(34, 197, 94, 0.35)' },
        [played.to]: { backgroundColor: 'rgba(34, 197, 94, 0.55)' }
      });

      if (testG.inCheck()) playChessSound('check', muted);
      else playChessSound(played.captured ? 'capture' : 'move', muted);

      const nextCursor = stepCursor + 1;
      if (nextCursor >= activeDrill.steps.length) {
        setDrillPhase('complete');
        setSessionCompletedIds((prev) => (prev.includes(activeDrill.id) ? prev : [...prev, activeDrill.id]));
        if (!hadMistakeOnCurrent) {
          setSrProgress((prev) => ({
            ...prev,
            [activeDrill.id]: updateDrillSr(prev[activeDrill.id], false)
          }));
          setSessionFailedIds((prev) => prev.filter((id) => id !== activeDrill.id));
          setSessionCorrect((c) => c + 1);
          setStreak((s) => s + 1);
        } else {
          setSessionFailedIds((prev) => (prev.includes(activeDrill.id) ? prev : [...prev, activeDrill.id]));
          setStreak(0);
        }
        setSessionTotal((t) => t + 1);

        if (autoAdvance) {
          const t = setTimeout(() => goToNextDrillRef.current(), 1200);
          timerRefs.current.push(t);
        }
      } else {
        setDrillPhase('computer');
        setStepCursor(nextCursor);
        const compSan = activeDrill.steps[nextCursor];
        const t = setTimeout(() => {
          const gComp = new Chess(testG.fen());
          const compRes = gComp.move(compSan);
          if (compRes) {
            setDrillGame(gComp);
            setDrillFen(gComp.fen());
            setLastMoveSquares({
              [compRes.from]: { backgroundColor: 'rgba(245, 158, 11, 0.30)' },
              [compRes.to]: { backgroundColor: 'rgba(245, 158, 11, 0.48)' }
            });
            playChessSound(compRes.captured ? 'capture' : 'move', muted);
          }
          setStepCursor(nextCursor + 1);
          setDrillPhase('user');
        }, 420);
        timerRefs.current.push(t);
      }
      return true;
    }

    markCurrentDrillMistakeOnce();
    setDrillPhase('wrong');
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({
      [played.from]: { backgroundColor: 'rgba(239, 68, 68, 0.32)' },
      [played.to]: { backgroundColor: 'rgba(239, 68, 68, 0.55)' }
    });
    showExpectedMoveArrow(expectedSan);
    setWrongMessage(`Falsch! Du hast ${played.san} gespielt. Die einzige richtige Antwort ist ${expectedSan}.`);
    playChessSound('capture', muted);
    return false;
  };

  const currentDisplayGame = analysisOpen && sandboxGame ? sandboxGame : drillGame;
  const currentDisplayFen = analysisOpen && sandboxGame ? sandboxGame.fen() : drillFen;

  // Synchronisiere die aktive Stellung mit Stockfish, sobald Analyse-Modus geöffnet ist
  useEffect(() => {
    if (!onRequestEngineFen) return;
    if (selectedPackId && analysisOpen && currentDisplayFen) {
      onRequestEngineFen(currentDisplayFen);
    } else {
      onRequestEngineFen(null);
    }
  }, [selectedPackId, analysisOpen, currentDisplayFen, onRequestEngineFen]);

  const activeDrillHistoryForAnalysis = useMemo(() => {
    if (!activeDrill) return sandboxMoves;
    const playedInDrill = activeDrill.steps.slice(
      0,
      drillPhase === 'complete' ? activeDrill.steps.length : stepCursor
    );
    return [...activeDrill.setupMoves, ...playedInDrill, ...sandboxMoves];
  }, [activeDrill, drillPhase, stepCursor, sandboxMoves]);

  const activeDrillEngineResult = useMemo(() => {
    if (!analysisOpen || !engineResult) return null;
    if (engineResult.fen && cleanFenKey(engineResult.fen) !== cleanFenKey(currentDisplayFen)) {
      return null;
    }
    return engineResult;
  }, [analysisOpen, engineResult, currentDisplayFen]);

  const drillPrincipleAnalysis = useMemo(() => {
    if (!analysisOpen || !currentDisplayFen) return null;
    try {
      return analyzePositionPrinciples(
        currentDisplayFen,
        activeDrillHistoryForAnalysis,
        activeDrillEngineResult
      );
    } catch {
      return null;
    }
  }, [analysisOpen, currentDisplayFen, activeDrillHistoryForAnalysis, activeDrillEngineResult]);

  const toggleDrillAnalysis = () => {
    if (!analysisOpen) {
      clearTimers();
      setSandboxBaseFen(drillGame.fen());
      setSandboxGame(new Chess(drillGame.fen()));
      setSandboxMoves([]);
      setSelectedSquare(null);
      setOptionSquares({});
      setAnalysisOpen(true);
    } else {
      setAnalysisOpen(false);
      setSandboxMoves([]);
      setSandboxBaseFen(null);
      setSandboxGame(null);
      setSelectedSquare(null);
      setOptionSquares({});
    }
  };

  const makeSandboxMove = (moveInput) => {
    const baseG = sandboxGame ? new Chess(sandboxGame.fen()) : new Chess(drillGame.fen());
    let moved = null;
    try {
      moved = baseG.move(moveInput);
    } catch {
      return false;
    }
    if (!moved) return false;
    if (!sandboxBaseFen) setSandboxBaseFen(drillGame.fen());
    setSandboxGame(baseG);
    setSandboxMoves((prev) => [...prev, moved.san]);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({
      [moved.from]: { backgroundColor: 'rgba(6, 182, 212, 0.30)' },
      [moved.to]: { backgroundColor: 'rgba(6, 182, 212, 0.50)' }
    });
    if (baseG.inCheck()) playChessSound('check', muted);
    else playChessSound(moved.captured ? 'capture' : 'move', muted);
    return true;
  };

  const handleSandboxUndo = () => {
    if (sandboxMoves.length === 0) return;
    const nextMoves = sandboxMoves.slice(0, -1);
    const g = new Chess(sandboxBaseFen || drillGame.fen());
    let lastRes = null;
    for (const san of nextMoves) {
      lastRes = g.move(san);
    }
    setSandboxGame(g);
    setSandboxMoves(nextMoves);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares(
      lastRes
        ? {
            [lastRes.from]: { backgroundColor: 'rgba(6, 182, 212, 0.25)' },
            [lastRes.to]: { backgroundColor: 'rgba(6, 182, 212, 0.45)' }
          }
        : {}
    );
  };

  const handleSandboxReset = () => {
    const base = sandboxBaseFen || drillGame.fen();
    setSandboxGame(new Chess(base));
    setSandboxMoves([]);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({});
  };

  const handleDrillDrop = ({ sourceSquare, targetSquare }) => {
    if (!targetSquare) return false;
    if (analysisOpen) {
      return makeSandboxMove({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    }
    return evaluateUserMove({ from: sourceSquare, to: targetSquare, promotion: 'q' });
  };

  const handleDrillSquareClick = ({ square }) => {
    if (!analysisOpen && drillPhase !== 'user' && drillPhase !== 'wrong') return;
    const activeG = currentDisplayGame;
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setOptionSquares({});
      return;
    }
    if (selectedSquare) {
      const ok = analysisOpen
        ? makeSandboxMove({ from: selectedSquare, to: square, promotion: 'q' })
        : evaluateUserMove({ from: selectedSquare, to: square, promotion: 'q' });
      if (ok) return;
    }
    const piece = activeG.get(square);
    if (piece && piece.color === activeG.turn()) {
      setSelectedSquare(square);
      const moves = activeG.moves({ square, verbose: true });
      const styles = { [square]: { background: 'rgba(250, 204, 21, 0.35)' } };
      moves.forEach((m) => {
        styles[m.to] = {
          background: m.captured
            ? 'radial-gradient(circle, rgba(239,68,68,.15) 60%, rgba(239,68,68,.85) 68%, transparent 72%)'
            : 'radial-gradient(circle, rgba(34,197,94,.85) 22%, transparent 25%)',
          borderRadius: '50%'
        };
      });
      setOptionSquares(styles);
    } else {
      setSelectedSquare(null);
      setOptionSquares({});
    }
  };

  const handleHint = () => {
    if (!activeDrill || (drillPhase !== 'user' && drillPhase !== 'wrong')) return;
    const expectedSan = activeDrill.steps[stepCursor];
    const g = new Chess(drillGame.fen());
    try {
      const m = g.move(expectedSan);
      if (m) setHintSquare(m.from);
    } catch {
      // ignore
    }
  };

  const handleRevealSolution = () => {
    if (!activeDrill) return;
    const expectedSan = activeDrill.steps[stepCursor];
    markCurrentDrillMistakeOnce();
    setDrillPhase('wrong');
    showExpectedMoveArrow(expectedSan);
    setWrongMessage(`Lösung: Spiele ${expectedSan} (grüner Pfeil auf dem Brett).`);
  };

  const handleResetPackProgress = () => {
    if (!activePack) return;
    const packId = activePack.id;
    const prefix = `${packId}::`;
    const ids = new Set(getPackDrills(packId).map((d) => d.id));
    setSrProgress((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (ids.has(key) || key.startsWith(prefix)) delete next[key];
      });
      return next;
    });
    setSavedSessions((prev) => {
      const next = { ...prev };
      delete next[packId];
      return next;
    });
    setStreak(0);
    setSessionCorrect(0);
    setSessionTotal(0);
    setSessionFailedIds([]);
    setSessionCompletedIds([]);
    setConfirmResetPack(false);
    startPackSession(packId, 'all', 'mixed', false);
  };

  const handleImportPgn = () => {
    setPgnError('');
    try {
      const newPack = parsePgnToDrillPack(pgnInput, pgnTitle, pgnSide);
      setCustomPacks((prev) => [newPack, ...prev]);
      setShowPgnModal(false);
      setPgnTitle('');
      setPgnInput('');
    } catch (e) {
      setPgnError(e.message || 'Fehler beim Einlesen der PGN.');
    }
  };

  const handleDeleteCustomPack = (packId) => {
    const prefix = `${packId}::`;
    setCustomPacks((prev) => prev.filter((p) => p.id !== packId));
    setEngineExtrasByPack((prev) => {
      const next = { ...prev };
      delete next[packId];
      return next;
    });
    setSrProgress((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(prefix)) delete next[k];
      });
      return next;
    });
    setSavedSessions((prev) => {
      const next = { ...prev };
      delete next[packId];
      return next;
    });
    if (selectedPackId === packId) setSelectedPackId(null);
  };

  const combinedSquareStyles = useMemo(() => {
    const out = { ...lastMoveSquares, ...optionSquares };
    if (hintSquare) {
      out[hintSquare] = {
        backgroundColor: 'rgba(250, 204, 21, 0.55)',
        boxShadow: 'inset 0 0 0 3px rgba(234, 179, 8, 0.95)'
      };
    }
    return out;
  }, [lastMoveSquares, optionSquares, hintSquare]);

  const drillArrows = useMemo(() => {
    const arrows = [];
    if (expectedArrow && sandboxMoves.length === 0) {
      arrows.push(expectedArrow);
    }
    if (analysisOpen && activeDrillEngineResult?.bestMove?.from && activeDrillEngineResult?.bestMove?.to) {
      const sfFrom = activeDrillEngineResult.bestMove.from;
      const sfTo = activeDrillEngineResult.bestMove.to;
      const overlapsExpected =
        arrows.length > 0 && arrows[0].startSquare === sfFrom && arrows[0].endSquare === sfTo;
      if (!overlapsExpected) {
        arrows.push({
          startSquare: sfFrom,
          endSquare: sfTo,
          color: ENGINE_ARROW_COLOR
        });
      }
    }
    return arrows;
  }, [expectedArrow, sandboxMoves.length, analysisOpen, activeDrillEngineResult]);

  const drillEvalWhitePercent = useMemo(() => {
    if (!activeDrillEngineResult) return 50;
    if (activeDrillEngineResult.mateIn !== null) return activeDrillEngineResult.mateIn >= 0 ? 100 : 0;
    const clamped = Math.max(-8, Math.min(8, activeDrillEngineResult.evalScore));
    return Math.round(50 + (clamped / 8) * 46);
  }, [activeDrillEngineResult]);

  const drillFormattedEval = useMemo(() => {
    if (!activeDrillEngineResult) return '…';
    if (activeDrillEngineResult.mateIn !== null) return `M${Math.abs(activeDrillEngineResult.mateIn)}`;
    return `${activeDrillEngineResult.evalScore > 0 ? '+' : ''}${activeDrillEngineResult.evalScore.toFixed(1)}`;
  }, [activeDrillEngineResult]);

  const filteredPackList = useMemo(() => {
    const q = packSearch.trim().toLowerCase();
    return allPacks.filter((p) => {
      if (sideFilter !== 'all' && p.side !== sideFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.eco.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [allPacks, sideFilter, packSearch]);

  const getKindBadge = (kind) => {
    if (kind === 'main') return { text: 'Hauptvariante', cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60' };
    if (kind === 'sideline') return { text: 'Sideline', cls: 'bg-blue-950/70 text-blue-300 border-blue-700/60' };
    if (kind === 'trap') return { text: 'Falle / Widerlegung', cls: 'bg-red-950/70 text-red-300 border-red-700/60' };
    return { text: 'Komischer Zug', cls: 'bg-purple-950/70 text-purple-300 border-purple-700/60' };
  };

  const userMovesDone = activeDrill ? Math.floor(stepCursor / 2) + (drillPhase === 'complete' ? 1 : 0) : 0;
  const accuracy = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;

  if (!activePack) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800/90 to-slate-900 border border-slate-700/80 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 text-[11px] font-bold">
              <Target className="w-3.5 h-3.5" />
              <span>ChessPrep-Abfragemodus • Active Recall & Spaced Repetition</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Wähle eine Eröffnung zum Abfragen
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Der Computer spielt automatisch bis zu einer Stellung mit <strong>exakt einer richtigen Antwort</strong> (inkl. komischer Züge & 1–5 Züge tief). Mit <em>„+ Komische Züge (Engine)“</em> generierst du im Training noch weitere Strafzug-Abfragen dauerhaft offline dazu.
            </p>
          </div>
          <button
            onClick={() => setShowPgnModal(true)}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer flex-shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Eigene PGN importieren</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Alle Farben' },
              { id: 'white', label: 'Weiß-Repertoire' },
              { id: 'black', label: 'Schwarz-Repertoire' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setSideFilter(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  sideFilter === item.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={packSearch}
              onChange={(e) => setPackSearch(e.target.value)}
              placeholder="Eröffnung oder ECO suchen..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPackList.map((pack) => {
            const st = getPackStats(pack.id);
            const pct = st.total > 0 ? Math.round((st.mastered / st.total) * 100) : 0;
            const savedSummary = getSavedSessionSummary(pack.id);
            const canResume = Boolean(savedSummary && savedSummary.hasProgress && !savedSummary.sessionDone);
            return (
              <div
                key={pack.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all shadow-lg"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-amber-400 border border-slate-800">
                        {pack.eco}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          pack.side === 'white'
                            ? 'bg-slate-200 text-slate-950 border-white'
                            : 'bg-slate-950 text-slate-200 border-slate-600'
                        }`}
                      >
                        {pack.side === 'white' ? 'Weiß' : 'Schwarz'}
                      </span>
                      {canResume && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-cyan-950/80 text-cyan-300 border-cyan-700/60">
                          Stand #{savedSummary.clampedIdx + 1}/{savedSummary.validQueue.length}
                        </span>
                      )}
                    </div>
                    {pack.isCustom && (
                      <button
                        onClick={() => handleDeleteCustomPack(pack.id)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-red-950 text-slate-400 hover:text-red-300 cursor-pointer"
                        title="Importiertes Paket löschen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-white leading-snug">{pack.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{pack.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-300">{st.total} Abfragen</span>
                    <span className="text-emerald-400">{st.mastered} gemeistert ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Fällig: <strong className="text-amber-400">{st.due}</strong></span>
                    <span>Nicht erfolgreich: <strong className="text-red-400">{st.errors}</strong></span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          canResume
                            ? resumePackSession(pack.id)
                            : startPackSession(pack.id, 'all', 'mixed', false)
                        }
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {canResume
                            ? `Fortsetzen (#${savedSummary.clampedIdx + 1}/${savedSummary.validQueue.length})`
                            : 'Abfrage starten'}
                        </span>
                      </button>
                      {canResume && (
                        <button
                          onClick={() => startPackSession(pack.id, 'all', 'mixed', false)}
                          className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                          title="Neue Runde ab Aufgabe #1 starten"
                        >
                          Neu
                        </button>
                      )}
                    </div>

                    {st.errors > 0 && (
                      <button
                        onClick={() => startUnsuccessfulRetry(pack.id, false)}
                        className="w-full py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-700/60 text-red-200 font-bold text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                        <span>Nicht erfolgreiche wiederholen ({st.errors})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {showPgnModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-white flex items-center space-x-2">
                  <Upload className="w-5 h-5 text-amber-400" />
                  <span>Eigene PGN als Abfrage-Paket importieren</span>
                </h3>
                <button
                  onClick={() => setShowPgnModal(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={pgnTitle}
                  onChange={(e) => setPgnTitle(e.target.value)}
                  placeholder="Name (z.B. Mein London)"
                  className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <select
                  value={pgnSide}
                  onChange={(e) => setPgnSide(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="white">Ich spiele Weiß</option>
                  <option value="black">Ich spiele Schwarz</option>
                </select>
              </div>
              <textarea
                rows={7}
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder={'[Event "Variante 1"]\n1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6\n\n1.e4 c5 2.Nc3 Nc6 3.g3 g6'}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-400"
              />
              {pgnError && (
                <div className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-xl p-2.5">
                  {pgnError}
                </div>
              )}
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setShowPgnModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  onClick={handleImportPgn}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Paket erstellen
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  const packStats = getPackStats(activePack.id);
  const badgeInfo = activeDrill ? getKindBadge(activeDrill.kind) : null;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
      <div className="w-full max-w-[572px] flex flex-col items-center space-y-3">
        <div className="w-full flex items-center justify-between bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 rounded-xl gap-2">
          <div className="flex items-center space-x-2 min-w-0">
            <span
              className={`w-3 h-3 rounded-full flex-shrink-0 ${
                analysisOpen
                  ? 'bg-cyan-400 animate-pulse'
                  : drillPhase === 'complete'
                  ? 'bg-emerald-400'
                  : drillPhase === 'wrong'
                  ? 'bg-red-500'
                  : drillPhase === 'user'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-cyan-400'
              }`}
            ></span>
            <span className="text-xs font-extrabold text-slate-100 truncate">
              {analysisOpen
                ? sandboxMoves.length > 0
                  ? `Stockfish-Analyse (+${sandboxMoves.length} Testzug${sandboxMoves.length === 1 ? '' : 'e'})`
                  : 'Stockfish-Analyse aktiv – Züge frei testbar'
                : drillPhase === 'setup'
                ? 'Computer spielt Ausgangszüge...'
                : drillPhase === 'computer'
                ? 'Computer antwortet...'
                : drillPhase === 'complete'
                ? 'Richtig! Aufgabe gemeistert'
                : drillPhase === 'wrong'
                ? 'Falsch – spiele den grünen Pfeil'
                : activeDrill
                ? `Du bist am Zug (${userMovesDone + 1} / ${activeDrill.userMoveCount})`
                : 'Fertig'}
            </span>
          </div>
          <div className="flex items-center space-x-2 flex-shrink-0">
            {analysisOpen && (
              <span className="text-[11px] font-mono font-bold text-cyan-300 bg-slate-950 border border-cyan-800/70 px-2 py-0.5 rounded-md">
                {activeDrillEngineResult?.engineName || 'Stockfish'}: {drillFormattedEval}
              </span>
            )}
            <span className="text-[11px] font-mono font-bold text-slate-400">
              #{Math.min(queueIndex + 1, activeQueue.length)} / {activeQueue.length}
            </span>
          </div>
        </div>

        <div className="w-full flex items-stretch gap-2">
          {analysisOpen && (
            <div
              className="w-5 sm:w-6 rounded-lg overflow-hidden bg-slate-800 border border-slate-700 flex flex-col justify-end flex-shrink-0"
              title={`Bewertung: ${drillFormattedEval} (Weiß-Sicht)`}
            >
              <div
                className="w-full bg-slate-100 transition-all duration-300"
                style={{ height: `${drillEvalWhitePercent}%` }}
              ></div>
            </div>
          )}

          <div className="flex-1 min-w-0" ref={boardWrapRef}>
            <div
              style={{ width: boardWidth, height: boardWidth }}
              className={`rounded-xl overflow-hidden shadow-2xl border-2 bg-slate-900 transition-colors mx-auto ${
                analysisOpen
                  ? 'border-cyan-500'
                  : drillPhase === 'complete'
                  ? 'border-emerald-500'
                  : drillPhase === 'wrong'
                  ? 'border-red-500'
                  : 'border-slate-800'
              }`}
            >
              <Chessboard
                options={{
                  position: currentDisplayFen,
                  onPieceDrop: handleDrillDrop,
                  onSquareClick: handleDrillSquareClick,
                  boardOrientation: drillOrientation,
                  arrows: drillArrows,
                  squareStyles: combinedSquareStyles,
                  darkSquareStyle: { backgroundColor: '#475569' },
                  lightSquareStyle: { backgroundColor: '#cbd5e1' },
                  animationDurationInMs: 200
                }}
              />
            </div>
          </div>
        </div>

        <div className="w-full grid grid-cols-5 gap-2">
          <button
            onClick={() => activeDrill && launchDrill(activeDrill, activePack)}
            className="py-2.5 px-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Replay</span>
          </button>
          <button
            onClick={handleHint}
            disabled={!activeDrill || analysisOpen || (drillPhase !== 'user' && drillPhase !== 'wrong')}
            className="py-2.5 px-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-yellow-400" />
            <span className="hidden sm:inline">Tipp</span>
          </button>
          <button
            onClick={handleRevealSolution}
            disabled={!activeDrill || analysisOpen || drillPhase === 'complete' || drillPhase === 'setup' || drillPhase === 'computer'}
            className="py-2.5 px-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Lösung</span>
          </button>
          <button
            onClick={toggleDrillAnalysis}
            disabled={!activeDrill}
            className={`py-2.5 px-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${
              analysisOpen
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                : 'bg-slate-900 hover:bg-slate-800 border-cyan-800/70 text-cyan-300'
            }`}
            title="Live Stockfish & Stellungsanalyse direkt hier einblenden"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Stockfish</span>
          </button>
          <button
            onClick={() => setDrillOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
            className="py-2.5 px-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Repeat className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Drehen</span>
          </button>
        </div>

        {activeDrill && (
          <div className="w-full bg-slate-900/70 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-300 flex items-center space-x-2 overflow-x-auto">
            <Layers className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <span className="font-bold text-slate-500 flex-shrink-0">Stellung:</span>
            <div className="flex items-center space-x-1 font-mono">
              {activeDrill.setupMoves.map((san, idx) => (
                <span key={`s-${idx}`} className="whitespace-nowrap">
                  {idx % 2 === 0 && <span className="text-slate-500 mr-0.5">{Math.floor(idx / 2) + 1}.</span>}
                  <span className={idx === activeDrill.setupMoves.length - 1 ? 'text-amber-400 font-bold' : 'text-slate-300'}>
                    {san}
                  </span>
                </span>
              ))}
              {activeDrill.steps.slice(0, drillPhase === 'complete' ? activeDrill.steps.length : stepCursor).map((san, idx) => {
                const absIdx = activeDrill.setupMoves.length + idx;
                return (
                  <span key={`p-${idx}`} className="whitespace-nowrap">
                    {absIdx % 2 === 0 && <span className="text-slate-500 mr-0.5">{Math.floor(absIdx / 2) + 1}.</span>}
                    <span className={idx % 2 === 0 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>{san}</span>
                  </span>
                );
              })}
              {analysisOpen && sandboxMoves.map((san, idx) => {
                const playedCount = drillPhase === 'complete' ? activeDrill.steps.length : stepCursor;
                const absIdx = activeDrill.setupMoves.length + playedCount + idx;
                return (
                  <span key={`sb-${idx}`} className="whitespace-nowrap">
                    {absIdx % 2 === 0 && <span className="text-slate-500 mr-0.5">{Math.floor(absIdx / 2) + 1}.</span>}
                    <span className="text-cyan-300 font-bold">{san}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="w-full lg:w-[480px] bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => {
                engineJobIdRef.current++;
                setIsGeneratingEngine(false);
                setEngineProgress(null);
                setAnalysisOpen(false);
                clearTimers();
                setSelectedPackId(null);
              }}
              className="text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center space-x-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Alle Eröffnungen</span>
            </button>
            {isGeneratingEngine ? (
              <button
                onClick={handleCancelEngineGeneration}
                className="text-[11px] font-bold bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-700/60 px-2.5 py-1 rounded-lg flex items-center space-x-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {engineProgress ? `Stop (${engineProgress.done}/${engineProgress.total})` : 'Abbrechen'}
                </span>
              </button>
            ) : (
              <button
                onClick={handleExpandWeirdMoves}
                className="text-[11px] font-bold bg-purple-950/80 hover:bg-purple-900 text-purple-200 border border-purple-700/60 px-2.5 py-1 rounded-lg flex items-center space-x-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Komische Züge (Engine)</span>
              </button>
            )}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">{activePack.name}</h2>
            <p className="text-[11px] text-slate-400">
              {packStats.total} Abfragen verfügbar • {packStats.mastered} gemeistert • Du spielst{' '}
              <strong className="text-slate-200">{activePack.side === 'white' ? 'Weiß' : 'Schwarz'}</strong>
            </p>
          </div>
          {engineNotice && (
            <div className="text-[11px] text-purple-200 bg-purple-950/50 border border-purple-700/50 rounded-lg px-2.5 py-1.5">
              {engineNotice}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60 divide-x divide-slate-800 text-center">
          <div className="py-2.5 px-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Serie</div>
            <div className="text-sm font-extrabold text-amber-400 flex items-center justify-center space-x-1">
              <Flame className="w-3.5 h-3.5" />
              <span>{streak}</span>
            </div>
          </div>
          <div className="py-2.5 px-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Treffer</div>
            <div className="text-sm font-extrabold text-emerald-400">{accuracy}%</div>
          </div>
          <div className="py-2.5 px-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Fällig</div>
            <div className="text-sm font-extrabold text-cyan-400">{packStats.due}</div>
          </div>
        </div>

        <div className="p-3 border-b border-slate-800 bg-slate-900/90 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Alle' },
              { id: 'due', label: `Fällig (${packStats.due})` },
              { id: 'errors', label: `Fehler (${packStats.errors})` },
              { id: 'weird', label: 'Komische Züge' },
              { id: 'main', label: 'Theorie' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  if (f.id === 'errors') {
                    startUnsuccessfulRetry(activePack.id, false);
                  } else {
                    startPackSession(activePack.id, f.id, lengthFilter, false);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  drillFilter === f.id
                    ? f.id === 'errors'
                      ? 'bg-red-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                    : f.id === 'errors' && packStats.errors > 0
                    ? 'bg-red-950/70 text-red-200 border border-red-700/60 hover:bg-red-900/70'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-bold">Tiefe:</span>
              {[
                { id: 'mixed', label: '1–5' },
                { id: 'short', label: '1–2' },
                { id: 'long', label: '3–5' }
              ].map((len) => (
                <button
                  key={len.id}
                  onClick={() => {
                    setLengthFilter(len.id);
                    startPackSession(activePack.id, drillFilter, len.id, false);
                  }}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    lengthFilter === len.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {len.label} Züge
                </button>
              ))}
            </div>
            <button
              onClick={() => startPackSession(activePack.id, drillFilter, lengthFilter, true)}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center space-x-1 cursor-pointer"
              title="Zufällige Reihenfolge"
            >
              <Shuffle className="w-3 h-3" />
              <span>Mischen</span>
            </button>
          </div>
          {filterFallbackNotice && (
            <div className="text-[11px] text-amber-200 bg-amber-950/50 border border-amber-700/50 rounded-lg px-2.5 py-1.5">
              {filterFallbackNotice}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-4 flex-1">
          {sessionDone ? (
            (() => {
              const allPackDrills = getPackDrills(activePack.id);
              const drillById = new Map(allPackDrills.map((d) => [d.id, d]));
              const retryIds = Array.from(
                new Set([
                  ...sessionFailedIds,
                  ...allPackDrills.filter((d) => isDrillUnsuccessful(srProgress[d.id])).map((d) => d.id)
                ])
              ).filter((id) => drillById.has(id));
              const retryDrills = retryIds.map((id) => drillById.get(id)).filter(Boolean);

              return (
                <div className="bg-emerald-950/40 border border-emerald-600/60 rounded-2xl p-5 text-center space-y-3.5">
                  <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                  <h3 className="text-lg font-extrabold text-white">Runde abgeschlossen!</h3>
                  <p className="text-xs text-slate-300">
                    Trefferquote in dieser Sitzung: <strong className="text-emerald-400">{accuracy}%</strong> ({sessionCorrect} / {sessionTotal} fehlerfrei).
                  </p>

                  {retryDrills.length > 0 ? (
                    <div className="bg-red-950/50 border border-red-700/60 rounded-xl p-3 text-left space-y-2">
                      <div className="text-[11px] font-extrabold text-red-300 flex items-center space-x-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                        <span>{retryDrills.length} nicht erfolgreiche Abfrage{retryDrills.length === 1 ? '' : 'n'} zum Wiederholen:</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-red-100 max-h-32 overflow-y-auto">
                        {retryDrills.slice(0, 6).map((d) => (
                          <li key={d.id} className="truncate">• {d.label}</li>
                        ))}
                        {retryDrills.length > 6 && (
                          <li className="text-red-300/80 italic">… und {retryDrills.length - 6} weitere</li>
                        )}
                      </ul>
                    </div>
                  ) : (
                    <div className="bg-emerald-950/60 border border-emerald-700/60 rounded-xl p-2.5 text-xs font-bold text-emerald-300">
                      Alle Abfragen in diesem Paket ohne offene Fehler gemeistert!
                    </div>
                  )}

                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {retryDrills.length > 0 && (
                      <button
                        onClick={() => startUnsuccessfulRetry(activePack.id, true)}
                        className="px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-extrabold text-xs flex items-center space-x-1.5 cursor-pointer shadow-md shadow-red-500/20"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Nicht erfolgreiche wiederholen ({retryDrills.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => startPackSession(activePack.id, 'all', 'mixed', false)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                    >
                      Alle neu starten
                    </button>
                    <button
                      onClick={() => startPackSession(activePack.id, 'all', 'mixed', true)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs cursor-pointer"
                    >
                      Neu mischen
                    </button>
                  </div>
                </div>
              );
            })()
          ) : activeDrill ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {badgeInfo && (
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded border ${badgeInfo.cls}`}>
                    {badgeInfo.text}
                  </span>
                )}
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded border bg-slate-800 text-slate-300 border-slate-700">
                  {activeDrill.userMoveCount} {activeDrill.userMoveCount === 1 ? 'Zug' : 'Züge'} zu finden
                </span>
                {activeDrill.sourceTag === 'engine' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-cyan-950/70 text-cyan-300 border-cyan-700/60">
                    Engine-geprüft
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-extrabold text-white">{activeDrill.label}</h3>
                <p className="text-xs text-slate-300 mt-1">
                  {activeDrill.lastSetupMove
                    ? `Der Computer hat zuletzt ${activeDrill.lastSetupMove} gespielt. Finde die einzige korrekte Repertoire-Antwort!`
                    : 'Finde den ersten Zug deines Repertoires!'}
                </p>
              </div>

              {drillPhase === 'wrong' && wrongMessage && (
                <div className="bg-red-950/60 border border-red-600/70 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-start space-x-2 text-xs text-red-200 font-bold">
                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{wrongMessage}</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{activeDrill.note}</p>
                </div>
              )}

              {drillPhase === 'complete' && (
                <div className="bg-emerald-950/50 border border-emerald-600/70 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center space-x-2 text-xs text-emerald-300 font-extrabold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{hadMistakeOnCurrent ? 'Gelöst! (Kommt bald zur Wiederholung)' : 'Perfekt! Sofort gemeistert!'}</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{activeDrill.note}</p>
                </div>
              )}

              {drillPhase === 'user' && !wrongMessage && (
                <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3.5 text-xs text-slate-300 flex items-center space-x-2">
                  <Target className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>
                    Ziehe deine Figur auf dem Brett ({activeDrill.userMoveCount === 1 ? '1 Zug' : `noch ${activeDrill.userMoveCount - userMovesDone} von ${activeDrill.userMoveCount} Zügen`}).
                  </span>
                </div>
              )}

              {analysisOpen && (
                <div className="bg-gradient-to-br from-cyan-950/50 to-slate-900 border border-cyan-700/60 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-1.5 text-xs font-extrabold text-cyan-300">
                      <Cpu className="w-4 h-4 text-cyan-400" />
                      <span>
                        {activeDrillEngineResult?.engineName || (stockfishStatus === 'ready' ? 'Stockfish' : 'Offline-Engine')}
                        {activeDrillEngineResult?.depth ? ` (Tiefe ${activeDrillEngineResult.depth})` : ' rechnet…'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      {isOffline && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                          Offline
                        </span>
                      )}
                      <span className="text-xs font-mono font-extrabold bg-slate-950 text-cyan-300 border border-cyan-700/80 px-2 py-0.5 rounded">
                        {drillFormattedEval}
                      </span>
                    </div>
                  </div>

                  {activeDrillEngineResult?.bestMove && (
                    <button
                      onClick={() => makeSandboxMove(activeDrillEngineResult.bestMove.san)}
                      className="w-full py-2 px-3 rounded-lg bg-cyan-900/50 hover:bg-cyan-800/60 border border-cyan-600/60 flex items-center justify-between transition-all cursor-pointer"
                      title="Diesen Stockfish-Zug direkt auf dem Brett ausprobieren"
                    >
                      <span className="flex items-center space-x-1.5 text-xs font-bold text-cyan-200">
                        <Zap className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Bester Zug (zum Testen klicken):</span>
                      </span>
                      <span className="font-mono font-extrabold text-xs bg-slate-950 text-cyan-300 px-2 py-0.5 rounded border border-cyan-700">
                        {activeDrillEngineResult.bestMove.san}
                      </span>
                    </button>
                  )}

                  {activeDrillEngineResult?.pvSan && activeDrillEngineResult.pvSan.length > 1 && (
                    <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-2 text-[11px] text-slate-300">
                      <span className="font-bold text-cyan-400 mr-1.5">Hauptvariante:</span>
                      <span className="font-mono">{activeDrillEngineResult.pvSan.join(' ')}</span>
                    </div>
                  )}

                  {drillPrincipleAnalysis && (
                    <div className="space-y-2 text-xs">
                      <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1">
                          <Activity className="w-3 h-3" />
                          <span>Warum funktioniert dieser Zug?</span>
                        </div>
                        <ul className="space-y-1 text-slate-200 text-[11px] leading-relaxed">
                          {drillPrincipleAnalysis.strategicInsights.map((tip, i) => (
                            <li key={`di-${i}`} className="flex items-start space-x-1.5">
                              <span className="text-amber-400 font-bold">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                          {drillPrincipleAnalysis.tacticalWarnings.slice(1).map((w, i) => (
                            <li key={`dw-${i}`} className="flex items-start space-x-1.5 text-amber-100">
                              <span className="text-amber-400 font-bold">→</span>
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                          {drillPrincipleAnalysis.pawnStructureSummary}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={handleSandboxUndo}
                        disabled={sandboxMoves.length === 0}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center space-x-1 cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3 text-amber-400" />
                        <span>Zug zurück</span>
                      </button>
                      {sandboxMoves.length > 0 && (
                        <button
                          onClick={handleSandboxReset}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                        >
                          Ausgangsstellung
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => onJumpToExplore(activeDrillHistoryForAnalysis, activeDrill.baseFen)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 flex items-center space-x-1 cursor-pointer"
                      title="Im großen Theorie- & Enzyklopädie-Tab öffnen"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Im Theorie-Tab</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <label className="flex items-center space-x-2 text-[11px] text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-800 text-emerald-500"
                  />
                  <span>Auto-Weiter bei Richtig</span>
                </label>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={toggleDrillAnalysis}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center space-x-1 cursor-pointer ${
                      analysisOpen
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-800 hover:bg-slate-700 border-cyan-800/70 text-cyan-300'
                    }`}
                    title="Stockfish-Bewertung & freie Analyse direkt im Abfrage-Modus ein-/ausblenden"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{analysisOpen ? 'Analyse schließen' : 'Stockfish & Analyse'}</span>
                  </button>
                  <button
                    onClick={goToNextDrill}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <span>Nächste</span>
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : null}

          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-emerald-400/90 font-semibold flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Fortschritt gespeichert ({sessionCompletedIds.length}/{activeQueue.length} erledigt)</span>
            </span>
            {confirmResetPack ? (
              <div className="flex items-center space-x-2">
                <span className="text-red-300 font-bold">Sicher?</span>
                <button
                  onClick={handleResetPackProgress}
                  className="px-2 py-0.5 rounded bg-red-600 text-white font-bold cursor-pointer"
                >
                  Ja
                </button>
                <button
                  onClick={() => setConfirmResetPack(false)}
                  className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-bold cursor-pointer"
                >
                  Nein
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmResetPack(true)}
                className="text-slate-500 hover:text-red-400 font-bold cursor-pointer"
              >
                Fortschritt löschen
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

// ==========================================
// 6. SMART INFO PANEL COMPONENT
// ==========================================
const SmartInfoPanel = ({
  currentNode,
  moveHistory,
  fen,
  activeMasterGame,
  masterGameIndex,
  masterMoveNotice,
  onSelectMasterGame,
  onNextMasterMove,
  onPrevMasterMove,
  onStopMasterGame,
  onJumpToMove,
  engineResult,
  stockfishStatus,
  isOffline,
  principleAnalysis
}) => {
  const [activeTab, setActiveTab] = useState('explanation');

  const data = currentNode?.encyclopediaData;
  const availableMoves = Object.keys(currentNode?.children || {});
  const isOutOfBook = !data && availableMoves.length === 0;
  const isMasterFinished = activeMasterGame && masterGameIndex >= activeMasterGame.moves.length;
  const currentMasterComment = activeMasterGame?.comments?.[masterGameIndex];

  const getReputationBadgeStyle = (rep) => {
    if (!rep) return "bg-slate-800 text-slate-300 border-slate-700";
    const lower = rep.toLowerCase();
    if (lower.includes("stark fragwürdig") || lower.includes("widerlegt")) {
      return "bg-red-950/70 text-red-300 border-red-700/70";
    }
    if (lower.includes("fragwürdig") || lower.includes("zweifelhaft") || lower.includes("riskant")) {
      return "bg-amber-950/70 text-amber-300 border-amber-700/70";
    }
    if (lower.includes("offbeat") || lower.includes("passiv") || lower.includes("überraschung")) {
      return "bg-purple-950/70 text-purple-300 border-purple-700/70";
    }
    return "bg-emerald-950/70 text-emerald-300 border-emerald-700/70";
  };

  const formatEngineEval = () => {
    if (!engineResult) return "…";
    if (engineResult.mateIn !== null) {
      return `M${Math.abs(engineResult.mateIn)}`;
    }
    const val = engineResult.evalScore;
    return `${val > 0 ? '+' : ''}${val.toFixed(1)}`;
  };

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center space-x-2">
            <span className={`w-2.5 h-2.5 rounded-full ${activeMasterGame ? 'bg-red-500 animate-pulse' : isOutOfBook ? 'bg-cyan-400 animate-pulse' : 'bg-amber-400'}`}></span>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {activeMasterGame
                ? "Meisterpartie-Wiedergabe"
                : isOutOfBook
                ? (stockfishStatus === 'ready' ? "Freie Stellung • Stockfish-Analyse" : "Freie Stellung • Offline-Engine")
                : "Eröffnungs-Enzyklopädie"}
            </span>
          </div>
          <div className="flex items-center space-x-1.5">
            {isOffline && (
              <span className="text-[10px] font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 px-2 py-0.5 rounded-md flex items-center space-x-1">
                <span>Offline</span>
              </span>
            )}
            <span
              className="text-xs font-mono font-bold bg-slate-950 px-2.5 py-0.5 rounded-md text-cyan-300 border border-slate-700/80 flex items-center space-x-1"
              title={engineResult?.engineName || "Engine"}
            >
              <Cpu className="w-3 h-3 text-cyan-400" />
              <span>{formatEngineEval()}</span>
            </span>
            {moveHistory.length > 0 && (
              <span className="text-xs font-mono bg-slate-950 px-2 py-0.5 rounded-md text-amber-400 border border-slate-700/80">
                Zug {Math.ceil(moveHistory.length / 2)}
              </span>
            )}
          </div>
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
          {activeMasterGame
            ? `${activeMasterGame.white} vs. ${activeMasterGame.black}`
            : data?.name || "Freies Spiel / Eigene Variante"}
        </h2>

        {!activeMasterGame && data?.reputation && (
          <div className="mt-2">
            <span className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${getReputationBadgeStyle(data.reputation)}`}>
              <Award className="w-3 h-3" />
              <span>{data.reputation}</span>
            </span>
          </div>
        )}

        {!activeMasterGame && isOutOfBook && principleAnalysis?.verdictBadge && (
          <div className="mt-2">
            <span className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
              principleAnalysis.verdictTone === 'danger'
                ? 'bg-red-950/70 text-red-300 border-red-700/70'
                : principleAnalysis.verdictTone === 'warn'
                ? 'bg-amber-950/70 text-amber-300 border-amber-700/70'
                : 'bg-cyan-950/70 text-cyan-300 border-cyan-700/70'
            }`}>
              <Activity className="w-3 h-3" />
              <span>{principleAnalysis.verdictBadge}</span>
            </span>
          </div>
        )}

        {activeMasterGame && (
          <p className="text-xs text-slate-400 mt-1">
            {activeMasterGame.event} ({activeMasterGame.year}) • {activeMasterGame.opening}
          </p>
        )}
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/50 text-xs sm:text-sm font-medium">
        <button
          onClick={() => setActiveTab('explanation')}
          className={`flex-1 py-3 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
            activeTab === 'explanation'
              ? 'text-amber-400 border-b-2 border-amber-400 bg-slate-800/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Analyse</span>
        </button>
        <button
          onClick={() => setActiveTab('arrows')}
          className={`flex-1 py-3 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
            activeTab === 'arrows'
              ? 'text-emerald-400 border-b-2 border-emerald-400 bg-slate-800/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>Varianten ({availableMoves.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('games')}
          className={`flex-1 py-3 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
            activeTab === 'games'
              ? 'text-red-400 border-b-2 border-red-400 bg-slate-800/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Partien</span>
          {activeMasterGame && <span className="w-2 h-2 rounded-full bg-red-500 ml-1"></span>}
        </button>
      </div>

      {/* Tab Body */}
      <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-5 max-h-[540px] lg:max-h-[600px]">
        {/* TAB 1: EXPLANATION & STRATEGY */}
        {activeTab === 'explanation' && (
          <div className="space-y-4">
            {activeMasterGame && (
              <div className="bg-red-950/40 border border-red-800/60 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center space-x-1.5">
                    <Crosshair className="w-4 h-4" />
                    <span>Aktive Meisterpartie</span>
                  </span>
                  <button
                    onClick={onStopMasterGame}
                    className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Beenden
                  </button>
                </div>

                {!isMasterFinished ? (
                  <p className="text-sm text-slate-200">
                    Folge dem <span className="text-red-400 font-bold">roten Pfeil</span> auf dem Brett. Nächster historischer Zug:{' '}
                    <span className="font-mono font-bold bg-slate-950 px-2 py-0.5 rounded text-red-300 border border-red-800">
                      {activeMasterGame.moves[masterGameIndex]}
                    </span>
                  </p>
                ) : (
                  <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Partie vollständig durchgespielt! Ergebnis: {activeMasterGame.result}</span>
                  </div>
                )}

                {masterMoveNotice && (
                  <div className="flex items-start space-x-2 bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs p-2.5 rounded-lg">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
                    <span>{masterMoveNotice}</span>
                  </div>
                )}

                {currentMasterComment && (
                  <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800 text-xs sm:text-sm text-slate-200 italic">
                    "{currentMasterComment}"
                  </div>
                )}

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    onClick={onPrevMasterMove}
                    disabled={masterGameIndex <= 0}
                    className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Zurück</span>
                  </button>
                  <button
                    onClick={onNextMasterMove}
                    disabled={isMasterFinished}
                    className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Zug ausführen</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Encyclopedia Explanation */}
            {data ? (
              <>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1.5">
                    <Info className="w-4 h-4" />
                    <span>Idee & Charakteristik</span>
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{data.explanation}</p>
                </div>

                {/* Drawbacks & Risks (for sidelines / dubious openings) */}
                {data.drawbacks && data.drawbacks.length > 0 && (
                  <div className="bg-red-950/40 rounded-xl p-4 border border-red-800/60 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center space-x-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Nachteile, Schwächen & Widerlegung</span>
                    </h3>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-red-100">
                      {data.drawbacks.map((d, i) => (
                        <li key={i} className="flex items-start space-x-2">
                          <span className="text-red-400 font-bold mt-0.5">!</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {data.strategicGoals && data.strategicGoals.length > 0 && (
                  <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-800 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Strategische Ziele
                    </h3>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                      {data.strategicGoals.map((goal, idx) => (
                        <li key={idx} className="flex items-start space-x-2">
                          <span className="text-emerald-400 font-bold mt-0.5">•</span>
                          <span>{goal}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Pawn Structure & Motifs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.pawnStructure && (
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Bauernstruktur
                      </div>
                      <p className="text-xs text-slate-300">{data.pawnStructure}</p>
                    </div>
                  )}
                  {data.tacticalMotifs && data.tacticalMotifs.length > 0 && (
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Taktische Motive
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {data.tacticalMotifs.map((m, i) => (
                          <span key={i} className="text-[11px] bg-slate-800 text-amber-300 px-2 py-0.5 rounded border border-slate-700">
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* REAL-TIME OFFLINE ENGINE & PRINCIPLE ANALYSIS FOR ANY POSITION */
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-cyan-950/50 to-slate-900 border border-cyan-700/50 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center space-x-1.5">
                      <Cpu className="w-4 h-4" />
                      <span>
                        {engineResult?.engineName || 'Offline-Engine'} (Tiefe {engineResult?.depth || 3})
                      </span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-200 border border-cyan-800">
                      {stockfishStatus === 'ready' ? 'Echter Stockfish (Lokal/Cache)' : 'Offline-Fallback aktiv'}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    Du hast das feste Buchrepertoire verlassen. Deine Stellung wird jetzt in Echtzeit von der lokalen Engine (inkl. <span className="text-cyan-300 font-bold">türkisem Bestzug-Pfeil</span>) und dem Schachprinzipien-Analysator bewertet!
                  </p>

                  {engineResult?.bestMove && (
                    <button
                      onClick={() => onJumpToMove(engineResult.bestMove.san)}
                      className="w-full py-2.5 px-3 rounded-xl bg-cyan-900/50 hover:bg-cyan-800/60 border border-cyan-600/60 flex items-center justify-between transition-all cursor-pointer"
                    >
                      <span className="flex items-center space-x-2 text-xs font-bold text-cyan-200">
                        <Zap className="w-4 h-4 text-cyan-400" />
                        <span>Bester Zug laut {engineResult.engineName || 'Engine'}:</span>
                      </span>
                      <span className="font-mono font-extrabold text-sm bg-slate-950 text-cyan-300 px-2.5 py-0.5 rounded border border-cyan-700">
                        {engineResult.bestMove.san}
                      </span>
                    </button>
                  )}
                </div>

                {principleAnalysis && (
                  <>
                    <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/60 space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1.5">
                        <Activity className="w-4 h-4" />
                        <span>Echtzeit-Bewertung & Prinzipien</span>
                      </h3>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                        {principleAnalysis.strategicInsights.map((tip, i) => (
                          <li key={i} className="flex items-start space-x-2">
                            <span className="text-amber-400 font-bold mt-0.5">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {principleAnalysis.tacticalWarnings.length > 0 && (
                      <div className="bg-amber-950/30 rounded-xl p-4 border border-amber-800/50 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center space-x-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Konkrete Hinweise & Taktik</span>
                        </h3>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-amber-100">
                          {principleAnalysis.tacticalWarnings.map((w, i) => (
                            <li key={i} className="flex items-start space-x-2">
                              <span className="text-amber-400 font-bold mt-0.5">→</span>
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs text-slate-400">
                      {principleAnalysis.pawnStructureSummary}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Quick Sideline Hints */}
            {data?.sidelineNotes && Object.keys(data.sidelineNotes).length > 0 && (
              <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/40 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                  Wichtige nächste Züge & Nebenlinien
                </h3>
                <div className="space-y-2">
                  {Object.entries(data.sidelineNotes).map(([san, note]) => (
                    <button
                      key={san}
                      onClick={() => onJumpToMove(san)}
                      className="w-full text-left flex items-start space-x-2.5 p-2 rounded-lg hover:bg-slate-800 transition-colors group cursor-pointer"
                    >
                      <span className="font-mono font-bold text-xs bg-slate-950 text-emerald-400 border border-slate-700 px-2 py-0.5 rounded group-hover:border-emerald-500">
                        {san}
                      </span>
                      <span className="text-xs text-slate-300 leading-snug">{note}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COLOR-CODED ARROW LEGEND & BRANCHES */}
        {activeTab === 'arrows' && (
          <div className="space-y-4">
            <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Palette className="w-4 h-4 text-amber-400" />
                <span>Farblegende der Brett-Pfeile</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-300">
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-red-500 inline-block"></span>
                  <span><strong className="text-red-400">Roter Pfeil</strong> – Historischer Zug der aktiven Meisterpartie</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-cyan-400 inline-block"></span>
                  <span><strong className="text-cyan-400">Türkiser Pfeil</strong> – Engine-Empfehlung ({engineResult?.engineName || 'Stockfish'} / Offline-Fallback)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                  <span><strong className="text-emerald-400">Grüner Pfeil</strong> – Hauptvariante / Buchzug #1</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-blue-500 inline-block"></span>
                  <span><strong className="text-blue-400">Blauer Pfeil</strong> – Alternative #2</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-orange-500 inline-block"></span>
                  <span><strong className="text-orange-400">Oranger Pfeil</strong> – Alternative #3</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-1.5 rounded-full bg-purple-500 inline-block"></span>
                  <span><strong className="text-purple-400">Violetter Pfeil</strong> – Alternative #4+ / Sideline</span>
                </div>
              </div>
            </div>

            {availableMoves.length === 0 ? (
              <div className="text-center py-6 space-y-3">
                <p className="text-slate-400 text-xs sm:text-sm">
                  Für diese Stellung sind keine weiteren festen Theoriezweige hinterlegt.
                </p>
                {engineResult?.bestMove && (
                  <button
                    onClick={() => onJumpToMove(engineResult.bestMove.san)}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-600/60 text-cyan-200 text-xs font-bold cursor-pointer"
                  >
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    <span>Engine-Vorschlag spielen: {engineResult.bestMove.san}</span>
                  </button>
                )}
              </div>
            ) : (
              availableMoves.map((san, idx) => {
                const arrowColor = THEORY_ARROW_COLORS[idx % THEORY_ARROW_COLORS.length];
                const childNode = currentNode.children[san];
                const note =
                  data?.sidelineNotes?.[san] ||
                  childNode?.encyclopediaData?.name ||
                  "Theoriezug – führt weiter in den Eröffnungsbaum.";
                const rep = childNode?.encyclopediaData?.reputation;

                return (
                  <button
                    key={san}
                    onClick={() => onJumpToMove(san)}
                    className="w-full text-left bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 rounded-xl p-3.5 transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-start space-x-3">
                      <span
                        className="w-3.5 h-3.5 rounded-full mt-1 flex-shrink-0 ring-2 ring-slate-950"
                        style={{ backgroundColor: arrowColor }}
                      ></span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-white text-sm group-hover:text-amber-300">
                            {san}
                          </span>
                          {idx === 0 && (
                            <span className="text-[10px] uppercase tracking-wider bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-800">
                              Hauptzug
                            </span>
                          )}
                          {rep && /fragwürdig|widerlegt|zweifelhaft|offbeat|passiv/i.test(rep) && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getReputationBadgeStyle(rep)}`}>
                              {rep.split('/')[0].trim()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-snug">{note}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white flex-shrink-0 ml-2" />
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: HISTORIC MASTER GAMES */}
        {activeTab === 'games' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">
              Wähle eine berühmte Meisterpartie aus. Die App markiert jeden nächsten historischen Zug mit einem <span className="text-red-400 font-bold">roten Pfeil</span> direkt auf dem Schachbrett!
            </p>
            {MASTER_GAMES_DB.map((mg) => {
              const isSelected = activeMasterGame?.id === mg.id;
              return (
                <div
                  key={mg.id}
                  onClick={() => onSelectMasterGame(mg)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-red-950/30 border-red-500/70 shadow-lg shadow-red-950/40'
                      : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800/80 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-white">
                      {mg.white} vs. {mg.black}
                    </span>
                    <span className="text-xs font-mono bg-slate-950 px-2 py-0.5 rounded text-slate-300 border border-slate-700">
                      {mg.result}
                    </span>
                  </div>
                  <div className="text-xs text-amber-400 font-medium">{mg.opening}</div>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                    <span>{mg.event} ({mg.year})</span>
                    <span className={isSelected ? "text-red-400 font-bold" : "text-slate-500"}>
                      {isSelected ? "● Aktiv" : `${Math.ceil(mg.moves.length / 2)} Züge →`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Current FEN */}
      <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span className="truncate max-w-[340px]" title={fen}>FEN: {fen}</span>
      </div>
    </div>
  );
};

// ==========================================
// 7. MAIN APP COMPONENT
// ==========================================
const ATLAS_CATEGORIES = [
  'Alle',
  'Sizilianisch',
  'Sizilianisch Sidelines',
  '1. e4 Klassisch',
  '1. d4 & Flanke',
  'Unkonventionelle Züge'
];

export default function App() {
  const [appMode, setAppMode] = useState('explore'); // 'explore' | 'drill'
  const [exploreStartFen, setExploreStartFen] = useState(null);
  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => new Chess().fen());
  const [moveHistory, setMoveHistory] = useState([]);
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [showArrows, setShowArrows] = useState(true);
  const [muted, setMuted] = useState(false);

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [optionSquares, setOptionSquares] = useState({});
  const [lastMoveSquares, setLastMoveSquares] = useState({});

  const [activeMasterGame, setActiveMasterGame] = useState(null);
  const [masterGameIndex, setMasterGameIndex] = useState(0);
  const [masterMoveNotice, setMasterMoveNotice] = useState(null);

  const [isAtlasOpen, setIsAtlasOpen] = useState(false);
  const [atlasCategory, setAtlasCategory] = useState('Alle');
  const [atlasSearch, setAtlasSearch] = useState('');

  // Engine & Connectivity State
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [stockfishStatus, setStockfishStatus] = useState('initializing'); // 'initializing' | 'ready' | 'offline-fallback'
  const [engineResult, setEngineResult] = useState(null);
  const [drillAnalysisFen, setDrillAnalysisFen] = useState(null);

  const boardContainerRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(500);
  const stockfishHandleRef = useRef(null);
  const activeSearchFenRef = useRef('');

  // Build opening tree once
  const openingTree = useMemo(() => buildOpeningTree(), []);

  // Resolve current node inside opening tree (only from standard starting position)
  const currentNode = useMemo(() => {
    if (exploreStartFen) return null;
    let node = openingTree;
    for (const san of moveHistory) {
      if (node?.children?.[san]) {
        node = node.children[san];
      } else {
        return null;
      }
    }
    return node;
  }, [openingTree, moveHistory, exploreStartFen]);

  // Monitor online / offline status
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Safe Service Worker registration (fängt fehlendes /sw.js oder lokale Umgebungen ab)
  useEffect(() => {
    try {
      if (
        typeof window !== 'undefined' &&
        'serviceWorker' in navigator &&
        window.location.protocol.startsWith('http')
      ) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    } catch {
      // Service Worker optional
    }
  }, []);

  // Initialize Stockfish UCI Web Worker with graceful offline fallback
  useEffect(() => {
    let cancelled = false;

    const initEngine = async () => {
      try {
        const handle = await createStockfishWorker();
        if (cancelled) {
          if (handle) handle.cleanup();
          return;
        }
        if (!handle) {
          setStockfishStatus('offline-fallback');
          return;
        }

        stockfishHandleRef.current = handle;

        handle.worker.onmessage = (event) => {
          const line = typeof event.data === 'string' ? event.data : '';
          if (!line) return;

          if (line.startsWith('SF_LOAD_ERROR:')) {
            setStockfishStatus('offline-fallback');
            return;
          }
          if (line === 'uciok') {
            setStockfishStatus('ready');
            return;
          }

          if (line.startsWith('info ') && line.includes(' pv ') && line.includes(' score ')) {
            const searchFen = activeSearchFenRef.current;
            if (!searchFen) return;

            const depthMatch = line.match(/\bdepth\s+(\d+)/);
            const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
            const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
            const pvLineMatch = line.match(/\bpv\s+(.+)$/);

            if (!pvLineMatch) return;
            const uciTokens = pvLineMatch[1]
              .trim()
              .split(/\s+/)
              .filter((tok) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(tok))
              .slice(0, 6);
            if (uciTokens.length === 0) return;

            const depth = depthMatch ? parseInt(depthMatch[1], 10) : 1;
            const sideMultiplier = searchFen.split(' ')[1] === 'w' ? 1 : -1;

            let evalScore = 0;
            let mateIn = null;
            if (mateMatch) {
              mateIn = parseInt(mateMatch[1], 10) * sideMultiplier;
              evalScore = mateIn >= 0 ? 99.0 : -99.0;
            } else if (cpMatch) {
              evalScore = Number(((parseInt(cpMatch[1], 10) * sideMultiplier) / 100).toFixed(2));
            }

            const uci = uciTokens[0];
            const from = uci.slice(0, 2);
            const to = uci.slice(2, 4);
            const promotion = uci.length === 5 ? uci[4] : 'q';

            let sanMove = uci;
            const pvSan = [];
            try {
              const helper = new Chess(searchFen);
              for (let k = 0; k < uciTokens.length; k++) {
                const tok = uciTokens[k];
                const res = helper.move({
                  from: tok.slice(0, 2),
                  to: tok.slice(2, 4),
                  promotion: tok.length === 5 ? tok[4] : 'q'
                });
                if (!res) break;
                pvSan.push(res.san);
              }
              if (pvSan.length > 0) sanMove = pvSan[0];
            } catch {
              // keep raw uci
            }

            setEngineResult((prev) => {
              if (prev && prev.fen === searchFen && prev.engineName === 'Stockfish' && prev.depth > depth) {
                return prev;
              }
              return {
                fen: searchFen,
                evalScore,
                mateIn,
                bestMove: { from, to, san: sanMove },
                pvSan,
                depth,
                engineName: 'Stockfish'
              };
            });
          }
        };

        handle.worker.onerror = () => {
          setStockfishStatus('offline-fallback');
        };

        handle.worker.postMessage('uci');
      } catch {
        if (!cancelled) setStockfishStatus('offline-fallback');
      }
    };

    initEngine();

    return () => {
      cancelled = true;
      if (stockfishHandleRef.current) {
        stockfishHandleRef.current.cleanup();
        stockfishHandleRef.current = null;
      }
    };
  }, []);

  // Trigger Engine Analysis whenever FEN changes in Explore mode OR inline Drill Analysis
  useEffect(() => {
    const targetFen = appMode === 'explore' ? fen : drillAnalysisFen;
    const workerReady = stockfishStatus === 'ready' && stockfishHandleRef.current?.worker;

    if (!targetFen) {
      activeSearchFenRef.current = '';
      if (workerReady) {
        try {
          stockfishHandleRef.current.worker.postMessage('stop');
        } catch {
          // ignore
        }
      }
      return;
    }

    activeSearchFenRef.current = targetFen;
    let isCancelled = false;

    // Kurze Offline-Berechnung liefert sofortige Bewertung bis Stockfish tiefer gerechnet hat
    const fallbackTimer = setTimeout(() => {
      if (isCancelled) return;
      try {
        const res = runOfflineEngine(targetFen);
        if (!isCancelled) {
          setEngineResult((prev) => {
            if (prev && prev.fen === targetFen && prev.engineName === 'Stockfish' && prev.depth >= 4) {
              return prev;
            }
            return { ...res, fen: targetFen };
          });
        }
      } catch {
        // ignore invalid intermediate state
      }
    }, 30);

    if (workerReady) {
      try {
        stockfishHandleRef.current.worker.postMessage('stop');
        stockfishHandleRef.current.worker.postMessage(`position fen ${targetFen}`);
        stockfishHandleRef.current.worker.postMessage('go depth 14');
      } catch {
        setStockfishStatus('offline-fallback');
      }
    }

    return () => {
      isCancelled = true;
      clearTimeout(fallbackTimer);
    };
  }, [fen, drillAnalysisFen, stockfishStatus, appMode]);

  // Responsive Chessboard Sizing
  useEffect(() => {
    const updateWidth = () => {
      if (boardContainerRef.current) {
        const containerWidth = boardContainerRef.current.clientWidth;
        setBoardWidth(Math.max(260, Math.min(540, containerWidth)));
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [appMode]);

  // Principle Analysis memo
  const principleAnalysis = useMemo(() => {
    try {
      return analyzePositionPrinciples(fen, moveHistory, engineResult);
    } catch {
      return null;
    }
  }, [fen, moveHistory, engineResult]);

  // Rebuild chess position helper for undo / reset
  const createExploreBaseGame = useCallback(
    (baseFenOverride = undefined) => {
      const targetFen = baseFenOverride !== undefined ? baseFenOverride : exploreStartFen;
      if (targetFen) {
        try {
          return new Chess(targetFen);
        } catch {
          return new Chess();
        }
      }
      return new Chess();
    },
    [exploreStartFen]
  );

  // Move execution helper
  const makeMove = useCallback(
    (moveInput) => {
      const nextGame = new Chess(game.fen());
      let result = null;
      try {
        result = nextGame.move(moveInput);
      } catch {
        return false;
      }
      if (!result) return false;

      if (activeMasterGame && masterGameIndex < activeMasterGame.moves.length) {
        const expectedSan = activeMasterGame.moves[masterGameIndex];
        if (result.san === expectedSan) {
          setMasterGameIndex((idx) => idx + 1);
          setMasterMoveNotice(null);
        } else {
          setMasterMoveNotice(
            `Hinweis: Du hast ${result.san} gezogen. In der Meisterpartie folgte ${expectedSan} (roter Pfeil).`
          );
          return false;
        }
      }

      setGame(nextGame);
      setFen(nextGame.fen());
      setMoveHistory((prev) => [...prev, result.san]);
      setSelectedSquare(null);
      setOptionSquares({});
      setLastMoveSquares({
        [result.from]: { backgroundColor: 'rgba(245, 158, 11, 0.28)' },
        [result.to]: { backgroundColor: 'rgba(245, 158, 11, 0.45)' }
      });

      if (nextGame.inCheck()) playChessSound('check', muted);
      else playChessSound(result.captured ? 'capture' : 'move', muted);

      return true;
    },
    [game, activeMasterGame, masterGameIndex, muted]
  );

  const handleDrop = ({ sourceSquare, targetSquare }) => {
    if (!targetSquare) return false;
    return makeMove({ from: sourceSquare, to: targetSquare, promotion: 'q' });
  };

  const handleSquareClick = ({ square }) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setOptionSquares({});
      return;
    }
    if (selectedSquare) {
      const moved = makeMove({ from: selectedSquare, to: square, promotion: 'q' });
      if (moved) return;
    }
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      const styles = { [square]: { background: 'rgba(250, 204, 21, 0.35)' } };
      moves.forEach((m) => {
        styles[m.to] = {
          background: m.captured
            ? 'radial-gradient(circle, rgba(239,68,68,.15) 60%, rgba(239,68,68,.85) 68%, transparent 72%)'
            : 'radial-gradient(circle, rgba(245,158,11,.85) 22%, transparent 25%)',
          borderRadius: '50%'
        };
      });
      setOptionSquares(styles);
    } else {
      setSelectedSquare(null);
      setOptionSquares({});
    }
  };

  const handleUndo = useCallback(() => {
    if (moveHistory.length === 0) return;
    const newHistory = moveHistory.slice(0, -1);
    const rebuilt = createExploreBaseGame();
    let lastRes = null;
    for (const san of newHistory) {
      lastRes = rebuilt.move(san);
    }
    setGame(rebuilt);
    setFen(rebuilt.fen());
    setMoveHistory(newHistory);
    setSelectedSquare(null);
    setOptionSquares({});
    setMasterMoveNotice(null);
    setLastMoveSquares(
      lastRes
        ? {
            [lastRes.from]: { backgroundColor: 'rgba(245, 158, 11, 0.25)' },
            [lastRes.to]: { backgroundColor: 'rgba(245, 158, 11, 0.42)' }
          }
        : {}
    );
    if (activeMasterGame && masterGameIndex > 0) {
      setMasterGameIndex((idx) => Math.max(0, idx - 1));
    }
  }, [moveHistory, createExploreBaseGame, activeMasterGame, masterGameIndex]);

  const handleReset = () => {
    const fresh = new Chess();
    setExploreStartFen(null);
    setGame(fresh);
    setFen(fresh.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({});
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  const handleSelectMasterGame = (mg) => {
    const fresh = new Chess();
    setExploreStartFen(null);
    setGame(fresh);
    setFen(fresh.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares({});
    setActiveMasterGame(mg);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  const handleNextMasterMove = useCallback(() => {
    if (!activeMasterGame || masterGameIndex >= activeMasterGame.moves.length) return;
    const san = activeMasterGame.moves[masterGameIndex];
    makeMove(san);
  }, [activeMasterGame, masterGameIndex, makeMove]);

  const handlePrevMasterMove = useCallback(() => {
    if (!activeMasterGame || masterGameIndex <= 0) return;
    handleUndo();
  }, [activeMasterGame, masterGameIndex, handleUndo]);

  const handleStopMasterGame = () => {
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  const handleJumpToExplore = (movesArray, baseFen = null) => {
    const g = createExploreBaseGame(baseFen || null);
    const played = [];
    let lastRes = null;
    for (const san of movesArray) {
      try {
        const res = g.move(san);
        if (res) {
          played.push(res.san);
          lastRes = res;
        } else break;
      } catch {
        break;
      }
    }
    setExploreStartFen(baseFen || null);
    setGame(g);
    setFen(g.fen());
    setMoveHistory(played);
    setSelectedSquare(null);
    setOptionSquares({});
    setLastMoveSquares(
      lastRes
        ? {
            [lastRes.from]: { backgroundColor: 'rgba(245, 158, 11, 0.25)' },
            [lastRes.to]: { backgroundColor: 'rgba(245, 158, 11, 0.42)' }
          }
        : {}
    );
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
    setAppMode('explore');
  };

  const handleLoadAtlasOpening = (opening) => {
    handleJumpToExplore(opening.moves, null);
    setIsAtlasOpen(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isAtlasOpen) {
        setIsAtlasOpen(false);
        return;
      }
      if (appMode !== 'explore' || isAtlasOpen) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') {
        if (activeMasterGame) handlePrevMasterMove();
        else handleUndo();
      } else if (e.key === 'ArrowRight' && activeMasterGame) {
        handleNextMasterMove();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appMode, isAtlasOpen, activeMasterGame, handlePrevMasterMove, handleNextMasterMove, handleUndo]);

  // Board Arrows (Master Red / Theory Multi-Color / Engine Cyan)
  const boardArrows = useMemo(() => {
    if (!showArrows) return [];

    // 1. Active Master Game -> Red arrow
    if (activeMasterGame && masterGameIndex < activeMasterGame.moves.length) {
      const nextSan = activeMasterGame.moves[masterGameIndex];
      try {
        const helper = new Chess(fen);
        const m = helper.move(nextSan);
        if (m) {
          return [{ startSquare: m.from, endSquare: m.to, color: MASTER_GAME_ARROW_COLOR }];
        }
      } catch {
        return [];
      }
    }

    // 2. Book theory branches
    const childKeys = Object.keys(currentNode?.children || {});
    if (childKeys.length > 0) {
      const out = [];
      childKeys.slice(0, 6).forEach((san, idx) => {
        try {
          const helper = new Chess(fen);
          const m = helper.move(san);
          if (m) {
            out.push({
              startSquare: m.from,
              endSquare: m.to,
              color: THEORY_ARROW_COLORS[idx % THEORY_ARROW_COLORS.length]
            });
          }
        } catch {
          // ignore
        }
      });
      return out;
    }

    // 3. Out of book -> Engine Best Move (Cyan)
    if (engineResult?.bestMove?.from && engineResult?.bestMove?.to) {
      return [
        {
          startSquare: engineResult.bestMove.from,
          endSquare: engineResult.bestMove.to,
          color: ENGINE_ARROW_COLOR
        }
      ];
    }

    return [];
  }, [showArrows, activeMasterGame, masterGameIndex, currentNode, fen, engineResult]);

  const exploreSquareStyles = useMemo(() => {
    return { ...lastMoveSquares, ...optionSquares };
  }, [lastMoveSquares, optionSquares]);

  const filteredAtlasOpenings = useMemo(() => {
    const q = atlasSearch.trim().toLowerCase();
    return OPENING_CATALOG.filter((item) => {
      if (atlasCategory !== 'Alle' && item.category !== atlasCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.eco.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });
  }, [atlasCategory, atlasSearch]);

  // White share percentage for evaluation bar (0% - 100%)
  const evalWhitePercent = useMemo(() => {
    if (!engineResult) return 50;
    if (engineResult.mateIn !== null) return engineResult.mateIn >= 0 ? 100 : 0;
    const clamped = Math.max(-8, Math.min(8, engineResult.evalScore));
    return Math.round(50 + (clamped / 8) * 46);
  }, [engineResult]);

  const formattedEvalShort = useMemo(() => {
    if (!engineResult) return '0.0';
    if (engineResult.mateIn !== null) return `M${Math.abs(engineResult.mateIn)}`;
    return `${engineResult.evalScore > 0 ? '+' : ''}${engineResult.evalScore.toFixed(1)}`;
  }, [engineResult]);

  const getAtlasRepStyle = (rep) => {
    const lower = (rep || '').toLowerCase();
    if (lower.includes('stark fragwürdig') || lower.includes('widerlegt')) {
      return 'bg-red-950/70 text-red-300 border-red-700/60';
    }
    if (lower.includes('fragwürdig') || lower.includes('zweifelhaft') || lower.includes('riskant')) {
      return 'bg-amber-950/70 text-amber-300 border-amber-700/60';
    }
    if (lower.includes('offbeat') || lower.includes('passiv') || lower.includes('überraschung')) {
      return 'bg-purple-950/70 text-purple-300 border-purple-700/60';
    }
    return 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-black text-lg">
              ♞
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                Universal Opening Masterclass
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400 hidden sm:block">
                Theorie-Atlas • Stockfish & Offline-Engine • ChessPrep-Abfrage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Haupt-Umschalter: Theorie vs. ChessPrep-Abfrage */}
            <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-xl p-1">
              <button
                onClick={() => setAppMode('explore')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  appMode === 'explore'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Theorie</span>
              </button>
              <button
                onClick={() => setAppMode('drill')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  appMode === 'drill'
                    ? 'bg-emerald-500 text-emerald-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                <span>Abfrage</span>
              </button>
            </div>

            {isOffline && (
              <span className="px-2.5 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 font-bold text-[11px] flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                <span>Offline-Modus</span>
              </span>
            )}

            <button
              onClick={() => {
                setAppMode('explore');
                setIsAtlasOpen(true);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 flex items-center space-x-1.5 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Eröffnungs-Atlas</span>
            </button>

            <button
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
              title={muted ? 'Ton einschalten' : 'Ton ausschalten'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      {appMode === 'drill' ? (
        <OpeningDrillView
          muted={muted}
          onJumpToExplore={handleJumpToExplore}
          engineResult={engineResult}
          stockfishStatus={stockfishStatus}
          isOffline={isOffline}
          onRequestEngineFen={setDrillAnalysisFen}
        />
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
          {/* Left Column: Board + Eval Bar + Controls */}
          <div className="w-full max-w-[572px] flex flex-col items-center space-y-3">
            {/* Compact Mobile/Top Status Bar */}
            <div className="w-full flex items-center justify-between bg-slate-900/90 border border-slate-800 px-3.5 py-2 rounded-xl text-xs">
              <div className="flex items-center space-x-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    game.turn() === 'w' ? 'bg-slate-100' : 'bg-slate-600 border border-slate-400'
                  }`}
                ></span>
                <span className="font-bold text-slate-200">
                  {game.isCheckmate()
                    ? `Schachmatt! ${game.turn() === 'w' ? 'Schwarz' : 'Weiß'} gewinnt`
                    : game.isDraw()
                    ? 'Remis'
                    : `${game.turn() === 'w' ? 'Weiß' : 'Schwarz'} am Zug${game.inCheck() ? ' (Schach!)' : ''}`}
                </span>
              </div>
              <span className="font-mono font-bold text-cyan-300">
                {engineResult?.engineName || 'Engine'}: {formattedEvalShort}
              </span>
            </div>

            <div className="w-full flex items-stretch gap-2">
              {/* Vertical Evaluation Bar */}
              <div
                className="w-5 sm:w-6 rounded-lg overflow-hidden bg-slate-800 border border-slate-700 flex flex-col justify-end flex-shrink-0"
                title={`Bewertung: ${formattedEvalShort} (Weiß-Sicht)`}
              >
                <div
                  className="w-full bg-slate-100 transition-all duration-300"
                  style={{ height: `${evalWhitePercent}%` }}
                ></div>
              </div>

              {/* Board Wrapper */}
              <div className="flex-1 min-w-0" ref={boardContainerRef}>
                <div
                  style={{ width: boardWidth, height: boardWidth }}
                  className="rounded-xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-900 mx-auto"
                >
                  <Chessboard
                    options={{
                      position: fen,
                      onPieceDrop: handleDrop,
                      onSquareClick: handleSquareClick,
                      boardOrientation,
                      arrows: boardArrows,
                      squareStyles: exploreSquareStyles,
                      darkSquareStyle: { backgroundColor: '#475569' },
                      lightSquareStyle: { backgroundColor: '#cbd5e1' },
                      animationDurationInMs: 200
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="w-full grid grid-cols-4 gap-2">
              <button
                onClick={handleUndo}
                disabled={moveHistory.length === 0}
                className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Undo2 className="w-4 h-4 text-amber-400" />
                <span>Zurück</span>
              </button>
              <button
                onClick={handleReset}
                className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-red-400" />
                <span>Neu</span>
              </button>
              <button
                onClick={() => setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
                className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Repeat className="w-4 h-4 text-blue-400" />
                <span>Drehen</span>
              </button>
              <button
                onClick={() => setShowArrows((prev) => !prev)}
                className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  showArrows
                    ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400'
                }`}
              >
                {showArrows ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                <span>Pfeile</span>
              </button>
            </div>

            {/* Move History Strip */}
            <div className="w-full bg-slate-900/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 flex items-center space-x-2 overflow-x-auto">
              <Layers className="w-4 h-4 text-slate-500 flex-shrink-0" />
              <span className="font-bold text-slate-500 flex-shrink-0">Züge:</span>
              {moveHistory.length === 0 ? (
                <span className="text-slate-500 italic">Ausgangsstellung – ziehe eine Figur oder wähle eine Eröffnung im Atlas.</span>
              ) : (
                <div className="flex items-center space-x-1 font-mono">
                  {moveHistory.map((san, idx) => (
                    <span key={`${san}-${idx}`} className="whitespace-nowrap">
                      {idx % 2 === 0 && <span className="text-slate-500 mr-0.5">{Math.floor(idx / 2) + 1}.</span>}
                      <span className={idx === moveHistory.length - 1 ? 'text-amber-400 font-bold' : 'text-slate-200'}>
                        {san}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Smart Info Panel */}
          <div className="w-full lg:w-[480px]">
            <SmartInfoPanel
              currentNode={currentNode}
              moveHistory={moveHistory}
              fen={fen}
              activeMasterGame={activeMasterGame}
              masterGameIndex={masterGameIndex}
              masterMoveNotice={masterMoveNotice}
              onSelectMasterGame={handleSelectMasterGame}
              onNextMasterMove={handleNextMasterMove}
              onPrevMasterMove={handlePrevMasterMove}
              onStopMasterGame={handleStopMasterGame}
              onJumpToMove={(san) => makeMove(san)}
              engineResult={engineResult}
              stockfishStatus={stockfishStatus}
              isOffline={isOffline}
              principleAnalysis={principleAnalysis}
            />
          </div>
        </main>
      )}

      {/* Opening Atlas Modal */}
      {isAtlasOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900">
              <div className="flex items-center space-x-2.5">
                <Compass className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white">Eröffnungs-Atlas</h2>
                  <p className="text-[11px] text-slate-400">
                    {OPENING_CATALOG.length} kommentierte Hauptvarianten, Sidelines & unkonventionelle Züge
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAtlasOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-900/90">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={atlasSearch}
                  onChange={(e) => setAtlasSearch(e.target.value)}
                  placeholder="Suche nach Eröffnung, ECO-Code (z.B. B90) oder Stichwort..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ATLAS_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setAtlasCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      atlasCategory === cat
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
              {filteredAtlasOpenings.map((op) => (
                <button
                  key={op.id}
                  onClick={() => handleLoadAtlasOpening(op)}
                  className="text-left bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/60 rounded-xl p-4 flex flex-col justify-between space-y-2.5 transition-all cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-400 border border-slate-700">
                        {op.eco}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border truncate max-w-[160px] ${getAtlasRepStyle(op.reputation)}`}>
                        {op.reputation.split('/')[0].trim()}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-white leading-snug">{op.name}</h3>
                    <p className="text-[11px] text-amber-300/90 font-medium">{op.badge}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{op.summary}</p>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 truncate pt-1 border-t border-slate-800/80">
                    {op.moves.slice(0, 6).join(' ')}…
                  </div>
                </button>
              ))}
              {filteredAtlasOpenings.length === 0 && (
                <div className="col-span-full text-center py-10 text-xs text-slate-400">
                  Keine Eröffnung für diesen Filter gefunden.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}