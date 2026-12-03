/* Pannello Zyxel: stato della linea, conversazione e bande.
   Legge e comanda le entita' gia' esistenti, quindi non serve un'API a parte. */

const stile = `
  :host { display:block; padding:16px; }
  h1 { font-size:22px; font-weight:500; margin:0 0 16px; }
  h2 { font-size:16px; font-weight:500; margin:0 0 12px; }
  /* Le misure: una barra per ognuna, cosi' si capisce se il valore e' buono
     senza sapere a memoria cosa vuol dire -76 dBm. */
  .barre { margin-bottom:16px; }
  .misura + .misura { margin-top:13px; }
  .riga-misura { display:flex; justify-content:space-between; align-items:baseline;
                 font-size:13px; color:var(--secondary-text-color); margin-bottom:5px; }
  .riga-misura b { font-size:15px; font-weight:500; color:var(--primary-text-color); }
  .barra-m { height:8px; border-radius:999px; overflow:hidden;
             background:var(--divider-color,#e0e0e0); }
  .riempi { height:100%; width:0; border-radius:999px;
            transition:width .35s ease, background-color .35s ease; }
  .riquadrini { display:grid; gap:10px; margin-bottom:16px;
                grid-template-columns:repeat(auto-fit,minmax(112px,1fr)); }
  .riquadrino { background:var(--ha-card-background,var(--card-background-color,#fff));
                border-radius:12px; padding:10px 12px;
                box-shadow:var(--ha-card-box-shadow,0 2px 4px rgba(0,0,0,.08)); }
  .valorino { font-size:17px; font-weight:500; color:var(--primary-text-color);
              padding-top:2px; }
  .valorino.piccolo { font-size:13px; line-height:1.35; font-weight:400;
                      word-break:break-word; }
  .etichetta { font-size:13px; color:var(--secondary-text-color); }
  /* Riga minuta sotto al numero grosso: RSRQ e CQI accanto al SINR. */
  .sottovalore { font-size:12px; color:var(--secondary-text-color); margin-top:2px; }
  .sottovalore:empty { display:none; }
  .misura[hidden] { display:none; }
  /* La tavola e' fatta come la plancia del pannello hawatch: 24 passi di
     larghezza, ogni blocco ha il suo posto (x) e la sua larghezza (w), e sale
     finche' non trova qualcosa sopra. Trascinando, un fantasma segue il
     puntatore e gli altri si riassestano intanto. Stretta: tutto in colonna. */
  .tavola { position:relative; }
  .tavola > .blocco { position:absolute; box-sizing:border-box; margin:0;
                      overflow:hidden; }
  .tavola > .blocco.presa-in-mano { opacity:.4; }
  .fantasma { position:fixed; z-index:900; pointer-events:none; opacity:.95;
              border-radius:16px; overflow:hidden; margin:0; box-sizing:border-box;
              box-shadow:0 12px 30px rgba(0,0,0,.35); }
  /* Le maniglie: i bordi e gli angoli, come quelli di una finestra. */
  .presa { display:none; position:absolute; z-index:7; touch-action:none; }
  .radice.sistemando .presa { display:block; }
  .presa.e, .presa.w { top:34px; bottom:26px; width:12px; cursor:ew-resize; }
  .presa.e { right:0; } .presa.w { left:0; }
  .presa.s { left:26px; right:26px; bottom:0; height:12px; cursor:ns-resize; }
  .presa.se, .presa.sw { bottom:0; width:22px; height:22px; }
  .presa.se { right:0; cursor:nwse-resize;
              border-right:3px solid var(--accento,var(--primary-color,#03a9f4));
              border-bottom:3px solid var(--accento,var(--primary-color,#03a9f4));
              border-bottom-right-radius:12px; opacity:.75; }
  .presa.sw { left:0; cursor:nesw-resize; }
  /* Modo Sistema: contorno tratteggiato come nelle schede di Lovelace. */
  .attrezzo { font:inherit; font-size:12px; padding:5px 13px; border-radius:999px;
              cursor:pointer; border:1px solid var(--divider-color,#ddd);
              background:none; color:var(--secondary-text-color); }
  .attrezzo.acceso { border-color:transparent; color:var(--text-primary-color,#fff);
                     background:var(--accento,var(--primary-color,#03a9f4)); }
  .radice.sistemando { user-select:none; -webkit-user-select:none; }
  .radice.sistemando .blocco { cursor:grab; touch-action:none;
      outline:2px dashed var(--accento,var(--primary-color,#03a9f4));
      outline-offset:2px; }
  .scheda { background:var(--ha-card-background,var(--card-background-color,#fff));
            border-radius:12px; padding:16px;
            box-shadow:var(--ha-card-box-shadow,0 2px 4px rgba(0,0,0,.08)); }
  .conversazione { margin-bottom:16px; }
  .conversazione + .conversazione { border-top:1px solid var(--divider-color,#e0e0e0);
                                    padding-top:14px; }
  .capo { display:flex; align-items:center; justify-content:space-between; gap:10px;
          margin-bottom:8px; }
  .chi { font-size:14px; font-weight:500; color:var(--primary-text-color); }
  .nuovo { border-top:1px solid var(--divider-color,#e0e0e0); padding-top:14px;
           margin-top:16px; }
  .esito:empty { display:none; }
  .bolla { border-radius:14px; padding:10px 12px; margin-bottom:8px; max-width:86%; }
  .bolla.sinistra { background:var(--secondary-background-color,#f1f1f1); }
  .bolla.destra { background:var(--primary-color,#03a9f4); margin-left:auto; }
  .bolla.destra .mittente, .bolla.destra .corpo { color:var(--text-primary-color,#fff); }
  .mittente { font-size:12px; color:var(--secondary-text-color); margin-bottom:3px;
              display:flex; justify-content:space-between; gap:10px; align-items:center; }
  .corpo { font-size:14px; color:var(--primary-text-color); white-space:pre-wrap;
           word-break:break-word; }
  .cestino { background:none; border:none; cursor:pointer; color:inherit; opacity:.45;
             padding:0; line-height:0; --mdc-icon-size:17px; }
  .cestino:hover { opacity:1; }
  .barra { display:flex; align-items:flex-end; gap:8px; margin-top:14px; }
  .barra textarea { flex:1; min-height:42px; border-radius:22px; padding:11px 16px;
                    background:var(--secondary-background-color,#f1f1f1);
                    border:1px solid transparent; }
  .barra textarea:focus { outline:none; border-color:var(--primary-color,#03a9f4); }
  .tondo { flex:none; width:42px; height:42px; border-radius:50%; border:none;
           cursor:pointer; background:var(--primary-color,#03a9f4);
           color:var(--text-primary-color,#fff); display:flex; align-items:center;
           justify-content:center; --mdc-icon-size:20px; }
  .tondo:disabled { opacity:.5; cursor:default; }
  .pastiglie { display:flex; flex-wrap:wrap; gap:6px; }
  .pastiglia { font-size:13px; padding:6px 14px; border-radius:999px; cursor:pointer;
               border:1px solid var(--divider-color,#ddd); background:none;
               color:var(--secondary-text-color); }
  .pastiglia.accesa { border-color:transparent; background:var(--primary-color,#03a9f4);
                      color:var(--text-primary-color,#fff); }
  .pastiglia.accesa.nr { background:var(--success-color,#43a047); }
  .riga { display:flex; gap:10px; align-items:center; margin-bottom:12px; flex-wrap:wrap; }
  input[type=text], input[type=password], select, textarea {
      font:inherit; padding:9px 10px; border-radius:10px;
      border:1px solid var(--divider-color,#ccc);
      background:var(--card-background-color,#fff); color:var(--primary-text-color); }
  textarea { width:100%; box-sizing:border-box; min-height:58px; resize:vertical; }
  button.azione { font:inherit; padding:9px 16px; border-radius:10px; border:none;
                  cursor:pointer; background:var(--primary-color,#03a9f4);
                  color:var(--text-primary-color,#fff); }
  button.azione:disabled { opacity:.5; cursor:default; }
  .nota { font-size:12px; color:var(--secondary-text-color); margin-top:10px; }
  .vuoto { font-size:14px; color:var(--secondary-text-color); }
  .dettaglio { display:flex; justify-content:space-between; gap:12px; font-size:13px;
               color:var(--secondary-text-color); margin-bottom:4px; }
  .dettaglio b { font-weight:500; color:var(--primary-text-color); }
  .campo { display:flex; flex-direction:column; gap:5px; margin-bottom:10px; }
  .campo input { width:100%; box-sizing:border-box; padding:13px 14px;
                 border-radius:10px; font-size:15px; }
  .riga-int { display:flex; align-items:center; justify-content:space-between;
              gap:12px; margin-bottom:14px; }
  /* Interruttore disegnato a mano: la pastiglia non si capiva che fosse
     cliccabile, e <ha-switch> dentro uno shadow root non e' garantito. */
  .interruttore { position:relative; flex:none; width:42px; height:22px; padding:0;
                  border:none; border-radius:999px; cursor:pointer;
                  background:var(--switch-unchecked-track-color,#8d8d8d);
                  transition:background .2s; }
  .interruttore::after { content:''; position:absolute; top:2px; left:2px;
                         width:18px; height:18px; border-radius:50%;
                         background:#fff; transition:left .2s;
                         box-shadow:0 1px 3px rgba(0,0,0,.4); }
  .interruttore.acceso { background:var(--primary-color,#03a9f4); }
  .interruttore.acceso::after { left:22px; }
  .con-occhio { position:relative; }
  .con-occhio input { padding-right:48px; }
  .occhio { position:absolute; right:6px; top:50%; transform:translateY(-50%);
            background:none; border:none; cursor:pointer; padding:5px;
            line-height:0; color:var(--secondary-text-color); opacity:.7;
            --mdc-icon-size:24px; }
  .occhio:hover { opacity:1; }
  /* ---- Temi ------------------------------------------------------------- */
  /* Cinque vestiti alla Material 3 piu' il classico. La scelta sta nel
     localStorage del browser, quindi ognuno vede il suo. */
  .temi { display:flex; flex-wrap:wrap; gap:6px; margin:-8px 0 16px; }
  .tema { font:inherit; font-size:12px; padding:5px 13px; border-radius:999px;
          cursor:pointer; border:1px solid var(--divider-color,#ddd);
          background:none; color:var(--secondary-text-color); }
  .tema.acceso { border-color:transparent; background:var(--primary-text-color);
                 color:var(--card-background-color,#fff); }
  .ico { display:none; width:34px; height:34px; border-radius:999px; flex:none;
         align-items:center; justify-content:center; color:#fff;
         --mdc-icon-size:19px; }

  /* Fondo comune ai cinque temi: angoli morbidi e tinta d'accento. */
  .radice.m3 .scheda { border-radius:24px; }
  .radice.m3 .riquadrino { border-radius:18px; box-shadow:none; }
  .radice.m3 .bolla { border-radius:18px; }
  .radice.m3 input[type=text], .radice.m3 input[type=password],
  .radice.m3 select, .radice.m3 textarea, .radice.m3 .campo input { border-radius:14px; }
  .radice.m3 .barra textarea { border-radius:22px; }
  .radice.m3 button.azione { border-radius:999px; padding:10px 20px; }
  .radice.m3 .tondo, .radice.m3 button.azione, .radice.m3 .pastiglia.accesa,
  .radice.m3 .interruttore.acceso, .radice.m3 .bolla.destra { background:var(--accento); }
  .radice.m3 .pastiglia.accesa.nr { background:#1D9E75; }
  /* Le bolle ricevute: una velatura del colore del tema sopra il fondo della
     scheda, cosi' restano scure col tema scuro e chiare col tema chiaro.
     Se il browser non conosce color-mix resta il grigio di prima. */
  .radice.m3 .bolla.sinistra {
      background:color-mix(in srgb, var(--accento) 12%, var(--card-background-color,#fff)); }
  .radice.m3 .bolla.sinistra .corpo { color:var(--primary-text-color); }

  /* La scheda delle misure quando diventa un blocco pieno di colore. */
  .radice.pieno-misure .barre { background:var(--accento); }
  .radice.pieno-misure .riga-misura { color:rgba(255,255,255,.85); }
  .radice.pieno-misure .riga-misura b { color:#fff; }
  .radice.pieno-misure .sottovalore { color:rgba(255,255,255,.8); }
  .radice.pieno-misure .barra-m { background:rgba(255,255,255,.28); }
  .radice.pieno-misure .riempi { background:#fff !important; }

  /* Una tinta per ogni riquadrino, usata sia come fondo sia come cerchio. */
  .radice.m3 .riquadrino:nth-child(1) { --tinta:#378ADD; }
  .radice.m3 .riquadrino:nth-child(2) { --tinta:#1D9E75; }
  .radice.m3 .riquadrino:nth-child(3) { --tinta:#7F77DD; }
  .radice.m3 .riquadrino:nth-child(4) { --tinta:#D4537E; }
  .radice.m3 .riquadrino:nth-child(5) { --tinta:#D85A30; }
  .radice.m3 .riquadrino:nth-child(6) { --tinta:#639922; }
  .radice.m3 .riquadrino:nth-child(7) { --tinta:#185FA5; }
  .radice.m3 .riquadrino:nth-child(8) { --tinta:#5F5E5A; }
  .radice.pieni .riquadrino { background:var(--tinta); }
  .radice.pieni .riquadrino .etichetta,
  .radice.pieni .riquadrino .valorino { color:#fff; }

  /* 1 - Tonale: tre blocchi pieni in cima, quattro colonne di riquadri. */
  .radice[data-tema="1"] .barre { background:none; box-shadow:none; padding:0;
      display:grid; gap:10px; grid-template-columns:1.5fr 1fr 1fr; }
  @media (max-width:780px) { .radice[data-tema="1"] .barre { grid-template-columns:1fr; } }
  .radice[data-tema="1"] .misura { margin:0; border-radius:24px; padding:14px 16px;
      background:#534AB7; }
  .radice[data-tema="1"] .misura:nth-child(2) { background:#1D9E75; }
  .radice[data-tema="1"] .misura:nth-child(3) { background:#BA7517; }
  .radice[data-tema="1"] .riga-misura { flex-direction:column; align-items:flex-start;
      gap:1px; color:rgba(255,255,255,.85); }
  .radice[data-tema="1"] .riga-misura b { color:#fff; font-size:27px; }
  .radice[data-tema="1"] .sottovalore { color:rgba(255,255,255,.8); }
  .radice[data-tema="1"] .barra-m { background:rgba(255,255,255,.28); }
  .radice[data-tema="1"] .riempi { background:#fff !important; }
  .radice[data-tema="1"] .riquadrini { grid-template-columns:repeat(4,1fr); }

  /* 2 - Elenco: un blocco verde in cima e i dati come righe con il cerchio. */
  .radice[data-tema="2"] .riquadrini { grid-template-columns:1fr; gap:0; padding:2px 16px;
      background:var(--ha-card-background,var(--card-background-color,#fff));
      border-radius:24px; box-shadow:var(--ha-card-box-shadow,0 2px 4px rgba(0,0,0,.08)); }
  .radice[data-tema="2"] .riquadrino { display:flex; align-items:center; gap:12px;
      background:none; padding:9px 0; border-radius:0;
      border-bottom:1px solid var(--divider-color,#e0e0e0); }
  .radice[data-tema="2"] .riquadrino:nth-last-child(4) { border-bottom:none; }
  .radice[data-tema="2"] .ico { display:flex; background:var(--tinta); }
  .radice[data-tema="2"] .testo { flex:1; display:flex; align-items:center;
      justify-content:space-between; gap:12px; }
  .radice[data-tema="2"] .riquadrino .etichetta { font-size:14px;
      color:var(--primary-text-color); }
  .radice[data-tema="2"] .valorino { font-size:14px; font-weight:400; padding:0;
      text-align:right; color:var(--secondary-text-color); }

  /* 3 - Bento: riquadri di misure diverse, incastrati. */
  .radice[data-tema="3"] .riquadrini { grid-template-columns:repeat(4,1fr); }
  .radice[data-tema="3"] .riquadrino { padding:14px 16px; }
  .radice[data-tema="3"] .riquadrino:nth-child(1),
  .radice[data-tema="3"] .riquadrino:nth-child(3),
  .radice[data-tema="3"] .riquadrino:nth-child(8) { grid-column:span 2; }
  @media (max-width:780px) { .radice[data-tema="3"] .riquadrini { grid-template-columns:repeat(2,1fr); } }

  /* 4 - Pillole: i dati diventano confetti in fila. */
  .radice[data-tema="4"] .riquadrini { display:flex; flex-wrap:wrap; gap:8px; }
  .radice[data-tema="4"] .riquadrino { display:flex; align-items:baseline; gap:7px;
      border-radius:999px; padding:8px 16px; }
  .radice[data-tema="4"] .testo { display:flex; align-items:baseline; gap:7px; }
  .radice[data-tema="4"] .riquadrino .etichetta { font-size:13px; }
  .radice[data-tema="4"] .valorino, .radice[data-tema="4"] .valorino.piccolo {
      font-size:13px; font-weight:500; padding:0; }

  /* 5 - Avatar: cerchio dentro ogni riquadro, e le schede passano a sinistra. */
  .radice[data-tema="5"] .riquadrini { grid-template-columns:repeat(auto-fit,minmax(158px,1fr)); }
  .radice[data-tema="5"] .riquadrino { display:flex; align-items:center; gap:11px; }
  .radice[data-tema="5"] .ico { display:flex; background:rgba(255,255,255,.26);
      width:32px; height:32px; }
`;

