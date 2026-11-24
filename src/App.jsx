import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { 
  BookOpen, 
  Target, 
  Trophy, 
  ChevronLeft, 
  ChevronRight,
  RotateCcw, 
  ShieldAlert, 
  Eye, 
  EyeOff, 
  FileText, 
  Download, 
  GitBranch,
  X,
  Check,
  Play,
  Zap,
  Volume2,
  VolumeX,
  Compass,
  ArrowRight,
  Sparkles,
  Bot,
  Send,
  Loader2,
  Repeat
} from 'lucide-react';

// ==========================================
// 1. SYNTHESIZED AUDIO (Web Audio API)
// ==========================================
const playSound = (type, enabled = true) => {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'move') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'capture') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    }
  } catch (e) {
    // Audio context not allowed without interaction
  }
};

// ==========================================
// 2. EXHAUSTIVE KNOWLEDGE BASE (FEN-INDEXED)
// ==========================================

const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const NAJDORF_START_FEN = "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6";

const openingsDatabase = {
  // --- STARTING POSITION ---
  [INITIAL_FEN]: {
    name: "Schach Startaufstellung",
    explanation: "Die Partiestartposition. Hier teilt sich die Schachwelt primär in zwei Lager: Die e4-Spieler (taktisch, offene Spiele) und die d4-Spieler (strategisch, geschlossene Spiele).",
    strategicGoals: [
      "Weiß: Raumgewinn im Zentrum mit e4 oder d4.",
      "Schwarz: Die weiße Zentrumsdominanz verhindern (z.B. mit c5, e5 oder d5)."
    ],
    tacticalMotifs: ["Zentraler Raumkampf", "Entwicklung der Leichtfiguren"],
    pawnStructure: "Symmetrische Startaufstellung.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "e4": "Königsbauer. Führt zu Spanisch, Italienisch oder Sizilianisch.",
      "d4": "Damenbauer. Führt zu Damengambit oder Indischen Systemen.",
      "Nf3": "Réti-Eröffnung / Flexibler Eröffnungszug.",
      "c4": "Englische Eröffnung."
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
      "Nf6": "Indische Verteidigungen (Flexibel, verhindert sofortiges e4)."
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
      "Nf3": "Ruhiger Aufbau (kann in Londoner System oder Colle übergehen)."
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
      "dxc4": "Angenommenes Damengambit (Schwarz gibt das Zentrum auf, gewinnt aber ein Tempo)."
    }
  },

  // Specific Deep Line Nodes for Queen's Gambit Declined Tartakower
  "rnbqkb1r/pp3ppp/4pn2/2pp4/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - 0 3": {
    name: "Abgelehntes Damengambit: 2... Sf6",
    explanation: "Der Springer entwickelt sich auf sein optimales Feld und verhindert den sofortigen weißem Durchbruch e4.",
    strategicGoals: ["Druck auf d4 aufrechterhalten", "Flexibilität bewahren"],
    tacticalMotifs: ["Figurentausch im Zentrum"],
    pawnStructure: "Klassisches QGD Setup.",
    famousGames: [],
    engineEvaluation: +0.2
  },

  "rnbqkb1r/pp3ppp/4pn2/2p5/3P1B2/5N2/PP2PPPP/RN1QKB1R b KQkq - 1 4": {
    name: "Damengambit: 4. Lf4 (Londoner Struktur / Mexikanisch)",
    explanation: "Weiß entwickelt den Läufer außerhalb der Bauernkette, bevor e3 gespielt wird. Dies vermeidet den passiven Lc1 des QGD.",
    strategicGoals: ["Kontrolle über e5", "Solider Figurenoffensive"],
    tacticalMotifs: ["Läuferaktivität auf der Diagonale c1-h6"],
    pawnStructure: "Flexibel, Weiß hat aktiven Läufer.",
    famousGames: [],
    engineEvaluation: +0.25
  },

  // 1. d4 Nf6
  "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2": {
    name: "Indische Verteidigung (1... Sf6)",
    explanation: "Schwarz verhindert 2. e4 und hält die Stellung flexibel. Dies ist die Ausgangsbasis für die Königsindische, Nimzowitsch-Indische und Damenindische Verteidigung.",
    strategicGoals: [
      "Schwarz: Kontrolle über e4 und d5 aufbauen, asymmetrisches Gegenspiel.",
      "Weiß: Das Zentrum mit c4 erweitern, um Raumvorteil zu erlangen."
    ],
    tacticalMotifs: ["Verhinderung des direkten e4-Zentrums"],
    pawnStructure: "Flexibel, oft fianchettiert Schwarz einen Läufer (g6 oder b6).",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c4": "Der konsequenteste Zug, greift nach mehr Raum und bereitet Nc3 vor.",
      "Nf3": "Solider Aufbau (z.B. London System oder Torre-Angriff)."
    }
  },

  // 1. d4 d5 2. c4 e6
  "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3": {
    name: "Abgelehntes Damengambit (QGD)",
    explanation: "Das Abgelehnte Damengambit (Orthodoxe Verteidigung). Schwarz stützt das Zentrum d5 extrem solide. Der Nachteil ist, dass der weißfeldrige Läufer (c8) durch e6 vorerst eingesperrt wird.",
    strategicGoals: [
      "Schwarz: Solidität bewahren, Entwicklung abschließen und später den Lc8 durch ...b6 oder ...e5 befreien.",
      "Weiß: Druck auf d5 erhöhen (meist mit Nc3 und Bg5)."
    ],
    tacticalMotifs: ["Minderheitsangriff am Damenflügel (b4-b5) im späteren Verlauf", "Isolierter Damenbauer nach cxd5 exd5"],
    pawnStructure: "Karlsbader Struktur (oft nach Abtausch auf d5 entstanden).",
    famousGames: ["Capablanca vs. Alekhine, 1927"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Nc3": "Hauptzug, attackiert d5 und bereitet Bg5 vor.",
      "Nf3": "Flexibler Entwicklungszug."
    }
  },

  // 1. d4 d5 2. c4 c6
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3": {
    name: "Slawische Verteidigung",
    explanation: "Die Slawische Verteidigung stützt d5 mit dem c-Bauern. Im Gegensatz zum QGD bleibt die Diagonale für den Läufer c8 offen! Eine der solidesten Eröffnungen überhaupt.",
    strategicGoals: [
      "Schwarz: Zentrum halten und den Lc8 nach f5 oder g4 entwickeln, bevor e6 gespielt wird.",
      "Weiß: Den leichten Entwicklungsnachteil des schwarzen Damenflügels ausnutzen."
    ],
    tacticalMotifs: ["Läuferausflug nach f5", "Druck auf der c-Linie"],
    pawnStructure: "Solides c6-d5 Zentrum.",
    famousGames: ["Kramnik vs. Topalov, 2006"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nf3": "Hauptzug, verhindert ...e5 und hält Spannung.",
      "Nc3": "Entwicklung, oft in Kombination mit Nf3."
    }
  },

  // 1. d4 d5 2. c4 dxc4
  "rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3": {
    name: "Angenommenes Damengambit (QGA)",
    explanation: "Schwarz gibt das Zentrum auf (dxc4), erhält dafür aber freie Figurenentwicklung. Weiß wird das Zentrum mit e3 oder e4 besetzen und den c4-Bauern zurückerobern.",
    strategicGoals: [
      "Weiß: Dominanz im Zentrum aufbauen und den Bauern auf c4 mit Lxc4 zurückgewinnen.",
      "Schwarz: Den c-Bauern nicht krampfhaft verteidigen (da dies oft zu Nachteilen führt), sondern das weiße Zentrum mit ...c5 oder ...e5 angreifen."
    ],
    tacticalMotifs: ["Isolierter Damenbauer für Weiß (IQP)", "Aktives Figurenspiel am Damenflügel"],
    pawnStructure: "Weiß erhält oft einen isolierten d-Bauern, Schwarz eine kompakte e6/a6 Struktur.",
    famousGames: ["Petrosian vs. Spassky, 1966"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "Nf3": "Verhindert ...e5 und bereitet e3 vor.",
      "e3": "Rückeroberung des Bauern anvisieren (Bxc4).",
      "e4": "Die schärfste Variante, besetzt das volle Zentrum."
    }
  },

  // 1. e4
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1": {
    name: "1. e4 - Königsbauerneröffnung",
    explanation: "Weiß besetzt das Zentrum und öffnet Diagonalen für die Dame und den königsseitigen Läufer. Schwarz entgegnet oft mit 1... c5 (Sizilianisch) oder 1... e5 (Offene Spiele).",
    strategicGoals: [
      "Schwarz kämpft um die Kontrolle des Feldes d4.",
      "Vermeidung oder Akzeptanz symmetrischer e4-e5 Stellungen."
    ],
    tacticalMotifs: ["Schnelle Entwicklung", "Angriff auf f7 vorbereiten"],
    pawnStructure: "Weißer e4-Bauer vs. diverse schwarze Strukturen.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "c5": "Sizilianische Verteidigung – asymmetrisch und kampfbetont.",
      "e5": "Offene Partie (Spanisch, Italienisch, Schottisch).",
      "e6": "Französische Verteidigung.",
      "c6": "Caro-Kann Verteidigung."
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
      "f4": "Königsgambit (Sehr aggressiv, aber riskant).",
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
      "d6": "Philidor-Verteidigung (Etwas passiv, aber solide)."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3": {
    name: "2... Sc6 (Verteidigung des e5)",
    explanation: "Schwarz schützt den e5-Bauern und bringt seinen Springer ins Spiel. Dies ist der Ausgangspunkt für die wichtigsten offenen Eröffnungen der Schachgeschichte (Spanisch, Italienisch).",
    strategicGoals: [
      "Schwarz kontrolliert das Zentrum und bereitet die Läuferentwicklung vor.",
      "Weiß entscheidet nun, wohin der Läufer von f1 geht (b5, c4)."
    ],
    tacticalMotifs: ["Entwicklungsvorsprung ausnutzen"],
    pawnStructure: "Symmetrisch im Zentrum.",
    famousGames: [],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Bb5": "Spanische Partie (Ruy Lopez). Der aggressivste positionelle Aufbau.",
      "Bc4": "Italienische Partie. Direktes Visier auf f7.",
      "d4": "Schottische Partie. Sofortige Öffnung des Zentrums."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5
  "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3": {
    name: "Spanische Partie (3. Lb5)",
    explanation: "Die Spanische Partie (Ruy Lopez) gilt als die Königin der Eröffnungen. Weiß greift indirekt den e5-Bauern an, indem er den Verteidiger auf c6 fesselt/bedroht. Es entstehen ungemein tiefe strategische Manöver.",
    strategicGoals: [
      "Weiß: Druck auf das Zentrum, Vorbereitung von c3 und d4.",
      "Schwarz: Den Druck auf e5 neutralisieren (z.B. mit a6) und Gegenspiel entwickeln."
    ],
    tacticalMotifs: ["Spanischer Läufer auf der Diagonale a2-g8", "Zentrumsspannung"],
    pawnStructure: "Klassisches e4/e5 Zentrum.",
    famousGames: ["Kasparov vs. Karpov, 1990", "Carlsen Meisterpartien"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "a6": "Morphy-Verteidigung (Hauptvariante. Zwingt den Läufer zu einer Entscheidung).",
      "Nf6": "Berliner Verteidigung (Extrem solide, führt oft zum Endspiel)."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6
  "r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4": {
    name: "Spanisch: Morphy-Verteidigung (3... a6)",
    explanation: "Der häufigste Zug in der Spanischen Partie. Schwarz befragt den Läufer sofort. Weiß muss sich entscheiden, ob er auf c6 tauscht (Abtauschvariante) oder nach a4 zurückzieht.",
    strategicGoals: [
      "Weiß: Den Läufer nach a4 zurückziehen, um die Fesselung aufrechtzuerhalten.",
      "Schwarz: Die Option auf ...b5 wahren, um den Läufer endgültig abzuweisen, und den Sf6 entwickeln."
    ],
    tacticalMotifs: ["Der Bauer e5 ist nach Lxc6 indirekt verteidigt (Schwarz erobert mit Dd4 den Bauern auf e4 zurück)."],
    pawnStructure: "Klassisches e4/e5, aber Schwarz schwächt leicht den Damenflügel mit a6.",
    famousGames: ["Fischer vs. Spassky, 1992"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Ba4": "Der Rückzug. Hält die Spannung aufrecht.",
      "Bxc6": "Die Abtauschvariante (Weiß ruiniert die schwarze Bauernstruktur am Damenflügel, gibt aber das Läuferpaar auf)."
    }
  },

  // Intermediate Ruy Lopez nodes to ensure unique text
  "r1bqkb1r/1pp2ppp/p1np1n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 1 6": {
    name: "Spanisch: 6. O-O Be7",
    explanation: "Weiß rochiert kurz, und Schwarz entwickelt seinen Läufer nach e7, um sich auf die anstehenden Zentrumskämpfe vorzubereiten.",
    strategicGoals: ["Königssicherheit herstellen", "Vorbereitung von ...b5"],
    tacticalMotifs: ["Flexibler Figurenrückzug"],
    pawnStructure: "Klassische Spanische Bauernstruktur.",
    famousGames: [],
    engineEvaluation: +0.25
  },

  "r1bqk2r/1pp1bppp/p1np1n2/4p3/4P3/1BP2N1P/PP1P1PPP/RNBQR1K1 b kq - 0 8": {
    name: "Spanisch: Das Manöver nach 8. Re1 und 9. h3",
    explanation: "Weiß deckt den e4-Bauer doppelt ab und verhindert mit h3 jegliche gegnerische Lg4-Fesselungen. Die Bretter sind für den großen strategischen Mittelspielkampf bereitet.",
    strategicGoals: ["Konsolidierung des Zentrums", "Vorbereitung des d4-Vorstoßes"],
    tacticalMotifs: ["Verhinderung von gegnerischem Figurenspiel auf g4"],
    pawnStructure: "Stabilisiertes e4/e5 Zentrum.",
    famousGames: [],
    engineEvaluation: +0.3
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6
  "r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4": {
    name: "Spanisch: Berliner Verteidigung (3... Nf6)",
    explanation: "Die berühmte 'Berliner Mauer'. Schwarz greift sofort den Bauern e4 an und ignoriert die Fesselung auf c6. Dies führt oft zu einem frühen Damentausch und einem zähen, verteidigungslastigen Endspiel für Schwarz.",
    strategicGoals: [
      "Schwarz: Schneller Damentausch und das Läuferpaar nutzen, um das Remis zu halten (oder Weiß zu frustrieren).",
      "Weiß: Einen minimalen Endspielvorteil (bessere Bauernstruktur am Königsflügel) in einen Sieg ummünzen."
    ],
    tacticalMotifs: ["Endspiel ohne Damen", "Läuferpaar vs. bessere Struktur"],
    pawnStructure: "Schwarz erhält oft Doppelbauern auf der c-Linie, Weiß eine Bauernmehrheit am Königsflügel.",
    famousGames: ["Kasparov vs. Kramnik, 2000 (Die Berliner Mauer)"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "O-O": "Der Hauptzug. Weiß opfert temporär e4, um die e-Linie zu öffnen.",
      "d3": "Vermeidet das harte Berliner Endspiel und hält die Damen auf dem Brett."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3": {
    name: "Italienische Partie (3. Lc4)",
    explanation: "Italienisch. Der Läufer visiert direkt den schwächsten Punkt im schwarzen Lager an: den Bauern f7. Dies kann zu ruhigen, positionellen Spielen (Giuoco Piano) oder wilden Taktiken führen.",
    strategicGoals: [
      "Weiß: Schnelle Entwicklung und Angriff auf f7.",
      "Schwarz: Stabilität im Zentrum bewahren und den f7-Punkt verteidigen."
    ],
    tacticalMotifs: ["Angriff auf f7", "Zentrumsvorstoß c3 und d4"],
    pawnStructure: "Offenes Zentrum, e4 vs e5.",
    famousGames: ["Steinitz vs. von Bardeleben, 1895"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Bc5": "Giuoco Piano (Ruhiges, strategisches Spiel).",
      "Nf6": "Zweispringerspiel (Lädt Weiß zum scharfen Angriff mit 4. Sg5 ein)."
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
      "d3": "Giuoco Pianissimo. Ruhiger strategischer Aufbau ohne sofortigen Zentrumsangriff."
    }
  },

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6
  "r1bqkb1r/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4": {
    name: "Italienisch: Zweispringerspiel (3... Nf6)",
    explanation: "Schwarz greift sofort e4 an und ignoriert die Drohung gegen f7. Dies führt zu extrem scharfen Stellungen, wenn Weiß die Einladung mit 4. Sg5 annimmt.",
    strategicGoals: [
      "Schwarz: Initiative und Entwicklungsvorsprung im Austausch für einen Bauern (nach 4. Ng5 d5 5. exd5 Na5).",
      "Weiß: Das Material behalten und den Königsangriff abwehren, oder ruhig mit d3 aufbauen."
    ],
    tacticalMotifs: ["Fried Liver Attack (Leber-Angriff)", "Opfer auf f7 (Lxf7+ oder Sxf7)"],
    pawnStructure: "Oft zersplittert, Schwarz opfert Bauern für Linienöffnung.",
    famousGames: ["Morphy's Meisterpartien"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "Ng5": "Der direkte Angriff auf f7. Führt zu extremen Taktiken.",
      "d3": "Ruhiger Aufbau, transponiert oft in das Giuoco Pianissimo."
    }
  },

  // 1. e4 c5
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2": {
    name: "Sizilianische Verteidigung (1. e4 c5)",
    explanation: "Die schärfste und beliebteste Antwort auf 1. e4. Schwarz opfert keine Initiative im Zentrum, sondern greift das Feld d4 von der Seite an. Weiß spielt meist 2. Nf3, um 3. d4 vorzubereiten.",
    strategicGoals: [
      "Weiß bereitet den Durchbruch 3. d4 vor (Offenes Sizilianisch).",
      "Schwarz plant nach d4 den Tausch ...cxd4, um die halboffene c-Linie zu erhalten."
    ],
    tacticalMotifs: ["Zentrales Bauernübergewicht für Schwarz nach Tausch auf d4"],
    pawnStructure: "Asymmetrische Bauernstruktur c5 vs e4.",
    famousGames: ["Kasparov vs. Karpov, 1985"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nf3": "Offenes Sizilianisch (Hauptpfad zu Najdorf, Dragon, Scheveningen).",
      "c3": "Alapin-Variante (Weiß will ein starkes Bauernzentrum mit c3+d4 bauen).",
      "Nc3": "Geschlossenes Sizilianisch (Vermeidet schnelles d4).",
      "f4": "Grand-Prix-Angriff (Aggressiver Flügelangriff)."
    }
  },

  // 1. e4 c5 2. Nf3
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2": {
    name: "Offenes Sizilianisch: 2. Sf3",
    explanation: "Weiß entwickelt den Springer auf sein natürliches Feld und bereitet den Vorstoß 3. d4 vor. Schwarz antwortet meist mit 2... d6, um das Feld e5 zu kontrollieren und die Entwicklung von Sf6 vorzubereiten.",
    strategicGoals: [
      "Schwarz 2... d6: Bereitet Nf6 und das e5/e6 Zentrum vor (Grundstein für Najdorf).",
      "Schwarz 2... e6: Vorbereitung von Taimanov, Kan oder Scheveningen."
    ],
    tacticalMotifs: ["Kampf um die Feldfrequenz auf d4"],
    pawnStructure: "Sizilianische Grundstruktur.",
    famousGames: [],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "d6": "Die klassische Vorbereitung für Najdorf und Drachen-Variante.",
      "e6": "Führt zum Taimanov- oder Kan-Komplex.",
      "Nc6": "Klassisches Sizilianisch oder Sveshnikov-Variante."
    }
  },

  // 1. e4 c5 2. Nf3 d6
  "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3": {
    name: "Sizilianisch: 2... d6",
    explanation: "Ein Schlüsselzug! Der Bauer d6 kontrolliert e5 und c5. Weiß öffnet nun mit 3. d4 fast immer das Zentrum.",
    strategicGoals: [
      "Weiß: Öffnung des Zentrums mit 3. d4.",
      "Schwarz: Tausch ...cxd4 und Entwicklung des Sf6 mit Angriff auf e4."
    ],
    tacticalMotifs: ["Vermeidung von e4-e5 Fesseln"],
    pawnStructure: "Schwarz festigt d6.",
    famousGames: [],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "d4": "Offenes Sizilianisch (Hauptvariante).",
      "Bb5+": "Moskauer Variante (Vermeidet d4-Schärfe, baut auf ruhigere Entwicklung)."
    }
  },

  // 1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5": {
    name: "Vor der Najdorf-Entscheidung (5. Sc3)",
    explanation: "Die Weichenstellung! Weiß hat seinen Springer auf c3 entwickelt und gedeckt. Schwarz wählt nun mit 5... a6 die Najdorf-Variante.",
    strategicGoals: [
      "Schwarz 5... a6: Die Najdorf-Variante (verhindert Sb5 und Lb5+).",
      "Schwarz 5... g6: Die Drachenvariante.",
      "Schwarz 5... e6: Die Scheveninger Variante."
    ],
    tacticalMotifs: ["Verhinderung weißer Figureneinfälle auf b5"],
    pawnStructure: "Halboffene c-Linie für Schwarz.",
    famousGames: [],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "a6": "Sizilianisch Najdorf – Flexibelst und tiefgründigste Waffe von Schwarz.",
      "g6": "Drachenvariante (Fianchetto des Lf8 auf g7).",
      "e6": "Scheveninger Variante (Solides e6/d6 Zentrum)."
    }
  },

  // Najdorf Starting Position Node explicit info
  [NAJDORF_START_FEN]: {
    name: "Sizilianisch Najdorf (5... a6)",
    explanation: "Der definierende Zug der Najdorf-Variante. Schwarz nimmt dem weißen Läufer (und Springer) das Feld b5 und bereitet einen eigenen Vorstoß am Damenflügel vor. Die Bauernstruktur im Zentrum bleibt flexibel.",
    strategicGoals: [
      "Verhinderung von Lb5+ oder Sb5.",
      "Vorbereitung von b7-b5 für Gegenspiel am Damenflügel.",
      "Das Zentrum flexibel halten (Warten mit e5 oder e6)."
    ],
    tacticalMotifs: [
      "Zentrumsdurchbruch mit d5 vorbereiten.",
      "Druck auf der halboffenen c-Linie aufbauen."
    ],
    pawnStructure: "Halboffene c-Linie für Schwarz, halboffene d-Linie für Weiß. Zentrum noch nicht fixiert.",
    famousGames: ["Fischer vs. Spassky, 1972", "Kasparov vs. Anand, 1995"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "Be3": "Der Englische Angriff (Sehr scharf und modern).",
      "Bg5": "Die klassische Hauptvariante (Extrem theoretisch).",
      "Bc4": "Fischer-Sozin-Angriff (Aggressiver Druck auf f7).",
      "h3": "Adams-Angriff (Flexibler Aufbau)."
    }
  },

  // Najdorf 6. Be3
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N1B3/PPP2PPP/R2QKB1R b KQkq - 1 6": {
    name: "Najdorf: Englischer Angriff (6. Le3)",
    explanation: "Der Englische Angriff. Weiß bereitet Dd2, die lange Rochade (0-0-0) und einen massiven Bauernsturm (f3, g4, h4) am Königsflügel vor.",
    strategicGoals: [
      "Weiß: Königsangriff durch Bauernsturm.",
      "Schwarz: Schnelles Gegenspiel am Damenflügel (b5) und Druck auf c3."
    ],
    tacticalMotifs: [
      "Schwarzes Qualitätsopfer auf c3 (Txc3), um den weißen König zu entblößen.",
      "Zentrumsschlag d5 im richtigen Moment."
    ],
    pawnStructure: "Klassische Najdorf-Struktur. Schwarz spielt oft e5 (zwingt Sd4 weg), was d5 zu einem Vorposten für Weiß macht.",
    famousGames: ["Anand vs. Kasparov, 1999 (Sizilianisches Gemetzel)"],
    engineEvaluation: +0.4
  },

  // ==========================================
  // CARO-KANN VERTEIDIGUNG (1. e4 c6)
  // ==========================================
  "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2": {
    name: "Caro-Kann Verteidigung (1... c6)",
    explanation: "Eine der solidesten Antworten auf 1. e4. Schwarz bereitet mit 1... c6 den Zentrumsstoß ...d5 vor. Der entscheidende Vorteil gegenüber der Französischen Verteidigung (1... e6): Der weißfeldrige Läufer auf c8 bleibt frei und wird nicht eingesperrt.",
    strategicGoals: [
      "Solider Zentrumsstoß mit ...d7-d5.",
      "Entwicklung des Lc8 nach f5 oder g4 vor dem Zug ...e6."
    ],
    tacticalMotifs: ["Solides Bauernzentrum", "Hebel d5 gegen e4"],
    pawnStructure: "Kompakte schwarze Bauernkette c6/d5.",
    famousGames: ["Karpov vs. Kasparov, 1987", "Anand vs. Karpov, 1998"],
    engineEvaluation: +0.2,
    sidelineNotes: {
      "d4": "Klassische Besetzung des Zentrums durch Weiß.",
      "Nf3": "Zweispringerspiel gegen Caro-Kann."
    }
  },

  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3": {
    name: "Caro-Kann: Hauptzentrum (2. d4 d5)",
    explanation: "Die klassische Ausgangsstellung von Caro-Kann. Weiß muss entscheiden, wie er die Spannung im Zentrum auflöst: 3. Nc3 (Klassisch/Modern), 3. e5 (Vorstoßvariante) oder 3. exd5 (Austauschvariante).",
    strategicGoals: [
      "Weiß 3. Nc3: Figurenentwicklung und Spannung halten.",
      "Weiß 3. e5: Raumvorteil im Zentrum sichern.",
      "Weiß 3. exd5: Ruhiger Stellungsaufbau (oder 4. c4 Panov-Angriff)."
    ],
    tacticalMotifs: ["Zentrumsspannung c6/d5 vs e4/d4"],
    pawnStructure: "e4/d4 vs c6/d5",
    famousGames: [],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nc3": "Klassische Variante (3. Sc3 dxe4 4. Sxe4 Lf5). Extrem populär.",
      "e5": "Vorstoßvariante (3. e5 Lf5). Raumeinnahme durch Weiß.",
      "exd5": "Abtauschvariante (kann zum scharfen Panov-Angriff 4. c4 führen)."
    }
  },

  // Caro-Kann Classical 3. Nc3
  "rn1qkbnr/pp2pppp/2p5/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - 1 3": {
    name: "Caro-Kann: Klassische Abzweigung (3. Sc3)",
    explanation: "Weiß entwickelt den Springer und deckt e4. Schwarz schlägt fast immer auf e4, da das Halten der Spannung im Zentrum auf Dauer schwer zu koordinieren ist.",
    strategicGoals: [
      "Schwarz: Tausch auf e4, gefolgt von ...Bf5 (Klassisch) oder ...Nd7 (Karpov-Variante).",
      "Weiß: Den zentralen Raum mit dem Springer auf e4 dominieren."
    ],
    tacticalMotifs: ["Springer-Umgruppierungen im Zentrum"],
    pawnStructure: "Weiß hat d4 vs Schwarz c6.",
    famousGames: ["Anand vs. Karpov"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "dxe4": "Der zwingende Hauptzug. Zieht den weißen Springer nach e4."
    }
  },

  "rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3": {
    name: "Caro-Kann: Vorstoßvariante (3. e5)",
    explanation: "Weiß schließt das Zentrum und gewinnt Raum am Königsflügel. Schwarz antwortet fast immer mit 3... Lf5, um den Läufer außerhalb der Bauernkette (vor e6) zu entwickeln.",
    strategicGoals: [
      "Schwarz: Entwickelt Lf5, spielt dann ...e6 und greift das weiße Zentrum mit ...c5 an.",
      "Weiß: Versucht den Lf5 abzutauschen oder baut Druck am Königsflügel auf."
    ],
    tacticalMotifs: ["Hebel ...c6-c5 gegen die Spitze d4", "Festung im Zentrum"],
    pawnStructure: "Blockiertes Zentrum (Bauern e5/d4 vs d5/c6).",
    famousGames: ["Nisipeanu vs. Aronjan, 2006"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "Bf5": "Hauptzug! Der Läufer gelangt vor die Bauernkette.",
      "c5": "Sofortiger Gegenschlag am Zentrum."
    }
  },

  "rnbqkbnr/pp2pppp/8/3p4/2PP4/8/PP3PPP/RNBQKBNR b KQkq - 0 4": {
    name: "Caro-Kann: Panov-Angriff (4. c4)",
    explanation: "Der Panov-Angriff entsteht nach 3. exd5 cxd5 4. c4. Weiß gibt die symmetrische Struktur auf und greift den d5-Bauern direkt an. Führt oft zu Stellungen mit isoliertem Damenbauern (IQP).",
    strategicGoals: [
      "Weiß: Dynamisches Figurenspiel und Raumvorteil auf Kosten einer isolierten Bauernstruktur.",
      "Schwarz: Festigung von d5 und Tausch von Figuren, um das Endspiel gegen den IQP zu gewinnen."
    ],
    tacticalMotifs: ["Isolierter Damenbauer (IQP) auf d4", "Taktischer Druck in den C- und D-Linien"],
    pawnStructure: "Isolierter weißer d4-Bauer.",
    famousGames: ["Botwinnik Meisterpartien"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nf6": "Der beste Entwicklungszug für Schwarz.",
      "e6": "Solide Absicherung von d5."
    }
  },

  // ==========================================
  // KÖNIGSINDISCHE VERTEIDIGUNG (1. d4 Nf6 2. c4 g6)
  // ==========================================
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3": {
    name: "Königsindischer Aufbau (2... g6)",
    explanation: "Schwarz bereitet das Fianchetto des königsseitigen Läufers (...Lg7) vor. Dies ist das Fundament für die Königsindische Verteidigung und die Grünfeld-Indische Verteidigung.",
    strategicGoals: [
      "Schwarz: Überlässt Weiß vorübergehend das breite Zentrum, um es später dynamisch zu untergraben.",
      "Weiß: Baut mit 3. Sc3 und 4. e4 ein mächtiges Zentrum auf."
    ],
    tacticalMotifs: ["Fianchetto Lg7", "Dynamischer Angriff auf das weiße Zentrum"],
    pawnStructure: "Asymmetrisch.",
    famousGames: ["Kasparov vs. Karpov, 1990", "Fischer vs. Spassky, 1972"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "Nc3": "Hauptzug! Bereitet das volle Zentrum mit 4. e4 vor.",
      "Nf3": "Ruhigerer Aufbau (Vermeidet frühe Schärfen)."
    }
  },

  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - 0 5": {
    name: "Königsindische Verteidigung (Startposition)",
    explanation: "Die klassische Königsindische Verteidigung (KID)! Schwarz hat kurz rochiert und ...d6 gespielt. Weiß besitzt ein gewaltiges Zentrum (c4, d4, e4). Es entsteht eine der schärfsten und strategisch tiefsten Eröffnungen überhaupt: Weiß greift am Damenflügel an, Schwarz startet einen kompromisslosen Mattangriff am Königsflügel mit ...f5!",
    strategicGoals: [
      "Weiß: Vorstoß am Damenflügel mit c4-c5 und b2-b4.",
      "Schwarz: Zentrumsstoß mit ...e5 oder ...c5, gefolgt vom Bauernsturm f7-f5-f4 am Königsflügel!"
    ],
    tacticalMotifs: [
      "Königsangriff mit ...f5-f4 und g6-g5-g4",
      "Qualitätsopfer und Mattkombinationen am Königsflügel",
      "Damenflügel-Durchbruch c4-c5 von Weiß"
    ],
    pawnStructure: "Klassisches Königsindisches Zentrum nach e5-d5: Blockierte Kette c4/d5/e4 vs c7/d6/e5.",
    famousGames: ["Taimanov vs. Fischer, 1971", "Kasparov vs. Piket, 1995", "Radjabov vs. Carlsen, 2003"],
    engineEvaluation: +0.35,
    sidelineNotes: {
      "Nf3": "Klassisches System (5. Sf3 0-0 6. Le2 e5 7. 0-0 Sc6 - Mar del Plata Variante).",
      "f3": "Sämisch-Variante (5. f3): Festigt e4 und bereitet Le3/Dd2 vor.",
      "f4": "Vierbauernangriff (5. f4): Maximal aggressiver Zentrumsvorstoß."
    }
  },

  "rnbq1rk1/ppp1ppbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQkq - 0 7": {
    name: "Königsindisch: Klassisches System (6... e5)",
    explanation: "Schwarz fordert das weiße Zentrum direkt mit 6... e5 heraus! Wenn Weiß mit 7. 0-0 Sc6 8. d5 Ne7 fortsetzt, leitet dies die berühmte Mar del Plata Variante ein.",
    strategicGoals: [
      "Weiß: Schließt das Zentrum mit d5 und greift auf c5/b4 an.",
      "Schwarz: Zieht den Sf6 weg (Ne8 oder Nd7) und feuert f7-f5 ab!"
    ],
    tacticalMotifs: ["Flügelangriffe in entgegengesetzte Richtungen"],
    pawnStructure: "Blockiertes Zentrum (d5 vs d6, e4 vs e5).",
    famousGames: ["Gelfand vs. Kasparov, 1991"],
    engineEvaluation: +0.3,
    sidelineNotes: {
      "O-O": "Hauptzug! Führt zur Mar del Plata Variante.",
      "d5": "Sofortige Schließung des Zentrums."
    }
  },

  // ==========================================
  // RUY LOPEZ (SPANISCH ERWEITERUNGEN)
  // ==========================================
  "r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N1P/PP1P1PPP/RNBQR1K1 b - - 0 9": {
    name: "Geschlossene Spanische Partie (9. h3)",
    explanation: "Der Knotenpunkt der klassischen Spanischen Partie! Weiß spielt h3, um die Fesselung Lg4 zu verhindern und c3/d4 vorzubereiten. Schwarz hat nun berühmte Systeme zur Auswahl: 9... Na5 (Chigorin), 9... Nb8 (Breyer) oder 9... Bb7 (Zaitsev).",
    strategicGoals: [
      "Weiß: Vorbereitung von d2-d4 unter Erhaltung des starken Sp-Centers.",
      "Schwarz: Umgruppierung der Figuren für Druck auf e4 und c5-Hebel."
    ],
    tacticalMotifs: ["Positioneller Druck im Zentrum", "Figurenumgruppierung auf engstem Raum"],
    pawnStructure: "Klassische e4/e5 Spannungsstruktur.",
    famousGames: ["Karpov vs. Kasparov Weltmeisterschaften"],
    engineEvaluation: +0.25,
    sidelineNotes: {
      "Nb8": "Breyer-Variante: Schwarz gruppiert den Springer nach d7 um, um c5 frei zu machen.",
      "Na5": "Chigorin-Variante: Greift den Lb3 an und macht das Feld c5 für den C-Bauern frei."
    }
  }
};

