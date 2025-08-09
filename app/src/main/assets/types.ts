
export interface Vector2D {
  x: number;
  y: number;
}

export interface Brick {
  position: Vector2D;
  width: number;
  height: number;
  isVisible: boolean;
  color: string;
}

export type GameState = 'start' | 'playing' | 'gameOver' | 'levelComplete';
