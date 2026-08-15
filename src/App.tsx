import React, { useState } from 'react';
import { Client } from 'boardgame.io/react';
import { BurracoGame } from './game';
import type { Carta } from './game';
import { ordinaMano } from './ordinamento';
import type { CriterioOrdinamento, DirezioneOrdinamento } from './ordinamento';
import { pathCartaSvg, pathDorsoSvg } from './carte-svg';

// ============================================================================
// 🎨 Componente visivo per una singola carta (fronte)
// ============================================================================
const ComponenteCarta = ({
  carta,
  alClic,
  selezionata,
  ruotata90 = false,
  appenaArrivata = false,
  customStyle,
}: {
  carta: Carta;
  alClic?: () => void;
  selezionata?: boolean;
  ruotata90?: boolean;
  appenaArrivata?: boolean;
  customStyle?: React.CSSProperties;
}) => {
  if (ruotata90) {
    return (
      <div
        className={`burraco-card-rotated-wrapper ${alClic ? 'burraco-card-interactive' : ''}`}
        onClick={alClic}
        style={customStyle}
      >
        <img
          src={pathCartaSvg(carta)}
          alt={`${carta.tipo === 'Jolly' ? 'Jolly' : `${carta.valore} di ${carta.seme}`}`}
          className={`burraco-card burraco-card-rotated-img ${
            selezionata ? 'burraco-card-selected' : ''
          } ${appenaArrivata ? 'burraco-card-just-drawn' : ''}`}
        />
      </div>
    );
  }

  return (
    <img
      src={pathCartaSvg(carta)}
      alt={`${carta.tipo === 'Jolly' ? 'Jolly' : `${carta.valore} di ${carta.seme}`}`}
      onClick={alClic}
      className={`burraco-card ${alClic ? 'burraco-card-interactive' : ''} ${
        selezionata ? 'burraco-card-selected' : ''
      } ${appenaArrivata ? 'burraco-card-just-drawn' : ''}`}
      style={customStyle}
    />
  );
};

// ============================================================================
// 🂠 Componente per il dorso di una carta (mazzo coperto, pozzetti)
// ============================================================================
const ComponenteDorso = ({
  carta,
  ruotata90 = false,
  conOmbra = false,
  customStyle,
}: {
  carta: Carta;
  ruotata90?: boolean;
  conOmbra?: boolean;
  customStyle?: React.CSSProperties;
}) => {
  if (ruotata90) {
    return (
      <div className="burraco-card-rotated-wrapper" style={customStyle}>
        <img
          src={pathDorsoSvg(carta)}
          alt="Carta coperta"
          className={`burraco-card burraco-card-rotated-img ${conOmbra ? 'pozzetto-card-shadow' : ''}`}
        />
      </div>
    );
  }

  return (
    <img
      src={pathDorsoSvg(carta)}
      alt="Carta coperta"
      className={`burraco-card ${conOmbra ? 'pozzetto-card-shadow' : ''}`}
      style={customStyle}
    />
  );
};

// ============================================================================
// 🔘 Stato di toggle ordinamento
// ============================================================================
interface StatoOrdinamento {
  criterio: CriterioOrdinamento | null;
  direzione: DirezioneOrdinamento;
}

