// rawg-tags-counter.js
const axios = require('axios');

const API_KEY = '984bf3a5eaf945ca870ca7449ef244f3'; // Reemplaza con tu propia API Key
const PAGE_SIZE = 40;
const TOTAL_PAGES = 10; // Puedes aumentar esto para obtener más juegos

const uniqueTags = new Map();

async function fetchGames(page) {
  const url = `https://api.rawg.io/api/games?page=${page}&page_size=${PAGE_SIZE}&key=${API_KEY}`;
  const response = await axios.get(url);
  return response.data.results;
}

(async () => {
  console.log("Descargando juegos...");

  for (let page = 1; page <= TOTAL_PAGES; page++) {
    const games = await fetchGames(page);
    games.forEach((game) => {
      if (Array.isArray(game.tags)) {
        game.tags.forEach((tag) => {
          if (!uniqueTags.has(tag.id)) {
            uniqueTags.set(tag.id, tag.name);
          }
        });
      }
    });
    console.log(`Página ${page} completada`);
  }

  console.log(`\n✅ Total de tags únicos: ${uniqueTags.size}`);
  console.log("Algunos tags:");
  console.log(Array.from(uniqueTags.values()).slice(0, 30).join(', ')); // muestra los primeros 30

})();