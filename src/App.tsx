import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Disc, Terminal, Activity } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'SYNTH_WAVE_01.mp3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'CYBER_PUNK_02.mp3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'NEURAL_DATA_03.mp3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number>();
  const lastUpdateRef = useRef<number>(0);
  
  const snakeRef = useRef([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
  const dirRef = useRef({ x: 0, y: -1 });
  const nextDirRef = useRef({ x: 0, y: -1 });
  const foodRef = useRef({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      const dir = dirRef.current;
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': if (dir.y !== 1) nextDirRef.current = { x: 0, y: -1 }; break;
        case 'ArrowDown': case 's': case 'S': if (dir.y !== -1) nextDirRef.current = { x: 0, y: 1 }; break;
        case 'ArrowLeft': case 'a': case 'A': if (dir.x !== 1) nextDirRef.current = { x: -1, y: 0 }; break;
        case 'ArrowRight': case 'd': case 'D': if (dir.x !== -1) nextDirRef.current = { x: 1, y: 0 }; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const resetGame = () => {
    snakeRef.current = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
    dirRef.current = { x: 0, y: -1 };
    nextDirRef.current = { x: 0, y: -1 };
    foodRef.current = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20) };
    setScore(0);
    setGameOver(false);
    lastUpdateRef.current = performance.now();
  };

  const updateGame = () => {
    if (gameOver) return;
    dirRef.current = nextDirRef.current;
    const currentSnake = [...snakeRef.current];
    const head = currentSnake[0];
    const newHead = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

    if (newHead.x < 0 || newHead.x >= 20 || newHead.y < 0 || newHead.y >= 20 || 
        currentSnake.some(s => s.x === newHead.x && s.y === newHead.y)) {
      setGameOver(true);
      return;
    }

    currentSnake.unshift(newHead);
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      setScore(s => s + 10);
      foodRef.current = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20) };
    } else {
      currentSnake.pop();
    }
    snakeRef.current = currentSnake;
  };

  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 400, 400);

    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 400; i += 20) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 400); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(400, i); ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 15;
    ctx.fillRect(foodRef.current.x * 20 + 2, foodRef.current.y * 20 + 2, 16, 16);

    snakeRef.current.forEach((s, idx) => {
      ctx.fillStyle = idx === 0 ? '#ff00ff' : '#00ffff';
      ctx.shadowColor = idx === 0 ? '#ff00ff' : '#00ffff';
      ctx.shadowBlur = idx === 0 ? 20 : 5;
      ctx.fillRect(s.x * 20 + 1, s.y * 20 + 1, 18, 18);
    });
    ctx.shadowBlur = 0;
  };

  const gameLoop = useCallback((time: number) => {
    if (lastUpdateRef.current === 0) lastUpdateRef.current = time;
    if (time - lastUpdateRef.current > 100) {
      updateGame();
      lastUpdateRef.current = time;
    }
    drawGame();
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameOver]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(gameLoop);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [gameLoop]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex, volume]);

  const nextTrack = () => { setCurrentTrackIndex(p => (p + 1) % TRACKS.length); setIsPlaying(true); };
  const prevTrack = () => { setCurrentTrackIndex(p => (p - 1 + TRACKS.length) % TRACKS.length); setIsPlaying(true); };

  return (
    <div id="app-root" className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative overflow-hidden bg-[var(--color-dark)] text-[var(--color-cyan)]">
      <div id="app-screen-tear" className="screen-tear"></div>

      <div id="sys-boot-banner" className="absolute top-4 left-4 glitch-text text-2xl tracking-widest font-bold" data-text="OS.CORE.BOOT //">
        OS.CORE.BOOT //
      </div>
      
      <div id="sys-monitor-badge" className="absolute top-4 right-4 flex items-center gap-2 opacity-70">
        <Activity id="activity-icon" className="w-5 h-5 animate-pulse text-[var(--color-magenta)]" />
        <span id="sys-monitor-status">SYS.MONITOR_ACTV</span>
      </div>

      <div id="layout-grid" className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-8 items-center z-10 p-4">
        
        {/* AUDIO PANEL */}
        <div id="audio-panel-card" className="neon-border p-6 bg-black/60 backdrop-blur-sm flex flex-col gap-6 lg:rotate-[-2deg] hover:rotate-0 transition-transform w-full">
          <div id="audio-header-wrap" className="flex items-center gap-3 border-b-2 border-[var(--color-cyan)] pb-2">
            <Disc id="audio-disc-loader" className={`w-8 h-8 ${isPlaying ? 'animate-spin text-[var(--color-magenta)]' : 'text-[var(--color-cyan)]'}`} />
            <div id="audio-titles">
              <h2 id="audio-main-title" className="text-xl glitch-text" data-text="NEURAL_AUDIO_SYNTH">NEURAL_AUDIO_SYNTH</h2>
              <p id="audio-sub-title" className="text-xs opacity-70">PORT 8080 // STREAMING</p>
            </div>
          </div>

          <div id="track-display-box" className="bg-[var(--color-cyan)]/10 border border-[var(--color-cyan)]/30 p-4 relative overflow-hidden">
            <div id="track-bg-scanline" className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_px,rgba(0,255,255,0.1)_2px,rgba(0,255,255,0.1)_4px)] opacity-50"></div>
            <p id="track-label-text" className="text-sm opacity-60 mb-1">CURRENT_PROCESS:</p>
            <p id="track-name-bold" className="text-lg text-[var(--color-magenta)] font-bold truncate tracking-widest">
              {TRACKS[currentTrackIndex].title}
            </p>
          </div>

          <div id="audio-playback-controls" className="flex justify-center items-center gap-6">
            <button id="btn-skip-back" onClick={prevTrack} className="p-3 neon-border hover:bg-[var(--color-cyan)] hover:text-black transition-colors" aria-label="Previous track">
              <SkipBack id="icon-skip-back" className="w-6 h-6 fill-current" />
            </button>
            <button id="btn-play-pause-toggle" onClick={() => setIsPlaying(!isPlaying)} className="p-4 neon-border-magenta hover:bg-[var(--color-magenta)] hover:text-black transition-colors" aria-label="Play or Pause">
              {isPlaying ? <Pause id="icon-pause-state" className="w-8 h-8 fill-current" /> : <Play id="icon-play-state" className="w-8 h-8 fill-current ml-1" />}
            </button>
            <button id="btn-skip-fwd" onClick={nextTrack} className="p-3 neon-border hover:bg-[var(--color-cyan)] hover:text-black transition-colors" aria-label="Next track">
              <SkipForward id="icon-skip-fwd" className="w-6 h-6 fill-current" />
            </button>
          </div>

          <div id="vol-slider-wrap" className="flex items-center gap-4 mt-2">
            <span id="vol-label-text" className="text-xs">VOL_CTRL //</span>
            <input id="vol-range-input" type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="w-full accent-[var(--color-magenta)] cursor-pointer" aria-label="Volume controller" />
          </div>

          <audio id="audio-player-element" ref={audioRef} src={TRACKS[currentTrackIndex].url} onEnded={nextTrack} />
        </div>

        {/* GAME PANEL */}
        <div id="game-panel-container" className="flex flex-col items-center gap-4 w-full">
          <div id="game-score-readout" className="flex w-full justify-between items-end px-2 max-w-[400px]">
            <div id="game-app-label" className="flex items-center gap-2">
              <Terminal id="term-prompt-icon" className="w-6 h-6" />
              <span id="game-exe-title" className="text-xl glitch-text" data-text="GAME_GRID.EXE">GAME_GRID.EXE</span>
            </div>
            <div id="score-block-stats" className="text-right">
              <p id="score-desc" className="text-sm opacity-70">CYCLE_SCORE</p>
              <p id="score-counter" className="text-3xl text-[var(--color-magenta)] font-bold">{score.toString().padStart(6, '0')}</p>
            </div>
          </div>

          <div id="canvas-card" className="relative p-2 neon-border-magenta bg-black/80 shadow-[0_0_30px_rgba(255,0,255,0.2)]">
            <canvas 
              id="neural-snake-canvas"
              ref={canvasRef}
              width={400}
              height={400}
              className="bg-black/40 block max-w-full h-auto aspect-square border border-[var(--color-cyan)]/20"
            />

            {gameOver && (
              <div id="game-over-modal" className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center border-4 border-[var(--color-cyan)] z-20">
                <h2 id="sys-fail-title" className="text-4xl text-[var(--color-magenta)] font-bold mb-2 glitch-text" data-text="SYSTEM_FAILURE">SYSTEM_FAILURE</h2>
                <p id="sys-fail-reason" className="text-lg text-[var(--color-cyan)] mb-6 opacity-80 border-y border-[var(--color-cyan)] py-1 text-center w-full">COLLISION_DETECTED</p>
                <button id="btn-reboot-server" onClick={resetGame} className="px-6 py-3 font-bold tracking-widest text-black bg-[var(--color-cyan)] hover:bg-[var(--color-magenta)] transition-colors uppercase neon-border">
                  REBOOT_SERVER
                </button>
              </div>
            )}
          </div>

          <p id="game-ctrl-hint" className="text-xs opacity-50 mt-2">WASD OR ARROWS // OVERRIDE_DIRECTION</p>
        </div>

        {/* STATUS PANEL */}
        <div id="info-status-card" className="neon-border p-6 bg-black/60 backdrop-blur-sm hidden lg:flex flex-col gap-4 lg:rotate-[2deg] hover:rotate-0 transition-transform self-start w-full">
          <h3 id="info-node-hdr" className="text-xl border-b border-[var(--color-cyan)] pb-2 mb-2">NODE_STATUS</h3>
          <div id="info-stat-lat" className="flex justify-between items-center text-sm">
            <span id="label-ping" className="opacity-70">LATENCY:</span><span id="val-ping" className="text-[var(--color-magenta)]">12ms</span>
          </div>
          <div id="info-stat-mem" className="flex justify-between items-center text-sm">
            <span id="label-mem" className="opacity-70">MEM_LEAK:</span><span id="val-mem">0.00%</span>
          </div>
          <div id="info-stat-cpu" className="flex justify-between items-center text-sm">
            <span id="label-cpu" className="opacity-70">CPU_TEMP:</span><span id="val-cpu" className="text-[#ff0] animate-pulse">89°C</span>
          </div>
          <div id="info-stat-sys" className="flex justify-between items-center text-sm">
            <span id="label-res" className="opacity-70">GRID_RES:</span><span id="val-res">20x20</span>
          </div>
          <div id="info-log-buffer" className="mt-4 pt-4 border-t border-[var(--color-cyan)]/30">
            <p id="log-output-stream" className="text-xs leading-relaxed opacity-60">
              {">>"} ALIGNMENT COMPLETE.<br/>{">>"} AUDIO_SYNC: STABLE.<br/>{">>"} NEURAL_LINK: ACTIVE.<br/>{">>"} AWAITING INPUT...
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