// ============================================================================
// 🀄 Blocco che mostra la mano di UN giocatore con posizionamento dei tasti:
// - Giocatore a Sinistra: tasti in BASSO
// - Giocatore in Alto: tasti a SINISTRA
// - Giocatore a Destra: tasti in ALTO
// - Giocatore in Basso: tasti a DESTRA
// ============================================================================
const ManoGiocatore = ({
  etichetta,
  mano,
  interattiva,
  haPescato,
  isTurnoAttivo,
  onScarta,
  onSelezioneMultipla,
  carteSelezionate = [],
  carteAppenaArrivate = [],
  orientamento = 'orizzontale',
  posPulsantiOrdinamento = 'destra',
}: {
  etichetta: string;
  mano: Carta[];
  interattiva: boolean;
  haPescato?: boolean;
  isTurnoAttivo?: boolean;
  onScarta?: (cardId: string) => void;
  // Se passato, le carte cliccate vengono aggiunte/rimosse dalla selezione multipla
  // (modalita calata/lega) invece di innescare subito lo scarto.
  onSelezioneMultipla?: (cardId: string) => void;
  carteSelezionate?: string[]; // id delle carte selezionate (per highlight alzata)
  carteAppenaArrivate?: string[]; // id delle carte appena pescate/raccolte (highlight 15% scure)
  orientamento?: 'orizzontale' | 'verticale';
  posPulsantiOrdinamento?: 'destra' | 'sinistra' | 'sopra' | 'sotto';
}) => {
  const [stato, setStato] = useState<StatoOrdinamento>({ criterio: null, direzione: 'discendente' });

  const manoVisualizzata = stato.criterio ? ordinaMano(mano, stato.criterio, stato.direzione) : mano;
  const verticale = orientamento === 'verticale';

  const alClicOrdinamento = (criterio: CriterioOrdinamento) => {
    setStato(prev => {
      if (prev.criterio !== criterio) return { criterio, direzione: 'discendente' };
      return { criterio, direzione: prev.direzione === 'discendente' ? 'ascendente' : 'discendente' };
    });
  };

  // Sovrapposizione orizzontale (Alto / Basso)
  const overlapH =
    mano.length > 5
      ? -Math.min(42, Math.max(16, 12 + (mano.length - 5) * 2))
      : 4;

  // Sovrapposizione verticale per carte ruotate di 90° (Est / Ovest)
  const overlapV =
    mano.length > 3
      ? -Math.min(36, Math.max(16, 12 + (mano.length - 3) * 2))
      : 3;

  const handleCardClick = (cartaId: string) => {
    if (!interattiva) return;
    if (!haPescato) {
      alert('Il giocatore attivo deve prima pescare o raccogliere gli scarti!');
      return;
    }
    // Se la selezione multipla e attiva (callback fornita), toggle della carta
    // nella selezione: non scarta subito, resta alzata/illuminata.
    if (onSelezioneMultipla) {
      onSelezioneMultipla(cartaId);
      return;
    }
    // Altrimenti modalita scarto classica (click singolo -> seleziona, secondo click -> scarta)
    if (onScarta) {
      if (carteSelezionate.length === 1 && carteSelezionate[0] === cartaId) {
        onScarta(cartaId);
      }
    }
  };

  // Pulsanti di ordinamento grafici
  const pulsantiOrdinamento = (
    <div className="sort-buttons-row">
      <button
        onClick={() => alClicOrdinamento('valore')}
        className={`sort-btn ${stato.criterio === 'valore' ? 'sort-btn-active' : 'sort-btn-inactive'}`}
        title="Ordina per valore"
      >
        Val {stato.criterio === 'valore' ? (stato.direzione === 'discendente' ? '↓' : '↑') : ''}
      </button>
      <button
        onClick={() => alClicOrdinamento('seme')}
        className={`sort-btn ${stato.criterio === 'seme' ? 'sort-btn-active' : 'sort-btn-inactive'}`}
        title="Ordina per seme"
      >
        Seme {stato.criterio === 'seme' ? (stato.direzione === 'discendente' ? '↓' : '↑') : ''}
      </button>
    </div>
  );

  // Badge con nome del giocatore e conteggio carte
  const badgeGiocatore = (
    <div className="player-badge-container">
      {isTurnoAttivo && <span className="player-active-dot" />}
      <span className={`player-label ${isTurnoAttivo ? 'player-label-active' : ''}`}>
        {etichetta}
      </span>
      <span className="player-card-count">
        {mano.length}
      </span>
    </div>
  );

  return (
    <div
      className={`hand-box ${verticale ? 'hand-box-vertical' : 'hand-box-horizontal'} ${
        isTurnoAttivo ? 'hand-box-active' : ''
      }`}
    >
      {/* ============ ORIENTAMENTO VERTICALE (Sinistra / Destra) ============ */}
      {verticale ? (
        <>
          {/* SEZIONE IN ALTO */}
          <div className="hand-panel-top">
            {badgeGiocatore}
            {/* Tasti in alto (per Giocatore a Destra) */}
            {posPulsantiOrdinamento === 'sopra' && pulsantiOrdinamento}
          </div>

          {/* Area Carte ruotate di 90° */}
          <div className="hand-cards-vertical">
            {manoVisualizzata.map((carta, index) => {
              const isSelezionata = carteSelezionate.includes(carta.id);
              const isAppenaArrivata = carteAppenaArrivate.includes(carta.id);
              return (
                <ComponenteCarta
                  key={carta.id}
                  carta={carta}
                  ruotata90={true}
                  selezionata={isSelezionata}
                  appenaArrivata={isAppenaArrivata}
                  customStyle={{
                    marginTop: index > 0 ? `${overlapV}px` : undefined,
                    zIndex: isSelezionata ? 50 : index + 1,
                  }}
                  alClic={interattiva && (onScarta || onSelezioneMultipla) ? () => handleCardClick(carta.id) : undefined}
                />
              );
            })}
          </div>

          {/* Tasti in basso (per Giocatore a Sinistra) */}
          {posPulsantiOrdinamento === 'sotto' && (
            <div className="hand-panel-bottom">
              {pulsantiOrdinamento}
            </div>
          )}
        </>
      ) : (
        /* ============ ORIENTAMENTO ORIZZONTALE (Alto / Basso) ============ */
        <>
          {/* SEZIONE A SINISTRA */}
          <div className="hand-panel-left">
            {badgeGiocatore}
            {posPulsantiOrdinamento === 'sinistra' && pulsantiOrdinamento}
          </div>

          {/* Area Carte affiancate al centro */}
          <div className="hand-cards-horizontal">
            {manoVisualizzata.map((carta, index) => {
              const isSelezionata = carteSelezionate.includes(carta.id);
              const isAppenaArrivata = carteAppenaArrivate.includes(carta.id);
              return (
                <ComponenteCarta
                  key={carta.id}
                  carta={carta}
                  selezionata={isSelezionata}
                  appenaArrivata={isAppenaArrivata}
                  customStyle={{
                    marginLeft: index > 0 ? `${overlapH}px` : undefined,
                    zIndex: isSelezionata ? 50 : index + 1,
                  }}
                  alClic={interattiva && (onScarta || onSelezioneMultipla) ? () => handleCardClick(carta.id) : undefined}
                />
              );
            })}
          </div>

          {/* SEZIONE A DESTRA (per Giocatore in Basso / Sud) */}
          {posPulsantiOrdinamento === 'destra' && (
            <div className="hand-panel-right">
              {pulsantiOrdinamento}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ============================================================================
// 🎲 Vista della FASE SORTEGGIO:
// Lo specchietto delle 4 carte estratte rimane SEMPRE visibile e mai coperto!
// ============================================================================
const VistaSorteggio = ({ G, moves }: any) => {
  const cardinali = ['Nord', 'Est', 'Sud', 'Ovest'];
  const haCarteSorteggio = !!G.carteSorteggio;
  const cePariMerito = haCarteSorteggio && !G.giocatoreDiManoId;
  const cVincitore = !!G.giocatoreDiManoId;

  return (
    <div className="burraco-board-viewport sorteggio-viewport">
      <div className="sorteggio-modal-card">
        <h2 className="title-cinzel sorteggio-title">
          🎲 Sorteggio Burraco
        </h2>
        <p className="sorteggio-subtitle">
          Determinazione del giocatore di mano iniziale estraendo una carta per ciascuna posizione.
        </p>

        <div className="sorteggio-deck-badge">
          <span>🎴</span>
          <strong style={{ color: 'var(--gold-primary)' }}>{G.mazzo.length} carte</strong>
        </div>

        {/* Pulsante Iniziale di Avvio */}
        {!haCarteSorteggio && (
          <button
            onClick={() => moves.eseguiSorteggio()}
            className="btn-gold-primary"
            style={{ marginTop: '4px' }}
          >
            Avvia Sorteggio
          </button>
        )}

        {/* ============ SPECCHIETTO ESTRAZIONE CARTE (SEMPRE VISIBILE) ============ */}
        {haCarteSorteggio && (
          <div className="sorteggio-grid-cards">
            {cardinali.map((nome, i) => {
              const idGiocatore = i.toString();
              const carta = G.carteSorteggio[idGiocatore];
              const eVincitore = idGiocatore === G.giocatoreDiManoId;
              return (
                <div
                  key={i}
                  className={`sorteggio-slot ${eVincitore ? 'sorteggio-slot-winner' : ''}`}
                >
                  <p className={`sorteggio-player-label ${eVincitore ? 'sorteggio-player-label-winner' : ''}`}>
                    {nome} {eVincitore ? '👑' : ''}
                  </p>
                  {carta && <ComponenteCarta carta={carta} selezionata={eVincitore} />}
                </div>
              );
            })}
          </div>
        )}

        {/* Caso di Parità */}
        {cePariMerito && (
          <div className="sorteggio-parity-box">
            <p style={{ color: '#ffe082', fontWeight: 600, fontSize: '13px' }}>
              ⚠️ Parità nel valore più alto! Bisogna ripetere il sorteggio.
            </p>
            <button
              onClick={() => moves.eseguiSorteggio()}
              style={{
                padding: '6px 16px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                background: '#ffc107',
                color: '#000',
              }}
            >
              Ripeti Sorteggio
            </button>
          </div>
        )}

        {/* ============ RISULTATO SORTEGGIO SOTTO LE CARTE ============ */}
        {cVincitore && (
          <div className="sorteggio-winner-banner">
            <span style={{ fontSize: 'clamp(11px, 0.85vw, 12px)', color: 'var(--text-gold)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Il Giocatore di Mano è:
            </span>
            <div style={{ fontSize: 'clamp(18px, 1.8vw, 24px)', fontWeight: 800, color: 'var(--gold-primary)' }}>
              👑 {cardinali[Number(G.giocatoreDiManoId)]} (Giocatore {G.giocatoreDiManoId})
            </div>
            <button
              onClick={() => moves.confermaSorteggio()}
              className="btn-gold-primary"
              style={{ marginTop: '4px', fontSize: 'clamp(12px, 1vw, 14px)' }}
            >
              Inizia Partita (Distribuisci Carte) 👉
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 🖥️ Board di gioco principale (fase "gioco")
// ============================================================================
const TavoloBurraco = ({ G, ctx, moves, playerID }: any) => {
  // Carte selezionate (modalita calata/lega): id delle carte alzate/illuminate.
  const [carteSelezionate, setCarteSelezionate] = useState<string[]>([]);
  const idAttivo = ctx.currentPlayer;
  const haPescatoAttivo = G.giocatori[idAttivo]?.haPescato;
  const cartaCoperta = G.mazzo[0];

  // Vista centrica: il giocatore client è SEMPRE in basso (giocatoreBasso = idClient)
  const idClient = playerID ?? '0';
  const numPlayers = 4;
  const offset = Number(idClient);
  const giocatoreBasso = idClient;
  const giocatoreSinistra = ((offset + 1) % numPlayers).toString();
  const giocatoreAlto = ((offset + 2) % numPlayers).toString();
  const giocatoreDestra = ((offset + 3) % numPlayers).toString();

  const nomiCardinali: Record<string, string> = {
    '0': 'Nord',
    '1': 'Est',
    '2': 'Sud',
    '3': 'Ovest',
  };

  const getNomePosizione = (id: string, relativo: string) => {
    const cardinale = nomiCardinali[id] || `G${id}`;
    return `${relativo} (${cardinale})`;
  };

  // Tracciamento raccolta pozzetti
  const haPresoPozzettoNS = G.giocatori['0']?.haPresoPozzetto || G.giocatori['2']?.haPresoPozzetto;
  const haPresoPozzettoEO = G.giocatori['1']?.haPresoPozzetto || G.giocatori['3']?.haPresoPozzetto;
  const primaCoppiaPozzetto = haPresoPozzettoNS ? 'N/S' : haPresoPozzettoEO ? 'E/O' : 'N/S';

  return (
    <div className="burraco-board-viewport">
      {/* ============ BARRA SUPERIORE (HUD / STATO) ============ */}
      <header className="board-header">
        <div className="board-header-title">
          <span className="title-cinzel board-header-title-text">
            🃏 Burraco Italiano
          </span>
        </div>

        {/* Turno Attivo Indicator */}
        <div
          className={`turn-badge turn-badge-pulsing ${
            idAttivo === idClient ? 'turn-badge-active-player' : 'turn-badge-other-player'
          }`}
        >
          <span
            className={`turn-indicator-dot ${
              idAttivo === idClient ? 'turn-dot-active' : 'turn-dot-other'
            }`}
          />
          <span>
            {idAttivo === idClient
              ? `È IL TUO TURNO (G${idAttivo}) — ${haPescatoAttivo ? 'Scegli carta da scartare o cala' : 'Pesca o raccogli'}`
              : `Turno di: G${idAttivo} (${nomiCardinali[idAttivo] || ''})`}
          </span>
        </div>

        <div className="header-spacer" />
      </header>

      {/* ============ GRIGLIA PRINCIPALE DEL TAVOLO (Layout a Croce) ============ */}
      <main className="board-main-grid">
        {/* GIOCATORE IN ALTO: Tasti di ordinamento a SINISTRA */}
        <div className="grid-pos-alto">
          <ManoGiocatore
            etichetta={getNomePosizione(giocatoreAlto, 'Alto')}
            mano={G.giocatori[giocatoreAlto]?.mano || []}
            interattiva={giocatoreAlto === idAttivo}
            haPescato={haPescatoAttivo}
            isTurnoAttivo={giocatoreAlto === idAttivo}
            onScarta={giocatoreAlto === idAttivo ? (cardId: string) => moves.scartaCarta(cardId) : undefined}
            orientamento="orizzontale"
            posPulsantiOrdinamento="sinistra"
          />
        </div>

        {/* GIOCATORE A SINISTRA: Tasti di ordinamento in BASSO */}
        <div className="grid-pos-sx">
          <ManoGiocatore
            etichetta={getNomePosizione(giocatoreSinistra, 'Sinistra')}
            mano={G.giocatori[giocatoreSinistra]?.mano || []}
            interattiva={giocatoreSinistra === idAttivo}
            haPescato={haPescatoAttivo}
            isTurnoAttivo={giocatoreSinistra === idAttivo}
            onScarta={giocatoreSinistra === idAttivo ? (cardId: string) => moves.scartaCarta(cardId) : undefined}
            orientamento="verticale"
            posPulsantiOrdinamento="sotto"
          />
        </div>

        {/* GIOCATORE A DESTRA: Tasti di ordinamento in ALTO */}
        <div className="grid-pos-dx">
          <ManoGiocatore
            etichetta={getNomePosizione(giocatoreDestra, 'Destra')}
            mano={G.giocatori[giocatoreDestra]?.mano || []}
            interattiva={giocatoreDestra === idAttivo}
            haPescato={haPescatoAttivo}
            isTurnoAttivo={giocatoreDestra === idAttivo}
            onScarta={giocatoreDestra === idAttivo ? (cardId: string) => moves.scartaCarta(cardId) : undefined}
            orientamento="verticale"
            posPulsantiOrdinamento="sopra"
          />
        </div>

        {/* GIOCATORE IN BASSO: Tasti di ordinamento a DESTRA */}
        <div className="grid-pos-basso">
          <ManoGiocatore
            etichetta={`${getNomePosizione(giocatoreBasso, 'Basso')} (TU)`}
            mano={G.giocatori[giocatoreBasso]?.mano || []}
            interattiva={giocatoreBasso === idAttivo}
            haPescato={haPescatoAttivo}
            isTurnoAttivo={giocatoreBasso === idAttivo}
            onScarta={giocatoreBasso === idAttivo ? (cardId: string) => {
              setCarteSelezionate([]);
              moves.scartaCarta(cardId);
            } : undefined}
            onSelezioneMultipla={giocatoreBasso === idAttivo && haPescatoAttivo ? (cardId: string) => {
              setCarteSelezionate(prev => prev.includes(cardId) ? prev.filter(id => id !== cardId) : [...prev, cardId]);
            } : undefined}
            carteSelezionate={carteSelezionate}
            carteAppenaArrivate={(G.giocatori[giocatoreBasso]?.carteAppenaArrivate || []).map((c: Carta) => c.id)}
            orientamento="orizzontale"
            posPulsantiOrdinamento="destra"
          />
        </div>

        {/* ============ CENTRO: Linee di calata + Fascia Mazzo / Scarti / Pozzetti ============ */}
        <div className="grid-pos-centro">
          {/* Zona Superiore Centro: Due riquadri per le combinazioni calate */}
          <div className="center-melds-row">
            {/* Tua Linea - cliccabile per CALARE combinazioni (se hai carte selezionate) */}
            {(() => {
              const lineaClient = G.mappaGiocatoreLinea?.[giocatoreBasso] ?? null;
              const lineaAvversaria = Object.keys(G.linee || {}).find(lid => lid !== lineaClient) ?? null;
              const combinazioniTua = (lineaClient && G.linee?.[lineaClient]?.combinazioni) || [];
              const combinazioniAvv = (lineaAvversaria && G.linee?.[lineaAvversaria]?.combinazioni) || [];
              const puoCalare = giocatoreBasso === idAttivo && haPescatoAttivo && carteSelezionate.length >= 3;
              return (
                <>
                  <div
                    className={`meld-line-card ${puoCalare ? 'meld-line-card-interactive' : ''}`}
                    onClick={() => {
                      if (puoCalare) {
                        moves.calaCombinazione(carteSelezionate);
                        setCarteSelezionate([]);
                      }
                    }}
                    title={puoCalare ? 'Clicca per calare le carte selezionate' : undefined}
                  >
                    <p className="meld-line-header">
                      🛡️ La tua linea (Basso + Alto)
                    </p>
                    <div className="meld-line-content">
                      {combinazioniTua.length === 0 ? (
                        <span className="meld-line-empty">— {carteSelezionate.length > 0 ? `${carteSelezionate.length} carte selezionate` : ''}</span>
                      ) : (
                        combinazioniTua.map((combo: any) => (
                          <div
                            key={combo.id}
                            className={`meld-combo ${
                              giocatoreBasso === idAttivo && haPescatoAttivo && carteSelezionate.length > 0 ? 'meld-combo-interactive' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (giocatoreBasso === idAttivo && haPescatoAttivo && carteSelezionate.length > 0) {
                                moves.legaCarta(combo.id, carteSelezionate);
                                setCarteSelezionate([]);
                              }
                            }}
                            title={combo.eBurraco ? `${combo.tipo} BURRACO (${combo.carte.length} carte)` : `${combo.tipo} (${combo.carte.length} carte)`}
                          >
                            {combo.carte.map((c: Carta, i: number) => (
                              <ComponenteCarta
                                key={c.id}
                                carta={c}
                                customStyle={{ marginLeft: i > 0 ? '-22px' : undefined, zIndex: i + 1 }}
                              />
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Linea Avversaria (solo visualizzazione) */}
                  <div className="meld-line-card">
                    <p className="meld-line-header">
                      ⚔️ Linea avversaria (Sinistra + Destra)
                    </p>
                    <div className="meld-line-content">
                      {combinazioniAvv.length === 0 ? (
                        <span className="meld-line-empty">—</span>
                      ) : (
                        combinazioniAvv.map((combo: any) => (
                          <div key={combo.id} className="meld-combo">
                            {combo.carte.map((c: Carta, i: number) => (
                              <ComponenteCarta
                                key={c.id}
                                carta={c}
                                customStyle={{ marginLeft: i > 0 ? '-22px' : undefined, zIndex: i + 1 }}
                              />
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Fascia Inferiore Centro: Mazzo, Monte Scarti, Pozzetti */}
          <div className="center-bottom-bar">
            {/* MAZZO */}
            <div
              className={`deck-section ${
                !haPescatoAttivo && G.mazzo.length > 0 && idAttivo === idClient ? 'deck-section-interactive' : ''
              }`}
              onClick={() => !haPescatoAttivo && G.mazzo.length > 0 && moves.pescaCarta()}
              title={!haPescatoAttivo && idAttivo === idClient ? 'Clicca per pescare' : undefined}
            >
              {cartaCoperta ? (
                <div
                  className={`deck-card-wrapper ${
                    !haPescatoAttivo && idAttivo === idClient ? 'deck-card-wrapper-hoverable' : ''
                  }`}
                >
                  <ComponenteDorso carta={cartaCoperta} conOmbra={true} />

                  {/* 🔢 Contatore numerico in basso a destra */}
                  <span className="deck-counter-corner">
                    {G.mazzo.length}
                  </span>

                  {!haPescatoAttivo && idAttivo === idClient && (
                    <span className="deck-pesca-pill">
                      PESCA
                    </span>
                  )}
                </div>
              ) : (
                <div className="discard-empty-slot" />
              )}
            </div>

            {/* MONTE SCARTI */}
            <div
              className={`discard-section ${
                idAttivo === idClient ? 'discard-section-interactive' : ''
              }`}
              onClick={() => {
                if (idAttivo !== idClient) return;
                if (!haPescatoAttivo && G.monteScarti.length > 0) {
                  moves.raccogliScarti();
                } else if (haPescatoAttivo && carteSelezionate.length === 1) {
                  moves.scartaCarta(carteSelezionate[0]);
                  setCarteSelezionate([]);
                }
              }}
              title={
                idAttivo === idClient
                  ? !haPescatoAttivo && G.monteScarti.length > 0
                    ? 'Clicca per raccogliere gli scarti'
                    : haPescatoAttivo && carteSelezionate.length === 1
                      ? 'Clicca per scartare la carta selezionata'
                      : undefined
                  : undefined
              }
            >
              {G.monteScarti.length === 0 ? (
                <div className="discard-empty-slot" />
              ) : (
                G.monteScarti.map((carta: Carta, index: number) => {
                  const scartiOverlap =
                    G.monteScarti.length > 3
                      ? -Math.min(36, Math.max(16, 12 + (G.monteScarti.length - 3) * 1.5))
                      : 3;
                  return (
                    <ComponenteCarta
                      key={carta.id}
                      carta={carta}
                      customStyle={{
                        marginLeft: index > 0 ? `${scartiOverlap}px` : undefined,
                        zIndex: index + 1,
                      }}
                    />
                  );
                })
              )}
            </div>

            {/* POZZETTI */}
            <div className="pozzetti-area">
              {/* Stato 1: Entrambi i pozzetti presenti. Cliccabile quello di competenza. */}
              {G.pozzetto1.length > 0 && G.pozzetto2.length > 0 && (() => {
                const lineaClient = G.mappaGiocatoreLinea?.[giocatoreBasso];
                const p1Competenza = G.pozzettoLinea?.pozzetto1 === lineaClient;
                const p2Competenza = G.pozzettoLinea?.pozzetto2 === lineaClient;
                const puoPrendere = giocatoreBasso === idAttivo;
                return (
                  <>
                    <div
                      className={`pozzetto-p1-layer ${p1Competenza && puoPrendere ? 'pozzetto-interactive' : ''}`}
                      onClick={() => p1Competenza && puoPrendere && moves.prendePozzetto()}
                      title={p1Competenza && puoPrendere ? 'Clicca per prendere il pozzetto' : undefined}
                    >
                      <ComponenteDorso carta={G.pozzetto1[0]} conOmbra={true} />
                    </div>
                    <div
                      className={`pozzetto-p2-layer ${p2Competenza && puoPrendere ? 'pozzetto-interactive' : ''}`}
                      onClick={() => p2Competenza && puoPrendere && moves.prendePozzetto()}
                      title={p2Competenza && puoPrendere ? 'Clicca per prendere il pozzetto' : undefined}
                    >
                      <ComponenteDorso carta={G.pozzetto2[0]} ruotata90={true} conOmbra={true} />
                    </div>
                  </>
                );
              })()}

              {/* Stato 2: Un solo pozzetto rimasto (P2 raccolto, P1 presente) */}
              {G.pozzetto1.length > 0 && G.pozzetto2.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', zIndex: 2 }}>
                  <ComponenteDorso carta={G.pozzetto1[0]} conOmbra={true} />
                  <div className="pozzetto-pickup-badge">
                    1° pozzetto raccolto da: <strong>{primaCoppiaPozzetto}</strong>
                  </div>
                </div>
              )}

              {/* Stato 3: Entrambi i pozzetti raccolti */}
              {G.pozzetto1.length === 0 && G.pozzetto2.length === 0 && (
                <div className="pozzetto-empty-slot">
                  <span style={{ fontSize: 'clamp(9px, 0.75vw, 10px)', color: 'var(--text-gold)', opacity: 0.9 }}>
                    Pozzetti raccolti da:
                  </span>
                  <strong style={{ color: 'var(--gold-primary)', fontSize: 'clamp(11px, 0.85vw, 13px)', marginTop: '2px' }}>
                    N/S & E/O
                  </strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// ============================================================================
// 🧭 Router tra fase sorteggio e fase gioco, in base a ctx.phase
// ============================================================================
const TavoloConFasi = (props: any) => {
  if (props.ctx.phase === 'sorteggio') {
    return <VistaSorteggio {...props} />;
  }
  return <TavoloBurraco {...props} />;
};

const BurracoClient = Client({
  game: BurracoGame,
  board: TavoloConFasi,
  numPlayers: 4,
});

export default function App() {
  return <BurracoClient playerID="0" />;
}
