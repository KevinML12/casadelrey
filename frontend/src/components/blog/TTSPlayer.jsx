import useTTS from '../../hooks/useTTS';

// Lectura en voz alta: un renglón entre dos filetes, sin caja.
export default function TTSPlayer({ content }) {
  const plainText = content?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || '';
  const { status, progress, play, pause, resume, stop } = useTTS(plainText);
  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';
  const isLoading = status === 'loading';
  const isActive = isPlaying || isPaused || isLoading;
  const isDone = status === 'done';

  return (
    <div role="group" aria-label="Lectura en voz alta" className="s-voz">
      <div className="s-voz__fila">
        <p aria-live="polite">
          {isLoading ? 'Preparando audio…' : isPlaying ? 'Leyendo el mensaje' : isPaused ? 'Lectura en pausa' : isDone ? 'Lectura completada' : status === 'error' ? 'No se pudo reproducir el audio.' : 'Escuchar el mensaje'}
        </p>
        <div className="s-botones">
          {!isActive && <button type="button" disabled={!plainText} onClick={play} className="s-cap s-cap--chica focus-ring">{status === 'error' ? 'Reintentar audio' : isDone ? 'Repetir' : 'Escuchar'}</button>}
          {isPlaying && <button type="button" onClick={pause} className="s-cap s-cap--linea s-cap--chica focus-ring">Pausar</button>}
          {isPaused && <button type="button" onClick={resume} className="s-cap s-cap--chica focus-ring">Continuar</button>}
          {isActive && <button type="button" onClick={stop} className="s-cap s-cap--linea s-cap--chica focus-ring">Detener</button>}
        </div>
      </div>
      {isActive && <div role="progressbar" aria-label="Progreso de lectura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="s-voz__barra"><div style={{ width: `${progress}%` }} /></div>}
    </div>
  );
}