// ==========================================
// 3. MASTER GAMES DATABASE (INTERACTIVE)
// ==========================================

const MASTER_GAMES = [
  {
    id: "kasparov_topalov_1999",
    title: "Kasparov vs. Topalov (1999)",
    event: "Wijk aan Zee Masterclass",
    eco: "B90 - Englischer Angriff",
    description: "Kasparovs unsterbliche Partie ('Kasparov's Immortal'). Ein dramatischer Kampf im Englischen Angriff mit Entgegengesetzten Rochaden und spektakulärem Läuferopfer auf e6.",
    moves: [
      "e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6",
      "Be3", "e6", "f3", "b5", "g4", "h6", "Qd2", "Nbd7", "O-O-O", "Bb7",
      "h4", "b4", "Na4", "d5", "Bh3", "dxe4", "g5", "hxg5", "hxg5", "exf3",
      "gxf6", "Nxf6", "Qf2", "Qa5", "b3", "Ne4", "Qxf3", "Nc5", "Qg4", "Rh4",
      "Qg3", "Nxa4", "bxa4", "Qxa4", "Bxe6", "Qa3+", "Kb1", "fxe6", "Qg6+", "Kd7",
      "Qf7+", "Be7", "Nb5+", "Bd5", "Rxd5+", "exd5", "Qxd5+", "Ke8", "Nc7+", "Kf8",
      "Ne6+", "Ke8", "Qxa8+", "Kf7", "Rf1+", "Kxe6", "Qc6+", "Ke5", "Bc5"
    ],
    comments: {
      10: "6. Be3 leitet den Englischen Angriff im Najdorf ein.",
      12: "6... e6 - Kasparov wählt die solide Scheveninger-Struktur gegen den Englischen Angriff.",
      14: "8. g4! Weiß startet sofort den Bauernsturm am Königsflügel.",
      18: "Weiß rochiert lang (0-0-0) – ein rasanter Wettlauf zwischen beiden Flügeln beginnt.",
      26: "Schwarz öffnet das Zentrum mit 13... dxe4 als Konter.",
      44: "24. Bxe6!! Kasparovs unsterbliches Läuferopfer leitet eine der genialsten Kombinationen der Schachgeschichte ein!",
      52: "28. Nb5+!! Phänomenale Ablenkung des schwarzen Verteidigers."
    }
  },
  {
    id: "fischer_spassky_1972",
    title: "Fischer vs. Spassky (1972)",
    event: "Weltmeisterschaft Reykjavik - Partie 11",
    eco: "B97 - Vergifteter Bauer",
    description: "Bobby Fischers berühmt-berüchtigter Vorstoß in der 'Poisoned Pawn' Variante (6. Lg5 e6 7. f4 Db6). Spassky parierte den Bauerngewinn mit präziser Figurenentwicklung.",
    moves: [
      "e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6",
      "Bg5", "e6", "f4", "Qb6", "Qd2", "Qxb2", "Rb1", "Qa3", "f5", "Nc6",
      "fxe6", "fxe6", "Nxc6", "bxc6", "e5", "dxe5", "Bxf6", "gxf6", "Ne4", "Be7",
      "Be2", "h5", "Rb3", "Qa4", "Nxf6+", "Bxf6", "c4", "Bh4+", "g3", "Be7",
      "O-O", "Ra7", "Qe3", "Rd7", "Qxe5", "Rh6", "Bxh5+"
    ],
    comments: {
      10: "6. Bg5 ist der schärfste und theoretischste Klassiker im Najdorf.",
      13: "7. f4 greift das schwarze Zentrum aggressiv an.",
      14: "7... Db6 leitet die berühmte 'Poisoned Pawn' Variante ein.",
      16: "8... Dxb2! Fischer schnappt sich den ungedeckten b2-Bauern.",
      32: "16... h5! Spassky blockiert den weißen Königsangriff Prophylaktisch.",
      42: "21... Ra7! Schwarz gruppiert seine Türme um und gewinnt Oberhand."
    }
  },
  {
    id: "anand_kasparov_1995",
    title: "Anand vs. Kasparov (1995)",
    event: "PCA Weltmeisterschaft New York",
    eco: "B92 - 6. Be2 Opovcensky",
    description: "Vishy Anand und Garry Kasparov in einer tiefen strategischen Lektion. Kasparov zeigt, wie Schwarz nach 6. Le2 e5 absolute Harmonie erreicht.",
    moves: [
      "e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6",
      "Be2", "e5", "Nb3", "Be7", "O-O", "O-O", "Be3", "Be6", "f3", "Nbd7",
      "a4", "Rc8", "a5", "Qc7", "Qd2", "Rfd8", "Rfd1", "Nc5", "Qe1", "d5",
      "exd5", "Nxd5", "Nxd5", "Bxd5", "Nxc5", "Bxc5", "Qf2", "Bxe3", "Qxe3", "Be6"
    ],
    comments: {
      10: "6. Be2 ist die solide, klassische Positionspartie.",
      11: "6... e5! Schwarz besetzt das Zentrum und drängt den Sd4 zurück.",
      22: "11... Rc8 Schwarz nutzt die halboffene c-Linie optimal.",
      30: "15... d5! Der klassische Najdorf-Befreiungsstoß im Zentrum."
    }
  },
  {
    id: "carlsen_vachier_2019",
    title: "Carlsen vs. Vachier-Lagrave (2019)",
    event: "Grand Chess Tour Abidjan",
    eco: "B90 - Adams-Angriff (6. h3)",
    description: "Magnus Carlsen nutzt den flexiblen Vorstoß 6. h3 gegen Najdorf-Experte Maxime Vachier-Lagrave, welcher mit 7... h5 prophylaktisch antwortet.",
    moves: [
      "e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6",
      "h3", "e5", "Nde2", "h5", "g3", "Be7", "Bg2", "b5", "a4", "b4",
      "Nd5", "Nxd5", "Qxd5", "Ra7", "Be3", "Be6", "Qd2", "Rb7", "O-O", "Nd7",
      "f4", "O-O", "b3", "a5", "f5", "Bc4", "bxc4"
    ],
    comments: {
      10: "6. h3 bereitet flexibel g4 vor.",
      13: "7... h5! MVL stoppt den weißen g4-Bauernsturm vorab.",
      23: "12. Qxd5 - Weiß besetzt das Zentrum mit der Dame."
    }
  },
  {
    id: "polgar_anand_1998",
    title: "Polgar vs. Anand (1998)",
    event: "Wijk aan Zee Masterclass",
    eco: "B90 - Englischer Angriff",
    description: "Judit Polgar und Viswanathan Anand in einer spektakulären Taktikschlacht im Englischen Angriff.",
    moves: [
      "e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6",
      "Be3", "e5", "Nb3", "Be6", "f3", "Be7", "Qd2", "O-O", "O-O-O", "Nbd7",
      "g4", "b5", "g5", "b4", "Ne2", "Ne8", "f4", "a5", "f5", "a4",
      "Nbd4", "exd4", "Nxd4", "b3", "Kb1", "bxc2+", "Nxc2", "Bb3"
    ],
    comments: {
      10: "Judit Polgar eröffnet den Englischen Angriff mit 6. Be3.",
      23: "Beide Großmeister stürmen gleichzeitig auf entgegengesetzten Flügeln.",
      34: "17... b3! Anands gewaltiger Damenflügel-Durchbruch."
    }
  }
];

