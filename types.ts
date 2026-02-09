
export interface Point {
  x: number;
  y: number;
}

export interface Flower {
  id: number;
  position: Point;
  requiredTurns: number;
  emoji: string;
  flowerIndex: number; // Index in the global flower list (0-19)
  solutionPath: Point[]; // The generated path, used for hints and scoring
}

export interface Path {
  flowerId: number;
  points: Point[];
  isComplete: boolean;
  isValid: boolean; // meets turn requirements
}

export interface MovingObstacle {
  id: number;
  position: Point;
  direction: Point;
  type: 'snail';
}

export interface LevelData {
  gridSize: number;
  source: Point;
  flowers: Flower[];
  obstacles: Point[]; // Rocks
  movingObstacles: MovingObstacle[];
}
