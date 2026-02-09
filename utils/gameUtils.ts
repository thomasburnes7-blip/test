
import { Point, LevelData, Flower, MovingObstacle } from '../types';

// CDN Base for Twemoji SVGs (Fast, Cartoon style, Cacheable)
const CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg';

export const LEAF_IMAGE_URL = `${CDN_BASE}/1f343.svg`; // Leaf Fluttering in Wind
export const ROCK_IMAGE_URL = `${CDN_BASE}/1faa8.svg`; // Rock
export const SNAIL_IMAGE_URL = `${CDN_BASE}/1f40c.svg`; // Snail
export const TROPHY_IMAGE_URL = `${CDN_BASE}/1f3c6.svg`; // Trophy

// STRICTLY FLOWERS (No leaves, mushrooms, cactus, etc.)
export const FLOWER_IMAGES = [
  `${CDN_BASE}/1f339.svg`, // Rose
  `${CDN_BASE}/1f33c.svg`, // Daisy/Blossom
  `${CDN_BASE}/1f337.svg`, // Tulip
  `${CDN_BASE}/1f33b.svg`, // Sunflower
  `${CDN_BASE}/1f33a.svg`, // Hibiscus
  `${CDN_BASE}/1f338.svg`, // Cherry Blossom
  `${CDN_BASE}/1f3f5.svg`, // Rosette
  `${CDN_BASE}/1f4ae.svg`, // White Flower
  `${CDN_BASE}/1fab7.svg`, // Lotus
  `${CDN_BASE}/1f490.svg`, // Bouquet
  `${CDN_BASE}/1f331.svg`, // Seedling (Kept as 'Young Flower')
  `${CDN_BASE}/1f340.svg`, // Four Leaf Clover (Garden luck)
  `${CDN_BASE}/2618.svg`,   // Shamrock
  `${CDN_BASE}/1f33e.svg`   // Sheaf (Grain/Lavender aesthetic)
];

// Re-mapping to standard approachable emojis for the grid (Visual fallback)
export const GRID_EMOJIS = [
  '🌹', '🌼', '🌷', '🌻', '🌺', 
  '🌸', '🏵️', '💮', '🪷', '💐', 
  '🌱', '🍀', '☘️', '🌾'
];

export const FLOWER_NAMES = [
  "Red Rose", "Daisy", "Pink Tulip", "Sunflower", "Hibiscus", 
  "Cherry Blossom", "Rosette", "White Flower", "Royal Lotus", "Grand Bouquet",
  "Sprout", "Lucky Clover", "Shamrock", "Golden Grain"
];

export const MAX_GAME_LEVEL = 70;

// --- Helper Functions ---

export const isSamePoint = (p1: Point | undefined | null, p2: Point | undefined | null): boolean => {
  if (!p1 || !p2) return false;
  return p1.x === p2.x && p1.y === p2.y;
};

export const isValidPoint = (p: Point, gridSize: number): boolean => 
  p.x >= 0 && p.x < gridSize && p.y >= 0 && p.y < gridSize;

export const countTurns = (path: Point[]): number => {
  if (path.length < 3) return 0;
  let turns = 0;
  for (let i = 2; i < path.length; i++) {
    const p1 = path[i - 2];
    const p2 = path[i - 1];
    const p3 = path[i];

    const dx1 = p2.x - p1.x;
    const dy1 = p2.y - p1.y;
    const dx2 = p3.x - p2.x;
    const dy2 = p3.y - p2.y;

    if (dx1 !== dx2 || dy1 !== dy2) {
      turns++;
    }
  }
  return turns;
};

// --- Procedural Generation ---

const getRandomInt = (min: number, max: number) => 
  Math.floor(Math.random() * (max - min + 1)) + min;

const getNeighbors = (p: Point, gridSize: number): Point[] => {
  const neighbors = [
    { x: p.x + 1, y: p.y },
    { x: p.x - 1, y: p.y },
    { x: p.x, y: p.y + 1 },
    { x: p.x, y: p.y - 1 },
  ];
  return neighbors.filter(n => isValidPoint(n, gridSize));
};

interface DifficultyConfig {
  gridSize: number;
  numFlowers: number;
  rockDensity: number; // 0 to 1
  maxTurns: number;
  numSnails: number;
}

