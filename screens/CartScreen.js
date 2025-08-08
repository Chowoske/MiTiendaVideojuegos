// CartScreen.js
import React from 'react';
import { View, Text, FlatList, Image, StyleSheet } from 'react-native';
import { useCart } from '../context/CartContext';

const CartScreen = () => {
  const { cart } = useCart();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tu carrito</Text>
      {cart.length === 0 ? (
        <Text style={styles.empty}>El carrito está vacío</Text>
      ) : (
        <FlatList
          data={cart}
          keyExtractor={(item, index) => item.id?.toString() + index}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {item.background_image && (
                <Image source={{ uri: item.background_image }} style={styles.image} />
              )}
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.price}>
                Precio: {item.price ? `$${item.price}` : 'No disponible'}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#001f3f' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: 'white' },
  empty: { color: 'gray', fontSize: 18 },
  card: { marginBottom: 12, backgroundColor: '#003366', padding: 12, borderRadius: 10 },
  image: { width: '100%', height: 180, borderRadius: 8, marginBottom: 8 },
  name: { fontSize: 18, color: 'white', fontWeight: 'bold' },
  price: { fontSize: 16, color: '#ccc' },
});

export default CartScreen;