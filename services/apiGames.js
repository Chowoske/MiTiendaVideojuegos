// services/apiGames.js
import axios from 'axios';

const API_KEY = '984bf3a5eaf945ca870ca7449ef244f3';
const BASE_URL = 'https://api.rawg.io/api';

// Función para asignar un precio aleatorio
const generatePrice = () => {
  const min = 9.99;
  const max = 69.99;
  const price = (Math.random() * (max - min) + min).toFixed(2);
  return parseFloat(price);
};

export const getCurrentGames = async () => {
  try {
    const response = await axios.get(`${BASE_URL}/games`, {
      params: {
        key: API_KEY,
        page_size: 40,
        ordering: '-rating',
      },
    });

    const gamesWithPrices = response.data.results.map((game) => ({
      ...game,
      price: generatePrice(),
    }));

    return gamesWithPrices;
  } catch (error) {
    console.error('Error fetching current games:', error.message);
    return [];
  }
};

export const getGameDetails = async (gameId) => {
  try {
    const response = await axios.get(`${BASE_URL}/games/${gameId}`, {
      params: { key: API_KEY },
    });

    const game = response.data;

    // Agrega precio simulado también aquí
    return {
      ...game,
      price: generatePrice(),
    };
  } catch (error) {
    console.error('Error fetching game details:', error.message);
    return null;
  }
};
