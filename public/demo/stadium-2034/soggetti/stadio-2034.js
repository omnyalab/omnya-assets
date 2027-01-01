// SOGGETTO · Stadio della finale 2034 a Riyadh (King Salman Stadium, progetto Populous, fine lavori prevista 2029).
// Misure vere con la fonte in LEGGIMI / note: 92.760 posti, 3 anelli con skybox in mezzo, cupola verde con oculo,
// facciata a spicchi "terra spaccata", nord di Riyadh accanto al King Abdulaziz Park. Pianta e altezza = STIME (~340 m, ~58 m).
// Per un altro stadio basta copiare questo file e cambiare i numeri.
import { costruisciStadio } from '../engine/kit/stadio-livelli.js';
import { seShape } from '../engine/kit/stadio.js';
import { rng, lerp, clamp, sePoint } from '../engine/kit/forme.js';

const ZONE = [   // arco = gradi del parametro della pianta (0 = +x, 90 = +z, 270 = -z)
  { nome: 'South End', arco: [340, 20], prezzo: 1400, pieno: 0.9 },
  { nome: 'South-East Corner', arco: [20, 55], prezzo: 1650, pieno: 0.88 },
  { nome: 'East Stand', arco: [55, 125], prezzo: 2400, pieno: 0.92 },
  { nome: 'North-East Corner', arco: [125, 160], prezzo: 1650, pieno: 0.87 },
  { nome: 'North End', arco: [160, 200], prezzo: 1400, esaurito: true },
  { nome: 'North-West Corner', arco: [200, 235], prezzo: 1800, pieno: 0.9 },
  { nome: 'West Stand', arco: [235, 305], prezzo: 2950, pieno: 0.9 },
  { nome: 'South-West Corner', arco: [305, 340], prezzo: 1800, pieno: 0.86 },
];

const QUOTA = 18;   // il campo è 16 m sotto la piazza (catino interrato): fuori lo stadio è alto ~57 m (STIMA, l'altezza non è pubblicata)
const MODELLO = {
  seme: 7, ombra: 300, larghezzaPosto: 0.472, quota: QUOTA, fondoFino: 82, skybox: { giorno: 0.9, sera: 1.5 }, fari: [0, 62, 0], interni: { fasci: false, ledPasso: 150, vuotoVicino: 1.7, vuotoDavanti: [3.2, 2.6], vuotoBox: [16, 9] },
  pianta: { a: 60, b: 41, n0: 5, n1: 3.3 },          // fronte della prima fila: campo 105x68 + fasce, poi sempre più tondo
  anelli: [   // d0 = distanza dalla pianta, y0 = altezza prima fila. Come nei render: anello basso grande, due livelli di skybox ravvicinati, anello alto ripido fino al LED
    // C = visuale sopra la testa davanti (Green Guide: 90 mm buono, 60 mm minimo), pendenza massima 35°
    { d0: 0, y0: 1.6, file: 31, prof: 0.8, C: 0.09, rakeMax: 34, passoCorridoi: 14 },
    { d0: 22, y0: 17.6, file: 8, prof: 0.85, C: 0.09, rakeMax: 35, passoCorridoi: 16, box: 5 },
    { d0: 27, y0: 26.8, file: 8, prof: 0.85, C: 0.09, rakeMax: 35, passoCorridoi: 16, box: 5 },
    { d0: 32, y0: 36.4, file: 36, prof: 0.85, C: 0.06, rakeMax: 35, passoCorridoi: 18, box: 6 },
  ],
  soffitto: 1.5,
  zone: ZONE,
  // tetto a 16 petali sui render Populous (20/11 sera): lastre beige in alto, spalla, verde ripido, prua a terra, fessure dorate
  tetto: { tipo: 'petali', n: 16, storto: 0, ingresso: { ang: Math.PI / 2, largo: 9, da: 70 }, quota: QUOTA, nRim: 5.5, nPiede: 2.3,
    dRim0: -8, dRim1: 6, hRim: 88, dSpalla: 84, hSpalla: 80, bomba: 1.9, hSottoRim: 80, hSottoFondo: 69, scuroFondo: 0.55, dSottoFondo: 62, dPiede: 156, hPiede: QUOTA + 3, prua: 16, punta: 11, salto: 3, ritiroPiede: 8, curva: 1.25,
    spessore: 6, righe: 4, lastrePerFila: 3, giunto: 0.6, righeSotto: 5, spessoreLastre: 1.1, alzaLastre: 1.4, inclina: 0.42, piegaAlta: 1.4, piega: 9, luceVerde: 0.18, lucePietra: 0.32, lingua: 0.18,
    petaliPietra: [], blocchiPetalo: 4, profBlocchi: 9, alzaBlocchi: 1.0, sopraBlocchi: 0.3, sottoBlocchi: 0.5, luceBlocchi: 0.35, camminamento: { da: 3, giu: 7, aTerra: true }, aiuole: 8, luceCammino: 1.6, luceAlta: 0.3, luceFronte: 0.9, luceFari: 5, vetrate: true, luceSoffitto: 0.05,
    fessIn: 2.2, fessMid: 4, fessOut: 16, fessPot: 1.1, luceFessure: 1.9, dTerra: 178, dFari: 61.6, hFari: 68.4 },
  colori: { pietra: '#c8a67f', pietraBlocchi: '#e4d2b6', pietraScura: '#4a3a2c', terra: '#b07a4e', terraScura: '#6f5440', verde: '#a9bd8c', fondo: '#8a6e50', fiancoAlto: '#b9a382', lucePietra: '#ffc890', luceVerde: '#d8a050', cemento: '#d8d2c8', fascia: '#39413b', posti: ['#1d7a46', '#1a6e3f', '#21874e', '#279553'], tettoSotto: '#cdbca4', oro: '#caa25c', oroLuce: '#ffb15a', anello: '#cdb699', luceCalda: '#ffcf8a' },
};