/* La tavola: 12 colonne, righe da 20px (spazio compreso). Le altezze dei
   blocchi di solito se le misura da solo sul contenuto; appena uno lo
   ridimensiono a mano, quella altezza resta com'e' l'ho lasciata. */
const PASSI = 24;
const SPAZIO = 16;
const STRETTA = 776;
const FABBRICA = [
  { k: "misure", x: 0, w: 24 },
  { k: "dati", x: 0, w: 24 },
  { k: "messaggi", x: 0, w: 14 },
  { k: "bande", x: 14, w: 10 },
  { k: "wifi", x: 14, w: 10 },
];

class PannelloZyxel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._disegnato = false;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._disegnato) {
      this._costruisci();
      this._disegnato = true;
    }
    this._aggiorna();
  }

  /* --- ricerca delle entita' -------------------------------------------- */

  _trova(prefisso, pezzo) {
    const stati = this._hass ? this._hass.states : {};
    return Object.keys(stati).filter(
      (id) => id.startsWith(prefisso) && id.includes("zyxel") && id.includes(pezzo)
    );
  }

  _uno(prefisso, pezzo) {
    const trovati = this._trova(prefisso, pezzo);
    return trovati.length ? this._hass.states[trovati[0]] : null;
  }

  _stato(prefisso, pezzo, ripiego) {
    const ent = this._uno(prefisso, pezzo);
    return ent && ent.state !== "unknown" && ent.state !== "unavailable"
      ? ent.state
      : ripiego;
  }

  /* --- struttura --------------------------------------------------------- */

  _costruisci() {
    const radice = document.createElement("div");
    radice.className = "radice";
    radice.innerHTML = `
      <style>${stile}</style>
      <h1>Zyxel</h1>
      <div class="temi" id="temi">
        <button class="tema" data-t="0">Classico</button>
        <button class="tema" data-t="1">Tonale</button>
        <button class="tema" data-t="2">Elenco</button>
        <button class="tema" data-t="3">Bento</button>
        <button class="tema" data-t="4">Pillole</button>
        <button class="tema" data-t="5">Avatar</button>
        <button class="attrezzo" id="sistema">Sistema</button>
        <button class="attrezzo" id="ripristina" hidden>Rimetti com'era</button>
      </div>
      <div class="tavola" id="tavola">
      <section class="blocco scheda barre" data-b="misure">
        <div class="misura">
          <div class="riga-misura"><span>Segnale LTE</span><b id="val-rsrp">—</b></div>
          <div class="barra-m"><div class="riempi" id="bar-rsrp"></div></div>
        </div>
        <div class="misura" id="misura-5g" hidden>
          <div class="riga-misura"><span>Portante 5G</span><b id="val-nsa">—</b></div>
          <div class="barra-m"><div class="riempi" id="bar-nsa"></div></div>
        </div>
        <div class="misura">
          <div class="riga-misura"><span>Qualit&agrave; (SINR)</span><b id="val-sinr">—</b></div>
          <div class="barra-m"><div class="riempi" id="bar-sinr"></div></div>
          <div class="sottovalore" id="qualita-extra"></div>
        </div>
      <i class="presa w"></i><i class="presa e"></i><i class="presa s"></i><i class="presa sw"></i><i class="presa se"></i></section>
      <section class="blocco riquadrini" data-b="dati">
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:antenna"></ha-icon>
          <div class="testo"><div class="etichetta">Banda</div>
          <div class="valorino" id="banda">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:broadcast"></ha-icon>
          <div class="testo"><div class="etichetta">Rete</div>
          <div class="valorino piccolo" id="rete">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:layers-triple"></ha-icon>
          <div class="testo"><div class="etichetta">Aggregazione</div>
          <div class="valorino piccolo" id="ca">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:map-marker-radius"></ha-icon>
          <div class="testo"><div class="etichetta">Cella (PCI)</div>
          <div class="valorino" id="pci">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:tune"></ha-icon>
          <div class="testo"><div class="etichetta">Canale</div>
          <div class="valorino" id="rfcn">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:laptop"></ha-icon>
          <div class="testo"><div class="etichetta">Dispositivi</div>
          <div class="valorino" id="clienti">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:memory"></ha-icon>
          <div class="testo"><div class="etichetta">Memoria</div>
          <div class="valorino" id="memoria">—</div></div></div>
        <div class="riquadrino"><ha-icon class="ico" icon="mdi:clock-outline"></ha-icon>
          <div class="testo"><div class="etichetta">Acceso da</div>
          <div class="valorino piccolo" id="acceso">—</div></div></div>
      <i class="presa w"></i><i class="presa e"></i><i class="presa s"></i><i class="presa sw"></i><i class="presa se"></i></section>
      <section class="blocco scheda" data-b="messaggi">
          <h2>Messaggi</h2>
          <div id="elenco"><div class="vuoto">Nessun messaggio.</div></div>
          <div class="nuovo">
            <div class="etichetta" style="margin-bottom:8px">Nuovo messaggio</div>
            <div class="riga">
              <input type="text" id="numero" placeholder="+39..." style="flex:1">
            </div>
            <div class="barra" style="margin-top:8px">
              <textarea id="testo" placeholder="Scrivi un messaggio" rows="1"></textarea>
              <button class="tondo" id="invia" aria-label="Invia">
                <ha-icon icon="mdi:send"></ha-icon>
              </button>
            </div>
            <div class="nota" id="esito"></div>
          </div>
        <i class="presa w"></i><i class="presa e"></i><i class="presa s"></i><i class="presa sw"></i><i class="presa se"></i></section>
        <section class="blocco scheda" data-b="bande">
          <h2>Bande</h2>
          <div class="riga">
            <span class="etichetta">Tecnologia</span>
            <select id="tecnologia"></select>
          </div>
          <div class="riga">
            <button class="pastiglia" id="auto">Selezione automatica</button>
          </div>
          <div class="pastiglie" id="bande"></div>
          <div class="nota">Le blu sono 4G, le verdi 5G. L'ultima banda accesa non si
            puo' spegnere: resteresti senza linea.</div>
        <i class="presa w"></i><i class="presa e"></i><i class="presa s"></i><i class="presa sw"></i><i class="presa se"></i></section>
        <section class="blocco scheda" data-b="wifi" id="scheda-wifi" hidden>
          <h2>Wi-Fi del router</h2>
          <div class="riga-int">
            <span>Radio Wi-Fi <span class="etichetta" id="wifi-stato"></span></span>
            <button class="interruttore" id="wifi-radio" role="switch"
                    aria-label="Accendi o spegni il Wi-Fi"></button>
          </div>
          <div class="dettaglio"><span>Banda</span><b id="wifi-banda">—</b></div>
          <div class="dettaglio"><span>Canale</span><b id="wifi-canale">—</b></div>
          <div class="dettaglio"><span>Sicurezza</span><b id="wifi-sicurezza">—</b></div>
          <div style="border-top:1px solid var(--divider-color,#e0e0e0);
                      margin:14px 0 12px"></div>
          <div class="campo">
            <span class="etichetta">Nome rete (SSID)</span>
            <input type="text" id="wifi-nome" autocomplete="off">
          </div>
          <div class="campo">
            <span class="etichetta">Password</span>
            <div class="con-occhio">
              <input type="password" id="wifi-password" autocomplete="new-password"
                     placeholder="almeno 8 caratteri">
              <button class="occhio" id="wifi-occhio" aria-label="Mostra la password">
                <ha-icon icon="mdi:eye-outline"></ha-icon>
              </button>
            </div>
          </div>
          <button class="azione" id="wifi-salva">Salva</button>
          <div class="nota" id="wifi-esito">Al salvataggio la rete si riavvia: i
            dispositivi collegati si staccano e devono riconnettersi.</div>
        <i class="presa w"></i><i class="presa e"></i><i class="presa s"></i><i class="presa sw"></i><i class="presa se"></i></section>
      </div>`;
    this.shadowRoot.appendChild(radice);

    this.shadowRoot.getElementById("temi").addEventListener("click", (e) => {
      const bottone = e.target.closest(".tema");
      if (bottone) this._tema(bottone.dataset.t);
    });
    this.shadowRoot.getElementById("sistema").addEventListener("click", () =>
      this._sistema(!this._sistemando)
    );
    this.shadowRoot.getElementById("ripristina").addEventListener("click", () =>
      this._ripristina()
    );
    radice.addEventListener("pointerdown", (e) => this._giu(e));
    radice.addEventListener("dblclick", (e) => this._automatica(e));
    this._suFinestra = () => this._ridisegna();
    window.addEventListener("resize", this._suFinestra);
    if (window.ResizeObserver) {
      this._guardia = new ResizeObserver(() => {
        this._ridisegna();
      });
      this._guardia.observe(this.shadowRoot.getElementById("tavola"));
      this.shadowRoot.querySelectorAll(".blocco").forEach((b) =>
        this._guardia.observe(b)
      );
    }
    let scelto = "1";
    try {
      scelto = localStorage.getItem("zyxel-tema") || "1";
    } catch (err) {
      /* niente localStorage: si parte dal primo tema */
    }
    this._tema(scelto);
    this._caricaPiano();

    this.shadowRoot.getElementById("invia").addEventListener("click", () => this._invia());
    this.shadowRoot.getElementById("tecnologia").addEventListener("change", (e) => {
      const ent = this._uno("select.", "tecnologia");
      if (ent)
        this._hass.callService("select", "select_option", {
          entity_id: ent.entity_id,
          option: e.target.value,
        });
    });
    this.shadowRoot.getElementById("wifi-radio").addEventListener("click", () => {
      const ent = this._uno("switch.", "wi_fi");
      if (!ent) return;
      this._hass.callService("switch", ent.state === "on" ? "turn_off" : "turn_on", {
        entity_id: ent.entity_id,
      });
    });
    this.shadowRoot.getElementById("wifi-occhio").addEventListener("click", () => {
      const campo = this.shadowRoot.getElementById("wifi-password");
      const nascosta = campo.type === "password";
      campo.type = nascosta ? "text" : "password";
      this.shadowRoot
        .getElementById("wifi-occhio")
        .firstElementChild.setAttribute(
          "icon",
          nascosta ? "mdi:eye-off-outline" : "mdi:eye-outline"
        );
      campo.focus();
    });
    this.shadowRoot
      .getElementById("wifi-salva")
      .addEventListener("click", () => this._salvaWifi());
    this.shadowRoot.getElementById("auto").addEventListener("click", () => {
      const ent = this._uno("switch.", "selezione_banda_automatica");
      if (!ent) return;
      this._hass.callService("switch", ent.state === "on" ? "turn_off" : "turn_on", {
        entity_id: ent.entity_id,
      });
    });
  }

  /* Applica un tema: 0 e' il vecchio aspetto, 1-5 i cinque Material 3.
     "pieni" colora i riquadrini, "pieno-misure" la scheda delle barre. */
  _tema(n) {
    const radice = this.shadowRoot.querySelector(".radice");
    radice.dataset.tema = n;
    radice.classList.toggle("m3", n !== "0");
    radice.classList.toggle("pieni", ["1", "3", "4", "5"].indexOf(n) >= 0);
    radice.classList.toggle("pieno-misure", ["2", "3", "4", "5"].indexOf(n) >= 0);
    radice.style.setProperty(
      "--accento",
      { "1": "#534AB7", "2": "#1D9E75", "3": "#534AB7", "4": "#185FA5", "5": "#D4537E" }[n] ||
        "var(--primary-color,#03a9f4)"
    );
    this.shadowRoot.querySelectorAll(".tema").forEach((b) => {
      b.classList.toggle("acceso", b.dataset.t === n);
    });
    this._ridisegna();
    try {
      localStorage.setItem("zyxel-tema", n);
    } catch (err) {
      /* se il browser non salva, pazienza: vale per questa visita */
    }
  }

  /* --- la tavola, come la plancia di hawatch ----------------------------- */

  _blocco(quale) {
    return this.shadowRoot.querySelector('.blocco[data-b="' + quale + '"]');
  }

  /* La disposizione: quella salvata, completata con quella di fabbrica. */
  _tabella() {
    const quali = FABBRICA.map((c) => c.k);
    const mia = (this._salvata || []).filter((c) => quali.indexOf(c.k) >= 0);
    const fuori = FABBRICA.filter((c) => !mia.some((q) => q.k === c.k));
    return mia.concat(fuori.map((c) => ({ k: c.k, x: c.x, w: c.w })))
      .map((c) => ({ k: c.k, x: c.x, w: c.w }));
  }

  _caricaPiano() {
    let salvato = null;
    try {
      salvato = JSON.parse(localStorage.getItem("zyxel-tavola") || "null");
    } catch (err) {
      /* niente localStorage: si parte dalla disposizione di fabbrica */
    }
    this._salvata = (salvato && salvato.board) || null;
    this._misure = (salvato && salvato.misure) || {};
    this._bd = null;
    this._ridisegna();
  }

  _salvaPiano(b) {
    if (b) this._salvata = b.map((c) => ({ k: c.k, x: c.x, w: c.w }));
    this._bd = null;
    this._pack();
    try {
      localStorage.setItem(
        "zyxel-tavola",
        JSON.stringify({ board: this._salvata, misure: this._misure })
      );
    } catch (err) {
      /* vale per questa visita */
    }
  }

  _ripristina() {
    try {
      localStorage.removeItem("zyxel-tavola");
    } catch (err) {
      /* niente da togliere */
    }
    this.shadowRoot.querySelectorAll(".blocco").forEach((el) => {
      el.style.zoom = "";
      el.style.height = "";
    });
    this._caricaPiano();
  }

  _sistema(acceso) {
    this._sistemando = acceso;
    this.shadowRoot.querySelector(".radice").classList.toggle("sistemando", acceso);
    const bottone = this.shadowRoot.getElementById("sistema");
    bottone.classList.toggle("acceso", acceso);
    bottone.textContent = acceso ? "Fatto" : "Sistema";
    this.shadowRoot.getElementById("ripristina").hidden = !acceso;
  }

  _ridisegna() {
    cancelAnimationFrame(this._attesa);
    this._attesa = requestAnimationFrame(() => this._pack());
  }

  /* Altezza e larghezza di un blocco. Se gli ho dato un'altezza e il contenuto
     non ci sta, rimpicciolisco tutto con lo zoom. Lo zoom pero' stringe anche
     la larghezza e sposta il blocco, quindi larghezza, left e top vanno divisi
     per la scala. Torna l'altezza vera in pixel e la scala usata. */
  _alza(el, quale, larga) {
    const voluta = this._misure[quale];
    el.style.zoom = "";
    el.style.width = Math.round(larga) + "px";
    el.style.height = "auto";
    if (!voluta) return { h: el.getBoundingClientRect().height, z: 1 };
    el.style.height = voluta + "px";
    let scala = 1;
    for (let giro = 0; giro < 4; giro++) {
      const dentro = el.clientHeight;
      const serve = el.scrollHeight;
      if (!serve || serve <= dentro + 1) break;
      scala = Math.max(0.35, (scala * dentro) / serve);
      el.style.zoom = String(scala);
      el.style.width = Math.round(larga / scala) + "px";
      el.style.height = Math.round(voluta / scala) + "px";
      if (scala <= 0.35) break;
    }
    return { h: voluta, z: scala };
  }

  /* Mette i blocchi al loro posto: prima ognuno prende la sua larghezza e la
     sua altezza, poi sale finche' non trova qualcosa sopra di se'. */
  _pack(b) {
    const el = this.shadowRoot.getElementById("tavola");
    const W = el ? el.clientWidth : 0;
    if (!W) return null;
    b = b || this._bd || this._tabella();
    const una = W < STRETTA;
    const u = (W + SPAZIO) / PASSI;
    const cielo = [];
    for (let i = 0; i < PASSI; i++) cielo.push(0);
    const schede = {};
    Array.from(el.children).forEach((c) => {
      if (c.dataset && c.dataset.b) schede[c.dataset.b] = c;
    });
    b = b.filter((c) => schede[c.k] && !schede[c.k].hidden);
    const prese = b.map((c) =>
      this._alza(schede[c.k], c.k, una ? W : c.w * u - SPAZIO)
    );
    prese.forEach((m, i) => {
      const c = b[i];
      const x0 = una ? 0 : c.x;
      const x1 = una ? PASSI : c.x + c.w;
      c.h = m.h;
      c.y = Math.max.apply(null, cielo.slice(x0, x1));
      cielo.fill(c.y + c.h + SPAZIO, x0, x1);
      const st = schede[c.k].style;
      st.left = Math.round((una ? 0 : c.x * u) / m.z) + "px";
      st.top = Math.round(c.y / m.z) + "px";
    });
    el.style.height = Math.max(0, Math.max.apply(null, cielo) - SPAZIO) + "px";
    return { b: b, u: u, una: una, W: W, min: Math.ceil((260 + SPAZIO) / u) };
  }

  /* --- prendere, spostare, ridimensionare -------------------------------- */

  _giu(e) {
    if (!this._sistemando || !e.target.closest) return;
    const blocco = e.target.closest(".blocco");
    if (!blocco) return;
    const presa = e.target.closest(".presa");
    e.preventDefault();
    if (presa) this._ridimensiona(e, presa, blocco);
    else this._trascina(e, blocco);
  }

  /* Il blocco segue il puntatore con un fantasma; quello vero resta sbiadito
     al suo posto e gli altri si spostano intanto. */
  _trascina(e, src) {
    const P = this._pack();
    if (!P) return;
    const bordi = src.getBoundingClientRect();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const g = {
      k: src.dataset.b,
      dx: Math.min(x0 - bordi.left, bordi.width),
      dy: y0 - bordi.top,
      b: null,
      fantasma: null,
    };
    src.classList.add("presa-in-mano");
    const muovi = (ev) => {
      if (!g.fantasma && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!g.fantasma) {
        const copia = src.cloneNode(true);
        copia.classList.remove("presa-in-mano");
        copia.classList.add("fantasma");
        copia.removeAttribute("id");
        copia.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
        copia.style.zoom = "";
        copia.style.width = bordi.width + "px";
        copia.style.height = bordi.height + "px";
        this.shadowRoot.querySelector(".radice").appendChild(copia);
        g.fantasma = copia;
      }
      g.fantasma.style.left = ev.clientX - g.dx + "px";
      g.fantasma.style.top = ev.clientY - g.dy + "px";
      const o = src.parentElement.getBoundingClientRect();
      const c = Object.assign({}, P.b.find((q) => q.k === g.k));
      const gy = ev.clientY - g.dy - o.top;
      if (!P.una) {
        c.x = Math.max(
          0,
          Math.min(PASSI - c.w, Math.round((ev.clientX - g.dx - o.left) / P.u))
        );
      }
      const altre = P.b.filter((q) => q.k !== g.k).map((q) => Object.assign({}, q));
      const tocca = (q) => P.una || (q.x < c.x + c.w && c.x < q.x + q.w);
      let dove = altre.findIndex(tocca);
      if (dove < 0) dove = altre.length;
      // Le altezze di partenza senza quello che si sta spostando: cosi' il
      // posto si decide una volta sola e non balla mentre gli altri si muovono.
      const cielo = [];
      for (let i = 0; i < PASSI; i++) cielo.push(0);
      altre.forEach((q, n) => {
        const a = P.una ? 0 : q.x;
        const z = P.una ? PASSI : q.x + q.w;
        const y = Math.max.apply(null, cielo.slice(a, z));
        cielo.fill(y + q.h + SPAZIO, a, z);
        if (tocca(q) && y + q.h / 2 < gy) dove = n + 1;
      });
      altre.splice(dove, 0, c);
      this._bd = g.b = altre;
      this._pack();
    };
    const su = () => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", su);
      window.removeEventListener("pointercancel", su);
      src.classList.remove("presa-in-mano");
      if (g.fantasma) g.fantasma.remove();
      if (g.b) this._salvaPiano(g.b);
      else this._pack();
    };
    window.addEventListener("pointermove", muovi);
    window.addEventListener("pointerup", su);
    window.addEventListener("pointercancel", su);
  }

  /* I bordi e gli angoli: a destra e a sinistra la larghezza (e il vicino si
     stringe per far posto), sotto l'altezza. */
  _ridimensiona(e, presa, card) {
    const P = this._pack();
    if (!P) return;
    const quale = card.dataset.b;
    const d = presa.classList.contains("se")
      ? "se"
      : presa.classList.contains("sw")
      ? "sw"
      : presa.classList.contains("e")
      ? "e"
      : presa.classList.contains("w")
      ? "w"
      : "s";
    const x0 = e.clientX;
    const y0 = e.clientY + window.scrollY;
    const h0 = card.getBoundingClientRect().height;
    const orig = P.b.map((c) => Object.assign({}, c));
    const A = orig.find((c) => c.k === quale);
    if (!A) return;
    const accanto = orig.filter(
      (c) => c.k !== quale && c.y < A.y + A.h && A.y < c.y + c.h
    );
    let mosso = false;
    let alta = null;
    let b = orig;
    const muovi = (ev) => {
      const dx = ev.clientX - x0;
      const dy = ev.clientY + window.scrollY - y0;
      if (!mosso && Math.hypot(dx, dy) < 4) return;
      mosso = true;
      if (d !== "s" && !P.una) {
        const passi = Math.round(dx / P.u);
        const c = Object.assign({}, A);
        const fine = A.x + A.w;
        if (d.indexOf("e") >= 0) {
          c.w = Math.max(P.min, Math.min(PASSI - A.x, A.w + passi));
        } else {
          c.x = Math.max(0, Math.min(fine - P.min, A.x + passi));
          c.w = fine - c.x;
        }
        // Il vicino si stringe per far posto; se diventa troppo piccolo va sotto.
        b = orig.map((o) => {
          if (o.k === quale) return c;
          if (!accanto.some((q) => q.k === o.k)) return Object.assign({}, o);
          if (o.x >= fine && c.x + c.w > o.x && o.x + o.w - c.x - c.w >= P.min) {
            return Object.assign({}, o, { x: c.x + c.w, w: o.x + o.w - c.x - c.w });
          }
          if (o.x + o.w <= A.x && c.x < o.x + o.w && c.x - o.x >= P.min) {
            return Object.assign({}, o, { w: c.x - o.x });
          }
          return Object.assign({}, o);
        });
      }
      if (d.indexOf("s") >= 0 && (d === "s" || alta !== null || Math.abs(dy) > 8)) {
        alta = Math.round(Math.max(60, Math.min(2000, h0 + dy)));
        this._misure[quale] = alta;
      }
      this._bd = b;
      this._pack();
    };
    const su = () => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", su);
      window.removeEventListener("pointercancel", su);
      if (!mosso) return;
      this._salvaPiano(b);
    };
    window.addEventListener("pointermove", muovi);
    window.addEventListener("pointerup", su);
    window.addEventListener("pointercancel", su);
  }

  /* Doppio clic su un blocco: l'altezza torna quella del contenuto. */
  _automatica(e) {
    if (!this._sistemando || !e.target.closest) return;
    const blocco = e.target.closest(".blocco");
    if (!blocco) return;
    delete this._misure[blocco.dataset.b];
    blocco.style.zoom = "";
    blocco.style.height = "";
    this._salvaPiano();
  }

  /* --- aggiornamento ------------------------------------------------------ */

  _aggiorna() {
    this._intestazione();
    this._messaggi();
    this._tecnologia();
    this._bande();
    this._wifi();
    this._ridisegna();
  }

  disconnectedCallback() {
    if (this._suFinestra) window.removeEventListener("resize", this._suFinestra);
    if (this._guardia) this._guardia.disconnect();
  }

  /* Scale delle barre. Il router da' numeri che da soli non dicono nulla, quindi
     la scala e il colore li decidiamo qui: -60 dBm e' pieno, -110 vuoto, e il
     verde parte da -85, cioe' dove il segnale smette di essere comodo. */
  _barraDbm(valore) {
    const v = Number(valore);
    return {
      quanto: Math.max(0, Math.min(100, ((v + 110) / 50) * 100)),
      colore:
        v >= -85
          ? "var(--success-color,#43a047)"
          : v >= -100
          ? "var(--warning-color,#ffa726)"
          : "var(--error-color,#e53935)",
    };
  }

  /* Il SINR e' un rapporto: sotto 5 dB la linea arranca, sopra 13 va bene. */
  _barraDb(valore) {
    const v = Number(valore);
    return {
      quanto: Math.max(0, Math.min(100, (v / 25) * 100)),
      colore:
        v >= 13
          ? "var(--success-color,#43a047)"
          : v >= 5
          ? "var(--warning-color,#ffa726)"
          : "var(--error-color,#e53935)",
    };
  }

  _misura(idValore, idBarra, valore, unita, calcola) {
    const R = this.shadowRoot;
    const testo = R.getElementById(idValore);
    const barra = R.getElementById(idBarra);
    if (valore === null || valore === undefined || valore === "") {
      testo.textContent = "—";
      barra.style.width = "0";
      return;
    }
    testo.textContent = `${valore} ${unita}`;
    const { quanto, colore } = calcola.call(this, valore);
    barra.style.width = `${quanto}%`;
    barra.style.backgroundColor = colore;
  }

  _intestazione() {
    const R = this.shadowRoot;

    this._misura(
      "val-rsrp",
      "bar-rsrp",
      this._stato("sensor.", "cellular_rsrp", null),
      "dBm",
      this._barraDbm
    );
    this._misura(
      "val-sinr",
      "bar-sinr",
      this._stato("sensor.", "cellular_sinr", null),
      "dB",
      this._barraDb
    );

    // RSRQ e CQI: due numeri piccoli che dicono quanto e' pulita la portante.
    const rsrq = this._stato("sensor.", "cellular_rsrq", null);
    const cqi = this._stato("sensor.", "cellular_cqi", null);
    const extra = [];
    if (rsrq !== null) extra.push(`RSRQ ${rsrq}`);
    if (cqi !== null) extra.push(`CQI ${cqi}`);
    R.getElementById("qualita-extra").textContent = extra.join(" · ");

    // Il portante 5G esiste solo in NSA: senza, la barra sparisce invece di
    // restare li' vuota a far credere che il segnale sia a zero.
    const nsaRsrp = this._stato("sensor.", "nsa_rsrp", null);
    const misura5g = R.getElementById("misura-5g");
    misura5g.hidden = nsaRsrp === null;
    if (nsaRsrp !== null) {
      this._misura("val-nsa", "bar-nsa", nsaRsrp, "dBm", this._barraDbm);
      const nsaSinr = this._stato("sensor.", "nsa_sinr", null);
      R.getElementById("val-nsa").textContent =
        nsaSinr === null ? `${nsaRsrp} dBm` : `${nsaRsrp} dBm · ${nsaSinr} dB`;
    }

    R.getElementById("banda").textContent = (
      this._stato("sensor.", "cellular_current_band", "—") || "—"
    )
      .replace("LTE_BC", "B")
      .replace("NR5G_N", "n");
    R.getElementById("rete").textContent = this._stato(
      "sensor.", "cellular_current_access_technology", "—"
    );

    // "BC3,BC1,BC28,N78,N78" -> "B3 · B1 · B28 · n78 · n78": gli stessi nomi
    // delle pastiglie qui sotto. Due n78 vuol dire due portanti sulla stessa banda.
    const ca = this._stato("sensor.", "ca_combination", null);
    const riquadro = R.getElementById("ca");
    riquadro.textContent = ca
      ? ca
          .split(",")
          .map((b) => b.trim().replace(/^BC/, "B").replace(/^N/, "n"))
          .filter(Boolean)
          .join(" · ")
      : "—";
    riquadro.title = ca || "";

    // Gli altri riquadrini: erano la scheda "Linea", ora stanno in fila qui.
    const cella = this._stato("sensor.", "cellular_cell_id", null);
    const pci = R.getElementById("pci");
    pci.textContent = this._stato("sensor.", "cellular_physical_cell_id", null) ?? "—";
    pci.title = cella ? `Cella ${cella}` : "";
    R.getElementById("rfcn").textContent =
      this._stato("sensor.", "cellular_rfcn", null) ?? "—";
    R.getElementById("clienti").textContent =
      this._stato("sensor.", "connected_devices", null) ?? "—";
    const memoria = this._stato("sensor.", "memory_usage", null);
    R.getElementById("memoria").textContent =
      memoria === null ? "—" : `${Math.round(Number(memoria))} %`;
    R.getElementById("acceso").textContent = this._daQuando(
      this._stato("sensor.", "startup_time", null)
    );
  }

  _messaggi() {
    const ent = this._uno("sensor.", "sms_ricevuti");
    const box = this.shadowRoot.getElementById("elenco");
    const elenco = ent && ent.attributes.messaggi ? ent.attributes.messaggi : [];

    // hass cambia di continuo: si ridisegna solo quando l'elenco cambia davvero,
    // altrimenti la pagina sfarfalla e si perde il clic in corso.
    const firma = JSON.stringify(elenco);
    if (firma === this._firmaMessaggi) return;
    this._firmaMessaggi = firma;

    if (!elenco.length) {
      box.innerHTML = '<div class="vuoto">Nessun messaggio.</div>';
      return;
    }

    const fuga = (t) => (t || "").replace(/</g, "&lt;");

    // Una conversazione per interlocutore, dal piu' recente.
    const gruppi = new Map();
    elenco.forEach((m, i) => {
      const chi = (m.da || "sconosciuto").trim();
      if (!gruppi.has(chi)) gruppi.set(chi, []);
      gruppi.get(chi).push({ ...m, _i: i });
    });

    const ordinati = [...elenco];
    box.innerHTML = [...gruppi.entries()]
      .map(([chi, voci]) => {
        // Si risponde solo a un numero: i mittenti a lettere non lo accettano.
        const numero = /^\+?\d[\d ]*$/.test(chi);
        const bolle = voci
          .slice()
          .reverse()
          .map(
            // Ricevuti a sinistra, inviati a destra: il verso arriva dal campo
            // State della casella, non dal mittente.
            (m) => `<div class="bolla ${m.inviato ? "destra" : "sinistra"}">
              <div class="mittente">
                <span>${fuga(m.quando)}</span>
                <button class="cestino" data-riga="${m._i}" aria-label="Cancella"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>
              </div>
              <div class="corpo">${fuga(m.testo)}</div>
            </div>`
          )
          .join("");
        // La risposta sta dentro la sua conversazione: una casella sola in fondo
        // per piu' interlocutori si presta agli errori.
        const barra = numero
          ? `<div class="barra">
              <textarea class="risposta" data-numero="${fuga(chi)}" rows="1"
                        placeholder="Rispondi a ${fuga(chi)}"></textarea>
              <button class="tondo manda" data-numero="${fuga(chi)}" aria-label="Invia">
                <ha-icon icon="mdi:send"></ha-icon>
              </button>
            </div>
            <div class="nota esito" data-numero="${fuga(chi)}"></div>`
          : "";
        return `<div class="conversazione">
            <div class="capo"><span class="chi">${fuga(chi)}</span></div>
            ${bolle}
            ${barra}
          </div>`;
      })
      .join("");

    box.querySelectorAll("button.cestino").forEach((tasto) =>
      tasto.addEventListener("click", () => {
        const m = ordinati[Number(tasto.dataset.riga)];
        if (!m || !m.indici || !m.indici.length) return;
        if (!confirm("Cancellare questo messaggio?")) return;
        tasto.disabled = true;
        this._hass.callService("ha_zyxel", "elimina_sms", { indici: m.indici });
      })
    );

    // Le bozze non devono sparire quando arriva un messaggio e si ridisegna.
    box.querySelectorAll("textarea.risposta").forEach((campo) => {
      const bozza = (this._bozze || {})[campo.dataset.numero];
      if (bozza) campo.value = bozza;
      campo.addEventListener("input", () => {
        this._bozze = this._bozze || {};
        this._bozze[campo.dataset.numero] = campo.value;
      });
    });

    box.querySelectorAll("button.manda").forEach((tasto) =>
      tasto.addEventListener("click", () => this._manda(tasto.dataset.numero))
    );
  }

  _tecnologia() {
    const ent = this._uno("select.", "tecnologia");
    const menu = this.shadowRoot.getElementById("tecnologia");
    if (!ent) { menu.innerHTML = ""; return; }
    const atteso = (ent.attributes.options || [])
      .map((o) => `<option value="${o}">${o}</option>`)
      .join("");
    if (menu.innerHTML !== atteso) menu.innerHTML = atteso;
    if (menu.value !== ent.state) menu.value = ent.state;
  }

  _bande() {
    const automatica = this._uno("switch.", "selezione_banda_automatica");
    const tasto = this.shadowRoot.getElementById("auto");
    tasto.classList.toggle("accesa", !!automatica && automatica.state === "on");

    // "selezione_banda_automatica" contiene "_banda_": va escluso, ha gia' il suo
    // tasto. E l'ordine giusto e' B1,B3,B7,B20... non quello alfabetico.
    const ids = this._trova("switch.", "_banda_")
      .filter((id) => !id.includes("automatica"))
      .sort((a, b) => {
        const chiave = (id) => {
          const m = /_banda_([a-z]+)(\d+)$/.exec(id);
          return m ? [m[1] === "b" ? 0 : 1, parseInt(m[2], 10)] : [9, 0];
        };
        const [ta, na] = chiave(a);
        const [tb, nb] = chiave(b);
        return ta - tb || na - nb;
      });

    const box = this.shadowRoot.getElementById("bande");
    if (box.childElementCount !== ids.length) {
      box.innerHTML = ids
        .map((id) => {
          const nome = (this._hass.states[id].attributes.friendly_name || id).replace(
            /^.*\bBanda\b\s*/i, ""
          );
          return `<button class="pastiglia" data-id="${id}">${nome}</button>`;
        })
        .join("");
      box.querySelectorAll("button").forEach((pastiglia) =>
        pastiglia.addEventListener("click", () => {
          const stato = this._hass.states[pastiglia.dataset.id];
          if (!stato) return;
          this._hass.callService("switch", stato.state === "on" ? "turn_off" : "turn_on", {
            entity_id: pastiglia.dataset.id,
          });
        })
      );
    }
    box.querySelectorAll("button").forEach((pastiglia) => {
      const stato = this._hass.states[pastiglia.dataset.id];
      if (!stato) return;
      pastiglia.classList.toggle("accesa", stato.state === "on");
      pastiglia.classList.toggle("nr", /_banda_n\d/.test(pastiglia.dataset.id));
    });
  }

  /* --- invio -------------------------------------------------------------- */

  async _manda(numero) {
    const box = this.shadowRoot.getElementById("elenco");
    const campo = box.querySelector(`textarea.risposta[data-numero="${numero}"]`);
    const tasto = box.querySelector(`button.manda[data-numero="${numero}"]`);
    const esito = box.querySelector(`.esito[data-numero="${numero}"]`);
    if (!campo) return;
    const testo = campo.value;
    if (!testo.trim()) {
      esito.textContent = "Scrivi qualcosa prima di inviare.";
      return;
    }
    tasto.disabled = true;
    esito.textContent = "Invio in corso...";
    try {
      await this._hass.callService("ha_zyxel", "send_sms", { number: numero, text: testo });
      esito.textContent = "Inviato.";
      campo.value = "";
      if (this._bozze) delete this._bozze[numero];
    } catch (err) {
      esito.textContent = "Non inviato: " + (err && err.message ? err.message : err);
    }
    tasto.disabled = false;
  }

  async _invia() {
    const R = this.shadowRoot;
    const numero = R.getElementById("numero").value.trim();
    const testo = R.getElementById("testo").value;
    const esito = R.getElementById("esito");
    if (!numero || !testo) {
      esito.textContent = "Servono numero e testo.";
      return;
    }
    const tasto = R.getElementById("invia");
    tasto.disabled = true;
    esito.textContent = "Invio in corso...";
    try {
      await this._hass.callService("ha_zyxel", "send_sms", { number: numero, text: testo });
      esito.textContent = "Inviato.";
      R.getElementById("testo").value = "";
    } catch (err) {
      esito.textContent = "Non inviato: " + (err && err.message ? err.message : err);
    }
    tasto.disabled = false;
  }

  _daQuando(iso) {
    if (!iso) return "—";
    const quando = new Date(iso);
    if (isNaN(quando)) return "—";
    const minuti = Math.max(0, Math.floor((Date.now() - quando) / 60000));
    const giorni = Math.floor(minuti / 1440);
    const ore = Math.floor((minuti % 1440) / 60);
    const durata = giorni ? `${giorni} g ${ore} h` : `${ore} h ${minuti % 60} m`;
    const data = quando.toLocaleString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${durata} (dal ${data})`;
  }

  /* --- Wi-Fi -------------------------------------------------------------- */

  _wifi() {
    const R = this.shadowRoot;
    const scheda = R.getElementById("scheda-wifi");
    const ent = this._uno("switch.", "wi_fi");
    if (!ent) {
      scheda.hidden = true;
      return;
    }
    scheda.hidden = false;

    const a = ent.attributes || {};
    const acceso = ent.state === "on";
    const interruttore = R.getElementById("wifi-radio");
    interruttore.classList.toggle("acceso", acceso);
    interruttore.setAttribute("aria-checked", acceso ? "true" : "false");
    R.getElementById("wifi-stato").textContent = acceso ? "accesa" : "spenta";
    R.getElementById("wifi-banda").textContent = a.banda || "—";
    R.getElementById("wifi-canale").textContent =
      a.canale === 0 || a.canale === "0" ? "automatico" : a.canale || "—";
    R.getElementById("wifi-sicurezza").textContent = a.sicurezza || "—";

    // La chiave attuale si chiede al router una volta sola, cosi' il campo non
    // e' mai vuoto e l'occhio ha qualcosa da mostrare. Non arriva dallo stato
    // delle entita': la da' un servizio, su richiesta.
    if (!this._passwordChiesta) {
      this._passwordChiesta = true;
      this._caricaPassword();
    }

    // Il nome lo riempie il router, ma non mentre l'utente ci sta scrivendo:
    // ogni giro del coordinator gli cancellerebbe quello che ha digitato.
    const nome = R.getElementById("wifi-nome");
    if (!this._ascoltoNome) {
      nome.addEventListener("input", () => { this._nomeToccato = true; });
      this._ascoltoNome = true;
    }
    if (!this._nomeToccato && R.activeElement !== nome) {
      nome.value = a.nome_rete || "";
    }
  }

  async _caricaPassword() {
    const campo = this.shadowRoot.getElementById("wifi-password");
    try {
      const risposta = await this._hass.callService(
        "ha_zyxel",
        "leggi_password_wifi",
        {},
        undefined,
        false,
        true
      );
      const chiave = risposta && risposta.response ? risposta.response.password : "";
      if (chiave && !campo.value) campo.value = chiave;
      this._passwordInVigore = chiave;
    } catch (err) {
      // Non e' grave: il campo resta vuoto e si comporta come prima.
      this._passwordChiesta = false;
    }
  }

  async _salvaWifi() {
    const R = this.shadowRoot;
    const nome = R.getElementById("wifi-nome").value.trim();
    const password = R.getElementById("wifi-password").value;
    const esito = R.getElementById("wifi-esito");
    const bottone = R.getElementById("wifi-salva");
    const ent = this._uno("switch.", "wi_fi");
    const attuale = ent && ent.attributes ? ent.attributes.nome_rete || "" : "";

    const dati = {};
    if (nome && nome !== attuale) dati.nome = nome;
    if (password && password !== this._passwordInVigore) {
      if (password.length < 8) {
        esito.textContent = "La password WPA2 vuole almeno 8 caratteri.";
        return;
      }
      dati.password = password;
    }
    if (!Object.keys(dati).length) {
      esito.textContent = "Niente da cambiare.";
      return;
    }

    bottone.disabled = true;
    esito.textContent = "Scrivo sul router...";
    try {
      await this._hass.callService("ha_zyxel", "imposta_wifi", dati);
      // Il campo resta pieno: e' la chiave in vigore, non una bozza da buttare.
      R.getElementById("wifi-password").type = "password";
      R.getElementById("wifi-occhio").firstElementChild.setAttribute(
        "icon",
        "mdi:eye-outline"
      );
      this._nomeToccato = false;
      if (dati.password) this._passwordInVigore = dati.password;
      esito.textContent = "Fatto. Ricollega i dispositivi.";
    } catch (err) {
      esito.textContent = "Non riuscito: " + (err && err.message ? err.message : err);
    } finally {
      bottone.disabled = false;
    }
  }
}
customElements.define("zyxel-panel", PannelloZyxel);