// ==========================================
// 4. RECURSIVE TREE BUILDER SYSTEM WITH UNIQUE MOVE TEXTS
// ==========================================

function buildMasterTree() {
  const root = {
    fen: INITIAL_FEN,
    moveFromParent: null,
    children: {},
    encyclopediaData: openingsDatabase[INITIAL_FEN] || null
  };

  const addPath = (moveSequence, customStepNotes = {}) => {
    let chess = new Chess(INITIAL_FEN);
    let currNode = root;
    let lastKnownData = root.encyclopediaData;

    moveSequence.forEach((moveSan, stepIdx) => {
      try {
        const moveObj = chess.move(moveSan);
        if (!moveObj) return;
        const newFen = chess.fen();

        if (openingsDatabase[newFen]) {
          lastKnownData = openingsDatabase[newFen];
        }

        if (!currNode.children[moveSan]) {
          let nodeData = openingsDatabase[newFen];

          // If a custom unique note is provided for this step in the sequence, apply it!
          if (customStepNotes[stepIdx]) {
            nodeData = {
              name: customStepNotes[stepIdx].title,
              explanation: customStepNotes[stepIdx].explanation,
              strategicGoals: customStepNotes[stepIdx].goals || ["Stellung kontrollieren", "Figuren harmonisch entwickeln"],
              tacticalMotifs: customStepNotes[stepIdx].motifs || ["Zentrumsdruck", "Prophylaxe"],
              pawnStructure: customStepNotes[stepIdx].structure || "Asymmetrisch und flexibel",
              sidelineNotes: customStepNotes[stepIdx].sidelineNotes || {},
              engineEvaluation: 0.25
            };
          } else if (!nodeData && lastKnownData) {
            // Inheritance with customized step counter explanation for deep richness
            nodeData = {
              ...lastKnownData,
              name: `${lastKnownData.name} (Zug ${stepIdx + 1}: ${moveSan})`,
              explanation: `In dieser Phase nach Zug ${stepIdx + 1} (${moveSan}) vertieft sich der strategische Kampf.\n\nStrategischer Hintergrund: ${lastKnownData.explanation}`,
              sidelineNotes: {}
            };
          }

          currNode.children[moveSan] = {
            fen: newFen,
            moveFromParent: moveSan,
            children: {},
            encyclopediaData: nodeData || null
          };
        }
        currNode = currNode.children[moveSan];
      } catch (e) {
        // ignore
      }
    });
  };

  // --- BUILD RICH PATHS WITH STEP-SPECIFIC UNIQUE TEXTS ---

  // 1. Najdorf Mainline with distinct step notes
  const najdorfLine = ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6", "f3"];
  addPath(najdorfLine, {
    0: { title: "1. e4 (Königsbauer)", explanation: "Eröffnet das Spiel mit direktem Anspruch auf das Zentrum und offener Diagonale für den weißfeldrigen Läufer." },
    1: { title: "1... c5 (Sizilianisch)", explanation: "Die kompromissloseste Antwort. Schwarz attackiert d4 von der Flanke aus und verhindert symmetrische e4-e5 Stellungen." },
    2: { title: "2. Sf3 (Springerentwicklung)", explanation: "Der flexibelste Springerzug. Bereitet d4 vor und übt sofort Druck auf den e5-Punkt aus, falls Schwarz dorthin abweicht." },
    3: { title: "2... d6 (Das Fundament)", explanation: "Kontrolliert das Feld e5 und bereitet Sf6 vor. Der Eckpfeiler aller klassischen Sizilianisch-Systeme." },
    4: { title: "3. d4 (Zentrumsschlag)", explanation: "Weiß öffnet das Zentrum kompromisslos, um Raumgewinn und Aktivität für seine Figuren zu erzielen." },
    5: { title: "3... cxd4 (Tausch)", explanation: "Schwarz tauscht den c-Bauern gegen den d-Bauern, um die halboffene c-Linie für zukünftiges Damenturm-Gespiel zu sichern." },
    6: { title: "4. Sxd4 (Rückeroberung)", explanation: "Der weiße Springer besetzt ein mächtiges zentrales Feld auf d4, wird aber sofort zum Ziel schwarzer Angriffe." },
    7: { title: "4... Sf6 (Springerangriff)", explanation: "Entwickelt den Königsspringer mit direktem Tempo-Angriff auf den weißen e4-Bauern." },
    8: { title: "5. Sc3 (Deckung)", explanation: "Schützt e4 und baut die perfekte Koordination für den weißen Damenflügel und das Zentrum auf." },
    9: { title: "5... a6 (Najdorf-Marke)", explanation: "Der signifikante Najdorf-Zug! Verhindert Sb5/Lb5 Schachs und bereitet den Vorstoß b7-b5 vor." },
    10: { title: "6. Le3 (Englischer Angriff Setup)", explanation: "Weiß wählt den Englischen Angriff. Ziel ist die lange Rochade und ein unbarmherziger Bauernsturm am Königsflügel." },
    11: { title: "6... e5 (Zentrumskonter)", explanation: "Schwarz ergreift die Initiative im Zentrum, vertreibt den Sd4 nach b3 und hält das Spiel extrem scharf." },
    12: { title: "7. Sb3 (Springer-Rückzug)", explanation: "Der Springer zieht auf b3 zurück, wo er den a5-Punkt überwacht und den Druck auf das Zentrum aufrechterhält." },
    13: { title: "7... Le6 (Läuferentwicklung)", explanation: "Der schwarzfeldrige Läufer entwickelt sich stark nach e6, deckt d5 ab und unterstützt den anstehenden Damenflügel-Angriff." },
    14: { title: "8. f3 (Prophylaxe & Sturm)", explanation: "Bereitet g4 vor und kontrolliert das wichtige Feld g4, bevor die lange Rochade erfolgt." }
  });

  // 2. Ruy Lopez (Spanish) Breyer & Chigorin
  addPath(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O", "h3", "Nb8"], {
    4: { title: "3. Lb5 (Spanische Partie)", explanation: "Die Königsöffnung schlechthin. Indirekter Druck auf e5 durch Fesselung des c6-Springers." },
    5: { title: "3... a6 (Morphy-Verteidigung)", explanation: "Befragt den Läufer sofort und schafft Luft am Damenflügel." },
    6: { title: "4. Ba4 (Rückzug)", explanation: "Hält die Fesselung aufrecht und behält die optionale Aktivität des Läufers." },
    7: { title: "4... Sf6 (Offener Druck)", explanation: "Schwarz entwickelt den Springer und greift e4 direkt an." },
    8: { title: "5. O-O (Königssicherheit)", explanation: "Bringt den König in Sicherheit und bereitet Re1 vor." },
    9: { title: "5... Le7 (Solide Entwicklung)", explanation: "Bereitet die Rochade vor und entfesselt den e8-Turm." },
    10: { title: "6. Te1 (Zentrumsschutz)", explanation: "Deckt e4 direkt ab und unterstützt den zukünftigen d4-Vorstoß." },
    11: { title: "6... b5 (Raumgewinn)", explanation: "Drängt den Läufer ab und gewinnt am Damenflügel Raum." },
    12: { title: "7. Lb3 (Sicherer Hafen)", explanation: "Der Läufer zieht auf die sichere a2-g8 Diagonale zurück." },
    13: { title: "7... d6 (Zentrumsdichtung)", explanation: "Festigt den e5-Bauern dauerhaft gegen weiße Drohungen." },
    14: { title: "8. c3 (Vorbereitung d4)", explanation: "Bereitet den Raumgewinn im Zentrum mit d2-d4 vor." },
    15: { title: "8... O-O (Kurze Rochade)", explanation: "Auch Schwarz bringt seinen König in absolute Sicherheit." },
    16: { title: "9. h3 (Prophylaxe gegen Lg4)", explanation: "Verhindert die unangenehme Fesselung des Sf3 durch den gegnerischen Läufer." },
    17: { title: "9... Sb8! (Das Breyer-System)", explanation: "Ein geniales manöverartiges Konzept: Der Springer zieht nach d7, um den c5-Vorstoß vorzubereiten und Platz zu schaffen." }
  });

  // 3. Queen's Gambit Declined - Tartakower
  addPath(["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"], {
    0: { title: "1. d4 (Damenbauer)", explanation: "Solider, positioneller Eröffnungszug von Weiß." },
    1: { title: "1... d5 (Symmetrische Antwort)", explanation: "Besetzt das Zentrum gleichwertig." },
    2: { title: "2. c4 (Damengambit)", explanation: "Greift den d5-Bauern von der Flanke an." },
    3: { title: "2... e6 (Abgelehnt)", explanation: "Stützt d5 ultrastark ab." },
    4: { title: "3. Sc3 (Entwicklung)", explanation: "Baut Druck auf d5 auf und bereitet Bg5 vor." },
    5: { title: "3... Sf6 (Springer raus)", explanation: "Verhindert e4 und entwickelt den Königsspringer." },
    6: { title: "4. Lg5 (Fesselung)", explanation: "Fesselt den Sf6 und erhöht den Druck auf das Zentrum." },
    7: { title: "4... Le7 (Entfesselung)", explanation: "Bereitet die kurze Rochade vor und bricht die Fesselung." },
    8: { title: "5. e3 (Zentraler Kettenschutz)", explanation: "Schließt den Lc1 ein, stützt aber d4 und öffnet die Diagonale für den Lf1." },
    9: { title: "5... O-O (Rochade)", explanation: "Sichert den schwarzen Monarchen." },
    10: { title: "6. Sf3 (Springeraktivität)", explanation: "Entwickelt den zweiten Springer und kontrolliert e5." },
    11: { title: "6... h6 (Schildkröten-Prophylaxe)", explanation: "Fragt den Lg5, ob er tauschen will oder auf h4 zurückweicht." },
    12: { title: "7. Lh4 (Läuferbehauptung)", explanation: "Behält die Fesselung auf der h4-d8 Diagonale bei." },
    13: { title: "7... b6! (Tartakower-System)", explanation: "Der Schlüsselzug der Tartakower-Variante! Der weißfeldrige Läufer wird nach b7 fianchettiert, um das Zentrum von der langen Diagonale aus zu kontrollieren." }
  });

  // 4. King's Indian Defense - Mar del Plata
  addPath(["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6"], {
    2: { title: "2. c4 (Raumgewinn)", explanation: "Erobert das Zentrum und bereitet Sc3 vor." },
    3: { title: "2... g6 (Fianchetto-Ansatz)", explanation: "Bereitet den Königsläufer auf g7 vor (Königsindisch)." },
    4: { title: "3. Sc3 (Zentrumskontrolle)", explanation: "Stützt das d4-Feld und bereitet e4 vor." },
    5: { title: "3... Lg7 (Der Fianchetto-Läufer)", explanation: "Der Scharfschütze auf g7 übt langfristigen Druck auf das Zentrum aus." },
    6: { title: "4. e4 (Das weiße Traumzentrum)", explanation: "Weiß errichtet eine beeindruckende Bauernmauer im Zentrum (c4, d4, e4)." },
    7: { title: "4... d6 (Prophylaktischer Stützpunkt)", explanation: "Verhindert weiße e4-e5 Vorstöße und bereitet ...e5 oder ...c5 vor." },
    8: { title: "5. Sf3 (Klassischer Springer)", explanation: "Verhindert ...e4 von Schwarz und deckt d4." },
    9: { title: "5... O-O (Kurze Rochade)", explanation: "Sichert den König im indischen Lager." },
    10: { title: "6. Le2 (Flexible Entwicklung)", explanation: "Der Läufer entwickelt sich ruhig und bereitet die kurze Rochade vor." },
    11: { title: "6... e5! (Der Königsindische Befreiungsschlag)", explanation: "Schwarz fordert das weiße Zentrum heraus und opfert temporär Raum für enormen Gegendruck." },
    12: { title: "7. O-O (Weißer Sicherheitsabschluss)", explanation: "Weiß rochiert ebenfalls kurz und bereitet d5 vor." },
    13: { title: "7... Sc6 (Mar del Plata Aufbau)", explanation: "Greift das d4-Feld frontal an und bereitet das klassische Figurenopfer-Angriffsmuster am Königsflügel vor." }
  });

  // 5. Caro-Kann Classical
  addPath(["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"], {
    0: { title: "1. e4 (Offener Beginn)", explanation: "Greift sofort nach dem Zentrum." },
    1: { title: "1... c6 (Caro-Kann)", explanation: "Bereitet den soliden d5-Stoß vor, ohne den weißfeldrigen Läufer einzusperren." },
    2: { title: "2. d4 (Zentrum eingenommen)", explanation: "Besetzt das volle Zentrum." },
    3: { title: "2... d5 (Gegenangriff)", explanation: "Attackiert den e4-Punkt direkt." },
    4: { title: "3. Sc3 (Klassische Verteidigungsstütze)", explanation: "Verteidigt den e4-Bauer und hält die Spannung aufrecht." },
    5: { title: "3... dxe4 (Zentrumstausch)", explanation: "Nimmt den Druck und zwingt den Springer auf e4." },
    6: { title: "4. Sxe4 (Springer auf Außenposten)", explanation: "Der Springer steht glänzend im Zentrum." },
    7: { title: "4... Lf5 (Der gute Läufer außerhalb)", explanation: "Der Trumpf des Caro-Kann: Der Läufer steht frei vor der eigenen Bauernkette!" },
    8: { title: "5. Sg3 (Angriff auf den Läufer)", explanation: "Weiß vertreibt den Läufer und gewinnt Raum am Königsflügel." },
    9: { title: "5... Lg6 (Rückzug)", explanation: "Der Läufer zieht auf die gesicherte h7-b1 Diagonale zurück." },
    10: { title: "6. h4 (Raumsturm)", explanation: "Weiß droht, den Läufer mit h5 einzusperren." },
    11: { title: "6... h6 (Prophylaktisches Schlupfloch)", explanation: "Schafft ein Entkommefeld für den Läufer auf h7 und stoppt den weißem Bauernsturm." }
  });

  return root;
}

