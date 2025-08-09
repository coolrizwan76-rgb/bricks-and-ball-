
import React from 'react';
import type { GameState } from '../types';

interface UIOverlayProps {
  gameState: GameState;
  score: number;
  onStart: () => void;
  onRestart: () => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ gameState, score, onStart, onRestart }) => {
  if (gameState === 'playing') {
    return null;
  }

  const getTitle = () => {
    switch (gameState) {
      case 'start':
        return 'Brick and Ball';
      case 'gameOver':
        return 'Game Over';
      case 'levelComplete':
        return 'You Win!';
      default:
        return '';
    }
  };

  const getButtonText = () => {
    switch (gameState) {
      case 'start':
        return 'Start Game';
      case 'gameOver':
      case 'levelComplete':
        return 'Play Again';
      default:
        return '';
    }
  };

  const handleButtonClick = () => {
    if (gameState === 'start') {
      onStart();
    } else {
      onRestart();
    }
  };

  return (
    <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col justify-center items-center z-30 backdrop-blur-sm">
      <div className="text-center text-white p-8 rounded-xl bg-stone-800/80 shadow-2xl border border-stone-700">
        <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-600">
          {getTitle()}
        </h1>
        {gameState !== 'start' && (
          <p className="text-2xl mb-8 text-stone-300">Final Score: {score}</p>
        )}
        <button
          onClick={handleButtonClick}
          className="px-8 py-4 bg-gradient-to-br from-amber-500 to-orange-600 text-white font-bold text-xl rounded-lg shadow-lg hover:scale-105 transform transition-transform duration-300 focus:outline-none focus:ring-4 focus:ring-amber-300"
        >
          {getButtonText()}
        </button>
         {gameState === 'start' && (
           <p className="text-stone-400 mt-8 text-sm">Move mouse or finger to control the paddle</p>
         )}
      </div>
    </div>
  );
};

export default UIOverlay;