export default {
  id: 'stadio-2034', nome: 'Stadium 2034',
  valuta: 'SAR', seme: 21,
  colori: { scelta: '#ff7a12', sceltaChiara: '#ffb070', preso: '#9ea3a8', spento: '#2b4a37' },
  anelli: [{ per: 1, cat: 2 }, { per: 1.8, cat: 0 }, { per: 1.5, cat: 1 }, { per: 0.75, cat: 3 }],
  // categorie dei biglietti coi colori del logo 2034 (come le mappe dei biglietti della finale): la scelta si accende nel colore della sua categoria
  categorie: [{ nome: 'Category 1', colore: '#ef4b2b' }, { nome: 'Category 2', colore: '#a457b8' }, { nome: 'Category 3', colore: '#ffcb05' }, { nome: 'Category 4', colore: '#f7941d' }],
  oroVip: '#ff7a12',   // 22/11 Nico: le poltrone VIP si scelgono in arancione
  zone: ZONE,
  sempreLiberi: [[402, 22, 4], [102, 10, 8], [417, 20, 10], [114, 12, 9], [405, 18, 6], [104, 8, 6]],   // posti che restano liberi per i giri automatici
  vip: { blocco: 402, anello: 2, numero: 12, prezzo: 9500, oro: '#ff7a12', largo: 14, fuoriDist: 12.5, fuoriAlto: 2.75, fuoriTgtY: 2.0, fovFuori: 48,   /* camera messa sulla foto D approvata */ angolo: Math.PI * 1.5, vuoto: 28, guardaY: 9, fovSeduto: 56 },   // 20/11 Nico: box al centro della tribuna ovest, dritto sul lato lungo del campo; poltrone cognac sulla terrazza come nel render ufficiale   // box VIP sotto la balconata del blocco 202 (tribuna ovest, dove il progetto mette VIP e hospitality)
  // versione vera (?reale=1): le clip Kling 4.0 del giro A, una per volo, e il logo dell'evento in alto a destra solo in post
  reale: { cartella: 'assets/reale/stadio-2034/', intro: 'C1a', vipPoltrone: 'assets/reale/stadio-2034/vip_poltrone.json', vipPresi: ['F1', 'B2', 'F4', 'B5'], logo: null, percorso: { zona: 'West Stand', blocchi: [402, 102] }, clip: { 'mondo>zone': ['C1b'], 'zone>blocchi': ['C2'], 'blocchi>posti': ['C3', 'C6'], 'posti>dentro': ['C4', 'C7'], 'dentro>blocchi': ['C5'], 'dentro>vip': ['C8'], 'vip>dentro': ['C9'], 'dentro>booked': ['C10'] } },
  biglietto: { sopra: 'The Final 2034', nota: 'Concept by Omnya Lab', data: 'King Salman Stadium · Riyadh', stile: 1, logo: null, temaUI: true },
  modello: MODELLO,
  // paesaggio come nei render Populous: parco verde con sentieri accesi che curvano, padiglioni a cuneo col tetto verde,
  // campi d'allenamento, palazzetti dietro, metro sopraelevata che curva sullo sfondo, savana scura fino all'orizzonte (niente grattacieli)
  paesaggio: info => {
    const R = rng(11), T = MODELLO.tetto, P = MODELLO.pianta, piede = d => [P.a + d, P.b + d];
    const ring = (r0, n, amp, seed) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, rr = r0 * (1 + Math.sin(a * 3 + seed) * amp + Math.sin(a * 5 + seed * 2) * amp * 0.5); return [Math.cos(a) * rr * 1.06, Math.sin(a) * rr]; });
    // padiglioni a scheggia col tetto verde e la vetrata accesa, a gruppi, più fitti a destra (render al tramonto)
    // padiglioni a cuneo col tetto verde e la vetrata accesa, in un anello intorno allo stadio fra i viali
    const padiglioni = [];
    for (let k = 0; k < 16; k++) for (let j = 0; j < 2; j++) { const a = Math.PI / 2 + (k + 0.5) / 16 * Math.PI * 2 + (R() - 0.5) * 0.08, r = 330 + j * 120 + (R() - 0.5) * 40, x = Math.cos(a) * r * 1.06, z = Math.sin(a) * r;
      if (x > 420 && z > -260 && z < 300) continue; if (R() < 0.25) continue;
      padiglioni.push({ forma: R() < 0.25 ? 'tri' : 'cuneo', x, z, w: 46 + R() * 36 + j * 14, d: 26 + R() * 16, h: 8 + R() * 7, storto: (R() - 0.5) * 0.6, rot: Math.atan2(x, -z) }); }
    const sentieri = Array.from({ length: 6 }, (_, k) => { const a = (k + 0.5) / 12 * Math.PI * 2 + (R() - 0.5) * 0.3, w = (R() - 0.5) * 2.2;
      return { punti: [0, 1, 2, 3, 4].map(q => { const r = 250 + q * 130, b = a + Math.sin(q * 1.3 + k) * w * 0.35; return [Math.cos(b) * r * 1.06, Math.sin(b) * r]; }), largh: 5, lampioni: 22, colore: '#8a7c62', luceLarg: 0.45 }; });
    const trail = (x0, z0, n, seed) => { const pts = [[x0, z0]]; let a = R() * 6.28; for (let i = 1; i < n; i++) { a += (R() - 0.5) * 1.6; const [x, z] = pts[i - 1]; pts.push([x + Math.cos(a) * 70, z + Math.sin(a) * 70]); } return { punti: pts, largh: 3, lampioni: 24, colore: '#7d7058', luceLarg: 0.5 }; };
    return {
      seme: 3, lato: 3600, quota: QUOTA, luceStrade: 0.65, luceColore: '#ff9440',
      buco: seShape(P.a + 68, P.b + 68, P.n1, 256).getPoints(256).map(q => [q.x, -q.y]),
      verde: [{ x: 0, z: 120, rx: 900, rz: 820 }, { x: -1000, z: 380, rx: 640, rz: 460 }, { x: 600, z: -420, rx: 420, rz: 260 }],   // parco dello stadio + King Abdulaziz Park
      colori: { terra: [120, 108, 88], prato: [96, 132, 62], pratoScuro: [56, 86, 44], alberi: '#2d4a24', palme: '#4f7a3a', citta: ['#c9b89a', '#bfae92', '#d2c3a6', '#b5a283', '#a99779'], muri: '#4e4237' },
      alberi: 24000,
      strade: [
        { punti: ring(318, 10, 0.05, 1), chiusa: true, largh: 12, lampioni: 18, luce: false, colore: '#2e2b28' },
        { punti: ring(560, 12, 0.08, 4), chiusa: true, largh: 5, lampioni: 22, luceLarg: 0.35, colore: '#6d6350' },
        { punti: [[0, 236], [0, 600], [0, 1100], [0, 1700]], largh: 18, lampioni: 12, luceLarg: 0.9, colore: '#b9a888' },   // asse dritto dall'ingresso principale
        { punti: [[-1900, -1050], [-900, -980], [0, -1080], [700, -1260], [1300, -1600], [1800, -2100]], largh: 40, lampioni: 6, mezzeria: true },
        { punti: [[330, -60], [700, -200], [1100, -420], [1500, -520], [1900, -540]], largh: 18, lampioni: 6, mezzeria: true },
        { punti: [[-330, 40], [-700, 140], [-1100, 360], [-1500, 460]], largh: 12, lampioni: 8, colore: '#b8a98f' },
        ...sentieri,
        ...Array.from({ length: 16 }, (_, k) => { const a = Math.PI / 2 + k / 16 * Math.PI * 2; return { punti: [215, 330, 430].map(r => [Math.cos(a) * r * 1.06, Math.sin(a) * r]), largh: 10, lampioni: 10, colore: '#a89676', luceLarg: 0.5 }; }),   // viali dritti che continuano le fessure
        trail(-200, 420, 9, 1), trail(160, 480, 9, 2), trail(-420, 300, 8, 3), trail(380, 420, 8, 4), trail(-600, 120, 8, 6),
      ],
      piazze: [{ disegna(c, k, half) {   // piazza in pietra chiara intorno allo stadio
        const ringd = (d, col) => { const s = seShape(P.a + d, P.b + d, P.n1, 256).getPoints(256); c.beginPath(); s.forEach((q, i) => i ? c.lineTo((q.x + half) * k, (-q.y + half) * k) : c.moveTo((q.x + half) * k, (-q.y + half) * k)); c.closePath(); c.fillStyle = col; c.fill(); };
        ringd(T.dTerra + 4, '#3d4a2c'); ringd(T.dTerra - 14, '#4a4a34');
      }, luce(c, k2, half) {   // la piazza intorno ai petali è piena di luce calda
        const k = k2;
        const g = c.createRadialGradient(half * k, half * k, (P.a + T.dPiede - 10) * k, half * k, half * k, (P.a + T.dTerra + 40) * k); g.addColorStop(0, 'rgba(255,170,90,0.42)'); g.addColorStop(0.35, 'rgba(255,150,70,0.12)'); g.addColorStop(1, 'rgba(255,140,60,0)');
        c.fillStyle = g; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
        // il fondo delle 16 fessure è acceso d'oro (come nella zenitale ufficiale)
        const nR = d => lerp(T.nRim, T.nPiede, Math.pow(clamp((d - T.dRim0) / (T.dPiede - T.dRim0)), 0.6)), pt = (d, th) => sePoint(P.a + d, P.b + d, nR(d), th);
        c.fillStyle = 'rgba(255,160,70,0.7)';
        for (let k = 0; k < T.n; k++) { const th = T.ingresso.ang + k / T.n * Math.PI * 2, L = [], Rr = [];
          for (let q = 0; q <= 12; q++) { const d = lerp(60, T.dPiede + 24, q / 12), w = lerp(T.fessIn, T.fessOut, Math.pow(clamp((d - T.dRim1) / (T.dPiede - T.dRim1)), T.fessPot)) * 0.5 + (k ? 0 : T.ingresso.largo * 0.5), [x0, z0] = pt(d, th - 0.002), [x1, z1] = pt(d, th + 0.002), tx = x1 - x0, tz = z1 - z0, l = Math.hypot(tx, tz) || 1, [x, z] = pt(d, th);
            L.push([x - tx / l * w, z - tz / l * w]); Rr.push([x + tx / l * w, z + tz / l * w]); }
          c.beginPath(); [...L, ...Rr.reverse()].forEach(([x, z], i) => i ? c.lineTo((x + half) * k2, (z + half) * k2) : c.moveTo((x + half) * k2, (z + half) * k2)); c.closePath(); c.fill(); }
      } }],
      padiglioni,
      campi: [{ x: 560, z: 40, rot: -0.35, n: 2, m: 3 }, { x: -120, z: -470, rot: 0.08, n: 3, m: 1 }],
      capannoni: [{ x: 470, z: -400, w: 170, d: 95, h: 24, rot: -0.35 }, { x: 650, z: -300, w: 90, d: 70, h: 18, rot: -0.35, tetto: '#7a6a52' }, { x: -340, z: -460, w: 180, d: 46, h: 13, rot: 0.1 }],
      viadotto: { h: 15, largo: 11, punti: [[1900, 700], [1350, 380], [1000, 40], [860, -380], [900, -900], [1150, -1500], [1600, -2300]] },   // metro: entra da destra e curva verso l'orizzonte
      pannelli: [{ x: 1000, z: -620, w: 420, d: 220, rot: -0.3 }, { x: 760, z: -900, w: 300, d: 160, rot: -0.3 }],
      alberiSparsi: { n: 11000, da: 850, a: 3500, colore: '#2c3b22', forma: 'acacia' },
      luciSparse: { n: 900, da: 1300, a: 3400 },
      citta: { da: 1500, a: 3200, edifici: 0, torri: 0, h: [4, 9], luce: 0.3, lotti: 0 },
      vuoti: (x, z) => (x / ((P.a + T.dTerra + 30))) ** 2 + (z / ((P.b + T.dTerra + 30))) ** 2 < 1 || padiglioni.some(q => Math.hypot(q.x - x, q.z - z) < Math.max(q.w, q.d) * 0.7) || (x > 420 && x < 720 && z > -200 && z < 280),
    };
  },
  costruisci() { return costruisciStadio(this); },

  // luce: oro (tramonto), blu (dopo il tramonto, tutto acceso), giorno
  lookIniziale: 'sera',
  looks: {
    oro: { sole: { alt: 8, az: 112, colore: '#ffb26e', forza: 4.2, alone: '#ffad66' }, cielo: ['#3c5d93', '#e8b48a', '#ffd3a2'], amb: { cielo: '#a5b6d6', terra: '#6d5843', forza: 0.6, riflessi: 0.7 },
      nebbia: { colore: '#e9c4a1', densita: 0.00017 }, esposizione: 1.0, luci: 0.35, fari: 0, bloom: [0.18, 0.45, 0.9] },
    blu: { sole: { alt: -5, az: 112, colore: '#7d8fc4', forza: 0, alone: '#ff9a62', aloneK: 0.55 }, cielo: ['#0c1938', '#2b4b8c', '#d98f6a'], amb: { cielo: '#5b75b6', terra: '#2c2722', forza: 0.95, riflessi: 0.6 },
      nebbia: { colore: '#36456e', densita: 0.0003 }, esposizione: 1.1, luci: 0.7, fari: 110, bloom: [0.38, 0.22, 0.85] },
    sera: { sole: { alt: 3.5, az: 112, colore: '#ffac6e', forza: 2.2, alone: '#ffb27a', aloneK: 0.4 }, cielo: ['#0d1638', '#3f4a8e', '#c4a0bd'], orizzonte: 0.14, amb: { cielo: '#8a90a8', terra: '#4a3628', forza: 0.75, riflessi: 0.6 },
      nebbia: { colore: '#6a6488', densita: 0.00016, orizzonte: 1 }, esposizione: 1.1, luci: 0.85, fari: 170, bloom: [0.4, 0.35, 0.8] },
    giorno: { sole: { alt: 52, az: 140, colore: '#fff4e2', forza: 3.6, alone: '#fff2d6', aloneK: 0.5 }, cielo: ['#2f6fd4', '#8fb9ee', '#e7eef7'], amb: { cielo: '#bfd4f4', terra: '#7b6a55', forza: 0.75, riflessi: 0.8 },
      nebbia: { colore: '#d2e1f2', densita: 0.0002 }, esposizione: 1.0, luci: 0, fari: 0, bloom: [0.08, 0.3, 0.96] },
  },

  // 22/11 Nico (board, B): all'inizio le 5 strisce della finale con THE FINAL mentre si vola da fuori a sopra lo stadio (C1a, 73 fotogrammi),
  // poi la card centrale «Choose your seat / for the 2034 Final»; dopo il clic giù nell'oculo (C1b)
  intro: { ripresa: 'sopra', dur: 73 / 24, colori: ['#ef4b2b', '#a457b8', '#ffcb05', '#f7941d', '#1f9d55'], bottone: 'Find my seat', cardY: 0.6 },
  riprese: {
    mondo: { pos: [-150, 330, 1150], tgt: [0, 70, -200], fov: 32 },
    zoneDentro: true, viaZone: [0, 175, 70], viaBooked: 130,
    sopra: { pos: [-40, 430, 230], tgt: [0, 20, 0], fov: 40, dur: 3, dolce: true },   // 20/11 Nico: da fuori si arriva sopra lo stadio in 3 s (clip fatta al contrario: parte da sopra e va fuori, poi girata in post)
    booked: { pos: [-40, 430, 230], tgt: [0, 20, 0], fov: 40 },   // 20/11 Nico: alla fine si torna allo stadio da sopra, la stessa vista dell'inizio
    pianta: { pos: [0, 64, 8], tgt: [0, 0, 0], fov: 84, dur: 4, dolce: true, via: [0, 175, 16] },   // giù dritti dal centro dell'oculo, senza toccare il tetto   // dentro: sotto l'oculo, si vedono tutte le tribune (clip 2)
    altZona: 30, distBlocco: 24,
    // riprese ferme per le prove (?shot=)
    lato: { pos: [-420, 40, 120], tgt: [0, 26, 0], fov: 30 },
    dentro: { pos: [0, 38, 70], tgt: [0, 22, -70], fov: 60 },
  },

  // giro di Nico (20/11 sera): da fuori dritti dentro, tribuna, blocco, UN posto, ti siedi e vedi la partita, «Not satisfied?» un altro posto
  // (altra altezza), poi «Go VIP» nel box con le poltrone, conferma e si torna su sopra lo stadio con BOOKED
  livelli: [
    { id: 'mondo', tipo: 'mondo', titolo: () => ['The Final 2034', 'Choose your seat'], bottone: () => ({ testo: 'Choose your seat', id: 'avanti' }), volo: 4 },
    { id: 'tribuna', tipo: 'zone', titolo: () => ['Step 1 of 3', 'Choose your stand'], volo: 4 },
    { id: 'blocco', tipo: 'blocchi', titolo: st => ['Step 2 of 3', st.sel[1].z.nome], volo: 4 },
    { id: 'posti', tipo: 'posti', quanti: 1, subito: 0.7, nomi: ['Your seat'], titolo: st => ['Step 3 of 3', `${st.sel[2].B.nome} · pick your seat`], volo: 3 },
    { id: 'dentro', tipo: 'dentro', titolo: null, volo: 4,
      bottoni: st => st.vip.length ? [{ testo: 'Confirm', id: 'conferma' }] : [{ testo: 'Not satisfied? Another seat', id: 'altro', secondario: true }, { testo: 'Want more? Go VIP', id: 'vip' }] },
    { id: 'vip', tipo: 'vip', quanti: 1, subito: 0.7, titolo: () => ['VIP Box 12 · West Stand', 'Pick your VIP seat'], nomi: ['Your VIP seat'], volo: 4 },
    { id: 'booked', tipo: 'booked', titolo: null, volo: 4, bottone: () => ({ testo: 'Choose other seats', id: 'rifai' }) },
  ],
  entraNelPosto: { a: 1.8, b: 2.2, alto: 4.2 },   // la camera passa alta sopra le file (meno facce vicine)
  follaSempre: true,   // stadio pieno: la gente sta sui posti presi, i posti liberi si vedono vuoti

  // tre giri diversi per i tre video (A, B ai follower; C trial con un'altra entrata e un altro settore)
  // tre giri: A e B ai follower, C trial con un'altra luce e un altro settore (mai la stessa ripresa)
  giri: {
    A: { look: 'sera', passi: [{ pausa: 1.3 }, { bottone: 'avanti', dur: 0.8, clic: true }, { aspetta: 0.3 }, { zona: 'North End', dur: 0.6 }, { zona: 'East Stand', dur: 0.6 }, { zona: 'West Stand', dur: 0.7, clic: true },
      { aspetta: 0.3 }, { blocco: 403, dur: 0.5 }, { blocco: 402, dur: 0.5, clic: true }, { aspetta: 0.3 }, { posto: [22, 4], dur: 0.8, clic: true }, { aspetta: 2.2 }, { aspetta: 1.6 },
      { bottone: 'altro', dur: 0.7, clic: true }, { aspetta: 0.3 }, { blocco: 102, dur: 0.7, clic: true }, { aspetta: 0.3 }, { posto: [10, 8], dur: 0.8, clic: true }, { aspetta: 2.2 }, { aspetta: 1.6 },
      { bottone: 'vip', dur: 0.7, clic: true }, { aspetta: 0.4 }, { poltrona: 'F4', dur: 0.8, ferma: 1.1 }, { poltrona: 2, dur: 0.7, clic: true }, { aspetta: 2.2 }, { aspetta: 1.8 }, { bottone: 'conferma', dur: 0.7, clic: true }, { aspetta: 3.5 }, { aspetta: 3.4 }] },
    B: { look: 'sera', passi: [{ aspetta: 0.8 }, { bottone: 'avanti', dur: 0.6, clic: true }, { aspetta: 0.3 }, { zona: 'South End', dur: 0.6 }, { zona: 'East Stand', dur: 0.7, clic: true },
      { aspetta: 0.3 }, { blocco: 416, dur: 0.5 }, { blocco: 417, dur: 0.5, clic: true }, { aspetta: 0.3 }, { posto: [20, 10], dur: 0.8, clic: true }, { aspetta: 2.2 },
      { bottone: 'altro', dur: 0.7, clic: true }, { aspetta: 0.3 }, { blocco: 114, dur: 0.7, clic: true }, { aspetta: 0.3 }, { posto: [12, 9], dur: 0.8, clic: true }, { aspetta: 2.2 },
      { bottone: 'vip', dur: 0.7, clic: true }, { aspetta: 0.4 }, { poltrona: 2, dur: 0.8, clic: true }, { aspetta: 2.2 }, { bottone: 'conferma', dur: 0.7, clic: true }, { aspetta: 3.5 }] },
    C: { look: 'oro', passi: [{ aspetta: 0.8 }, { bottone: 'avanti', dur: 0.6, clic: true }, { aspetta: 0.3 }, { zona: 'West Stand', dur: 0.6 }, { zona: 'South-West Corner', dur: 0.7, clic: true },
      { aspetta: 0.3 }, { blocco: 406, dur: 0.5 }, { blocco: 405, dur: 0.5, clic: true }, { aspetta: 0.3 }, { posto: [18, 6], dur: 0.8, clic: true }, { aspetta: 2.2 },
      { bottone: 'altro', dur: 0.7, clic: true }, { aspetta: 0.3 }, { blocco: 104, dur: 0.7, clic: true }, { aspetta: 0.3 }, { posto: [8, 6], dur: 0.8, clic: true }, { aspetta: 2.2 },
      { bottone: 'vip', dur: 0.7, clic: true }, { aspetta: 0.4 }, { poltrona: 5, dur: 0.8, clic: true }, { aspetta: 2.2 }, { bottone: 'conferma', dur: 0.7, clic: true }, { aspetta: 3.5 }] },
  },
};
