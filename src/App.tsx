import { useState } from 'react';
import { Client } from 'boardgame.io/react';
import { BurracoGame } from './game';
import type { Carta } from './game';
import { ordinaMano } from './ordinamento';
import type { CriterioOrdinamento, DirezioneOrdinamento } from './ordinamento';
import { pathCartaSvg, pathDorsoSvg } from './carte-svg';

// 🎨 Componente visivo per una singola carta (fronte)
const ComponenteCarta = ({ carta, alClic, selezionata }: { carta: Carta; alClic?: () => void; selezionata?: boolean }) => {
  return (
    <img
      src={pathCartaSvg(carta)}
      alt={`${carta.tipo === 'Jolly' ? 'Jolly' : `${carta.valore} di ${carta.seme}`}`}
      onClick={alClic}
      style={{
        width: '56px',
        height: '80px',
        borderRadius: '6px',
        margin: '3px',
        cursor: alClic ? 'pointer' : 'default',
        boxShadow: selezionata ? '0px 0px 12px #ffeb3b, 0 0 0 3px #ffeb3b' : '1px 1px 4px rgba(0,0,0,0.3)',
        transform: selezionata ? 'translateY(-10px)' : 'none',
        transition: 'transform 0.1s ease',
        userSelect: 'none',
        backgroundColor: '#fff',
      }}
    />
  );
};

// 🂠 Componente per il dorso di una carta (mazzo coperto, pozzetti)
const ComponenteDorso = ({ carta, larghezza = 56 }: { carta: Carta; larghezza?: number }) => {
  return (
    <img
      src={pathDorsoSvg(carta)}
      alt="Carta coperta"
      style={{
        width: `${larghezza}px`,
        height: `${larghezza * (336 / 240)}px`, // stesso rapporto d'aspetto del set SVG
        borderRadius: '6px',
        boxShadow: '1px 1px 4px rgba(0,0,0,0.3)',
        userSelect: 'none',
      }}
    />
  );
};

// 🔘 Stato di toggle ordinamento
interface StatoOrdinamento {
  criterio: CriterioOrdinamento | null;
  direzione: DirezioneOrdinamento;
}

