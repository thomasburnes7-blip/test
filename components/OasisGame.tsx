
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Point, Path, LevelData, MovingObstacle } from '../types';
import { generateLevel, isSamePoint, countTurns, GRID_EMOJIS, FLOWER_IMAGES, FLOWER_NAMES, LEAF_IMAGE_URL, ROCK_IMAGE_URL, SNAIL_IMAGE_URL, TROPHY_IMAGE_URL, MAX_GAME_LEVEL } from '../utils/gameUtils';
import { Play, Info, Home, Lock, ArrowLeft, RotateCcw, Check, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { App as CapacitorApp } from '@capacitor/app';

// --- Sound System (Web Audio API) ---
// Generates sounds procedurally so no external assets are needed.
const playSynthSound = (type: 'click' | 'water' | 'success' | 'error' | 'win', muted: boolean) => {
    if (muted) return;
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'click') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'water') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.linearRampToValueAtTime(600, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'success') {
            // Major chord arpeggio
            [523.25, 659.25, 783.99].forEach((freq, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g);
                g.connect(ctx.destination);
                o.type = 'sine';
                o.frequency.value = freq;
                g.gain.setValueAtTime(0.05, now + i * 0.05);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.4);
                o.start(now + i * 0.05);
                o.stop(now + i * 0.05 + 0.4);
            });
        } else if (type === 'win') {
             // Longer Victory Sound
             [440, 554, 659, 880].forEach((freq, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g);
                g.connect(ctx.destination);
                o.type = 'triangle';
                o.frequency.value = freq;
                g.gain.setValueAtTime(0.1, now + i * 0.1);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 1.5);
                o.start(now + i * 0.1);
                o.stop(now + i * 0.1 + 1.5);
            });
        } else if (type === 'error') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(100, now + 0.2);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        }
    } catch (e) {
        console.error("Audio play failed", e);
    }
};

// --- Assets / Icons Helper ---
const Icon = ({ name, className = "" }: { name: string, className?: string }) => (
  <span className={`material-symbols-rounded select-none ${className}`}>{name}</span>
);

// --- Image Assets Components ---

const LeafBackground = () => (
  <div className="absolute inset-0 flex items-center justify-center opacity-40 pointer-events-none select-none">
     <img 
       src={LEAF_IMAGE_URL} 
       alt="" 
       className="w-[70%] h-[70%] object-contain opacity-60 filter grayscale-[20%] dark:invert dark:opacity-10"
       loading="lazy"
      />
  </div>
);

const FlowerAsset = ({ index, className }: { index: number, className?: string }) => {
  const i = index % FLOWER_IMAGES.length;
  const imageUrl = FLOWER_IMAGES[i];

  return (
    <div className={`relative ${className} drop-shadow-sm select-none`}>
      <img 
        src={imageUrl} 
        alt="flower" 
        className="w-full h-full object-contain pointer-events-none"
        draggable={false}
      />
    </div>
  );
};

// --- Sub-Screens ---

