import "./calendario.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { addMonths, subMonths, format, getDaysInMonth } from "date-fns";
import { it } from "date-fns/locale";
import EmojiPicker from "emoji-picker-react";

const CHIAVE_STORAGE = "ew_impegni_v1";
const GIORNI_SETTIMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function caricaImpegni() {
  try {
    const raw = localStorage.getItem(CHIAVE_STORAGE);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function salvaImpegni(impegni) {
  localStorage.setItem(CHIAVE_STORAGE, JSON.stringify(impegni));
}

export default function Calendario() {
  const [meseVisualizzato, setMeseVisualizzato] = useState(new Date());
  const [impegniPerGiorno, setImpegniPerGiorno] = useState(caricaImpegni);

  const [modalAperta, setModalAperta] = useState(false);
  const [giornoSelezionato, setGiornoSelezionato] = useState(null);
  const [testoImpegno, setTestoImpegno] = useState("");

  const [mostraEmoji, setMostraEmoji] = useState(false);
  const textareaRef = useRef(null);

  const meseCorrente = format(meseVisualizzato, "MMMM yyyy", { locale: it });

  useEffect(() => {
    salvaImpegni(impegniPerGiorno);
  }, [impegniPerGiorno]);

  function vaiAlMesePrecedente() {
    setMeseVisualizzato((prev) => subMonths(prev, 1));
  }

  function vaiAlMeseSuccessivo() {
    setMeseVisualizzato((prev) => addMonths(prev, 1));
  }

  function apriFinestraPerGiorno(cella) {
    setGiornoSelezionato({ numero: cella.numero, chiave: cella.chiave });
    setTestoImpegno(cella.testo);
    setMostraEmoji(false);
    setModalAperta(true);
  }

  function chiudiFinestra() {
    setModalAperta(false);
    setGiornoSelezionato(null);
    setTestoImpegno("");
    setMostraEmoji(false);
  }

  function confermaImpegno() {
    if (!giornoSelezionato) return;

    const pulito = testoImpegno.trim();

    setImpegniPerGiorno((prev) => {
      const copia = { ...prev };

      if (!pulito) {
        delete copia[giornoSelezionato.chiave];
      } else {
        copia[giornoSelezionato.chiave] = pulito;
      }

      return copia;
    });

    chiudiFinestra();
  }

  function svuotaImpegno() {
    setTestoImpegno("");
    setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function inserisciEmojiNelTesto(emoji) {
    const ta = textareaRef.current;

    if (!ta) {
      setTestoImpegno((prev) => prev + emoji);
      return;
    }

    const start = ta.selectionStart ?? testoImpegno.length;
    const end = ta.selectionEnd ?? testoImpegno.length;

    const nuovo =
      testoImpegno.slice(0, start) + emoji + testoImpegno.slice(end);

    setTestoImpegno(nuovo);

    setTimeout(() => {
      ta.focus();
      const pos = start + emoji.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  }

  const celleCalendario = useMemo(() => {
    const anno = meseVisualizzato.getFullYear();
    const mese = meseVisualizzato.getMonth();
    const numeroGiorni = getDaysInMonth(meseVisualizzato);

    const celle = [
      { tipo: "logo" },
      { tipo: "logo_spazio" },
      { tipo: "logo_spazio" },
    ];

    for (let giorno = 1; giorno <= numeroGiorni; giorno++) {
      const data = new Date(anno, mese, giorno);
      const chiave = format(data, "yyyy-MM-dd");
      const testo = impegniPerGiorno[chiave] || "";

      celle.push({
        tipo: "giorno",
        numero: giorno,
        giornoSettimana: GIORNI_SETTIMANA[data.getDay()],
        chiave,
        testo,
        occupato: Boolean(testo.trim()),
      });
    }

    while (celle.length % 7 !== 0) {
      celle.push({ tipo: "vuoto" });
    }

    return celle;
  }, [meseVisualizzato, impegniPerGiorno]);

  return (
    <div className="pagina">
      <div className="barra-navigazione">
        <button
          className="freccia"
          onClick={vaiAlMesePrecedente}
          type="button"
          aria-label="Mese precedente">
          <span aria-hidden="true">‹</span>
        </button>

        <button
          className="freccia"
          onClick={vaiAlMeseSuccessivo}
          type="button"
          aria-label="Mese successivo">
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="griglia">
        {celleCalendario.map((cella, indice) => {
          if (cella.tipo === "vuoto") {
            return <div key={indice} className="cella cella--vuota" />;
          }

          if (cella.tipo === "logo" || cella.tipo === "logo_spazio") {
            return (
              <div
                key={indice}
                className={`cella cella--logo ${
                  cella.tipo === "logo_spazio" ? "cella--logoSpazio" : ""
                }`}>
                {cella.tipo === "logo" && (
                  <div className="logo">
                    <div className="logo-testo">{meseCorrente}</div>
                  </div>
                )}
              </div>
            );
          }

          return (
            <button
              key={cella.chiave}
              className={`cella cella--giorno ${
                cella.occupato ? "cella--occupata" : ""
              }`}
              onClick={() => apriFinestraPerGiorno(cella)}
              type="button"
              title="Clicca per aggiungere/modificare">
              <span className="giorno-settimana" lang="en">
                {cella.giornoSettimana}
              </span>

              {cella.occupato ? (
                <span className="giorno-impegno">{cella.testo}</span>
              ) : (
                <span className="giorno-numero">{cella.numero}</span>
              )}
            </button>
          );
        })}
      </div>

      {modalAperta && (
        <div className="overlay" onClick={chiudiFinestra} role="presentation">
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titolo-impegno">
            <div className="modal-titolo" id="titolo-impegno">
              {giornoSelezionato
                ? `Cosa devi fare il ${giornoSelezionato.numero} ${format(
                    meseVisualizzato,
                    "MMMM",
                    { locale: it },
                  )}?`
                : "Aggiungi impegno"}
            </div>

            <textarea
              ref={textareaRef}
              className="modal-testo"
              value={testoImpegno}
              onChange={(e) => setTestoImpegno(e.target.value)}
              placeholder="Scrivi qui… ❤️"
              rows={4}
              autoFocus
            />

            {mostraEmoji && (
              <div className="emoji-pannello">
                <EmojiPicker
                  onEmojiClick={(e) => inserisciEmojiNelTesto(e.emoji)}
                  width="100%"
                  height={320}
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}

            <div className="modal-bottoni">
              <button
                className="btn btn--ghost"
                type="button"
                onClick={() => setMostraEmoji((v) => !v)}>
                Emojii
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={chiudiFinestra}>
                Annulla
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={svuotaImpegno}>
                Clean
              </button>

              <button
                className="btn btn--ok"
                type="button"
                onClick={confermaImpegno}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