// 🀄 Blocco che mostra la mano di UN giocatore, con pulsanti di ordinamento
const ManoGiocatore = ({
  etichetta,
  mano,
  interattiva,
  haPescato,
  onScarta,
}: {
  etichetta: string;
  mano: Carta[];
  interattiva: boolean;
  haPescato?: boolean;
  onScarta?: (cardId: string) => void;
}) => {
  const [stato, setStato] = useState<StatoOrdinamento>({ criterio: null, direzione: 'discendente' });

  const manoVisualizzata = stato.criterio ? ordinaMano(mano, stato.criterio, stato.direzione) : mano;

  const alClicOrdinamento = (criterio: CriterioOrdinamento) => {
    setStato(prev => {
      if (prev.criterio !== criterio) return { criterio, direzione: 'discendente' };
      return { criterio, direzione: prev.direzione === 'discendente' ? 'ascendente' : 'discendente' };
    });
  };

  return (
    <div style={{ background: 'rgba(0,0,0,0.25)', borderRadius: '8px', padding: '10px', minWidth: '320px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <h4 style={{ color: '#fff', margin: 0, fontFamily: 'sans-serif', fontSize: '15px' }}>
          {etichetta} ({mano.length})
        </h4>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => alClicOrdinamento('valore')}
            style={{
              fontSize: '11px', padding: '4px 8px', borderRadius: '4px', border: 'none', cursor: 'pointer',
              background: stato.criterio === 'valore' ? '#ffeb3b' : '#eee',
              fontWeight: stato.criterio === 'valore' ? 'bold' : 'normal',
            }}
          >
            Valore {stato.criterio === 'valore' ? (stato.direzione === 'discendente' ? '↓' : '↑') : ''}
          </button>
          <button
            onClick={() => alClicOrdinamento('seme')}
            style={{
              fontSize: '11px', padding: '4px 8px', borderRadius: '4px', border: 'none', cursor: 'pointer',
              background: stato.criterio === 'seme' ? '#ffeb3b' : '#eee',
              fontWeight: stato.criterio === 'seme' ? 'bold' : 'normal',
            }}
          >
            Seme {stato.criterio === 'seme' ? (stato.direzione === 'discendente' ? '↓' : '↑') : ''}
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {manoVisualizzata.map(carta => (
          <ComponenteCarta
            key={carta.id}
            carta={carta}
            alClic={
              interattiva && onScarta
                ? () => {
                    if (haPescato) onScarta(carta.id);
                    else alert('Il giocatore attivo deve prima pescare o raccogliere per poter scartare!');
                  }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
};

// 🎲 Vista della FASE SORTEGGIO: bottone per avviare/ripetere, carte
// scoperte per ciascun giocatore, popup di risultato con click per
// confermare e passare alla distribuzione normale.
const VistaSorteggio = ({ G, ctx, moves }: any) => {
  const cardinali = ['Nord', 'Est', 'Sud', 'Ovest'];
  const haCarteSorteggio = !!G.carteSorteggio;
  const cePariMerito = haCarteSorteggio && !G.giocatoreDiManoId;
  const cVincitore = !!G.giocatoreDiManoId;

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#2e7d32', minHeight: '100vh', color: '#fff', boxSizing: 'border-box' }}>
      <h2>🎲 Sorteggio — determinazione del giocatore di mano</h2>

      <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', marginBottom: '20px' }}>
        <p>🎴 Mazzo: <strong>{G.mazzo.length}</strong> carte</p>
      </div>

      {!haCarteSorteggio && (
        <button
          onClick={() => moves.eseguiSorteggio()}
          style={{ padding: '12px 24px', fontSize: '16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', marginBottom: '20px' }}
        >
          Avvia sorteggio
        </button>
      )}

      {cePariMerito && (
        <div style={{ background: 'rgba(255,235,59,0.2)', border: '2px solid #ffeb3b', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>
          <p><strong>Parità!</strong> Bisogna ripetere il sorteggio.</p>
          <button
            onClick={() => moves.eseguiSorteggio()}
            style={{ padding: '10px 20px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Ripeti sorteggio
          </button>
        </div>
      )}

      {haCarteSorteggio && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', maxWidth: '500px' }}>
          {cardinali.map((nome, i) => {
            const idGiocatore = i.toString();
            const carta = G.carteSorteggio[idGiocatore];
            const eVincitore = idGiocatore === G.giocatoreDiManoId;
            return (
              <div key={i} style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '13px', margin: '0 0 6px 0', fontWeight: eVincitore ? 'bold' : 'normal', color: eVincitore ? '#ffeb3b' : '#fff' }}>
                  {nome}
                </p>
                {carta && <ComponenteCarta carta={carta} />}
              </div>
            );
          })}
        </div>
      )}

      {/* Popup risultato: click per confermare e procedere alla distribuzione */}
      {cVincitore && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
          }}
          onClick={() => moves.confermaSorteggio()}
        >
          <div style={{ background: '#fff', color: '#000', padding: '32px 48px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer' }}>
            <h3 style={{ margin: '0 0 8px 0' }}>Il giocatore di mano è:</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>
              {cardinali[Number(G.giocatoreDiManoId)]} (Giocatore {G.giocatoreDiManoId})
            </p>
            <p style={{ fontSize: '12px', opacity: 0.6, marginTop: '16px' }}>Clicca per continuare</p>
          </div>
        </div>
      )}
    </div>
  );
};

// 🖥️ Board di gioco normale (fase "gioco"), dopo il sorteggio.
const TavoloBurraco = ({ G, ctx, moves }: any) => {
  const cardinali = ['Nord', 'Est', 'Sud', 'Ovest'];
  const idAttivo = ctx.currentPlayer;
  const haPescatoAttivo = G.giocatori[idAttivo]?.haPescato;
  const cartaCoperta = G.mazzo[0]; // usata solo per determinare il dorso da mostrare

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#2e7d32', minHeight: '100vh', color: '#fff', boxSizing: 'border-box' }}>
      <h2>🃏 Burraco — Tavolo di gioco</h2>

      <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', marginBottom: '16px' }}>
        <p> Turno del Giocatore: <strong>{idAttivo}</strong></p>
      </div>

      <div style={{ display: 'flex', gap: '24px', marginBottom: '20px', alignItems: 'flex-start' }}>
        {/* Mazzo */}
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '13px', margin: '0 0 6px 0' }}>Mazzo ({G.mazzo.length})</p>
          {cartaCoperta ? (
            <div onClick={() => !haPescatoAttivo && G.mazzo.length > 0 && moves.pescaCarta()} style={{ cursor: haPescatoAttivo ? 'default' : 'pointer' }}>
              <ComponenteDorso carta={cartaCoperta} />
            </div>
          ) : (
            <p style={{ fontSize: '12px', opacity: 0.6 }}>Vuoto</p>
          )}
        </div>

        {/* Monte scarti */}
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '13px', margin: '0 0 6px 0' }}>Monte Scarti ({G.monteScarti.length})</p>
          <div
            onClick={() => !haPescatoAttivo && G.monteScarti.length > 0 && moves.raccogliScarti()}
            style={{ display: 'flex', flexWrap: 'wrap', cursor: haPescatoAttivo ? 'default' : 'pointer', minHeight: '80px' }}
          >
            {G.monteScarti.map((carta: Carta) => <ComponenteCarta key={carta.id} carta={carta} />)}
          </div>
        </div>

        {/* Pozzetti */}
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '13px', margin: '0 0 6px 0' }}>Pozzetto 1 ({G.pozzetto1.length})</p>
          {G.pozzetto1.length > 0 ? <ComponenteDorso carta={G.pozzetto1[0]} larghezza={44} /> : <p style={{ fontSize: '11px', opacity: 0.6 }}>Preso</p>}
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '13px', margin: '0 0 6px 0' }}>Pozzetto 2 ({G.pozzetto2.length})</p>
          {G.pozzetto2.length > 0 ? <ComponenteDorso carta={G.pozzetto2[0]} larghezza={44} /> : <p style={{ fontSize: '11px', opacity: 0.6 }}>Preso</p>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        <button
          disabled={haPescatoAttivo || G.mazzo.length === 0}
          onClick={() => moves.pescaCarta()}
          style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
        >
          {haPescatoAttivo ? 'Hai già pescato' : `Pesca (Giocatore ${idAttivo})`}
        </button>
        <button
          disabled={haPescatoAttivo || G.monteScarti.length === 0}
          onClick={() => moves.raccogliScarti()}
          style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Raccogli Scarti
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(320px, 1fr))', gap: '16px' }}>
        {cardinali.map((nome, i) => {
          const idGiocatore = i.toString();
          const eAttivo = idGiocatore === idAttivo;
          return (
            <ManoGiocatore
              key={i}
              etichetta={`${nome} — Giocatore ${i}${eAttivo ? ' (ATTIVO)' : ''}`}
              mano={G.giocatori[idGiocatore]?.mano || []}
              interattiva={eAttivo}
              haPescato={haPescatoAttivo}
              onScarta={eAttivo ? (cardId: string) => moves.scartaCarta(cardId) : undefined}
            />
          );
        })}
      </div>
    </div>
  );
};

// 🧭 Router tra fase sorteggio e fase gioco, in base a ctx.phase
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