const getDifficulty = (level: number): DifficultyConfig => {
  if (level <= 3) return { gridSize: 5, numFlowers: 1, rockDensity: 0, maxTurns: 3, numSnails: 0 };
  if (level <= 6) return { gridSize: 6, numFlowers: 2, rockDensity: 0.05, maxTurns: 4, numSnails: 0 };
  if (level <= 10) return { gridSize: 7, numFlowers: 2, rockDensity: 0.1, maxTurns: 6, numSnails: 0 };
  if (level <= 20) return { gridSize: 8, numFlowers: 3, rockDensity: 0.15, maxTurns: 8, numSnails: 1 };
  if (level <= 30) return { gridSize: 8, numFlowers: 3, rockDensity: 0.2, maxTurns: 10, numSnails: 2 };
  
  // High Levels (30+)
  // Cap difficulty to avoid generation crashes
  const extraDifficulty = Math.floor((level - 30) / 10);
  
  // Cap rocks at 25% to leave room for paths
  const cappedRockDensity = Math.min(0.25, 0.2 + (extraDifficulty * 0.01));
  const cappedFlowers = Math.min(5, 3 + Math.floor(extraDifficulty/2));
  
  return { 
      gridSize: 8, 
      numFlowers: cappedFlowers, 
      rockDensity: cappedRockDensity, 
      maxTurns: 10 + (extraDifficulty * 2), 
      numSnails: Math.min(3, 2 + Math.floor(extraDifficulty / 2)) 
  };
};

export const generateLevel = (levelIndex: number): LevelData => {
  const config = getDifficulty(levelIndex);
  const { gridSize, numFlowers, rockDensity } = config;

  let success = false;
  let data: LevelData = { gridSize, source: { x: 0, y: 0 }, flowers: [], obstacles: [], movingObstacles: [] };

  // Attempt generation
  let attempts = 0;
  while (!success && attempts < 300) {
    attempts++;
    try {
      const occupied = new Set<string>();
      const source: Point = {
        x: getRandomInt(1, gridSize - 2),
        y: getRandomInt(1, gridSize - 2),
      };
      
      occupied.add(`${source.x},${source.y}`);
      const flowers: Flower[] = [];
      const obstacles: Point[] = [];
      const movingObstacles: MovingObstacle[] = [];

      // 1. Generate Paths & Flowers
      for (let i = 0; i < numFlowers; i++) {
        let currentPath: Point[] = [source];
        let currentPos = source;
        let steps = 0;
        const maxSteps = gridSize * 3; 
        
        // Random walk
        // eslint-disable-next-line
        while (steps < maxSteps) {
          const neighbors = getNeighbors(currentPos, gridSize).filter(n => !occupied.has(`${n.x},${n.y}`));

          if (neighbors.length === 0) break;

          const next = neighbors[getRandomInt(0, neighbors.length - 1)];
          currentPath.push(next);
          occupied.add(`${next.x},${next.y}`);
          currentPos = next;
          steps++;
          
          const minSteps = Math.max(3, config.maxTurns);
          if (steps > minSteps && Math.random() > 0.6) break;
        }

        if (currentPath.length < 3) throw new Error("Path too short");

        const turns = countTurns(currentPath);
        if (turns < 1 || turns > config.maxTurns) throw new Error("Invalid turns count");

        // Unlock a new flower every 5 levels
        const unlockedStage = Math.floor(levelIndex / 5);
        // If we ran out of flowers, stop appearing new ones (cycle last few or just clamp)
        // Prompt says "from some point they stop appear", so we clamp the index
        const maxAvailableIndex = Math.min(unlockedStage + 1, FLOWER_IMAGES.length);
        
        // Visual variety: Pick from unlocked pool
        const fIndex = (unlockedStage + i) % maxAvailableIndex; 

        flowers.push({
          id: i,
          position: currentPos,
          requiredTurns: turns,
          emoji: GRID_EMOJIS[fIndex],
          flowerIndex: fIndex,
          solutionPath: [...currentPath]
        });
      }

      // 2. Place Rocks in remaining empty spots
      const emptyCells = [];
      for(let y=0; y<gridSize; y++) {
        for(let x=0; x<gridSize; x++) {
          if (!occupied.has(`${x},${y}`)) {
            emptyCells.push({x, y});
          }
        }
      }

      // Shuffle empty cells
      const shuffledEmpty = emptyCells.sort(() => 0.5 - Math.random());
      
      const numRocks = Math.floor(shuffledEmpty.length * rockDensity);
      for(let i=0; i<numRocks; i++) {
        obstacles.push(shuffledEmpty[i]);
      }

      // 3. Place Moving Obstacles (Snails)
      const remainingForSnails = shuffledEmpty.slice(numRocks);
      
      for(let i=0; i < config.numSnails; i++) {
        if (remainingForSnails.length > i) {
           const dirs = [{x:1, y:0}, {x:-1, y:0}, {x:0, y:1}, {x:0, y:-1}];
           const dir = dirs[Math.floor(Math.random() * dirs.length)];
           
           movingObstacles.push({
             id: i,
             position: remainingForSnails[i],
             direction: dir,
             type: 'snail'
           });
        }
      }

      data = { gridSize, source, flowers, obstacles, movingObstacles };
      success = true;
    } catch (e) {
      success = false;
    }
  }

  // Fallback if generation fails repeatedly
  if (!success) {
    if (levelIndex > 1) {
       // Try generating a slightly easier level by using params from 5 levels ago
       return generateLevel(levelIndex - 5); 
    }
    console.warn("Generation failed, falling back to Level 1");
    return generateLevel(1); 
  }

  return data;
};
