// screens/SearchScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { getCurrentGames } from '../services/apiGames';

const SearchScreen = () => {
  const [games, setGames] = useState([]);
  const [filteredGames, setFilteredGames] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetchGames();
  }, []);

  const fetchGames = async () => {
    const data = await getCurrentGames();
    setGames(data);
    setFilteredGames(data);
  };

  const handleSearch = (text) => {
    setQuery(text);
    if (text === '') {
      setFilteredGames(games);
    } else {
      const filtered = games.filter((game) =>
        game.name.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredGames(filtered);
    }
  };

  const renderGame = ({ item }) => (
    <View style={styles.card}>
      {item.background_image ? (
        <Image source={{ uri: item.background_image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.noImage]}>
          <Text style={{ color: 'white' }}>Sin imagen</Text>
        </View>
      )}
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.price}>
        Precio: {item.rating > 4.5 ? '$49.99' : item.rating > 3 ? '$29.99' : 'Gratis'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar juegos..."
        placeholderTextColor="#ccc"
        value={query}
        onChangeText={handleSearch}
      />

      <FlatList
        data={filteredGames}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderGame}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#003366',
    paddingHorizontal: 10,
    paddingTop: 20,
  },
  searchInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    color: 'black',
  },
  card: {
    backgroundColor: '#0055aa',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  image: {
    height: 140,
    width: '100%',
    borderRadius: 8,
    marginBottom: 8,
  },
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#777',
  },
  name: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  price: {
    color: '#ccc',
    fontSize: 14,
    marginTop: 4,
  },
});

export default SearchScreen;