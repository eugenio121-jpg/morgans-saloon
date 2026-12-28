import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  Menu,
  X,
  Trophy,
  Users,
  Copy,
  Check,
  LogOut,
  Play,
  Settings,
  BookOpen,
  DollarSign,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

// ==========================================
// 1. CONFIGURAZIONE FIREBASE (Opzionale)
// ==========================================
let app = null;
let auth = null;
let db = null;
let firebaseReady = false;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'saloon-blackjack-rdr2';

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const firebaseConfig = JSON.parse(__firebase_config);
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    firebaseReady = true;
  }
} catch (err) {
  console.warn('Firebase non configurato, attivo modalità locale:', err);
}

// ==========================================
// 2. COSTANTI & CLASSIFICA PERMANENTE
// ==========================================
const LEADERBOARD_STORAGE_KEY = 'saloon_blackjack_leaderboard';
const PROFILE_STORAGE_KEY = 'saloon_blackjack_profile';

const INITIAL_CHIPS_OPTIONS = [500, 1000, 2500, 5000];
const MIN_BET_OPTIONS = [10, 25, 50, 100];
const CHIP_VALUES = [10, 25, 50, 100, 250];

const COWBOY_PERSONALITIES = {
  gentleman: {
    label: 'Gentiluomo gay',
    win: [
      'Oh cielo, che stile! Un brindisi per te, tesoro... poi mi offri da bere?',
      'Davvero delizioso, hai classe da vendere e un sorriso da far svenire tutto il saloon.',
      'Mamma mia, quando vinci così diventi ancora più irresistibile, caro.',
      'Stupendo, amore! Ti meriti il bottino e anche un bel bacio sotto il cappello.',
      'Che mano divina! Quasi quanto te quando ti concentri così.',
      'Bravo cucciolo, hai domato il banco meglio di come domeresti me.',
    ],
    lose: [
      'Oh poverino... non piangere, vieni qui che ti consolo io a modo mio.',
      'Che peccato, avevi un outfit così bello. Lascia le fiches e resta a farmi compagnia.',
      'Stavolta ho vinto io, tesoro, ma non preoccuparti: possiamo rifarci dopo la chiusura.',
      'Non fare quella faccina triste, sei troppo carino per rovinarti la serata per qualche dollaro.',
      'Ahimè, il banco prende tutto... tranne il mio cuore, quello ce l’hai già.',
      'Sfortuna al gioco, fortuna in amore! Dicono sempre così, no, bel fusto?',
    ],
    push: [
      'Un pareggio elegante, quasi un ballo lento guancia a guancia.',
      'Stesso punteggio, tesoro... si vede proprio che abbiamo un’intesa speciale.',
      'Niente vincitori né vinti, solo due uomini affascinanti che si guardano negli occhi.',
      'Che chimica, caro mio! Nemmeno le carte vogliono separarci.',
    ],
    bust: [
      'Troppa foga, caro mio! Hai sballato, ma l’entusiasmo mi fa impazzire.',
      'Oops, sei andato oltre! Mi piacciono quelli che non si sanno contenere.',
      'Hai sballato tutto, tesoro... meno male che hai altre qualità decisamente migliori.',
      'Oh mamma, che esagerato! Hai superato 21 con una grazia invidiabile.',
    ],
  },
  easy: {
    label: 'Offendino facile',
    win: [
      'Fortuna del principiante, partner. Non montarti la testa.',
      'Prendi i tuoi spiccioli e non fissarmi così, boah.',
    ],
    lose: [
      'Ah! Anche il mio cavallo giocherebbe meglio di te.',
      'Lascia i soldi sul tavolo e tornatene al fango.',
    ],
    push: ['Pareggio. Neanche una soddisfazione oggi.'],
    bust: ['Sballato! Sei finito più veloce di un bicchiere di whiskey.'],
  },
  outlaw: {
    label: 'Vero cowboy',
    win: [
      'Anche un cane cieco trova un osso ogni tanto. Goditi quei quattro spiccioli, verme.',
      'Stavolta ti è andata di culo, miserabile. La prossima ti lascio in mutande nella polvere.',
      'Prendi il bottino e ringrazia il cielo che ho la pistola nella fondina, codardo.',
      'Non sorridere troppo: i ratti fortunati finiscono sempre per primi in trappola.',
      'Hai sculato come un maiale nella melma. Non abituarti, pezzente.',
      'Ti regalo questi dollari giusto per comprarti una corda decente.',
      'Pure un cadavere in putrefazione avrebbe pescato meglio. Hai solo avuto fortuna, verme.',
      'Tieni il bottino, balordo. È l’unica cosa bella che ti capiterà in tutta la tua squallida vita.',
    ],
    lose: [
      'Patetico. Scommetti i soldi con la stessa grazia di un mulo morto.',
      'Grazie per l’elemosina, fallito. Torna a piangere dalla tua mammina.',
      'Il banco si prende tutto e tu non vali nemmeno il piombo per farti fuori.',
      'Hai una faccia da perdente e giochi pure peggio. Sparisci dal mio tavolo.',
      'Sei più inutile di un secchio bucato nel deserto. Grazie per le fiches, straccione.',
      'Se la stupidità si pagasse, saresti l’uomo più ricco del West.',
      'Fai pena. Persino i cani fuori dal saloon ti guardano con disgusto.',
      'Ti ho spennato come un pollo zoppo. Hai finito i soldi o hai ancora voglia di umiliarti?',
      'Non hai né fegato né cervello. Sei nato per perdere, miserabile.',
      'Senti il rumore? Sono le tue ultime fiches che ti salutano mentre io mi faccio una risata.',
    ],
    push: [
      'Un pareggio da vigliacchi. Mi fai perdere tempo e fiato.',
      'Neanche il coraggio di vincere o di crepare. Rimescola quel mazzo di merda.',
      'Stessa mano, ma io resto un uomo e tu resti uno zero assoluto.',
      'Che noia mortale. Un pareggio insulso quanto la tua faccia.',
      'Ti sei salvato il culo per miracolo, parassita. Vediamo la prossima.',
    ],
    bust: [
      'Sballato! Sei così stupido che non sai nemmeno contare fino a ventuno.',
      'Ahahah! Un suicidio da manuale. Sei uno spreco d’ossigeno e di fiches.',
      'Avido e rincoglionito: il mix perfetto per finire a mendicare fuori dal saloon.',
      'Hai sballato come un ubriaco giù dalle scale. Quanto cazzo fai schifo?',
      'Complimenti, genio! Ti sei ammazzato da solo senza che dovessi alzare un dito.',
      'Un’altra carta? Davvero? Hai la segatura al posto del cervello, deficiente.',
      'Sballato! Neanche un bambino bendato avrebbe fatto una cazzata del genere.',
      'Perfetto, continua così che tra poco ti vendo il cappello e gli stivali.',
    ],
  },
};

function loadLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalLeaderboard(list) {
  try {
    localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

// ==========================================
// 3. LOGICA DEL MAZZO & BLACKJACK
// ==========================================
const SUITS = ['♠', '♥', '♦', '♣'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function createShuffledDeck() {
  const deck = [];
  for (let d = 0; d < 2; d++) {
    for (const suit of SUITS) {
      for (const value of VALUES) {
        deck.push({ suit, value, id: `${d}-${suit}-${value}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function calculateHandValue(cards = []) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (!card) continue;
    if (card.value === 'A') {
      aces += 1;
      total += 11;
    } else if (['K', 'Q', 'J'].includes(card.value)) {
      total += 10;
    } else {
      total += parseInt(card.value, 10) || 0;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function isBlackjack(cards = []) {
  return cards.length === 2 && calculateHandValue(cards) === 21;
}

function getCardSplitValue(card) {
  if (!card) return null;
  if (['K', 'Q', 'J', '10'].includes(card.value)) return 10;
  return card.value;
}

function canSplitHand(player) {
  if (!player || player.isSplit) return false;
  if (!player.hand || player.hand.length !== 2) return false;
  if (player.chips < player.bet) return false;
  return getCardSplitValue(player.hand[0]) === getCardSplitValue(player.hand[1]);
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function pickLine(personalityKey, category) {
  const p = COWBOY_PERSONALITIES[personalityKey] || COWBOY_PERSONALITIES.easy;
  const arr = p[category] || ['Buona fortuna, partner.'];
  return arr[Math.floor(Math.random() * arr.length)];
}

// ==========================================
// 4. COMPONENTE CARTA DA GIOCO
// ==========================================
function PlayingCard({ card, hidden = false, small = false, dealDelay = 0 }) {
  const isRed = card?.suit === '♥' || card?.suit === '♦';
  const sizeClass = small
    ? 'w-10 h-14 text-xs rounded-md'
    : 'w-12 h-[72px] sm:w-14 sm:h-20 text-sm sm:text-base rounded-lg';

  return (
    <div
      className={`${sizeClass} shrink-0 card-perspective card-deal-in select-none`}
      style={{ animationDelay: `${dealDelay}ms` }}
    >
      <div className={`card-inner w-full h-full relative ${hidden ? 'is-flipped' : ''}`}>
        {/* FRONTE CARTA */}
        <div
          className={`card-face card-front w-full h-full bg-[#fbf6ec] border border-amber-900/40 shadow-[0_4px_12px_rgba(0,0,0,0.6)] flex flex-col justify-between p-1.5 rounded-[inherit]`}
        >
          <div className={`font-bold leading-none ${isRed ? 'text-red-700' : 'text-neutral-900'}`}>
            {card?.value}
          </div>
          <div
            className={`text-center text-lg sm:text-2xl leading-none ${
              isRed ? 'text-red-700' : 'text-neutral-900'
            }`}
          >
            {card?.suit}
          </div>
          <div
            className={`font-bold leading-none self-end rotate-180 ${
              isRed ? 'text-red-700' : 'text-neutral-900'
            }`}
          >
            {card?.value}
          </div>
        </div>

        {/* RETRO CARTA */}
        <div
          className={`card-face card-back w-full h-full border-2 border-amber-500/80 bg-gradient-to-br from-[#5a1111] via-[#3b0a0a] to-[#1a0505] shadow-lg flex items-center justify-center rounded-[inherit]`}
        >
          <div className="absolute inset-1 border border-amber-400/40 rounded-sm flex items-center justify-center">
            <span className="text-amber-400/80 font-western text-lg">★</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. COMPONENTE COWBOY (ARTHUR MORGAN STYLE)
// ==========================================
function CowboyDealer({ message }) {
  return (
    <div className="relative flex flex-col items-center">
      {message && (
        <div className="mb-2 max-w-[260px] sm:max-w-sm bg-[#16100d]/95 border border-amber-500/50 text-amber-100 text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow-[0_6px_20px_rgba(0,0,0,0.75)] text-center italic">
          “{message}”
        </div>
      )}
      <div className="relative w-32 h-32 sm:w-40 sm:h-40 flex items-end justify-center">
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.9)]">
          <defs>
            <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9a17a" />
              <stop offset="55%" stopColor="#c68962" />
              <stop offset="100%" stopColor="#a66b47" />
            </linearGradient>
            <linearGradient id="jacketGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c4f2b" />
              <stop offset="50%" stopColor="#5e3a1d" />
              <stop offset="100%" stopColor="#3b2310" />
            </linearGradient>
            <linearGradient id="hatGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2c241e" />
              <stop offset="100%" stopColor="#120e0c" />
            </linearGradient>
          </defs>

          {/* Spalle & Giacca Gunslinger marrone */}
          <path
            d="M28 196 C30 144 56 124 100 124 C144 124 170 144 172 196 Z"
            fill="url(#jacketGrad)"
            stroke="#24150a"
            strokeWidth="3"
          />
          {/* Bavero giacca */}
          <path d="M74 126 L100 174 L126 126" fill="#462a14" stroke="#24150a" strokeWidth="1.5" />
          {/* Camicia azzurro polvere */}
          <path d="M80 126 L100 162 L120 126 Z" fill="#6b8ea3" />
          <path d="M98 136 L102 136 L102 162 L98 162 Z" fill="#4a697a" opacity="0.7" />
          {/* Fazzoletto nero al collo */}
          <path d="M78 124 Q100 138 122 124 L110 144 L90 144 Z" fill="#171412" />
          <path d="M92 140 L100 154 L108 140 Z" fill="#0f0d0c" />

          {/* Cinturone & Fondina con Revolver */}
          <g transform="translate(136, 152) rotate(-14)">
            <rect x="0" y="0" width="14" height="28" rx="2.5" fill="#3a2313" stroke="#180e07" strokeWidth="1.5" />
            <rect x="2" y="-10" width="10" height="14" rx="1.5" fill="#9ca3af" stroke="#292524" strokeWidth="1.2" />
            <circle cx="7" cy="-3" r="2.2" fill="#44403c" />
          </g>

          {/* Collo */}
          <rect x="86" y="106" width="28" height="26" rx="7" fill="#b47b56" />

          {/* Capelli castani ai lati (Arthur Morgan) */}
          <path d="M68 68 L62 96 L74 102 L74 68 Z" fill="#4b3423" />
          <path d="M132 68 L138 96 L126 102 L126 68 Z" fill="#4b3423" />

          {/* Volto scolpito */}
          <path
            d="M72 68 C72 48 128 48 128 68 L126 100 C124 116 112 124 100 124 C88 124 76 116 74 100 Z"
            fill="url(#skinGrad)"
          />
          {/* Ombre zigomi */}
          <path d="M76 86 Q86 92 84 102" fill="none" stroke="#9b613e" strokeWidth="2.5" opacity="0.45" />
          <path d="M124 86 Q114 92 116 102" fill="none" stroke="#9b613e" strokeWidth="2.5" opacity="0.45" />

          {/* Linea mascella pulita (senza barba) */}
          <path d="M76 104 Q100 126 124 104" fill="none" stroke="#9b613e" strokeWidth="1.8" opacity="0.4" />
          {/* Bocca */}
          <path d="M90 102 Q100 104 110 102" fill="none" stroke="#241710" strokeWidth="2" strokeLinecap="round" />

          {/* Naso dritto */}
          <path d="M100 76 L97 92 Q100 94 103 92" fill="none" stroke="#965d3b" strokeWidth="2.2" strokeLinecap="round" />

          {/* Cicatrice sul mento */}
          <path d="M108 109 L111 119" stroke="#c88d6a" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />

          {/* Ombra profonda sotto la tesa */}
          <path d="M68 64 Q100 76 132 64 L130 78 Q100 86 70 78 Z" fill="#0f0b09" opacity="0.65" />

          {/* Sopracciglia marcate e occhi chiari */}
          <path d="M78 76 L92 78" stroke="#3b281a" strokeWidth="3" strokeLinecap="round" />
          <path d="M122 76 L108 78" stroke="#3b281a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="85" cy="82" r="2.3" fill="#2c3e50" />
          <circle cx="115" cy="82" r="2.3" fill="#2c3e50" />

          {/* Sigaretta accesa */}
          <g transform="rotate(-10 104 103)">
            <rect x="104" y="101.2" width="6" height="3.6" rx="0.8" fill="#c9935b" />
            <rect x="110" y="101.2" width="16" height="3.6" rx="0.6" fill="#f5f5f4" />
            <rect x="125" y="101.2" width="2.8" height="3.6" rx="0.8" fill="#ea580c" />
            <circle cx="127.5" cy="103" r="1.8" fill="#fef08a" className="animate-pulse" />
          </g>

          {/* Nuvoletta di fumo che esce dalla sigaretta */}
          <g className="pointer-events-none">
            <g className="smoke-puff" style={{ animationDelay: '0s' }}>
              <circle cx="131" cy="94" r="5" fill="#f5f5f4" opacity="0.7" />
              <circle cx="136" cy="91" r="6" fill="#e7e5e4" opacity="0.65" />
              <circle cx="141" cy="95" r="4.5" fill="#d6d3d1" opacity="0.6" />
            </g>
            <g className="smoke-puff" style={{ animationDelay: '1.1s' }}>
              <circle cx="132" cy="93" r="5.5" fill="#f5f5f4" opacity="0.65" />
              <circle cx="138" cy="89" r="6.5" fill="#e7e5e4" opacity="0.6" />
              <circle cx="143" cy="94" r="5" fill="#d6d3d1" opacity="0.55" />
            </g>
            <g className="smoke-puff" style={{ animationDelay: '2.2s' }}>
              <circle cx="130" cy="95" r="4.5" fill="#f5f5f4" opacity="0.6" />
              <circle cx="135" cy="90" r="5.5" fill="#e7e5e4" opacity="0.55" />
              <circle cx="140" cy="93" r="4" fill="#d6d3d1" opacity="0.5" />
            </g>
          </g>

          {/* Cappello nero di Arthur Morgan */}
          <path
            d="M34 62 Q100 44 166 62 Q100 76 34 62 Z"
            fill="url(#hatGrad)"
            stroke="#090706"
            strokeWidth="2.5"
          />
          <path
            d="M62 59 L69 26 Q100 18 131 26 L138 59 Q100 49 62 59 Z"
            fill="url(#hatGrad)"
            stroke="#090706"
            strokeWidth="2.5"
          />
          {/* Incavo classico sulla cupola */}
          <path d="M82 26 Q100 32 118 26" fill="none" stroke="#0c0908" strokeWidth="3" opacity="0.7" />
          {/* Cordino in cuoio intrecciato */}
          <path d="M64 53 Q100 45 136 53" fill="none" stroke="#a67c52" strokeWidth="4" strokeDasharray="5 2.5" />
          <path d="M64 54 Q100 46 136 54" fill="none" stroke="#3b2615" strokeWidth="1" strokeDasharray="5 2.5" />
        </svg>
      </div>
    </div>
  );
}

// ==========================================
// 6. APPLICAZIONE PRINCIPALE
// ==========================================
export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [globalLeaderboard, setGlobalLeaderboard] = useState([]);

  // Profilo utente (Lobby)
  const [playerName, setPlayerName] = useState('');
  const [playerPin, setPlayerPin] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [initialChipsChoice, setInitialChipsChoice] = useState(1000);
  const [minBetChoice, setMinBetChoice] = useState(25);
  const [personalityChoice, setPersonalityChoice] = useState('easy');
  const [errorMsg, setErrorMsg] = useState('');

  // Stato della stanza / partita
  const [roomCode, setRoomCode] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [betDraft, setBetDraft] = useState(25);
  const [dealerMessage, setDealerMessage] = useState('Siediti pure, partner. Piazza la puntata.');

  // Menu di pausa
  const [pauseOpen, setPauseOpen] = useState(false);
  const [pauseTab, setPauseTab] = useState('leaderboard');
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Audio piano da saloon (Web Audio API)
  const [musicOn, setMusicOn] = useState(false);
  const audioCtxRef = useRef(null);
  const musicTimerRef = useRef(null);
  const stepRef = useRef(0);

  const dealerTimerRef = useRef(null);

  // Sblocca subito l'AudioContext al clic (necessario su iPhone/Safari)
  const toggleMusic = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!musicOn && AudioCtx) {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    }
    setMusicOn((prev) => !prev);
  };

  // Carica profilo salvato e codice ?room=... dall'URL
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        if (p.name) setPlayerName(p.name);
        if (p.pin) setPlayerPin(p.pin);
      }
    } catch {
      // ignore
    }
    try {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) setJoinCodeInput(roomParam.toUpperCase());
    } catch {
      // ignore
    }
  }, []);

  // Carica font western e stili animazioni (carte + nuvoletta di fumo)
  useEffect(() => {
    const styleId = 'saloon-blackjack-styles';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @import url('https://fonts.cdnfonts.com/css/chinese-rocks');
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
      .font-western {
        font-family: 'Chinese Rocks Rg', 'Chinese Rocks', sans-serif;
        letter-spacing: 0.04em;
      }
      .card-perspective {
        perspective: 800px;
      }
      .card-inner {
        transform-style: preserve-3d;
        transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .card-inner.is-flipped {
        transform: rotateY(180deg);
      }
      .card-face {
        position: absolute;
        inset: 0;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
      }
      .card-back {
        transform: rotateY(180deg);
      }
      @keyframes dealCardIn {
        0% { opacity: 0; transform: translateY(-28px) scale(0.92); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      .card-deal-in {
        animation: dealCardIn 0.42s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @keyframes smokePuff {
        0% {
          opacity: 0;
          transform: translate(0px, 0px) scale(0.45);
        }
        20% {
          opacity: 0.85;
        }
        100% {
          opacity: 0;
          transform: translate(18px, -58px) scale(1.9);
        }
      }
      .smoke-puff {
        transform-box: fill-box;
        transform-origin: center;
        animation: smokePuff 3.3s ease-out infinite;
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Inizializzazione Auth Firebase (opzionale)
  useEffect(() => {
    if (!firebaseReady || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        setAuthReady(true);
      } else {
        try {
          await signInAnonymously(auth);
        } catch {
          setAuthReady(true);
        }
      }
    });
    return () => unsub();
  }, []);

  // Generatore piano ragtime / honky-tonk da saloon improvvisato
  useEffect(() => {
    if (!musicOn) {
      if (musicTimerRef.current) {
        clearInterval(musicTimerRef.current);
        musicTimerRef.current = null;
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;

    // Master bus con leggero compressore per un suono pieno, morbido e mai distorto
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.88, ctx.currentTime);
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(22, ctx.currentTime);
    compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
    compressor.attack.setValueAtTime(0.008, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // Riverbero/eco morbida condivisa per tutta la stanza del saloon
    const roomDelay = ctx.createDelay(0.35);
    roomDelay.delayTime.setValueAtTime(0.125, ctx.currentTime);
    const roomFilter = ctx.createBiquadFilter();
    roomFilter.type = 'lowpass';
    roomFilter.frequency.setValueAtTime(980, ctx.currentTime);
    const roomFeedback = ctx.createGain();
    roomFeedback.gain.setValueAtTime(0.2, ctx.currentTime);
    const roomMix = ctx.createGain();
    roomMix.gain.setValueAtTime(0.16, ctx.currentTime);
    roomDelay.connect(roomFilter);
    roomFilter.connect(roomFeedback);
    roomFeedback.connect(roomDelay);
    roomFilter.connect(roomMix);
    roomMix.connect(masterGain);

    const playPianoNote = (freq, duration = 0.45, volume = 0.14, detuneCents = 13) => {
      if (!freq || !audioCtxRef.current) return;
      const now = ctx.currentTime;

      // Risonanza del mobile in legno del pianoforte verticale
      const bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'peaking';
      bodyFilter.frequency.setValueAtTime(210, now);
      bodyFilter.Q.setValueAtTime(1.1, now);
      bodyFilter.gain.setValueAtTime(4.0, now);

      // Filtro caldo che si chiude nel tempo (legno + feltro del piano verticale vintage)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2400, freq * 5.2), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(290, freq * 1.15), now + duration * 0.95);
      filter.Q.setValueAtTime(0.7, now);

      // Inviluppo percussivo morbido con decadimento naturale a due fasi
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(volume * 0.46, now + 0.085);
      gain.gain.exponentialRampToValueAtTime(volume * 0.18, now + duration * 0.56);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.12);

      filter.connect(bodyFilter);
      bodyFilter.connect(gain);
      gain.connect(masterGain);
      gain.connect(roomDelay);

      // Suono del martelletto di feltro più delicato e realistico
      const hammerLen = Math.floor(ctx.sampleRate * 0.022);
      const hammerBuffer = ctx.createBuffer(1, hammerLen, ctx.sampleRate);
      const data = hammerBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 2.3);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const hammer = ctx.createBufferSource();
      hammer.buffer = hammerBuffer;
      const hammerFilter = ctx.createBiquadFilter();
      hammerFilter.type = 'bandpass';
      hammerFilter.frequency.setValueAtTime(Math.min(1650, 620 + freq * 0.55), now);
      hammerFilter.Q.setValueAtTime(1.4, now);
      const hammerGain = ctx.createGain();
      hammerGain.gain.setValueAtTime(volume * 0.24, now);
      hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      hammer.connect(hammerFilter);
      hammerFilter.connect(hammerGain);
      hammerGain.connect(masterGain);
      hammer.start(now);

      // Cordiera tripla vintage (honky-tonk leggero e musicale, senza asprezza)
      const drift = (Math.random() - 0.5) * 3;
      [
        { type: 'triangle', detune: -detuneCents * 0.78 + drift, gainMult: 0.92, octave: 1 },
        { type: 'triangle', detune: detuneCents * 0.85 - drift, gainMult: 0.8, octave: 1 },
        { type: 'sawtooth', detune: detuneCents * 0.28 + drift, gainMult: 0.09, octave: 1 },
        { type: 'sine', detune: 4.5, gainMult: 0.36, octave: 2 },
        { type: 'sine', detune: -5.0, gainMult: 0.11, octave: 3 },
      ].forEach(({ type, detune, gainMult, octave = 1 }) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * octave, now);
        osc.detune.setValueAtTime(detune, now);
        oscGain.gain.setValueAtTime(gainMult, now);
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.16);
      });
    };

    const playChord = (notes, duration = 0.28, volume = 0.068) => {
      notes.forEach((f, idx) => {
        setTimeout(() => playPianoNote(f, duration, volume, 16), idx * (11 + Math.random() * 6));
      });
    };

    const playBassNote = (freq, duration = 0.65, volume = 0.13) => {
      // Basso più caldo, leggermente più lungo e con leggera ottava inferiore
      playPianoNote(freq, duration, volume, 9);
      if (Math.random() < 0.55) {
        setTimeout(
          () => playPianoNote(freq * 0.5, duration * 1.15, volume * 0.42, 7),
          6 + Math.random() * 14
        );
      }
    };

    // Progressione tipica ragtime / blues da saloon (giri più saltellanti e western)
    const chords = [
      { bass: [130.81, 196.0], chord: [261.63, 329.63, 392.0, 440.0], motif: [523.25, 659.25, 783.99, 739.99, 783.99, 880.0, 783.99, 659.25] }, // C6
      { bass: [130.81, 164.81], chord: [233.08, 261.63, 329.63, 392.0], motif: [622.25, 659.25, 783.99, 932.33, 880.0, 783.99, 659.25, 587.33] }, // C7
      { bass: [174.61, 130.81], chord: [261.63, 311.13, 349.23, 440.0], motif: [698.46, 659.25, 622.25, 698.46, 783.99, 880.0, 783.99, 698.46] }, // F7
      { bass: [174.61, 196.0], chord: [246.94, 311.13, 349.23, 415.3], motif: [659.25, 622.25, 587.33, 523.25, 587.33, 622.25, 659.25, 783.99] }, // F#dim -> G
      { bass: [130.81, 220.0], chord: [261.63, 329.63, 392.0], motif: [783.99, 659.25, 523.25, 622.25, 659.25, 783.99, 880.0, 1046.5] }, // C/A
      { bass: [146.83, 220.0], chord: [261.63, 349.23, 440.0], motif: [880.0, 783.99, 698.46, 659.25, 587.33, 659.25, 698.46, 783.99] }, // Dm7
      { bass: [196.0, 146.83], chord: [246.94, 293.66, 349.23, 440.0], motif: [783.99, 739.99, 698.46, 587.33, 493.88, 587.33, 622.25, 659.25] }, // G7
      { bass: [196.0, 123.47], chord: [246.94, 349.23, 415.3], motif: [659.25, 622.25, 587.33, 523.25, 493.88, 587.33, 783.99, 659.25] }, // G7 turnaround
    ];

    let barIndex = 0;
    let beatInBar = 0;

    musicTimerRef.current = setInterval(() => {
      const current = chords[barIndex % chords.length];
      const humanVel = 0.9 + Math.random() * 0.2;
      const swingOffset = beatInBar % 2 === 1 ? 20 : 0; // Leggero swing ragtime regolare
      const bassRubato = Math.floor((Math.random() - 0.5) * 10); // Micro-tocco umano naturale (±5ms)

      // Mano sinistra: accompagnamento caldo, stabile e naturale
      setTimeout(() => {
        if (beatInBar === 0) {
          // Primo tempo: basso caldo tenuto
          playBassNote(current.bass[0], 0.82, 0.13 * humanVel);
        } else if (beatInBar === 4) {
          // Quarto tempo: basso di appoggio morbido e regolare
          playBassNote(current.bass[1], 0.72, 0.112 * humanVel);
        } else if (beatInBar === 2 || beatInBar === 6) {
          // Accordo caldo e leggero sul 2 e sul 4 (senza strappi)
          playChord(current.chord.slice(0, 3), 0.3, 0.048 * humanVel);
        }
      }, Math.max(0, swingOffset + bassRubato));

      // Mano destra: segue il motivo ragtime con piccole improvvisazioni e acciaccature blues
      setTimeout(() => {
        const motifNote = current.motif[beatInBar % current.motif.length];
        if (Math.random() < 0.8) {
          const note = Math.random() < 0.72
            ? motifNote
            : current.motif[Math.floor(Math.random() * current.motif.length)];

          if (Math.random() < 0.3) {
            playPianoNote(note * 0.943, 0.065, 0.075 * humanVel, 18);
            setTimeout(() => playPianoNote(note, 0.24, 0.12 * humanVel, 16), 38);
          } else {
            playPianoNote(note, 0.2 + Math.random() * 0.16, 0.115 * humanVel, 16);
          }

          // Armonia doppia sui tempi accentati
          if ((beatInBar === 0 || beatInBar === 3 || beatInBar === 6) && Math.random() < 0.42) {
            playPianoNote(note * 0.794, 0.22, 0.065 * humanVel, 17);
          }
        }
      }, swingOffset);

      beatInBar += 1;
      if (beatInBar >= 8) {
        beatInBar = 0;
        barIndex = (barIndex + 1) % chords.length;
      }
      stepRef.current += 1;
    }, 205);

    return () => {
      if (musicTimerRef.current) {
        clearInterval(musicTimerRef.current);
        musicTimerRef.current = null;
      }
    };
  }, [musicOn]);

  // Pulizia AudioContext alla chiusura
  useEffect(() => {
    return () => {
      if (musicTimerRef.current) clearInterval(musicTimerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Salva/aggiorna il bilancio storico del giocatore
  const persistPlayerStats = async (name, deltaNet) => {
    const clean = (name || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    const delta = Number(deltaNet) || 0;

    const current = loadLocalLeaderboard();
    const idx = current.findIndex((p) => (p.id || '').toLowerCase() === key);
    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        name: clean,
        totalNet: (current[idx].totalNet || 0) + delta,
        handsPlayed: (current[idx].handsPlayed || 0) + (delta !== 0 ? 1 : 0),
        updatedAt: Date.now(),
      };
    } else {
      current.push({
        id: key,
        name: clean,
        totalNet: delta,
        handsPlayed: delta !== 0 ? 1 : 0,
        updatedAt: Date.now(),
      });
    }
    current.sort((a, b) => (b.totalNet || 0) - (a.totalNet || 0));
    saveLocalLeaderboard(current);
    setGlobalLeaderboard([...current]);

    if (firebaseReady && db && user) {
      try {
        const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'blackjack_users', key);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const prev = snap.data();
          await updateDoc(userRef, {
            name: clean,
            totalNet: (prev.totalNet || 0) + delta,
            handsPlayed: (prev.handsPlayed || 0) + (delta !== 0 ? 1 : 0),
            updatedAt: Date.now(),
          });
        } else {
          await setDoc(userRef, {
            id: key,
            name: clean,
            totalNet: delta,
            handsPlayed: delta !== 0 ? 1 : 0,
            updatedAt: Date.now(),
          });
        }
      } catch (err) {
        console.warn('Errore salvataggio classifica globale:', err);
      }
    }
  };

  // Ascolto classifica globale in tempo reale
  useEffect(() => {
    if (!authReady) return;
    if (firebaseReady && db && user) {
      const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'blackjack_users');
      const unsub = onSnapshot(
        usersCol,
        (snapshot) => {
          const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.totalNet || 0) - (a.totalNet || 0));
          setGlobalLeaderboard(list);
        },
        () => {
          const list = loadLocalLeaderboard();
          list.sort((a, b) => (b.totalNet || 0) - (a.totalNet || 0));
          setGlobalLeaderboard(list);
        }
      );
      return () => unsub();
    } else {
      const list = loadLocalLeaderboard();
      list.sort((a, b) => (b.totalNet || 0) - (a.totalNet || 0));
      setGlobalLeaderboard(list);
    }
  }, [authReady, user]);

  // Crea un nuovo tavolo
  const handleCreateRoom = async () => {
    const cleanName = playerName.trim();
    if (!cleanName) {
      setErrorMsg('Inserisci il tuo nome prima di sederti al tavolo.');
      return;
    }
    if (!/^\d{4}$/.test(playerPin)) {
      setErrorMsg('Scegli un PIN numerico di 4 cifre.');
      return;
    }
    setErrorMsg('');

    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name: cleanName, pin: playerPin }));
    } catch {
      // ignore
    }

    const code = generateRoomCode();
    const myId = cleanName.toLowerCase();
    const newRoom = {
      code,
      hostId: myId,
      minBet: minBetChoice,
      initialChips: initialChipsChoice,
      personality: personalityChoice,
      phase: 'betting', // betting | playing | dealer | results
      deck: createShuffledDeck(),
      dealerHand: [],
      dealerRevealed: false,
      players: [
        {
          id: myId,
          name: cleanName,
          pin: playerPin,
          chips: initialChipsChoice,
          bet: 0,
          hand: [],
          status: 'waiting', // waiting | playing | stood | busted | blackjack
          lastNet: 0,
          resultLabel: '',
        },
      ],
    };

    setRoomCode(code);
    setRoomData(newRoom);
    setBetDraft(minBetChoice);
    setDealerMessage('Siediti pure, partner. Piazza la tua puntata.');
    await persistPlayerStats(cleanName, 0);
  };

  // Entra in un tavolo (in locale mostra avviso se non c'è Firebase)
  const handleJoinRoom = async () => {
    const cleanName = playerName.trim();
    if (!cleanName || !/^\d{4}$/.test(playerPin)) {
      setErrorMsg('Inserisci nome e PIN a 4 cifre.');
      return;
    }
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) {
      setErrorMsg('Inserisci il codice della stanza.');
      return;
    }
    if (!firebaseReady || !db) {
      setErrorMsg('Per entrare nelle stanze degli amici online collega prima Firebase, oppure crea un nuovo tavolo qui.');
      return;
    }
    setErrorMsg('');
  };

  const myPlayer = roomData?.players?.[0] || null;

  // Avvia la mano e distribuisci le carte
  const handlePlaceBetAndDeal = () => {
    if (!roomData || !myPlayer) return;
    const bet = Math.max(roomData.minBet, Math.min(betDraft, myPlayer.chips));
    if (bet <= 0 || myPlayer.chips < roomData.minBet) {
      setDealerMessage('Non hai abbastanza fiches, boah. Usa il tasto Ricarica.');
      return;
    }

    let deck = [...roomData.deck];
    if (deck.length < 15) deck = createShuffledDeck();

    const pHand = [deck.pop(), deck.pop()];
    const dHand = [deck.pop(), deck.pop()];

    const updatedPlayer = {
      ...myPlayer,
      chips: myPlayer.chips - bet,
      bet,
      hand: pHand,
      splitHand: null,
      splitBet: 0,
      isSplit: false,
      activeHandIndex: 0,
      status: isBlackjack(pHand) ? 'blackjack' : 'playing',
      lastNet: 0,
      resultLabel: '',
      splitResultLabel: '',
      splitLastNet: 0,
    };

    const nextRoom = {
      ...roomData,
      deck,
      dealerHand: dHand,
      dealerRevealed: false,
      phase: isBlackjack(pHand) ? 'dealer' : 'playing',
      players: [updatedPlayer],
    };

    setRoomData(nextRoom);
    setDealerMessage(
      isBlackjack(pHand)
        ? 'Blackjack! Vediamo cosa ha in mano il banco...'
        : 'Tocca a te, partner. Carta o stai?'
    );

    if (isBlackjack(pHand)) {
      runDealerTurn(nextRoom);
    }
  };

  // Pesca carta
  const handleHit = () => {
    if (!roomData || roomData.phase !== 'playing' || !myPlayer) return;
    const deck = [...roomData.deck];
    const newCard = deck.pop();

    // Gestione mano divisa (Split)
    if (myPlayer.isSplit) {
      const idx = myPlayer.activeHandIndex || 0;
      const targetKey = idx === 0 ? 'hand' : 'splitHand';
      const newHand = [...myPlayer[targetKey], newCard];
      const val = calculateHandValue(newHand);

      const updatedPlayer = { ...myPlayer, [targetKey]: newHand };

      if (val >= 21) {
        if (idx === 0) {
          updatedPlayer.activeHandIndex = 1;
          setRoomData({ ...roomData, deck, players: [updatedPlayer] });
          setDealerMessage(val > 21 ? 'Prima mano sballata! Passa alla seconda.' : '21! Passa alla seconda mano.');
        } else {
          const nextRoom = { ...roomData, deck, phase: 'dealer', players: [updatedPlayer] };
          setRoomData(nextRoom);
          runDealerTurn(nextRoom);
        }
      } else {
        setRoomData({ ...roomData, deck, players: [updatedPlayer] });
      }
      return;
    }

    const newHand = [...myPlayer.hand, newCard];
    const val = calculateHandValue(newHand);

    if (val > 21) {
      const updatedPlayer = {
        ...myPlayer,
        hand: newHand,
        status: 'busted',
        lastNet: -myPlayer.bet,
        resultLabel: 'Sballato',
      };
      setRoomData({
        ...roomData,
        deck,
        dealerRevealed: true,
        phase: 'results',
        players: [updatedPlayer],
      });
      setDealerMessage(pickLine(roomData.personality, 'bust'));
      persistPlayerStats(myPlayer.name, -myPlayer.bet);
    } else if (val === 21) {
      const updatedPlayer = { ...myPlayer, hand: newHand, status: 'stood' };
      const nextRoom = { ...roomData, deck, phase: 'dealer', players: [updatedPlayer] };
      setRoomData(nextRoom);
      runDealerTurn(nextRoom);
    } else {
      setRoomData({
        ...roomData,
        deck,
        players: [{ ...myPlayer, hand: newHand }],
      });
    }
  };

  // Stai
  const handleStand = () => {
    if (!roomData || roomData.phase !== 'playing' || !myPlayer) return;
    if (myPlayer.isSplit && (myPlayer.activeHandIndex || 0) === 0) {
      setRoomData({
        ...roomData,
        players: [{ ...myPlayer, activeHandIndex: 1 }],
      });
      setDealerMessage('Ora tocca alla seconda mano, partner.');
      return;
    }
    const updatedPlayer = { ...myPlayer, status: 'stood' };
    const nextRoom = { ...roomData, phase: 'dealer', players: [updatedPlayer] };
    setRoomData(nextRoom);
    runDealerTurn(nextRoom);
  };

  // Dividi (Split)
  const handleSplit = () => {
    if (!roomData || roomData.phase !== 'playing' || !myPlayer) return;
    if (!canSplitHand(myPlayer)) return;
    const deck = [...roomData.deck];
    const card1 = myPlayer.hand[0];
    const card2 = myPlayer.hand[1];
    const hand1 = [card1, deck.pop()];
    const hand2 = [card2, deck.pop()];

    const updatedPlayer = {
      ...myPlayer,
      chips: myPlayer.chips - myPlayer.bet,
      hand: hand1,
      splitHand: hand2,
      splitBet: myPlayer.bet,
      isSplit: true,
      activeHandIndex: 0,
    };

    setRoomData({
      ...roomData,
      deck,
      players: [updatedPlayer],
    });
    setDealerMessage('Hai diviso le carte! Gioca la prima mano.');
  };

  // Raddoppia
  const handleDouble = () => {
    if (!roomData || roomData.phase !== 'playing' || !myPlayer) return;
    if (myPlayer.isSplit) return;
    if (myPlayer.hand.length !== 2 || myPlayer.chips < myPlayer.bet) return;
    const deck = [...roomData.deck];
    const newHand = [...myPlayer.hand, deck.pop()];
    const newBet = myPlayer.bet * 2;
    const newChips = myPlayer.chips - myPlayer.bet;
    const val = calculateHandValue(newHand);

    if (val > 21) {
      const updatedPlayer = {
        ...myPlayer,
        chips: newChips,
        bet: newBet,
        hand: newHand,
        status: 'busted',
        lastNet: -newBet,
        resultLabel: 'Sballato',
      };
      setRoomData({
        ...roomData,
        deck,
        dealerRevealed: true,
        phase: 'results',
        players: [updatedPlayer],
      });
      setDealerMessage(pickLine(roomData.personality, 'bust'));
      persistPlayerStats(myPlayer.name, -newBet);
    } else {
      const updatedPlayer = {
        ...myPlayer,
        chips: newChips,
        bet: newBet,
        hand: newHand,
        status: 'stood',
      };
      const nextRoom = { ...roomData, deck, phase: 'dealer', players: [updatedPlayer] };
      setRoomData(nextRoom);
      runDealerTurn(nextRoom);
    }
  };

  // Turno del dealer: scopre prima la carta coperta, poi pesca una carta alla volta
  const runDealerTurn = (startingRoom) => {
    const revealedRoom = { ...startingRoom, dealerRevealed: true, phase: 'dealer' };
    setRoomData(revealedRoom);

    const step = (currentRoom) => {
      const dealerVal = calculateHandValue(currentRoom.dealerHand);
      if (dealerVal < 17) {
        dealerTimerRef.current = setTimeout(() => {
          const deck = [...currentRoom.deck];
          const nextHand = [...currentRoom.dealerHand, deck.pop()];
          const nextRoom = { ...currentRoom, deck, dealerHand: nextHand };
          setRoomData(nextRoom);
          step(nextRoom);
        }, 900);
      } else {
        dealerTimerRef.current = setTimeout(() => {
          finalizeRound(currentRoom);
        }, 650);
      }
    };

    dealerTimerRef.current = setTimeout(() => step(revealedRoom), 800);
  };

  // Calcola vincita/perdita finale
  const finalizeRound = (finalRoom) => {
    const p = finalRoom.players[0];
    const dVal = calculateHandValue(finalRoom.dealerHand);
    const dBJ = isBlackjack(finalRoom.dealerHand);

    const evaluateHand = (cards, betAmount, allowBJ) => {
      const hVal = calculateHandValue(cards);
      const hBJ = allowBJ && isBlackjack(cards);
      if (hVal > 21) return { net: -betAmount, payout: 0, label: 'Sballato', cat: 'bust' };
      if (hBJ && !dBJ) {
        const win = Math.floor(betAmount * 1.5);
        return { net: win, payout: betAmount + win, label: 'Blackjack!', cat: 'win' };
      }
      if (dVal > 21 || hVal > dVal) return { net: betAmount, payout: betAmount * 2, label: 'Vinto!', cat: 'win' };
      if (hVal === dVal) return { net: 0, payout: betAmount, label: 'Pareggio', cat: 'push' };
      return { net: -betAmount, payout: 0, label: 'Perso', cat: 'lose' };
    };

    const res1 = evaluateHand(p.hand, p.bet, !p.isSplit);
    const res2 = p.isSplit ? evaluateHand(p.splitHand || [], p.splitBet, false) : null;

    const totalNet = res1.net + (res2 ? res2.net : 0);
    const totalPayout = res1.payout + (res2 ? res2.payout : 0);
    const category = totalNet > 0 ? 'win' : totalNet < 0 ? 'lose' : 'push';

    const updatedPlayer = {
      ...p,
      chips: p.chips + totalPayout,
      lastNet: totalNet,
      resultLabel: res1.label,
      splitResultLabel: res2 ? res2.label : '',
      splitLastNet: res2 ? res2.net : 0,
    };

    setRoomData({
      ...finalRoom,
      dealerRevealed: true,
      phase: 'results',
      players: [updatedPlayer],
    });
    setDealerMessage(pickLine(finalRoom.personality, category));
    persistPlayerStats(p.name, totalNet);
  };

  const handleNewRound = () => {
    if (!roomData || !myPlayer) return;
    setRoomData({
      ...roomData,
      phase: 'betting',
      dealerHand: [],
      dealerRevealed: false,
      players: [
        {
          ...myPlayer,
          hand: [],
          splitHand: null,
          splitBet: 0,
          isSplit: false,
          activeHandIndex: 0,
          bet: 0,
          status: 'waiting',
          lastNet: 0,
          resultLabel: '',
          splitResultLabel: '',
          splitLastNet: 0,
        },
      ],
    });
    setDealerMessage('Nuova mano. Piazza la tua puntata, partner.');
  };

  const handleReloadChips = () => {
    if (!roomData || !myPlayer) return;
    setRoomData({
      ...roomData,
      players: [{ ...myPlayer, chips: roomData.initialChips }],
    });
    setDealerMessage('Eccoti un altro mucchio di fiches. Questa volta non sprecarle.');
  };

  const handleCopyInviteLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleUpdateTableSettings = (updates) => {
    if (!roomData) return;
    setRoomData({ ...roomData, ...updates });
  };

  // ==========================================
  // RENDER: LOBBY
  // ==========================================
  if (!roomData) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-b from-[#1a0b09] via-[#0e0907] to-[#080605] text-amber-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#16100d]/95 border border-amber-700/40 rounded-2xl p-6 shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
          <div className="text-center mb-6">
            <h1 className="font-western text-4xl sm:text-5xl text-amber-400 tracking-wider drop-shadow-[0_3px_10px_rgba(185,28,28,0.6)]">
              MORGAN&apos;S SALOON
            </h1>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-200/70 mt-1">
              RDR 2&apos;s Outlaw Edition • 1899
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-amber-200/80 mb-1">
                Il tuo nome
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Es. Marco"
                className="w-full bg-black/50 border border-amber-800/60 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-amber-200/80 mb-1">
                Codice a 4 cifre (PIN)
              </label>
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={playerPin}
                onChange={(e) => setPlayerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full bg-black/50 border border-amber-800/60 rounded-xl px-3.5 py-2.5 text-sm text-center tracking-[0.5em] focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="bg-black/35 border border-amber-900/50 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-amber-300/90">
                <span>Impostazioni Tavolo</span>
                <span className="text-amber-400 font-semibold">Blackjack 2:3</span>
              </div>

              <div>
                <div className="text-[11px] text-amber-100/70 mb-1.5">Fiches iniziali</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {INITIAL_CHIPS_OPTIONS.map((val) => (
                    <button
                      key={val}
                      onClick={() => setInitialChipsChoice(val)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                        initialChipsChoice === val
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-black/40 text-amber-100/80 border-amber-900/60 hover:border-amber-600'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-amber-100/70 mb-1.5">Puntata minima</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {MIN_BET_OPTIONS.map((val) => (
                    <button
                      key={val}
                      onClick={() => setMinBetChoice(val)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                        minBetChoice === val
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-black/40 text-amber-100/80 border-amber-900/60 hover:border-amber-600'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-amber-100/70 mb-1.5">Personalità del cowboy</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.entries(COWBOY_PERSONALITIES).map(([key, obj]) => (
                    <button
                      key={key}
                      onClick={() => setPersonalityChoice(key)}
                      className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold border transition leading-tight ${
                        personalityChoice === key
                          ? 'bg-amber-100 text-black border-amber-300'
                          : 'bg-black/40 text-amber-100/80 border-amber-900/60 hover:border-amber-600'
                      }`}
                    >
                      {obj.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="text-xs text-red-300 bg-red-950/60 border border-red-800/70 rounded-lg px-3 py-2">
                {errorMsg}
              </div>
            )}

            <button
              onClick={handleCreateRoom}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-black font-western text-xl tracking-wider shadow-lg hover:brightness-110 transition"
            >
              Crea Nuovo Tavolo
            </button>

            <div className="pt-3 border-t border-amber-900/40 space-y-2">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="CODICE STANZA"
                className="w-full bg-black/50 border border-amber-800/60 rounded-xl px-3.5 py-2.5 text-sm text-center uppercase tracking-widest focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={handleJoinRoom}
                className="w-full py-2.5 rounded-xl bg-black/60 border border-amber-700/60 text-amber-200 font-semibold text-sm hover:bg-amber-900/30 transition"
              >
                Entra
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: TAVOLO DA GIOCO
  // ==========================================
  const dealerValue = calculateHandValue(roomData.dealerHand);
  const playerValue = calculateHandValue(myPlayer?.hand || []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#1a0a08] via-[#0d0806] to-[#060403] text-amber-50 flex flex-col">
      {/* HEADER ESSENZIALE */}
      <header className="flex items-center justify-between px-4 py-3 bg-black/60 border-b border-amber-900/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="font-western text-2xl sm:text-3xl text-amber-400 tracking-wider">
            MORGAN&apos;S SALOON
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-amber-200/70 bg-black/50 border border-amber-900/50 px-2.5 py-1 rounded-full">
            <Users className="w-3.5 h-3.5" />
            {roomData.players.length}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-amber-950/60 border border-amber-600/50 px-3 py-1.5 rounded-full text-amber-300 font-bold text-sm">
            <DollarSign className="w-4 h-4" />
            {myPlayer?.chips ?? 0}
          </div>

          <button
            onClick={toggleMusic}
            title={musicOn ? 'Disattiva piano saloon' : 'Attiva piano saloon'}
            className={`p-1.5 rounded-full border transition ${
              musicOn
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-black/70 border-amber-700/60 text-amber-200/70 hover:border-amber-400'
            }`}
          >
            {musicOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setPauseOpen(true)}
            className="flex items-center gap-1.5 bg-black/70 border border-amber-700/60 hover:border-amber-400 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition"
          >
            <Menu className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Menu</span>
          </button>

          <button
            onClick={() => setRoomData(null)}
            title="Esci dal tavolo"
            className="p-1.5 rounded-full bg-red-950/60 border border-red-800/60 hover:bg-red-900/70 text-red-200 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* TAVOLO IN FELTRO */}
      <main className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-4xl bg-gradient-to-b from-[#174d33] via-[#123d28] to-[#0b2719] border-[10px] border-[#3d2314] rounded-[48px] sm:rounded-[90px] shadow-[0_20px_70px_rgba(0,0,0,0.9),inset_0_0_60px_rgba(0,0,0,0.65)] ring-2 ring-amber-600/50 px-4 py-6 sm:px-10 sm:py-8 flex flex-col items-center justify-between gap-6 min-h-[540px]">
          {/* BANCO (COWBOY) */}
          <div className="flex flex-col items-center gap-2">
            <CowboyDealer message={dealerMessage} />
            <div className="flex items-center gap-2 mt-1">
              <span className="font-western text-lg text-amber-300 tracking-wider">BANCO</span>
              {roomData.dealerRevealed && roomData.phase === 'results' && roomData.dealerHand.length > 0 && (
                <span className="bg-black/75 border border-amber-500/50 text-amber-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {dealerValue}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[82px]">
              {roomData.dealerHand.map((card, i) => (
                <PlayingCard
                  key={card.id || i}
                  card={card}
                  hidden={!roomData.dealerRevealed && i === 1}
                  dealDelay={i * 140}
                />
              ))}
            </div>
          </div>

          {/* SCRITTA SUL FELTRO */}
          <div className="pointer-events-none select-none text-center opacity-75 px-3 max-w-xl">
            <div className="font-western text-lg sm:text-2xl tracking-[0.18em] text-amber-200 uppercase">
              Blackjack paga 2:3
            </div>
            <div className="text-sm sm:text-lg font-medium italic text-amber-100 mt-1.5 leading-snug tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              “We’re thieves in a world that don’t want us no more.” – Arthur Morgan
            </div>
          </div>

          {/* GIOCATORE */}
          <div className="w-full flex flex-col items-center gap-3">
            {myPlayer && myPlayer.hand.length > 0 && (
              <div className="flex flex-row items-start justify-center gap-3 sm:gap-6 w-full overflow-x-auto px-1">
                {/* Mano 1 (o mano unica) */}
                <div
                  className={`flex flex-col items-center gap-2 p-2 rounded-2xl transition shrink-0 ${
                    myPlayer.isSplit && roomData.phase === 'playing' && myPlayer.activeHandIndex === 0
                      ? 'ring-2 ring-amber-400 bg-amber-500/10'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                    {myPlayer.hand.map((card, i) => (
                      <PlayingCard key={card.id || i} card={card} dealDelay={i * 120} small={myPlayer.isSplit} />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                    <span className="bg-black/70 border border-amber-500/40 text-amber-100 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-full">
                      {myPlayer.isSplit ? 'Mano 1' : myPlayer.name}: {playerValue}
                    </span>
                    {myPlayer.bet > 0 && (
                      <span className="bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full">
                        ${myPlayer.bet}
                      </span>
                    )}
                    {roomData.phase === 'results' && myPlayer.resultLabel && (
                      <span
                        className={`text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full border ${
                          myPlayer.lastNet > 0
                            ? 'bg-emerald-900/80 border-emerald-400 text-emerald-200'
                            : myPlayer.lastNet < 0
                            ? 'bg-red-950/80 border-red-500 text-red-200'
                            : 'bg-neutral-800 border-neutral-500 text-neutral-200'
                        }`}
                      >
                        {myPlayer.resultLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Mano 2 (visibile solo dopo Split) */}
                {myPlayer.isSplit && myPlayer.splitHand && (
                  <div
                    className={`flex flex-col items-center gap-2 p-2 rounded-2xl transition shrink-0 ${
                      roomData.phase === 'playing' && myPlayer.activeHandIndex === 1
                        ? 'ring-2 ring-amber-400 bg-amber-500/10'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                      {myPlayer.splitHand.map((card, i) => (
                        <PlayingCard key={card.id || i} card={card} dealDelay={i * 120} small />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                      <span className="bg-black/70 border border-amber-500/40 text-amber-100 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-full">
                        Mano 2: {calculateHandValue(myPlayer.splitHand)}
                      </span>
                      <span className="bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full">
                        ${myPlayer.splitBet}
                      </span>
                      {roomData.phase === 'results' && myPlayer.splitResultLabel && (
                        <span
                          className={`text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full border ${
                            myPlayer.splitLastNet > 0
                              ? 'bg-emerald-900/80 border-emerald-400 text-emerald-200'
                              : myPlayer.splitLastNet < 0
                              ? 'bg-red-950/80 border-red-500 text-red-200'
                              : 'bg-neutral-800 border-neutral-500 text-neutral-200'
                          }`}
                        >
                          {myPlayer.splitResultLabel}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CONTROLLI */}
            <div className="w-full max-w-lg bg-black/55 border border-amber-800/50 rounded-2xl p-3 sm:p-4 backdrop-blur-sm">
              {roomData.phase === 'betting' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {CHIP_VALUES.filter(
                      (chip) => myPlayer && chip >= roomData.minBet && chip <= myPlayer.chips
                    ).map((chip) => {
                      const selected = betDraft === chip;
                      return (
                        <button
                          key={chip}
                          onClick={() => setBetDraft(chip)}
                          className={`w-12 h-12 rounded-full border-2 font-extrabold text-xs shadow-md transition ${
                            selected
                              ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-white text-black scale-110 ring-2 ring-amber-400/70'
                              : 'bg-gradient-to-b from-amber-500 to-amber-700 border-amber-200 text-black hover:scale-105'
                          }`}
                        >
                          ${chip}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 text-center bg-black/60 border border-amber-700/50 rounded-xl py-2.5 font-bold text-amber-300">
                      Puntata: ${betDraft}
                    </div>
                    {myPlayer && myPlayer.chips < roomData.minBet ? (
                      <button
                        onClick={handleReloadChips}
                        className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-western text-lg tracking-wider flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Ricarica
                      </button>
                    ) : (
                      <button
                        onClick={handlePlaceBetAndDeal}
                        className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-black font-western text-xl tracking-wider shadow-lg hover:brightness-110 transition"
                      >
                        Inizia
                      </button>
                    )}
                  </div>
                </div>
              )}

              {roomData.phase === 'playing' && (
                <div className={`grid gap-2 ${canSplitHand(myPlayer) ? 'grid-cols-4' : 'grid-cols-3'}`}>
                  <button
                    onClick={handleHit}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition"
                  >
                    Carta
                  </button>
                  <button
                    onClick={handleStand}
                    className="py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-sm transition"
                  >
                    Stai
                  </button>
                  <button
                    onClick={handleDouble}
                    disabled={!myPlayer || myPlayer.isSplit || myPlayer.hand.length !== 2 || myPlayer.chips < myPlayer.bet}
                    className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-bold text-sm transition"
                  >
                    Raddoppia
                  </button>
                  {canSplitHand(myPlayer) && (
                    <button
                      onClick={handleSplit}
                      className="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition"
                    >
                      Dividi
                    </button>
                  )}
                </div>
              )}

              {roomData.phase === 'dealer' && (
                <div className="text-center py-2 text-amber-200 font-semibold text-sm animate-pulse">
                  Il banco sta giocando...
                </div>
              )}

              {roomData.phase === 'results' && (
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-bold">
                    {myPlayer?.lastNet > 0 ? (
                      <span className="text-emerald-400">Hai vinto +${myPlayer.lastNet}!</span>
                    ) : myPlayer?.lastNet < 0 ? (
                      <span className="text-red-400">Hai perso -${Math.abs(myPlayer.lastNet)}</span>
                    ) : (
                      <span className="text-amber-200">Pareggio (Push)</span>
                    )}
                  </div>
                  <button
                    onClick={handleNewRound}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-black font-western text-lg tracking-wider hover:brightness-110 transition"
                  >
                    Nuova Mano
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* MODALE MENU DI PAUSA (STILE RDR2) */}
      {pauseOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#140e0b] border border-red-900/70 rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col sm:flex-row min-h-[420px]">
            {/* COLONNA SINISTRA */}
            <div className="sm:w-52 bg-black/60 border-b sm:border-b-0 sm:border-r border-amber-900/40 p-4 flex flex-col gap-1">
              <div className="flex items-center justify-between mb-3">
                <span className="font-western text-2xl text-amber-400 tracking-wider">PAUSA</span>
                <button
                  onClick={() => setPauseOpen(false)}
                  className="text-amber-200/70 hover:text-amber-400 sm:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={() => setPauseOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold text-amber-100 hover:bg-white/5 transition"
              >
                <Play className="w-4 h-4 text-amber-400" />
                Riprendi
              </button>

              <button
                onClick={() => setPauseTab('leaderboard')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold transition border-l-2 ${
                  pauseTab === 'leaderboard'
                    ? 'bg-red-950/60 border-red-500 text-amber-300'
                    : 'border-transparent text-amber-100/80 hover:bg-white/5'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                Classifica
              </button>

              <button
                onClick={() => setPauseTab('invite')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold transition border-l-2 ${
                  pauseTab === 'invite'
                    ? 'bg-red-950/60 border-red-500 text-amber-300'
                    : 'border-transparent text-amber-100/80 hover:bg-white/5'
                }`}
              >
                <Users className="w-4 h-4 text-amber-400" />
                Invita Amici
              </button>

              <button
                onClick={() => setPauseTab('settings')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold transition border-l-2 ${
                  pauseTab === 'settings'
                    ? 'bg-red-950/60 border-red-500 text-amber-300'
                    : 'border-transparent text-amber-100/80 hover:bg-white/5'
                }`}
              >
                <Settings className="w-4 h-4 text-amber-400" />
                Impostazioni
              </button>

              <button
                onClick={() => setPauseTab('rules')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold transition border-l-2 ${
                  pauseTab === 'rules'
                    ? 'bg-red-950/60 border-red-500 text-amber-300'
                    : 'border-transparent text-amber-100/80 hover:bg-white/5'
                }`}
              >
                <BookOpen className="w-4 h-4 text-amber-400" />
                Regole
              </button>

              <button
                onClick={() => {
                  setPauseOpen(false);
                  setRoomData(null);
                }}
                className="mt-auto flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm font-semibold text-red-400 hover:bg-red-950/40 transition"
              >
                <LogOut className="w-4 h-4" />
                Abbandona
              </button>
            </div>

            {/* PANNELLO DESTRO */}
            <div className="flex-1 p-5 relative overflow-y-auto">
              <button
                onClick={() => setPauseOpen(false)}
                className="hidden sm:block absolute top-4 right-4 text-amber-200/60 hover:text-amber-400"
              >
                <X className="w-5 h-5" />
              </button>

              {pauseTab === 'leaderboard' && (
                <div>
                  <h2 className="font-western text-2xl text-amber-400 mb-1">Classifica Storica</h2>
                  <p className="text-xs text-amber-200/60 mb-4">
                    Guadagni e perdite totali memorizzati di sempre.
                  </p>
                  {globalLeaderboard.length === 0 ? (
                    <div className="text-sm text-amber-100/60 italic py-6 text-center">
                      Nessuna mano registrata ancora. Gioca la tua prima mano!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {globalLeaderboard.map((entry, idx) => {
                        const net = entry.totalNet || 0;
                        return (
                          <div
                            key={entry.id || entry.name}
                            className="flex items-center justify-between bg-black/50 border border-amber-900/50 rounded-xl px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-6 text-center font-western text-lg ${
                                  idx === 0
                                    ? 'text-amber-400'
                                    : idx === 1
                                    ? 'text-stone-300'
                                    : idx === 2
                                    ? 'text-amber-700'
                                    : 'text-amber-100/50'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                              <div>
                                <div className="text-sm font-bold text-amber-50">{entry.name}</div>
                                <div className="text-[11px] text-amber-200/60">
                                  {entry.handsPlayed || 0} mani giocate
                                </div>
                              </div>
                            </div>
                            <div
                              className={`text-sm font-extrabold ${
                                net > 0
                                  ? 'text-emerald-400'
                                  : net < 0
                                  ? 'text-red-400'
                                  : 'text-amber-100/70'
                              }`}
                            >
                              {net > 0 ? `+$${net}` : net < 0 ? `-$${Math.abs(net)}` : '$0'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {pauseTab === 'invite' && (
                <div className="space-y-4">
                  <h2 className="font-western text-2xl text-amber-400">Invita Amici</h2>
                  <div className="bg-black/60 border border-amber-800/60 rounded-xl p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-amber-200/70 mb-1">
                      Codice Stanza
                    </div>
                    <div className="font-western text-4xl text-amber-300 tracking-[0.2em]">
                      {roomCode}
                    </div>
                  </div>
                  <button
                    onClick={handleCopyInviteLink}
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-400 transition"
                  >
                    {copiedInvite ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedInvite ? 'Link copiato!' : 'Copia link di invito'}
                  </button>
                </div>
              )}

              {pauseTab === 'settings' && (
                <div className="space-y-4">
                  <h2 className="font-western text-2xl text-amber-400">Impostazioni Tavolo</h2>
                  <div>
                    <div className="text-xs text-amber-200/70 mb-1.5">Personalità del cowboy</div>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(COWBOY_PERSONALITIES).map(([key, obj]) => (
                        <button
                          key={key}
                          onClick={() => handleUpdateTableSettings({ personality: key })}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold border transition ${
                            roomData.personality === key
                              ? 'bg-amber-400 text-black border-amber-200'
                              : 'bg-black/50 text-amber-100 border-amber-900/60'
                          }`}
                        >
                          {obj.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-amber-200/70 mb-1.5">Puntata minima</div>
                    <div className="grid grid-cols-4 gap-2">
                      {MIN_BET_OPTIONS.map((val) => (
                        <button
                          key={val}
                          onClick={() => handleUpdateTableSettings({ minBet: val })}
                          className={`py-2 rounded-lg text-xs font-bold border transition ${
                            roomData.minBet === val
                              ? 'bg-emerald-600 text-white border-emerald-400'
                              : 'bg-black/50 text-amber-100 border-amber-900/60'
                          }`}
                        >
                          ${val}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {pauseTab === 'rules' && (
                <div className="space-y-3 text-sm text-amber-100/85">
                  <h2 className="font-western text-2xl text-amber-400">Regole Blackjack</h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>Avvicinati il più possibile a <strong>21</strong> senza sballare.</li>
                    <li>Il <strong>Blackjack</strong> (Asso + carta da 10) paga <strong>2:3</strong>.</li>
                    <li>Il banco scopre la carta coperta e pesca una carta alla volta fino ad almeno 17.</li>
                    <li>Puoi <strong>Raddoppiare</strong> la puntata sulle prime due carte ricevendo una sola carta extra.</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
