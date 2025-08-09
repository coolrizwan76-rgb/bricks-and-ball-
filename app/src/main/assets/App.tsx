import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { GameState, Vector2D, Brick } from './types';
import {
  PADDLE_WIDTH_PERCENT,
  PADDLE_HEIGHT,
  PADDLE_Y_OFFSET,
  BALL_RADIUS,
  INITIAL_BALL_SPEED,
  BRICK_ROWS,
  BRICK_COLUMNS,
  BRICK_HEIGHT,
  BRICK_GAP,
  BRICK_TOP_OFFSET,
  INITIAL_LIVES,
  BRICK_COLORS,
} from './constants';
import UIOverlay from './components/UIOverlay';
import {
  initAudio,
  playPaddleHitSound,
  playWallHitSound,
  playBrickBreakSound,
  playLoseLifeSound,
} from './utils/sound';
import { showInterstitialAd } from './utils/ads';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('start');
  const [boardSize, setBoardSize] = useState({ width: 0, height: 0 });
  const [paddlePosition, setPaddlePosition] = useState(0);
  const [ballPosition, setBallPosition] = useState<Vector2D>({ x: 0, y: 0 });
  const [ballVelocity, setBallVelocity] = useState<Vector2D>({ x: 0, y: 0 });
  const [bricks, setBricks] = useState<Brick[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(INITIAL_LIVES);

  const gameBoardRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number>(0);

  const paddleWidth = boardSize.width * PADDLE_WIDTH_PERCENT;

  const createBricks = useCallback(() => {
    if (boardSize.width === 0) return [];
    const newBricks: Brick[] = [];
    const totalBrickWidth = (boardSize.width - BRICK_GAP * (BRICK_COLUMNS + 1));
    const brickWidth = totalBrickWidth / BRICK_COLUMNS;

    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLUMNS; c++) {
        newBricks.push({
          position: {
            x: BRICK_GAP + c * (brickWidth + BRICK_GAP),
            y: BRICK_TOP_OFFSET + r * (BRICK_HEIGHT + BRICK_GAP),
          },
          width: brickWidth,
          height: BRICK_HEIGHT,
          isVisible: true,
          color: BRICK_COLORS[r % BRICK_COLORS.length],
        });
      }
    }
    return newBricks;
  }, [boardSize.width]);

  const resetGame = useCallback(() => {
    setScore(0);
    setLives(INITIAL_LIVES);
    setBricks(createBricks());
    const initialPaddleX = (boardSize.width - paddleWidth) / 2;
    setPaddlePosition(initialPaddleX);
    setBallPosition({ x: boardSize.width / 2, y: boardSize.height / 2 + 100 });
    const angle = Math.PI / 4 + (Math.random() * Math.PI) / 2;
    setBallVelocity({
      x: Math.cos(angle) * INITIAL_BALL_SPEED,
      y: Math.sin(angle) * INITIAL_BALL_SPEED,
    });
  }, [boardSize, paddleWidth, createBricks]);

  useEffect(() => {
    const board = gameBoardRef.current;
    if (board) {
      setBoardSize({ width: board.clientWidth, height: board.clientHeight });
    }
  }, []);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  const startGame = () => {
    initAudio(); // Initialize Web Audio on user interaction
    if (gameState === 'start' || gameState === 'gameOver' || gameState === 'levelComplete') {
      if (gameState !== 'start') resetGame();
      setGameState('playing');
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!gameBoardRef.current) return;
    const rect = gameBoardRef.current.getBoundingClientRect();
    const newX = e.clientX - rect.left - paddleWidth / 2;
    setPaddlePosition(Math.max(0, Math.min(newX, boardSize.width - paddleWidth)));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!gameBoardRef.current) return;
    const rect = gameBoardRef.current.getBoundingClientRect();
    const newX = e.touches[0].clientX - rect.left - paddleWidth / 2;
    setPaddlePosition(Math.max(0, Math.min(newX, boardSize.width - paddleWidth)));
  };

  const gameLoop = useCallback(() => {
    if (gameState !== 'playing') return;

    setBallPosition((prevPos) => ({
      x: prevPos.x + ballVelocity.x,
      y: prevPos.y + ballVelocity.y,
    }));

    setBallPosition((currentBallPos) => {
        let newVel = { ...ballVelocity };
        let newPos = { ...currentBallPos };

        // Wall collision
        if (newPos.x <= BALL_RADIUS || newPos.x >= boardSize.width - BALL_RADIUS) {
            newVel.x *= -1;
            playWallHitSound();
        }
        if (newPos.y <= BALL_RADIUS) {
            newVel.y *= -1;
            playWallHitSound();
        }

        // Paddle collision
        const paddleY = boardSize.height - PADDLE_Y_OFFSET - PADDLE_HEIGHT;
        if (
            newPos.y + BALL_RADIUS >= paddleY &&
            newPos.y - BALL_RADIUS <= paddleY + PADDLE_HEIGHT &&
            newPos.x >= paddlePosition &&
            newPos.x <= paddlePosition + paddleWidth
        ) {
            newVel.y *= -1;
            playPaddleHitSound();
            const hitPoint = (newPos.x - (paddlePosition + paddleWidth / 2)) / (paddleWidth / 2);
            newVel.x = hitPoint * INITIAL_BALL_SPEED * 1.2;
            newPos.y = paddleY - BALL_RADIUS; // prevent sticking
        }

        // Bottom wall (lose life)
        if (newPos.y >= boardSize.height - BALL_RADIUS) {
            playLoseLifeSound();
            setLives((prev) => {
                const newLives = prev - 1;
                if (newLives <= 0) {
                    showInterstitialAd(); // Request an ad on game over
                    setGameState('gameOver');
                    return 0;
                }
                // Reset ball and paddle for next life
                newPos = { x: boardSize.width / 2, y: boardSize.height / 2 + 100 };
                const angle = Math.PI / 4 + (Math.random() * Math.PI) / 2;
                newVel = { x: Math.cos(angle) * INITIAL_BALL_SPEED, y: Math.sin(angle) * INITIAL_BALL_SPEED };
                setPaddlePosition((boardSize.width - paddleWidth) / 2);
                return newLives;
            });
        }
        
        // Brick collision
        const newBricks = [...bricks];
        let bricksLeft = false;
        let brickHitInFrame = false;
        for(let i=0; i < newBricks.length; i++){
            const brick = newBricks[i];
            if(brick.isVisible) {
                const ballTop = newPos.y - BALL_RADIUS;
                const ballBottom = newPos.y + BALL_RADIUS;
                const ballLeft = newPos.x - BALL_RADIUS;
                const ballRight = newPos.x + BALL_RADIUS;

                const brickTop = brick.position.y;
                const brickBottom = brick.position.y + brick.height;
                const brickLeft = brick.position.x;
                const brickRight = brick.position.x + brick.width;
                
                if (ballRight > brickLeft && ballLeft < brickRight && ballBottom > brickTop && ballTop < brickBottom) {
                    
                    brick.isVisible = false;
                    brickHitInFrame = true;

                    // Improved collision response to prevent ball getting stuck
                    const prevBallTop = currentBallPos.y - BALL_RADIUS;
                    const prevBallBottom = currentBallPos.y + BALL_RADIUS;
                    
                    if (prevBallBottom <= brickTop || prevBallTop >= brickBottom) {
                       newVel.y *= -1; // Hit from top or bottom
                    } else {
                       newVel.x *= -1; // Hit from sides
                    }
                    
                    setScore(s => s + 10);
                }
            }
            if(brick.isVisible) bricksLeft = true;
        }

        if (brickHitInFrame) {
            playBrickBreakSound();
        }

        setBricks(newBricks);
        if(!bricksLeft && bricks.length > 0) {
            showInterstitialAd(); // Request an ad on level complete
            setGameState('levelComplete');
        }

        setBallVelocity(newVel);
        return newPos;
    });

    animationFrameId.current = requestAnimationFrame(gameLoop);
  }, [gameState, ballVelocity, boardSize, paddlePosition, paddleWidth, bricks, lives]);
  
  useEffect(() => {
    if (gameState === 'playing') {
      animationFrameId.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [gameState, gameLoop]);

  return (
    <div
      ref={gameBoardRef}
      className="relative w-full h-full bg-stone-950 overflow-hidden cursor-none"
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
    >
      <UIOverlay gameState={gameState} score={score} onStart={startGame} onRestart={() => { resetGame(); setGameState('start'); }} />
      
      {/* Game Header */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 text-white font-bold">
        <div className="text-2xl">SCORE: <span className="text-amber-400">{score}</span></div>
        <div className="text-2xl">LIVES: <span className="text-red-500">{'❤'.repeat(lives)}</span></div>
      </div>

      {/* Paddle */}
      <div
        className="absolute bg-gradient-to-t from-amber-500 to-amber-300 rounded-lg shadow-lg"
        style={{
          left: `${paddlePosition}px`,
          bottom: `${PADDLE_Y_OFFSET}px`,
          width: `${paddleWidth}px`,
          height: `${PADDLE_HEIGHT}px`,
          transform: `translateX(0)`, // for GPU acceleration
        }}
      />

      {/* Ball */}
      <div
        className="absolute bg-white rounded-full shadow-2xl"
        style={{
          left: `${ballPosition.x - BALL_RADIUS}px`,
          top: `${ballPosition.y - BALL_RADIUS}px`,
          width: `${BALL_RADIUS * 2}px`,
          height: `${BALL_RADIUS * 2}px`,
          transform: `translateZ(0)`, // for GPU acceleration
        }}
      />

      {/* Bricks */}
      {bricks.map((brick, index) =>
        brick.isVisible ? (
          <div
            key={index}
            className="absolute rounded-sm transition-opacity duration-300"
            style={{
              left: `${brick.position.x}px`,
              top: `${brick.position.y}px`,
              width: `${brick.width}px`,
              height: `${brick.height}px`,
              backgroundColor: brick.color,
              boxShadow: `inset 0 0 5px rgba(0,0,0,0.4)`
            }}
          />
        ) : null
      )}
    </div>
  );
};

export default App;