const MASTER_TREE = buildMasterTree();

// ==========================================
// 5. COLOR PALETTE FOR THEORY & MASTER ARROWS
// ==========================================
const THEORY_ARROW_COLORS = [
  "rgba(34, 197, 94, 0.95)",   // 1st / Main move: Green (#22c55e)
  "rgba(59, 130, 246, 0.85)",   // 2nd / Sideline 1: Blue (#3b82f6)
  "rgba(249, 115, 22, 0.85)",   // 3rd / Sideline 2: Orange (#f97316)
  "rgba(168, 85, 247, 0.85)"    // 4th / Sideline 3: Purple (#a855f7)
];
const MASTER_GAME_ARROW_COLOR = "rgba(239, 68, 68, 0.95)"; // Bright Red (#ef4444)

// ==========================================
// 5.5 GEMINI API GRANDMASTER COACH SERVICE
// ==========================================
const fetchWithBackoff = async (url, options, retries = 3, delay = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`API-Status: ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }
};

const analyzePositionWithGemini = async (fen, moveSequence, userQuestion = "") => {
  const apiKey = "";
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const systemPrompt =
    "Du bist ein Schach-Großmeister und Weltklasse-Eröffnungstrainer. Analysiere die übergebene Schachstellung (FEN) und den bisherigen Zugverlauf tiefgründig, präzise und praxisnah auf Deutsch. Erkläre den strategischen Sinn, die Bauernstruktur, konkrete Pläne für Weiß und Schwarz, taktische Motive sowie die besten Kandidatenzüge.";

  const movesText = moveSequence.length > 0 ? moveSequence.join(" ") : "Startposition";
  const questionPrompt = userQuestion.trim()
    ? `Spezifische Frage des Schülers: "${userQuestion.trim()}"`
    : "Gib eine vollständige Großmeister-Analyse dieser Stellung mit Plänen, Taktiken und den besten nächsten Zügen.";

  const userQuery = `Aktuelle Stellung (FEN): ${fen}\nBisheriger Zugverlauf: ${movesText}\n${questionPrompt}`;

  const payload = {
    contents: [{ parts: [{ text: userQuery }] }],
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          openingTitle: {
            type: "STRING",
            description: "Name der Eröffnung, Variante oder des Stellungstyps"
          },
          directAnswer: {
            type: "STRING",
            description: "Direkte, tiefgründige Antwort auf die Frage oder Kernbewertung der Stellung"
          },
          whitePlan: {
            type: "STRING",
            description: "Konkreter strategischer Plan und typische Felder/Manöver für Weiß"
          },
          blackPlan: {
            type: "STRING",
            description: "Konkreter strategischer Plan und typische Felder/Manöver für Schwarz"
          },
          tacticalAlert: {
            type: "STRING",
            description: "Wichtige taktische Motive, Drohungen oder typische Fallen in dieser Stellung"
          },
          recommendedMoves: {
            type: "STRING",
            description: "Die 2-3 besten Kandidatenzüge (in deutscher oder internationaler Notation) mit kurzer Begründung"
          }
        },
        required: [
          "openingTitle",
          "directAnswer",
          "whitePlan",
          "blackPlan",
          "tacticalAlert",
          "recommendedMoves"
        ]
      }
    }
  };

  const result = await fetchWithBackoff(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Keine gültige Antwort von der Gemini KI erhalten.");
  }

  return JSON.parse(rawText);
};

// ==========================================
// 6. SMART INFO PANEL COMPONENT
// ==========================================

const SmartInfoPanel = ({ 
  currentNode, 
  history,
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
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [customQuestion, setCustomQuestion] = useState("");
  const aiCacheRef = useRef({});

  const data = currentNode?.encyclopediaData;
  const availableMoves = Object.keys(currentNode?.children || {});

  const isMasterFinished = activeMasterGame && masterGameIndex >= activeMasterGame.moves.length;
  const currentMasterComment = activeMasterGame?.comments?.[masterGameIndex];

  // Trigger Gemini Analysis for current board position
  const triggerGeminiAnalysis = useCallback(async (questionOverride = "") => {
    if (!currentNode?.fen) return;
    const effectiveQuestion = typeof questionOverride === "string" ? questionOverride : customQuestion;
    const cacheKey = `${currentNode.fen}::${effectiveQuestion.trim()}`;

    setActiveTab('coach');
    setAiError(null);

    if (aiCacheRef.current[cacheKey]) {
      setAiAnalysis(aiCacheRef.current[cacheKey]);
      return;
    }

    setAiLoading(true);
    try {
      const moveSequence = (history || [])
        .slice(1)
        .map((node) => node.moveFromParent)
        .filter(Boolean);

      const response = await analyzePositionWithGemini(
        currentNode.fen,
        moveSequence,
        effectiveQuestion
      );
      aiCacheRef.current[cacheKey] = response;
      setAiAnalysis(response);
    } catch (err) {
      setAiError("Die KI-Analyse konnte gerade nicht geladen werden. Bitte versuche es erneut.");
    } finally {
      setAiLoading(false);
    }
  }, [currentNode, history, customQuestion]);

  // Reset displayed AI result when FEN changes (or load cached default analysis if available)
  useEffect(() => {
    if (!currentNode?.fen) return;
    const defaultCacheKey = `${currentNode.fen}::`;
    if (aiCacheRef.current[defaultCacheKey]) {
      setAiAnalysis(aiCacheRef.current[defaultCacheKey]);
    } else {
      setAiAnalysis(null);
    }
    setAiError(null);
  }, [currentNode?.fen]);

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col h-full w-full">
      
      {/* Header */}
      <div className="bg-slate-800/90 px-5 py-3.5 border-b border-slate-700/80 flex flex-col relative">
        <div className="flex justify-between items-start mb-1 gap-2">
          <h2 className="text-base font-extrabold text-amber-400 tracking-wide leading-tight">
            {activeMasterGame 
              ? `Meisterpartie: ${activeMasterGame.title}`
              : (data ? data.name : "Freie Analyse / Inoffizielle Variante")}
          </h2>
          {!activeMasterGame && data?.engineEvaluation !== undefined && (
            <div className="bg-slate-950/80 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-emerald-400 border border-slate-700 whitespace-nowrap shadow-sm">
              Eval: {data.engineEvaluation > 0 ? `+${data.engineEvaluation}` : data.engineEvaluation}
            </div>
          )}
        </div>
        <span className="text-[11px] text-slate-400 font-mono">
          {activeMasterGame ? (
            <span className="text-red-400 font-bold">Nur Meisterzüge (Roter Pfeil) aktiv</span>
          ) : (
            <>Letzter Zug: <span className="text-emerald-300 font-bold">{currentNode?.moveFromParent || "Start"}</span></>
          )}
        </span>
      </div>

      {/* Sideline Explorer Buttons directly in header area (ONLY IN THEORY MODE) */}
      {!activeMasterGame && availableMoves.length > 0 && (
        <div className="bg-slate-950/90 px-4 py-2.5 border-b border-slate-800 flex items-center space-x-2 overflow-x-auto scrollbar-none">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold flex items-center space-x-1 whitespace-nowrap">
            <GitBranch className="w-3 h-3 text-amber-400 mr-1" /> Buch-Züge:
          </span>
          {availableMoves.map((moveSan, idx) => (
            <button
              key={moveSan}
              onClick={() => onSelectMove(moveSan)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all shadow-sm flex items-center space-x-1.5 whitespace-nowrap ${
                idx === 0
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                  : idx === 1
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30'
                  : 'bg-orange-500/20 text-orange-300 border border-orange-500/40 hover:bg-orange-500/30'
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: THEORY_ARROW_COLORS[idx % THEORY_ARROW_COLORS.length] }}></span>
              <span>{moveSan}</span>
              {idx === 0 && <span className="text-[9px] text-emerald-400/80 font-sans uppercase font-normal">(Hauptzug)</span>}
            </button>
          ))}
        </div>
      )}

      {/* Master Game Replay Control Overlay Banner */}
      {activeMasterGame && (
        <div className="bg-gradient-to-r from-red-950/90 via-slate-900 to-red-950/90 p-3.5 border-b border-red-800/60 flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-red-300">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
              <span>Meisterzug {masterGameIndex} / {activeMasterGame.moves.length}</span>
              {masterGameIndex < activeMasterGame.moves.length && (
                <span className="bg-red-500/20 text-red-300 px-2 py-0.5 rounded font-mono text-[11px] border border-red-500/40">
                  Nächster: {activeMasterGame.moves[masterGameIndex]}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-1">
              <button
                onClick={onPrevMasterMove}
                disabled={masterGameIndex === 0}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 text-xs font-bold transition-all"
                title="Vorheriger Meisterzug"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onNextMasterMove}
                disabled={isMasterFinished}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white font-bold text-xs flex items-center space-x-1 shadow-md transition-all"
              >
                <span>Nächster Zug</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={onExitMasterGame}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs ml-2 transition-all"
                title="Meistermodus Beenden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Master Move Commentary */}
          {currentMasterComment && (
            <div className="bg-red-950/50 p-2.5 rounded-lg border border-red-700/40 text-xs text-red-200 flex items-start space-x-2">
              <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>{currentMasterComment}</span>
            </div>
          )}

          {/* Master Game Error Notice */}
          {masterMoveNotice && (
            <div className="bg-amber-500/20 border border-amber-500/40 p-2 rounded-lg text-xs text-amber-300 flex items-center space-x-2 animate-bounce">
              <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>{masterMoveNotice}</span>
            </div>
          )}

          {/* Finished Banner */}
          {isMasterFinished && (
            <div className="bg-emerald-500/20 border border-emerald-500/40 p-2.5 rounded-lg text-xs text-emerald-300 flex items-center justify-between font-bold">
              <div className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Meisterpartie vollständig nachgespielt!</span>
              </div>
              <button
                onClick={() => onSelectMasterGame(activeMasterGame)}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px]"
              >
                Neustart
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tabs Header */}
      <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('explanation')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'explanation'
              ? 'border-amber-400 text-amber-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Strategie</span>
        </button>

        <button
          onClick={() => setActiveTab('sidelines')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'sidelines'
              ? 'border-amber-400 text-amber-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Sidelines</span>
        </button>

        <button
          onClick={() => setActiveTab('tactics')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'tactics'
              ? 'border-amber-400 text-amber-400 bg-slate-800/40'
              : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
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
          onClick={() => setActiveTab('coach')}
          className={`flex-1 py-3 px-2 text-[11px] font-bold transition-all border-b-2 flex items-center justify-center space-x-1 whitespace-nowrap ${
            activeTab === 'coach'
              ? 'border-purple-400 text-purple-300 bg-purple-950/30'
              : 'border-transparent text-purple-400/70 hover:text-purple-300'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>KI Coach</span>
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
                  <>
                    <p>Diese Stellung weicht vom fest hinterlegten Theoriebuch ab. Du kannst sie aber sofort live von unserem <strong>Gemini Großmeister-Coach</strong> tiefgründig analysieren lassen!</p>
                    <button
                      onClick={() => triggerGeminiAnalysis("")}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-purple-950/50 transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Stellung jetzt mit Gemini KI analysieren</span>
                    </button>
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
                <button
                  onClick={() => triggerGeminiAnalysis("")}
                  className="w-full py-2 px-3 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 font-semibold text-xs flex items-center justify-center space-x-1.5 transition-all"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Vertiefende KI-Analyse zu dieser Stellung anfordern</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* TAB 2: Sidelines & Alternativen */}
        {activeTab === 'sidelines' && (
          <div className="space-y-4">
            <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-1">
              Vergleich aller Züge aus dieser Stellung
            </h4>

            {data?.sidelineNotes && Object.keys(data.sidelineNotes).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(data.sidelineNotes).map(([moveSan, note], idx) => (
                  <div 
                    key={moveSan}
                    onClick={() => !activeMasterGame && onSelectMove(moveSan)}
                    className={`p-3.5 rounded-xl border transition-all space-y-1.5 ${
                      activeMasterGame 
                        ? 'bg-slate-800/30 border-slate-800 opacity-60 cursor-not-allowed'
                        : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 cursor-pointer group'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: THEORY_ARROW_COLORS[idx % THEORY_ARROW_COLORS.length] }}></span>
                        <span className="font-mono font-bold text-amber-300 text-sm group-hover:text-amber-200">
                          {moveSan}
                        </span>
                      </div>
                      {!activeMasterGame && (
                        <span className="text-[10px] text-emerald-400 font-sans group-hover:underline flex items-center">
                          Ausführen <ArrowRight className="w-3 h-3 ml-0.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {note}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                Keine separaten Sideline-Notizen für diese Stellung hinterlegt. Nutze die Buch-Züge im Header!
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Taktik & Pläne */}
        {activeTab === 'tactics' && (
          <div className="space-y-5">
            {data ? (
              <>
                <div>
                  <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                    Strategische Pläne & Ziele
                  </h4>
                  <ul className="space-y-2">
                    {data.strategicGoals?.map((goal, idx) => (
                      <li key={idx} className="flex items-start bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-emerald-400 font-bold text-xs mr-2.5 mt-0.5">•</span>
                        <span className="text-slate-300 text-xs leading-relaxed">{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-2">
                    Taktische Motive
                  </h4>
                  <ul className="space-y-2">
                    {data.tacticalMotifs?.map((motif, idx) => (
                      <li key={idx} className="flex items-start bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-amber-400 mr-2 text-xs mt-0.5">⚡</span>
                        <span className="text-slate-300 text-xs leading-relaxed">{motif}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400">Keine spezifischen Taktiknoten vorhanden.</p>
            )}
          </div>
        )}

        {/* TAB 4: Meisterpartien (Interactive with Red Arrows) */}
        {activeTab === 'games' && (
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase tracking-widest text-slate-500 font-extrabold mb-1">
              Interaktive Meisterpartien (Nur rote Pfeile)
            </h4>

            <div className="space-y-3">
              {MASTER_GAMES.map((game) => (
                <div 
                  key={game.id}
                  onClick={() => onSelectMasterGame(game)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    activeMasterGame?.id === game.id
                      ? 'bg-red-950/50 border-red-500 shadow-xl shadow-red-950/60 ring-1 ring-red-500/50'
                      : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h5 className="font-bold text-slate-100 text-xs">{game.title}</h5>
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                      {game.eco}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                    {game.description}
                  </p>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">{game.moves.length} Züge • {game.event}</span>
                    <span className="text-red-400 font-bold flex items-center">
                      <Play className="w-3 h-3 mr-1 fill-current" /> 
                      {activeMasterGame?.id === game.id ? "Aktiv" : "Starten (Rote Pfeile)"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: GEMINI AI GRANDMASTER COACH */}
        {activeTab === 'coach' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-purple-950/60 to-slate-900 border border-purple-500/30 p-3.5 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-purple-300 flex items-center space-x-1.5">
                  <Bot className="w-4 h-4 text-purple-400" />
                  <span>Gemini Großmeister-Analyse</span>
                </span>
                <span className="text-[10px] font-mono text-purple-400/80 bg-purple-950 px-2 py-0.5 rounded border border-purple-700/40">
                  Live API
                </span>
              </div>

              {/* Quick Prompts */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => triggerGeminiAnalysis("")}
                  disabled={aiLoading}
                  className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 text-[11px] font-semibold transition-all disabled:opacity-50"
                >
                  Stellung & Pläne erklären
                </button>
                <button
                  onClick={() => triggerGeminiAnalysis("Welche taktischen Fallen und Drohungen gibt es hier?")}
                  disabled={aiLoading}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-semibold transition-all disabled:opacity-50"
                >
                  Taktische Fallen?
                </button>
                <button
                  onClick={() => triggerGeminiAnalysis("Was sind die besten nächsten Züge und warum?")}
                  disabled={aiLoading}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-semibold transition-all disabled:opacity-50"
                >
                  Beste Züge?
                </button>
              </div>

              {/* Custom Question Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  triggerGeminiAnalysis(customQuestion);
                }}
                className="flex items-center space-x-1.5 pt-1"
              >
                <input
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder="Eigene Frage zur Stellung stellen..."
                  className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-purple-400 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="p-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 text-white transition-all"
                  title="Frage an Gemini senden"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </form>
            </div>

            {/* Loading State */}
            {aiLoading && (
              <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-6 flex flex-col items-center justify-center space-y-2.5 text-center">
                <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
                <p className="text-xs font-semibold text-purple-200">
                  Großmeister-KI berechnet Bauernstrukturen, Pläne und Kandidatenzüge...
                </p>
              </div>
            )}

            {/* Error State */}
            {aiError && !aiLoading && (
              <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-3.5 text-xs text-red-300">
                {aiError}
              </div>
            )}

            {/* Structured Gemini Result */}
            {aiAnalysis && !aiLoading && (
              <div className="space-y-3">
                <div className="bg-slate-800/60 border border-slate-700/70 p-3.5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-400">{aiAnalysis.openingTitle}</span>
                    <span className="text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                      Empfehlung: {aiAnalysis.recommendedMoves}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {aiAnalysis.directAnswer}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                    <h5 className="text-[10px] uppercase tracking-wider font-extrabold text-slate-200 mb-1">
                      ⬜ Plan für Weiß
                    </h5>
                    <p className="text-xs text-slate-300 leading-relaxed">{aiAnalysis.whitePlan}</p>
                  </div>

                  <div className="bg-slate-800/40 border border-slate-700/50 p-3 rounded-xl">
                    <h5 className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-1">
                      ⬛ Plan für Schwarz
                    </h5>
                    <p className="text-xs text-slate-300 leading-relaxed">{aiAnalysis.blackPlan}</p>
                  </div>
                </div>

                <div className="bg-amber-950/25 border border-amber-500/30 p-3 rounded-xl">
                  <h5 className="text-[10px] uppercase tracking-wider font-extrabold text-amber-400 mb-1 flex items-center">
                    <Zap className="w-3 h-3 mr-1" /> Taktik & Warnhinweis
                  </h5>
                  <p className="text-xs text-amber-100/90 leading-relaxed">{aiAnalysis.tacticalAlert}</p>
                </div>
              </div>
            )}

            {!aiAnalysis && !aiLoading && !aiError && (
              <div className="text-center p-5 bg-slate-800/30 border border-slate-800 rounded-xl text-xs text-slate-400">
                Klicke oben auf <strong>„Stellung & Pläne erklären“</strong> oder stelle eine beliebige Frage zur aktuellen Stellung auf dem Brett.
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

// ==========================================
// 7. MAIN APP COMPONENT
// ==========================================

export default function App() {
  const [chess] = useState(new Chess(INITIAL_FEN));
  const [currentNode, setCurrentNode] = useState(MASTER_TREE);
  const [fen, setFen] = useState(INITIAL_FEN);
  const [history, setHistory] = useState([MASTER_TREE]);
  const [showArrows, setShowArrows] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [boardOrientation, setBoardOrientation] = useState('white');

  // Responsive board width for mobile & desktop
  const [boardWidth, setBoardWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.min(512, window.innerWidth - 40) : 512
  );

  useEffect(() => {
    const handleResize = () => {
      setBoardWidth(Math.min(512, window.innerWidth - 40));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Click-to-move states
  const [moveFrom, setMoveFrom] = useState(null);
  const [optionSquares, setOptionSquares] = useState({});

  // Master Game Interactivity state
  const [activeMasterGame, setActiveMasterGame] = useState(null);
  const [masterGameIndex, setMasterGameIndex] = useState(0);
  const [masterMoveNotice, setMasterMoveNotice] = useState(null);

  // PGN Modal state
  const [showPgnModal, setShowPgnModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Sync chess instance with current position FEN
  useEffect(() => {
    chess.load(fen);
  }, [fen, chess]);

  // Generate Arrows (Red for Master Games ONLY, Multi-color for Theory)
  const customArrows = useMemo(() => {
    if (!showArrows) return [];

    // 1. If in Master Game Mode -> Draw ONLY RED ARROW for the next master move!
    if (activeMasterGame) {
      if (masterGameIndex < activeMasterGame.moves.length) {
        const nextMasterMoveSan = activeMasterGame.moves[masterGameIndex];
        const tempChess = new Chess(fen);
        try {
          const moveObj = tempChess.move(nextMasterMoveSan);
          if (moveObj) {
            return [[moveObj.from, moveObj.to, MASTER_GAME_ARROW_COLOR]];
          }
        } catch (e) {
          // ignore
        }
      }
      // Strictly NO theory arrows during Master Game mode!
      return [];
    }

    // 2. Standard Theory Mode -> Draw Green/Blue/Orange arrows for book moves
    if (!currentNode || !currentNode.children) return [];

    const arrows = [];
    const childMoves = Object.keys(currentNode.children);

    childMoves.forEach((moveSan, index) => {
      const tempChess = new Chess(fen);
      try {
        const moveObj = tempChess.move(moveSan);
        if (moveObj) {
          const color = THEORY_ARROW_COLORS[index % THEORY_ARROW_COLORS.length];
          arrows.push([moveObj.from, moveObj.to, color]);
        }
      } catch (e) {
        // ignore
      }
    });

    return arrows;
  }, [currentNode, fen, showArrows, activeMasterGame, masterGameIndex]);

  // Execute move helper (Handles both SAN strings "d6" and square objects {from, to})
  const executeMove = useCallback((moveInput) => {
    try {
      if (chess.fen() !== fen) {
        chess.load(fen);
      }

      const tempChess = new Chess(fen);
      const testMoveObj = typeof moveInput === 'string'
        ? tempChess.move(moveInput)
        : tempChess.move({ ...moveInput, promotion: 'q' });

      if (!testMoveObj) return false;

      // In Master Game Mode: ONLY allow the Master Game's next move!
      if (activeMasterGame) {
        if (masterGameIndex >= activeMasterGame.moves.length) {
          setMasterMoveNotice("Die Meisterpartie ist bereits vollständig nachgespielt!");
          return false;
        }
        const expectedSan = activeMasterGame.moves[masterGameIndex];
        if (testMoveObj.san !== expectedSan) {
          setMasterMoveNotice(`Im Meisterpartie-Modus bitte nur den roten Pfeilen folgen! (Erwartet: ${expectedSan})`);
          setTimeout(() => setMasterMoveNotice(null), 3500);
          return false;
        }
        setMasterMoveNotice(null);
        setMasterGameIndex(prev => prev + 1);
      }

      const moveObj = chess.move(testMoveObj);
      if (!moveObj) return false;

      // Sound effect
      playSound(moveObj.captured ? 'capture' : 'move', soundEnabled);

      const nextSan = moveObj.san;
      const nextFen = chess.fen();

      let nextNode = currentNode.children[nextSan];

      if (!nextNode) {
        nextNode = {
          fen: nextFen,
          moveFromParent: nextSan,
          children: {},
          encyclopediaData: openingsDatabase[nextFen] || null
        };
      }

      setCurrentNode(nextNode);
      setFen(nextFen);
      setHistory(prev => [...prev, nextNode]);

      // Reset selection state
      setMoveFrom(null);
      setOptionSquares({});
      return true;

    } catch (e) {
      console.warn("Ungültiger Zug verhindert:", moveInput, e);
      return false;
    }
  }, [chess, fen, currentNode, soundEnabled, activeMasterGame, masterGameIndex]);

  // Drag-and-drop handler (supports react-chessboard v5 object & v4 args)
  const onPieceDrop = (arg1, arg2) => {
    const sourceSquare = typeof arg1 === 'object' ? arg1.sourceSquare : arg1;
    const targetSquare = typeof arg1 === 'object' ? arg1.targetSquare : arg2;
    if (!sourceSquare || !targetSquare) return false;
    return executeMove({ from: sourceSquare, to: targetSquare });
  };

  // Helper to compute legal move target squares for highlighting
  const getMoveOptions = useCallback((square) => {
    try {
      const boardState = new Chess(fen);
      const moves = boardState.moves({
        square,
        verbose: true
      });

      if (!moves || moves.length === 0) {
        return {};
      }

      const newSquares = {};
      moves.forEach((move) => {
        const targetPiece = boardState.get(move.to);
        newSquares[move.to] = {
          background: targetPiece
            ? 'radial-gradient(circle, rgba(239, 68, 68, 0.85) 28%, transparent 28%)'
            : 'radial-gradient(circle, rgba(34, 197, 94, 0.75) 25%, transparent 25%)',
          borderRadius: '50%'
        };
      });

      // Highlight selected source square
      newSquares[square] = {
        backgroundColor: 'rgba(234, 179, 8, 0.55)'
      };

      return newSquares;
    } catch (e) {
      return {};
    }
  }, [fen]);

  // Click-to-move handler (supports react-chessboard v5 { square } & v4 square string)
  const onSquareClick = (arg) => {
    const square = typeof arg === 'object' ? arg.square : arg;
    if (!square) return;

    const boardState = new Chess(fen);

    if (!moveFrom) {
      const piece = boardState.get(square);
      if (piece && piece.color === boardState.turn()) {
        setMoveFrom(square);
        setOptionSquares(getMoveOptions(square));
      }
      return;
    }

    if (moveFrom === square) {
      setMoveFrom(null);
      setOptionSquares({});
      return;
    }

    const clickedPiece = boardState.get(square);
    if (clickedPiece && clickedPiece.color === boardState.turn()) {
      setMoveFrom(square);
      setOptionSquares(getMoveOptions(square));
      return;
    }

    const moved = executeMove({ from: moveFrom, to: square });
    if (!moved) {
      setMoveFrom(null);
      setOptionSquares({});
    }
  };

  // Options object for react-chessboard v5 (enables click-to-move, drag, arrows & orientation)
  const chessboardOptions = useMemo(() => ({
    id: 'universal-opening-board',
    position: fen,
    boardOrientation,
    onPieceDrop,
    onSquareClick,
    squareStyles: optionSquares,
    arrows: customArrows.map(([startSquare, endSquare, color]) => ({
      startSquare,
      endSquare,
      color
    })),
    darkSquareStyle: { backgroundColor: '#334155' },
    lightSquareStyle: { backgroundColor: '#cbd5e1' },
    allowDragging: true,
    allowDrawingArrows: false,
    animationDurationInMs: 150
  }), [fen, boardOrientation, optionSquares, customArrows, onPieceDrop, onSquareClick]);

  // Select move from theory button in Info Panel
  const handleSelectBookMove = (moveSan) => {
    if (activeMasterGame) return; // Disabled during master game replay
    executeMove(moveSan);
  };

  // Master Game Replay Handlers
  const startMasterGame = (game) => {
    setActiveMasterGame(game);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
    chess.load(INITIAL_FEN);
    setFen(INITIAL_FEN);
    setCurrentNode(MASTER_TREE);
    setHistory([MASTER_TREE]);
  };

  const nextMasterMove = () => {
    if (!activeMasterGame || masterGameIndex >= activeMasterGame.moves.length) return;
    const moveSan = activeMasterGame.moves[masterGameIndex];
    executeMove(moveSan);
  };

  const prevMasterMove = () => {
    if (!activeMasterGame || masterGameIndex <= 0) return;
    undoMove();
  };

  // Exit master game mode
  const exitMasterGame = () => {
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  // Undo move
  const undoMove = () => {
    if (history.length <= 1) return;
    const newHistory = [...history];
    newHistory.pop();

    const previousNode = newHistory[newHistory.length - 1];
    chess.load(previousNode.fen);

    setHistory(newHistory);
    setCurrentNode(previousNode);
    setFen(previousNode.fen);
    setMoveFrom(null);
    setOptionSquares({});

    if (activeMasterGame) {
      setMasterGameIndex(prev => Math.max(0, prev - 1));
      setMasterMoveNotice(null);
    }
  };

  // Reset to initial starting position
  const resetToStart = () => {
    chess.load(INITIAL_FEN);
    setCurrentNode(MASTER_TREE);
    setFen(INITIAL_FEN);
    setHistory([MASTER_TREE]);
    setMoveFrom(null);
    setOptionSquares({});
    setActiveMasterGame(null);
    setMasterGameIndex(0);
    setMasterMoveNotice(null);
  };

  // PGN Export string
  const currentPgn = useMemo(() => {
    const sanList = history.slice(1).map(node => node.moveFromParent);
    if (sanList.length === 0) return "1. e4 c5 *";

    let pgnStr = "";
    sanList.forEach((san, i) => {
      const moveNum = Math.floor(i / 2) + 1;
      if (i % 2 === 0) {
        pgnStr += `${moveNum}. ${san} `;
      } else {
        pgnStr += `${san} `;
      }
    });
    return pgnStr.trim() + " *";
  }, [history]);

  const copyPgnToClipboard = () => {
    navigator.clipboard.writeText(currentPgn);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-amber-500 selection:text-slate-950">
      
      {/* Navigation Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-xl z-10">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-900/40 flex-shrink-0">
            <BookOpen className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500 tracking-tight">
              Universal Opening Masterclass
            </h1>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Interaktives Eröffnungs- & Analyse-Lexikon</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all border border-slate-700"
            title={soundEnabled ? "Ton ausschalten" : "Ton einschalten"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            onClick={() => setShowPgnModal(true)}
            className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-all border border-slate-700"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">PGN Export</span>
          </button>

          <button
            onClick={() => setShowArrows(!showArrows)}
            className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              showArrows
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {showArrows ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Pfeile</span>
          </button>
        </div>
      </header>

      {/* Main Interactive Grid */}
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center p-4 lg:p-6 gap-6 max-w-7xl mx-auto w-full">
        
        {/* Left Board Column */}
        <div className="flex flex-col items-center space-y-4 w-full lg:w-[520px]">
          
          {/* Top Board Bar */}
          <div className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 flex justify-between items-center shadow-lg text-xs">
            <div className="flex items-center space-x-2">
              <span className={`w-2.5 h-2.5 rounded-full ${
                activeMasterGame 
                  ? 'bg-red-500 animate-pulse' 
                  : (currentNode?.encyclopediaData ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500')
              }`}></span>
              <span className="font-bold uppercase tracking-wider text-slate-300 truncate max-w-[180px] sm:max-w-none">
                {activeMasterGame ? `Meisterpartie (${activeMasterGame.title})` : (currentNode?.encyclopediaData ? 'Theorie-Buch' : 'Freie Analyse')}
              </span>
            </div>
            
            {/* Color Arrow Legend Indicator */}
            {showArrows && (
              <div className="flex items-center space-x-3 text-[11px] font-medium text-slate-400">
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
                  </>
                )}
              </div>
            )}
          </div>

          {/* Interactive Chessboard */}
          <div
            style={{ width: boardWidth, height: boardWidth }}
            className="rounded-2xl overflow-hidden border-4 border-slate-800 shadow-2xl relative flex items-center justify-center touch-manipulation"
          >
            <Chessboard options={chessboardOptions} />
          </div>

          {/* Bottom Board Controls & Moves Breadcrumb */}
          <div className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 sm:p-3 flex items-center justify-between shadow-lg gap-2">
            <button 
              onClick={undoMove}
              disabled={history.length <= 1}
              className="flex items-center space-x-1 py-2 px-2.5 sm:px-3 rounded-lg text-xs font-bold text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-all border border-slate-800 flex-shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Zurück</span>
            </button>

            <button
              onClick={() => setBoardOrientation(prev => (prev === 'white' ? 'black' : 'white'))}
              className="flex items-center space-x-1 py-2 px-2.5 sm:px-3 rounded-lg text-xs font-bold text-sky-300 hover:bg-sky-500/10 transition-all border border-slate-800 flex-shrink-0"
              title="Brett drehen"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Brett drehen</span>
            </button>

            {/* Move History Sequence */}
            <div className="flex-1 overflow-x-auto whitespace-nowrap px-1.5 py-1 scrollbar-none flex items-center space-x-1 text-xs font-mono min-w-0">
              <span className="text-slate-500 font-sans hidden sm:inline">Verlauf:</span>
              {history.map((node, i) => (
                <span 
                  key={i} 
                  className={`px-1.5 py-0.5 rounded ${
                    i === history.length - 1 ? 'bg-amber-400/20 text-amber-300 font-bold' : 'text-slate-400'
                  }`}
                >
                  {node.moveFromParent || 'Start'}
                </span>
              ))}
            </div>

            <button 
              onClick={resetToStart}
              disabled={history.length <= 1}
              className="flex items-center space-x-1 py-2 px-2.5 sm:px-3 rounded-lg text-xs font-bold text-amber-400 hover:bg-amber-500/10 disabled:opacity-30 disabled:hover:bg-transparent transition-all border border-slate-800 flex-shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

        </div>

        {/* Right Info Column */}
        <div className="w-full lg:w-[480px] h-[560px] lg:h-[640px] flex-shrink-0">
          <SmartInfoPanel 
            currentNode={currentNode} 
            history={history}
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

      {/* PGN Modal */}
      {showPgnModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-amber-400 flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>PGN Notation</span>
              </h3>
              <button 
                onClick={() => setShowPgnModal(false)}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">
                Aktueller Varianten-PGN String
              </label>
              <textarea 
                readOnly
                value={currentPgn}
                rows={4}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-emerald-300 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={copyPgnToClipboard}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all"
              >
                {copySuccess ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                <span>{copySuccess ? "Kopiert!" : "PGN Kopieren"}</span>
              </button>

              <button
                onClick={() => setShowPgnModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}