const StartScreen = ({ 
    onStart, 
    onInstructions, 
    isDark, 
    toggleTheme, 
    isMuted, 
    toggleSound 
}: { 
    onStart: () => void, 
    onInstructions: () => void,
    isDark: boolean,
    toggleTheme: () => void,
    isMuted: boolean,
    toggleSound: () => void
}) => (
  <div className="flex flex-col h-full w-full items-center justify-center bg-background-light dark:bg-background-dark p-6 pt-safe-top pb-safe-bottom relative overflow-hidden transition-colors duration-500">
    <div className="absolute inset-0 pointer-events-none opacity-20">
        <LeafBackground />
    </div>
    
    <div className="z-10 flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-700">
        <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center shadow-glow mb-4 animate-float">
            <Icon name="water_drop" className="text-5xl text-white" />
        </div>
        
        <div className="text-center">
            <h1 className="text-5xl font-extrabold text-text-main dark:text-text-dark tracking-wider mb-2 transition-colors">OASIS</h1>
            <h2 className="text-3xl font-light text-primary tracking-[0.5em] uppercase">Link</h2>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-xs mt-8">
            <button 
                onClick={onStart}
                className="bg-primary text-white py-4 rounded-2xl font-bold text-xl shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-3"
            >
                <Play className="fill-current" />
                PLAY
            </button>
            <button 
                onClick={onInstructions}
                className="bg-white dark:bg-panel-dark text-text-main dark:text-text-dark py-4 rounded-2xl font-bold text-xl shadow-soft hover:bg-stone-50 dark:hover:bg-stone-800 active:scale-95 transition-all flex items-center justify-center gap-3"
            >
                <Info />
                HOW TO PLAY
            </button>
        </div>

        {/* Settings Row */}
        <div className="flex gap-4 mt-4">
             <button onClick={toggleTheme} className="w-12 h-12 rounded-full bg-white dark:bg-panel-dark shadow-soft flex items-center justify-center text-text-main dark:text-text-dark transition-all hover:scale-105 active:scale-95">
                 {isDark ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
             </button>
             <button onClick={toggleSound} className="w-12 h-12 rounded-full bg-white dark:bg-panel-dark shadow-soft flex items-center justify-center text-text-main dark:text-text-dark transition-all hover:scale-105 active:scale-95">
                 {isMuted ? <VolumeX className="w-6 h-6 opacity-50" /> : <Volume2 className="w-6 h-6" />}
             </button>
        </div>
    </div>
    
    <div className="absolute bottom-6 mb-safe-bottom text-text-main/40 dark:text-white/20 text-sm font-medium">
        v1.4.0
    </div>
  </div>
);

const InstructionsScreen = ({ onBack }: { onBack: () => void }) => (
    <div className="flex flex-col h-full w-full bg-background-light dark:bg-background-dark relative overflow-hidden pt-safe-top pb-safe-bottom transition-colors duration-500">
         <header className="px-6 pt-8 pb-4 flex items-center relative z-10">
            <button onClick={onBack} className="bg-panel-light dark:bg-panel-dark shadow-soft w-12 h-12 rounded-full flex items-center justify-center text-text-main dark:text-text-dark border border-stone-100 dark:border-stone-800 hover:scale-105 active:scale-95 transition-all">
                <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="flex-1 text-center text-2xl font-extrabold tracking-widest text-text-main dark:text-text-dark uppercase mr-12">How to Play</h1>
         </header>

         <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="bg-white dark:bg-panel-dark p-6 rounded-3xl shadow-soft space-y-4 transition-colors">
                <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center shrink-0 text-primary">
                        <Icon name="water_drop" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-text-main dark:text-text-dark mb-1">Start at the Source</h3>
                        <p className="text-text-main/70 dark:text-text-dark/70 leading-relaxed">Touch and drag from the blue water source.</p>
                    </div>
                </div>
                 {/* ... other instructions kept concise for brevity, styling applied same way ... */}
                 <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-pink-100 dark:bg-pink-900/50 flex items-center justify-center shrink-0 text-pink-500">
                        <Icon name="local_florist" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-text-main dark:text-text-dark mb-1">Connect to Flowers</h3>
                        <p className="text-text-main/70 dark:text-text-dark/70 leading-relaxed">Draw a path to every flower on the grid.</p>
                    </div>
                </div>
                 <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-400">
                        <Icon name="turn_right" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-text-main dark:text-text-dark mb-1">Watch the Turns</h3>
                        <p className="text-text-main/70 dark:text-text-dark/70 leading-relaxed">
                            Each flower has a number. Your path must have <strong>exactly</strong> that many turns.
                        </p>
                    </div>
                </div>
            </div>
         </div>
         
         <div className="p-6 bg-white/50 dark:bg-black/20 backdrop-blur-sm">
             <button 
                onClick={onBack}
                className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-xl shadow-lg hover:brightness-110 active:scale-95 transition-all"
            >
                GOT IT
            </button>
         </div>
    </div>
);

const VictoryScreen = ({ onRestart }: { onRestart: () => void }) => (
    <div className="flex flex-col h-full w-full items-center justify-center bg-background-light dark:bg-background-dark p-6 pt-safe-top pb-safe-bottom relative overflow-hidden animate-in fade-in duration-1000">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-10 left-10 w-96 h-96 bg-amber-400 rounded-full blur-[120px]"></div>
            <div className="absolute bottom-10 right-10 w-80 h-80 bg-primary rounded-full blur-[100px]"></div>
        </div>

        <div className="z-10 flex flex-col items-center gap-8 text-center">
             <div className="w-32 h-32 bg-gradient-to-br from-amber-300 to-amber-500 rounded-full flex items-center justify-center shadow-gold-glow mb-6 animate-float">
                <img src={TROPHY_IMAGE_URL} alt="Trophy" className="w-20 h-20 drop-shadow-md" />
            </div>

            <div>
                <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600 mb-4 tracking-tight">OASIS RESTORED</h1>
                <p className="text-xl text-text-main/80 dark:text-text-dark/80 max-w-xs mx-auto leading-relaxed">
                    You have completed all {MAX_GAME_LEVEL} levels and brought life back to the desert.
                </p>
            </div>
            
            <div className="mt-8 space-y-4 w-full max-w-xs">
                <button 
                    onClick={onRestart}
                    className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-xl shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                    <RotateCcw className="w-6 h-6" />
                    PLAY AGAIN
                </button>
            </div>
        </div>
    </div>
);

const LevelSelectScreen = ({ 
  maxLevel, 
  onSelectLevel, 
  onBack 
}: { 
  maxLevel: number, 
  onSelectLevel: (lvl: number) => void, 
  onBack: () => void 
}) => {
  const displayCount = MAX_GAME_LEVEL; 
  const levels = Array.from({ length: displayCount }, (_, i) => i + 1);

  return (
    <div className="flex flex-col h-full w-full bg-background-light dark:bg-background-dark relative overflow-hidden pt-safe-top pb-safe-bottom transition-colors duration-500">
        <header className="px-6 pt-8 pb-4 flex items-center relative z-10">
            <button onClick={onBack} className="bg-panel-light dark:bg-panel-dark shadow-soft w-12 h-12 rounded-full flex items-center justify-center text-text-main dark:text-text-dark border border-stone-100 dark:border-stone-800 hover:scale-105 active:scale-95 transition-all">
                <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="flex-1 text-center text-2xl font-extrabold tracking-widest text-text-main dark:text-text-dark uppercase mr-12">Levels</h1>
         </header>

         <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 sm:gap-4 pb-8">
               {levels.map(lvl => {
                 const isLocked = lvl > maxLevel;
                 return (
                   <button
                     key={lvl}
                     disabled={isLocked}
                     onClick={() => onSelectLevel(lvl)}
                     className={`aspect-square rounded-2xl flex items-center justify-center text-lg font-bold shadow-sm transition-all relative overflow-hidden group
                       ${isLocked 
                          ? 'bg-black/5 dark:bg-white/5 text-text-main/20 dark:text-text-dark/20 cursor-not-allowed' 
                          : 'bg-white dark:bg-panel-dark text-text-main dark:text-text-dark hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white hover:scale-105 hover:shadow-md'
                       }
                     `}
                   >
                     {/* Leaf Background for Levels */}
                     <div className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${isLocked ? 'opacity-20' : 'opacity-60 group-hover:opacity-30'}`}>
                         <LeafBackground />
                     </div>

                     <div className="relative z-10">
                        {isLocked ? (
                        <Lock className="w-5 h-5 opacity-40" />
                        ) : (
                        <span>{lvl}</span>
                        )}
                     </div>
                     
                     {/* Current Level Indicator */}
                     {!isLocked && lvl === maxLevel && (
                        <div className="absolute inset-0 border-2 border-primary/30 rounded-2xl animate-pulse z-20"></div>
                     )}
                   </button>
                 )
               })}
            </div>
         </div>
    </div>
  );
};

export const OasisGame: React.FC = () => {
  // --- Persistent State Initialization ---
  const [maxLevel, setMaxLevel] = useState(() => {
    try { return parseInt(localStorage.getItem('oasis_max_level') || '1', 10); } catch { return 1; }
  });
  const [score, setScore] = useState(() => {
    try { return parseInt(localStorage.getItem('oasis_score') || '0', 10); } catch { return 0; }
  });
  const [isDark, setIsDark] = useState(() => {
      try { return localStorage.getItem('oasis_dark') === 'true'; } catch { return false; }
  });
  const [isMuted, setIsMuted] = useState(() => {
      try { return localStorage.getItem('oasis_muted') === 'true'; } catch { return false; }
  });

  // Game State
  const [level, setLevel] = useState<LevelData | null>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const [activePath, setActivePath] = useState<Point[] | null>(null);
  const [snails, setSnails] = useState<MovingObstacle[]>([]);
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [levelIndex, setLevelIndex] = useState(1);
  const [activeHints, setActiveHints] = useState<number[]>([]); 
  
  // UI State
  const [view, setView] = useState<'START' | 'INSTRUCTIONS' | 'LEVEL_SELECT' | 'GAME' | 'ACHIEVEMENT' | 'VICTORY'>('START');
  const [justUnlocked, setJustUnlocked] = useState<{emoji: string, imageUrl: string, name: string} | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  // --- Effects for Persistence & Themes ---

  // Save progress
  useEffect(() => {
      localStorage.setItem('oasis_max_level', maxLevel.toString());
      localStorage.setItem('oasis_score', score.toString());
      localStorage.setItem('oasis_dark', String(isDark));
      localStorage.setItem('oasis_muted', String(isMuted));
  }, [maxLevel, score, isDark, isMuted]);

  // Apply Dark Theme
  useEffect(() => {
      if (isDark) {
          document.documentElement.classList.add('dark');
      } else {
          document.documentElement.classList.remove('dark');
      }
  }, [isDark]);

  // Back Button Support (Android)
  useEffect(() => {
      const setupBackButton = async () => {
          try {
             // Listener for Android hardware back button
             await CapacitorApp.addListener('backButton', ({canGoBack}) => {
                if (view === 'GAME') {
                    // In game -> go to select
                    setView('LEVEL_SELECT');
                } else if (view === 'LEVEL_SELECT' || view === 'INSTRUCTIONS' || view === 'ACHIEVEMENT') {
                    // Submenu -> go to start
                    setView('START');
                } else if (view === 'START') {
                    // At start -> exit app
                    CapacitorApp.exitApp();
                }
             });
          } catch (e) {
              // Not running in capacitor/native, ignore
              console.log("Native back button not supported in web mode");
          }
      };
      setupBackButton();

      // Cleanup not strictly necessary for top-level component, but good practice
      return () => {
          try { CapacitorApp.removeAllListeners(); } catch(e){}
      };
  }, [view]);

  // --- Preloading Optimization ---
  useEffect(() => {
    const preloadList = [LEAF_IMAGE_URL, ROCK_IMAGE_URL, SNAIL_IMAGE_URL, TROPHY_IMAGE_URL, ...FLOWER_IMAGES];
    preloadList.forEach(src => {
        const img = new Image();
        img.src = src;
    });
  }, []);

  // --- Initialization ---

  const initLevel = useCallback(() => {
    if (levelIndex > MAX_GAME_LEVEL) {
        setView('VICTORY');
        return;
    }

    const newLevel = generateLevel(levelIndex);
    setLevel(newLevel);
    setPaths([]);
    setActivePath(null);
    setActiveHints([]);
    setSnails(newLevel.movingObstacles || []); // Init snails
    setIsLevelComplete(false);
    setJustUnlocked(null);
  }, [levelIndex]);

  useEffect(() => {
    if (view === 'GAME') {
        initLevel();
    }
  }, [initLevel, view]);

  // --- Snail Movement Logic ---
  useEffect(() => {
    if (view !== 'GAME' || isLevelComplete || !level || snails.length === 0) return;

    const tick = setInterval(() => {
        setSnails(prevSnails => {
            const nextSnails = prevSnails.map(snail => {
                const nextPos = { x: snail.position.x + snail.direction.x, y: snail.position.y + snail.direction.y };
                
                // Check Bounds
                const isOutOfBounds = nextPos.x < 0 || nextPos.x >= level.gridSize || nextPos.y < 0 || nextPos.y >= level.gridSize;

                // Check Static Obstacles (Rocks, Source, Flowers)
                const isRock = level.obstacles.some(o => isSamePoint(o, nextPos));
                const isSource = isSamePoint(level.source, nextPos);
                const isFlower = level.flowers.some(f => isSamePoint(f.position, nextPos));
                
                // Check Locked Paths (Dynamic Walls)
                const isLockedPath = paths.some(p => p.points.some(pt => isSamePoint(pt, nextPos)));

                // Check other snails
                const isOtherSnail = prevSnails.some(s => s.id !== snail.id && isSamePoint(s.position, nextPos));

                if (isOutOfBounds || isRock || isSource || isFlower || isLockedPath || isOtherSnail) {
                    // Turn around
                    return { ...snail, direction: { x: -snail.direction.x, y: -snail.direction.y } };
                } else {
                    return { ...snail, position: nextPos };
                }
            });

            // Check Collision with Active Path
            if (activePath) {
                const snailHitActivePath = nextSnails.some(s => activePath.some(pt => isSamePoint(pt, s.position)));
                if (snailHitActivePath) {
                    setActivePath(null); 
                    playSynthSound('error', isMuted); // Sound effect
                }
            }

            return nextSnails;
        });
    }, 800); 

    return () => clearInterval(tick);
  }, [level, isLevelComplete, view, paths, activePath, snails.length, isMuted]);


  const handleNextLevel = () => {
    if (levelIndex >= MAX_GAME_LEVEL) {
        setView('VICTORY');
        return;
    }
    
    // Play transition sound
    playSynthSound('click', isMuted);

    const nextLvl = levelIndex + 1;
    if (nextLvl > maxLevel) setMaxLevel(nextLvl);
    
    // Check unlocks (Every 5 levels now)
    const unlockIndex = Math.floor(nextLvl / 5);
    const prevUnlockIndex = Math.floor(levelIndex / 5);

    // Only unlock if we have moved to a NEW block of 5 AND we haven't exhausted assets
    if (unlockIndex > prevUnlockIndex && nextLvl % 5 === 0) {
         // Cycle through flowers if we run out
         const fIndex = unlockIndex % FLOWER_IMAGES.length;
         
         setJustUnlocked({
           emoji: GRID_EMOJIS[fIndex],
           imageUrl: FLOWER_IMAGES[fIndex],
           name: FLOWER_NAMES[fIndex] || "Rare Specimen"
         });
         // Grant Bonus Score for Achievement
         setScore(prev => prev + 100);
         playSynthSound('win', isMuted); // Achievement sound
         setView('ACHIEVEMENT');
    } else {
        setLevelIndex(prev => prev + 1);
    }
  };

  const closeAchievement = () => {
      playSynthSound('click', isMuted);
      setLevelIndex(prev => prev + 1);
      setView('GAME');
  };

  const handleStartGame = () => { playSynthSound('click', isMuted); setView('LEVEL_SELECT'); };
  const handleSelectLevel = (lvl: number) => {
      playSynthSound('click', isMuted);
      setLevelIndex(lvl);
      setView('GAME');
  };
  const handleGoHome = () => { playSynthSound('click', isMuted); setView('LEVEL_SELECT'); };
  const handleBackToStart = () => { playSynthSound('click', isMuted); setView('START'); };
  
  const handleReset = () => {
      playSynthSound('click', isMuted);
      initLevel();
  };

  const handleRestartGame = () => {
      playSynthSound('click', isMuted);
      setLevelIndex(1);
      setScore(0);
      setView('START');
  };
  
  const toggleTheme = () => {
      playSynthSound('click', isMuted);
      setIsDark(!isDark);
  };
  
  const toggleSound = () => {
      if (isMuted) playSynthSound('click', false); // Play one sound to confirm unmute
      setIsMuted(!isMuted);
  };

  // Check completion
  useEffect(() => {
    if (!level || view !== 'GAME') return;
    const allSolved = level.flowers.every(flower => {
      const path = paths.find(p => p.flowerId === flower.id);
      return path?.isValid && path?.isComplete;
    });

    if (allSolved && level.flowers.length > 0 && !isLevelComplete) {
      setIsLevelComplete(true);
      playSynthSound('success', isMuted); // Level Complete Sound
      
      let levelScore = 0;
      level.flowers.forEach(f => {
        const p = paths.find(path => path.flowerId === f.id);
        if (p) {
            levelScore += 10;
            if (p.points.length <= f.solutionPath.length) levelScore += 5;
        }
      });
      setScore(prev => prev + levelScore);
      if (levelIndex === maxLevel) setMaxLevel(levelIndex + 1);
    }
  }, [paths, level, isLevelComplete, view, levelIndex, maxLevel, isMuted]);

  // Auto Advance Logic (3 sec animation)
  useEffect(() => {
    if (isLevelComplete && view === 'GAME') {
        const timer = setTimeout(() => {
            handleNextLevel();
        }, 3000);
        return () => clearTimeout(timer);
    }
  }, [isLevelComplete, view]);


  // --- Game Logic ---
  const isObstacle = (p: Point): boolean => level ? level.obstacles.some(obs => isSamePoint(obs, p)) : false;

  const useHint = () => {
    if (!level || isLevelComplete) return;
    const unsolved = level.flowers.find(f => !paths.some(p => p.flowerId === f.id && p.isValid));
    if (unsolved && !activeHints.includes(unsolved.id)) {
      if (score >= 10) { 
        playSynthSound('click', isMuted);
        setScore(prev => prev - 10);
        setActiveHints(prev => [...prev, unsolved.id]);
      } else {
        alert("Not enough Flower Tokens (Need 10)");
      }
    }
  };

  const handleUndo = () => {
    if (paths.length === 0) return;
    playSynthSound('click', isMuted);
    setPaths(prev => prev.slice(0, -1));
  };

  // --- Input Handlers ---
  const getGridPoint = (e: React.PointerEvent): Point | null => {
    if (!gridRef.current || !level) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const col = Math.floor((x / rect.width) * level.gridSize);
    const row = Math.floor((y / rect.height) * level.gridSize);
    if (col >= 0 && col < level.gridSize && row >= 0 && row < level.gridSize) return { x: col, y: row };
    return null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!level || isLevelComplete) return;
    const p = getGridPoint(e);
    if (!p || isObstacle(p)) return;

    // Check Snail
    if (snails.some(s => isSamePoint(s.position, p))) return; 

    if (isSamePoint(p, level.source)) {
      playSynthSound('water', isMuted); // Start draw sound
      setActivePath([level.source]);
    } else {
      const clickedFlower = level.flowers.find(f => isSamePoint(f.position, p));
      if (clickedFlower) {
        setPaths(prev => prev.filter(path => path.flowerId !== clickedFlower.id));
      }
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!activePath || !level) return;
    e.preventDefault();
    const p = getGridPoint(e);
    if (!p || isObstacle(p)) return;
    
    // Check Snail Collision while drawing
    if (snails.some(s => isSamePoint(s.position, p))) {
        setActivePath(null); 
        playSynthSound('error', isMuted);
        return;
    }

    if (activePath.length === 0) return;
    const last = activePath[activePath.length - 1];
    if (isSamePoint(p, last)) return;
    
    const dist = Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
    if (dist !== 1) return;

    if (activePath.length > 1 && isSamePoint(p, activePath[activePath.length - 2])) {
      setActivePath(prev => prev ? prev.slice(0, -1) : null);
      return;
    }

    if (activePath.some(pt => isSamePoint(pt, p))) return;

    const filteredPaths = paths.filter(path => {
        const intersection = path.points.some(pt => isSamePoint(pt, p));
        if (isSamePoint(p, level.source)) return true; 
        return !intersection;
    });
    if (filteredPaths.length !== paths.length) setPaths(filteredPaths);

    setActivePath([...activePath, p]);
  };

  const onPointerUp = () => {
    if (!activePath || !level) return;
    if (activePath.length === 0) {
        setActivePath(null);
        return;
    }
    const end = activePath[activePath.length - 1];
    const flower = level.flowers.find(f => isSamePoint(f.position, end));

    if (flower) {
        const turns = countTurns(activePath);
        const isValid = turns === flower.requiredTurns;
        if (isValid) playSynthSound('water', isMuted); // Valid connect sound
        
        setPaths(prev => [...prev.filter(p => p.flowerId !== flower.id), {
            flowerId: flower.id,
            points: activePath,
            isComplete: true,
            isValid
        }]);
    }
    setActivePath(null);
  };

  // --- Rendering Helpers ---
  const toPct = (n: number) => {
    const size = level?.gridSize || 8;
    return (n * 100 / size) + (100 / size / 2);
  };

  const getPathD = (pts: Point[]) => {
    if (pts.length < 2) return '';
    return pts.map((p, i) => `${i===0?'M':'L'} ${toPct(p.x)} ${toPct(p.y)}`).join(' ');
  };

  // --- VIEWS ---

  if (view === 'START') {
      return <StartScreen 
        onStart={handleStartGame} 
        onInstructions={() => setView('INSTRUCTIONS')} 
        isDark={isDark}
        toggleTheme={toggleTheme}
        isMuted={isMuted}
        toggleSound={toggleSound}
      />;
  }
  if (view === 'INSTRUCTIONS') {
      return <InstructionsScreen onBack={() => setView('START')} />;
  }
  if (view === 'VICTORY') {
      return <VictoryScreen onRestart={handleRestartGame} />;
  }
  if (view === 'LEVEL_SELECT') {
      return <LevelSelectScreen maxLevel={maxLevel} onSelectLevel={handleSelectLevel} onBack={handleBackToStart} />;
  }
  if (!level) return <div className="flex h-full items-center justify-center text-primary font-bold animate-pulse">Growing Garden...</div>;

  if (view === 'ACHIEVEMENT' && justUnlocked) {
      return (
      <div className="fixed inset-0 z-50 flex flex-col h-full w-full bg-achievement-bg text-white animate-in fade-in duration-500 overflow-hidden pt-safe-top pb-safe-bottom">
         <div className="absolute inset-0 pointer-events-none opacity-40">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.3),transparent_70%)] animate-pulse"></div>
            {/* Sparkles */}
            <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-white rounded-full animate-ping"></div>
            <div className="absolute top-3/4 right-1/4 w-3 h-3 bg-accent-gold rounded-full animate-pulse"></div>
         </div>
         
         <div className="w-full p-6 flex-none flex items-center justify-center relative z-20">
            <div className="text-center text-xs font-bold tracking-[0.3em] uppercase text-white/60 border border-white/20 px-4 py-2 rounded-full backdrop-blur-md">Collection Update</div>
         </div>
         
         <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center p-4 relative z-10 min-h-0">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-emerald-200 text-center mb-1 drop-shadow-sm">Discovery!</h1>
            
            <div className="relative w-64 h-64 my-8 group flex-shrink-0 perspective-1000">
               {/* Glowing Rings */}
               <div className="absolute inset-0 border-2 border-dashed border-white/10 rounded-full animate-[spin_20s_linear_infinite]"></div>
               <div className="absolute inset-[-20px] border border-accent-green/20 rounded-full animate-[spin_15s_linear_infinite_reverse]"></div>
               <div className="absolute inset-0 bg-accent-green/10 rounded-full blur-xl animate-pulse"></div>
               
               {/* Card Container */}
               <div className="relative w-full h-full bg-gradient-to-b from-emerald-800/80 to-black/80 rounded-[2rem] flex items-center justify-center shadow-2xl border border-accent-green/30 backdrop-blur-xl overflow-hidden transform transition-transform hover:scale-105 duration-500">
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
                  <img src={justUnlocked.imageUrl} alt={justUnlocked.name} className="w-[75%] h-[75%] object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)] z-10" />
               </div>

               {/* New Badge */}
               <div className="absolute -top-4 -right-4 bg-accent-gold text-yellow-900 px-5 py-2 rounded-full text-sm font-black uppercase tracking-wider shadow-lg transform rotate-12 border-2 border-white/50">New!</div>
            </div>
            
            <h3 className="text-3xl font-serif italic text-white mb-2">{justUnlocked.name}</h3>
            <p className="text-accent-green font-medium">+100 Flower Tokens</p>
         </div>
         
         <div className="p-8 w-full flex-none flex justify-center bg-gradient-to-t from-black/80 to-transparent">
            <button onClick={closeAchievement} className="w-full max-w-sm bg-white text-achievement-bg py-4 rounded-full font-bold text-lg hover:bg-emerald-50 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)] flex items-center justify-center gap-2">
               <span>Continue Journey</span>
               <Icon name="arrow_forward" className="text-xl" />
            </button>
         </div>
      </div>
    );
  }

  // --- GAME VIEW ---
  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto relative bg-background-light dark:bg-background-dark pt-safe-top pb-safe-bottom transition-colors duration-500">
      {/* HEADER */}
      <header className="px-6 pt-8 pb-4 flex justify-between items-center relative z-10">
         <button onClick={handleUndo} className="bg-panel-light dark:bg-panel-dark shadow-soft w-12 h-12 rounded-full flex items-center justify-center text-text-main dark:text-text-dark border border-stone-100 dark:border-stone-800 hover:scale-105 active:scale-95 transition-all">
            <Icon name="undo" className="opacity-60 text-xl" />
         </button>

         <div className="flex flex-col items-center">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white/60 dark:bg-black/30 rounded-full backdrop-blur-sm mb-1 shadow-sm border border-white/50 dark:border-white/10">
               <Icon name="local_florist" className="text-pink-500 text-lg" />
               <span className="text-sm font-bold text-text-main dark:text-text-dark">{score}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-widest text-text-main dark:text-text-dark uppercase">Level {levelIndex}</h1>
         </div>

         {/* Menu / Settings */}
         <div className="flex gap-2">
             <button onClick={handleGoHome} className="bg-panel-light dark:bg-panel-dark shadow-soft w-12 h-12 rounded-full flex items-center justify-center text-text-main dark:text-text-dark border border-stone-100 dark:border-stone-800 hover:scale-105 active:scale-95 transition-all" aria-label="Level Select">
                <Home className="opacity-60 w-5 h-5" />
             </button>
         </div>
      </header>
      
      {/* Sub Header (Settings) */}
      <div className="px-6 pb-2 flex justify-end gap-2 z-10">
         <button onClick={toggleTheme} className="w-8 h-8 rounded-full bg-white/50 dark:bg-black/30 flex items-center justify-center text-text-main dark:text-text-dark hover:scale-110 transition-transform">
             {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
         </button>
         <button onClick={toggleSound} className="w-8 h-8 rounded-full bg-white/50 dark:bg-black/30 flex items-center justify-center text-text-main dark:text-text-dark hover:scale-110 transition-transform">
             {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
         </button>
      </div>

      {/* HINT BAR */}
      <div className="flex justify-center mb-4 z-10">
         <button 
           onClick={useHint}
           disabled={score < 10}
           className={`group flex items-center space-x-2 border px-5 py-1.5 rounded-full shadow-sm transition-all ${
             score >= 10 
              ? 'bg-white/60 dark:bg-white/10 border-white/50 dark:border-white/10 hover:bg-white dark:hover:bg-white/20 cursor-pointer' 
              : 'bg-stone-100/50 dark:bg-stone-800/50 border-stone-200/50 dark:border-stone-700/50 opacity-50 cursor-not-allowed'
           }`}
         >
            <Icon name="lightbulb" className="text-amber-400 text-sm group-hover:rotate-12 transition-transform" />
            <span className="text-xs font-bold uppercase tracking-widest text-text-main/70 dark:text-text-dark/70">Hint (10)</span>
         </button>
      </div>

      {/* GAME BOARD CONTAINER */}
      <div className="flex-1 px-4 flex flex-col justify-start">
         <div 
           className="bg-panel-light dark:bg-panel-dark rounded-4xl border border-stone-100 dark:border-stone-800 shadow-xl ring-4 ring-white/40 dark:ring-black/20 overflow-hidden relative flex items-center justify-center transition-colors duration-500"
           onPointerDown={onPointerDown}
           onPointerMove={onPointerMove}
           onPointerUp={onPointerUp}
           onPointerLeave={onPointerUp}
         >
           <div className="w-full aspect-square p-4 relative">
             <div className="w-full h-full relative">
               
               {/* GRID */}
               <div ref={gridRef} className="absolute inset-0 grid" style={{
                  gridTemplateColumns: `repeat(${level.gridSize}, 1fr)`,
                  gridTemplateRows: `repeat(${level.gridSize}, 1fr)`
               }}>
                  {Array.from({ length: level.gridSize * level.gridSize }).map((_, i) => {
                     const x = i % level.gridSize;
                     const y = Math.floor(i / level.gridSize);
                     const pt = {x, y};
                     
                     const isSource = isSamePoint(pt, level.source);
                     const flower = level.flowers.find(f => isSamePoint(f.position, pt));
                     const rock = level.obstacles.find(o => isSamePoint(o, pt));
                     const snail = snails.find(s => isSamePoint(s.position, pt));
                     const solvedPath = paths.find(p => p.flowerId === flower?.id && p.isValid);

                     return (
                        <div key={i} className="w-full h-full p-[3px] sm:p-1">
                          <div className="relative w-full h-full rounded-xl bg-black/[0.03] dark:bg-white/[0.05]">
                             <div className="absolute inset-0 overflow-hidden rounded-xl">
                                <LeafBackground />
                             </div>

                             <div className="absolute inset-0 flex items-center justify-center z-10">
                                 {isSource && (
                                    <div className="relative z-20">
                                       <div className="absolute inset-0 bg-blue-100 dark:bg-blue-900 rounded-full scale-150 animate-ping opacity-20"></div>
                                       <div className="pulse-ring w-8 h-8 sm:w-10 sm:h-10 bg-primary rounded-full shadow-md flex items-center justify-center text-white relative z-10 border-2 border-white dark:border-white/20">
                                          <Icon name="water_drop" className="text-lg opacity-90" />
                                       </div>
                                    </div>
                                 )}

                                 {rock && (
                                    <div className="relative w-[70%] h-[70%] drop-shadow-md select-none transform rotate-6">
                                       <img src={ROCK_IMAGE_URL} alt="rock" className="w-full h-full object-contain pointer-events-none" draggable={false} />
                                    </div>
                                 )}

                                 {/* Snail */}
                                 {snail && (
                                     <div 
                                        className="relative w-[80%] h-[80%] drop-shadow-md select-none transition-all duration-700 ease-in-out z-20"
                                        style={{ 
                                            transform: `scaleX(${snail.direction.x > 0 ? -1 : 1})`
                                        }}
                                     >
                                         <img src={SNAIL_IMAGE_URL} alt="snail" className="w-full h-full object-contain pointer-events-none" draggable={false} />
                                     </div>
                                 )}

                                 {flower && (
                                    <div className={`relative w-[60%] h-[60%] transition-transform duration-500 ${solvedPath ? 'scale-110' : 'animate-float'}`}>
                                       <FlowerAsset index={flower.flowerIndex} className="w-full h-full" />
                                    </div>
                                 )}
                                 
                                 {flower && (
                                     <div className={`absolute top-0.5 right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold shadow-sm border border-white dark:border-white/20 transition-colors z-20 ${solvedPath ? 'bg-green-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                                          {flower.requiredTurns}
                                     </div>
                                 )}
                             </div>
                          </div>
                        </div>
                     )
                  })}
               </div>

               {/* SVG LAYER */}
               <svg className="absolute inset-0 w-full h-full pointer-events-none z-30" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>
                  
                  {activeHints.map(fid => {
                    const f = level.flowers.find(fl => fl.id === fid);
                    return f ? (
                      <path key={fid} d={getPathD(f.solutionPath)} fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="6 8" strokeLinecap="round" className="opacity-40" vectorEffect="non-scaling-stroke" />
                    ) : null;
                  })}

                  {paths.map(p => (
                    <g key={p.flowerId}>
                      <path d={getPathD(p.points)} fill="none" stroke={p.isValid ? '#8CAAF3' : '#9ca3af'} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="transition-all duration-300" style={{ filter: p.isValid ? 'url(#glow)' : 'none' }} vectorEffect="non-scaling-stroke" />
                      {p.isValid && (
                         <path d={getPathD(p.points)} fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" className="flow-animation opacity-60" vectorEffect="non-scaling-stroke" />
                      )}
                    </g>
                  ))}

                  {activePath && (
                     <path d={getPathD(activePath)} fill="none" stroke="#8CAAF3" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="opacity-80" vectorEffect="non-scaling-stroke" />
                  )}
               </svg>
             </div>
           </div>
         </div>
      </div>

      {/* RESTORED PILL-SHAPED NEXT LEVEL BUTTON (Absolute Position) */}
      {isLevelComplete && (
        <div className="absolute bottom-24 mb-safe-bottom left-0 right-0 flex justify-center z-[100] animate-in slide-in-from-bottom-4 fade-in duration-500 pointer-events-none">
             <button 
                onClick={handleNextLevel} 
                className="pointer-events-auto relative bg-text-main dark:bg-text-dark text-background-light dark:text-background-dark rounded-full font-bold shadow-xl flex items-center justify-center overflow-hidden hover:scale-105 active:scale-95 transition-transform group w-48 h-12 border-2 border-white/20"
             >
                {/* Progress Bar Background */}
                <div className="absolute left-0 top-0 bottom-0 bg-white/30 animate-fill-bar z-0"></div>
                
                <div className="relative z-10 flex items-center gap-2">
                   <Play size={20} fill="currentColor" />
                   <span>Next Level</span>
                </div>
             </button>
        </div>
      )}
    </div>
  );
};
