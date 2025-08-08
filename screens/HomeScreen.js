// HomeScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCurrentGames, getGameDetails } from '../services/apiGames';

const TAGS_PER_PAGE = 10; // 10 tags por "página"
const MAX_TAGS = 100; // top tags a considerar
const PAGES_TO_FETCH = 5; // cuántas páginas de la API traer (ajusta si hace falta)
const PAGE_SIZE_FETCH = 40; // tamaño por petición (ajusta si quieres)

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const [allGames, setAllGames] = useState([]);
  const [pages, setPages] = useState([]); // array de páginas -> cada página = [{tag, games}]
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const [loading, setLoading] = useState(true);

  const [selectedGame, setSelectedGame] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'search' | 'cart'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Fetch inicial: varias páginas para tener muchos tags
  useEffect(() => {
    fetchBulkGames();
  }, []);

  const fetchBulkGames = async () => {
    setLoading(true);
    try {
      let collected = [];
      for (let p = 1; p <= PAGES_TO_FETCH; p++) {
        // getCurrentGames puede devolver un array o { games, totalCount }
        const res = await getCurrentGames(p, PAGE_SIZE_FETCH);
        const pageGames = Array.isArray(res) ? res : res?.games || [];
        if (!Array.isArray(pageGames)) continue;
        // evitar duplicados globales por id
        pageGames.forEach((g) => {
          if (!collected.find((x) => x.id === g.id)) collected.push(g);
        });
      }

      setAllGames(collected);
      buildTagPages(collected);
    } catch (err) {
      console.error('fetchBulkGames error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Agrupa por tag y crea "páginas" de tags (10 tags por página)
  const buildTagPages = (gamesArray) => {
    const tagMap = {};
    gamesArray.forEach((game) => {
      const tags = game.tags || [];
      tags.forEach((tag) => {
        // Solo tags en inglés/alfanum (evitar ruso/símbolos)
        if (/^[A-Za-z0-9\s-]+$/.test(tag.name)) {
          if (!tagMap[tag.name]) tagMap[tag.name] = [];
          // límite por tag y evitar duplicar el mismo juego dentro del tag
          if (tagMap[tag.name].length < 5 && !tagMap[tag.name].find((g) => g.id === game.id)) {
            tagMap[tag.name].push(game);
          }
        }
      });
    });

    const sortedTagNames = Object.keys(tagMap).slice(0, MAX_TAGS);
    const pagesTemp = [];
    for (let i = 0; i < sortedTagNames.length; i += TAGS_PER_PAGE) {
      const slice = sortedTagNames.slice(i, i + TAGS_PER_PAGE);
      const page = slice.map((tagName) => ({ tag: tagName, games: tagMap[tagName] }));
      pagesTemp.push(page);
    }

    setPages(pagesTemp);
    setCurrentPageIndex(0);
  };

  // Abrir modal con detalles
  const openGameModal = async (game) => {
    setDetailsLoading(true);
    setModalVisible(true);
    try {
      const details = await getGameDetails(game.id);
      // fusionar info básica con detalles
      setSelectedGame({ ...game, ...details });
    } catch (err) {
      console.error('openGameModal error', err);
      setSelectedGame(game);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Búsqueda local sobre allGames (rápido y sin nuevas llamadas)
  const runSearch = (q) => {
    setSearchQuery(q);
    if (!q || q.trim().length < 1) {
      setSearchResults([]);
      return;
    }
    const ql = q.trim().toLowerCase();
    const results = allGames.filter((g) => g.name && g.name.toLowerCase().includes(ql));
    setSearchResults(results);
  };

  if (loading) {
    return (
      <View style={[styles.center, { flex: 1, backgroundColor: styles.container.backgroundColor }]}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  // --- Renderers ---
  const renderGameCard = ({ item }) => {
    return (
      <TouchableOpacity
        onPress={() => openGameModal(item)}
        style={styles.gameCard}
        activeOpacity={0.85}
      >
        {item.background_image ? (
          <Image source={{ uri: item.background_image }} style={styles.gameImage} />
        ) : (
          <View style={[styles.gameImage, styles.noImageBox]}>
            <Text style={styles.noImageText}>🎮</Text>
          </View>
        )}
        <Text style={styles.gameTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.price}>${((item.metacritic || 40) + 9.99).toFixed(2)}</Text>
        <TouchableOpacity style={styles.addButton}>
          <Text style={styles.addButtonText}>Añadir al carrito</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const HomeView = () => {
    const page = pages[currentPageIndex] || [];
    // etiqueta "Podría interesarte" aleatoria:
    const randomPool = Object.values(page).flatMap((p) => p.games);
    const maybe = randomPool.length ? randomPool[Math.floor(Math.random() * randomPool.length)] : null;

    return (
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        {/* Search bar (tocar para ir a Search) */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setActiveTab('search')}
          style={styles.searchBarTouchable}
        >
          <Text style={styles.searchBarText}>🔍 Buscar juegos...</Text>
        </TouchableOpacity>

        {/* Podría interesarte */}
        {maybe && (
          <View style={styles.tagSection}>
            <Text style={styles.tagTitle}>🎯 Podría interesarte</Text>
            <FlatList
              data={page.length ? page[0]?.games || [maybe] : [maybe]}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(it) => `${it.id}-maybe`}
              renderItem={renderGameCard}
            />
          </View>
        )}

        {/* PÁGINA DE TAGS */}
        {page.map(({ tag, games }) => (
          <View key={tag} style={styles.tagSection}>
            <Text style={styles.tagTitle}>{tag}</Text>
            <FlatList
              data={games}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => `${item.id}-${tag}`}
              renderItem={renderGameCard}
            />
          </View>
        ))}

        {/* Paginación visual (números) */}
        <View style={styles.paginationRow}>
          <TouchableOpacity
            style={styles.pageArrow}
            onPress={() => setCurrentPageIndex((i) => Math.max(0, i - 1))}
          >
            <Text style={styles.pageArrowText}>{'<'}</Text>
          </TouchableOpacity>

          <Text style={styles.pageInfo}>
            Página {currentPageIndex + 1} / {pages.length || 1}
          </Text>

          <TouchableOpacity
            style={styles.pageArrow}
            onPress={() => setCurrentPageIndex((i) => Math.min(pages.length - 1, i + 1))}
          >
            <Text style={styles.pageArrowText}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  const SearchView = () => (
    <View style={{ paddingBottom: insets.bottom + 110 }}>
      <View style={styles.searchRow}>
        <TextInput
          value={searchQuery}
          onChangeText={runSearch}
          placeholder="Busca por nombre..."
          placeholderTextColor="#ccc"
          style={styles.searchInputActive}
          autoFocus
        />
        <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); }}>
          <Text style={styles.clearText}>✖</Text>
        </TouchableOpacity>
      </View>

      {searchResults.length === 0 && searchQuery ? (
        <View style={styles.center}>
          <Text style={{ color: '#fff' }}>No se encontraron resultados</Text>
        </View>
      ) : (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => `search-${item.id}`}
          renderItem={renderGameCard}
          horizontal={false}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}
    </View>
  );

  const CartView = () => (
    <View style={[styles.center, { paddingBottom: insets.bottom + 110 }]}>
      <Text style={{ color: '#fff', fontSize: 16 }}>Carrito (vacío por ahora)</Text>
    </View>
  );

  // ----- Modal detalle -----
  const renderModal = () => (
    <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
      <View style={styles.modalBackground}>
        <View style={styles.modalCard}>
          {detailsLoading ? (
            <ActivityIndicator size="large" color="#fff" />
          ) : (
            <>
              <Text style={styles.modalTitle}>{selectedGame?.name}</Text>
              <Text style={styles.modalSub}>Lanzamiento: {selectedGame?.released || '—'}</Text>
              <ScrollView style={{ maxHeight: 220 }}>
                <Text style={styles.modalDescription}>
                  {selectedGame?.description_raw ? selectedGame.description_raw.slice(0, 1200) : 'Descripción no disponible.'}
                </Text>
                <Text style={styles.modalTags}>Tags: {(selectedGame?.tags || []).map(t => t.name).join(', ')}</Text>
                <Text style={[styles.modalPrice, { marginTop: 8 }]}>Precio: ${( (selectedGame?.metacritic || 40) + 9.99 ).toFixed(2)}</Text>
              </ScrollView>

              <TouchableOpacity style={styles.modalButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Contenido según pestaña */}
      {activeTab === 'home' && <HomeView />}
      {activeTab === 'search' && <SearchView />}
      {activeTab === 'cart' && <CartView />}

      {/* Modal detalles */}
      {renderModal()}

      {/* Barra inferior (redondeada, translúcida, centrada, con flex) */}
      <View
        style={[
          styles.bottomBar,
          {
            bottom: insets.bottom + 8,
          },
        ]}
      >
        <TouchableOpacity style={styles.bottomItem} onPress={() => setActiveTab('home')}>
          <Icon name="home" size={28} color={activeTab === 'home' ? '#ffd166' : '#fff'} />
          <Text style={[styles.bottomLabel, activeTab === 'home' && styles.activeLabel]}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomItem} onPress={() => setActiveTab('search')}>
          <Icon name="search" size={30} color={activeTab === 'search' ? '#ffd166' : '#fff'} />
          <Text style={[styles.bottomLabel, activeTab === 'search' && styles.activeLabel]}>Buscar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomItem} onPress={() => setActiveTab('cart')}>
          <Icon name="shopping-cart" size={28} color={activeTab === 'cart' ? '#ffd166' : '#fff'} />
          <Text style={[styles.bottomLabel, activeTab === 'cart' && styles.activeLabel]}>Carrito</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#002f57' },

  center: { justifyContent: 'center', alignItems: 'center' },

  // Search (tocar para ir a Search)
  searchBarTouchable: {
    margin: 12,
    backgroundColor: '#30548c',
    borderRadius: 10,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  searchBarText: { color: '#ddd', fontSize: 16 },

  // Tag section
  tagSection: { marginBottom: 16 },
  tagTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginLeft: 12, marginBottom: 8 },

  // Game card (horizontal)
  gameCard: {
    backgroundColor: '#fff',
    marginLeft: 12,
    marginRight: 6,
    borderRadius: 10,
    padding: 8,
    width: 180,
    elevation: 2,
  },
  gameImage: { width: '100%', height: 110, borderRadius: 8, marginBottom: 8 },
  noImageBox: { backgroundColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center' },
  noImageText: { fontSize: 26 },
  gameTitle: { fontWeight: '700', fontSize: 14, color: '#111', marginBottom: 4 },
  price: { color: '#059669', fontWeight: '700' },
  addButton: { marginTop: 8, backgroundColor: '#0ea5a0', paddingVertical: 6, borderRadius: 6 },
  addButtonText: { color: '#fff', textAlign: 'center', fontWeight: '700' },

  // Pagination row
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  pageArrow: { marginHorizontal: 20, padding: 6, backgroundColor: '#30548c', borderRadius: 8 },
  pageArrowText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  pageInfo: { color: '#fff', fontWeight: '700' },

  // Search active row
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, marginTop: 12 },
  searchInputActive: {
    flex: 1,
    backgroundColor: '#213a66',
    color: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  clearText: { color: '#fff', marginLeft: 8, fontSize: 18 },

  // Modal
  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#1e3a5f', borderRadius: 12, padding: 14, maxHeight: '80%' },
  modalTitle: { fontSize: 20, color: '#fff', fontWeight: '700', marginBottom: 8 },
  modalSub: { color: '#ddd', marginBottom: 8 },
  modalDescription: { color: '#e2e8f0', lineHeight: 18 },
  modalTags: { color: '#facc15', marginTop: 8 },
  modalPrice: { color: '#10b981', fontWeight: '700' },
  modalButton: { marginTop: 12, backgroundColor: '#ef4444', padding: 10, borderRadius: 8 },
  modalButtonText: { color: '#fff', textAlign: 'center', fontWeight: '700' },

  // Bottom bar (redondeada y translúcida)
  bottomBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 74,
    borderRadius: 18,
    backgroundColor: 'rgba(48,84,140,0.86)',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',

    // sombra para Android/iOS
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  bottomItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bottomLabel: { color: '#fff', fontSize: 12, marginTop: 4 },
  activeLabel: { color: '#ffd166' },
});
