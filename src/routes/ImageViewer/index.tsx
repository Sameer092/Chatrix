import React from 'react';
import { View, TouchableOpacity, FlatList, Dimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { wp } from '@utils/utilities';

const { width, height } = Dimensions.get('window');

function ImageViewer({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { uri, uris, index = 0 } = route.params || {};
  const images = uris && uris.length > 0 ? uris : [uri];

  return (
    <View style={styles.container}>
      <FlatList
        data={images}
        keyExtractor={(item, i) => `${item}_${i}`}
        horizontal
        pagingEnabled
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.page}>
            <Image source={{ uri: item }} style={styles.image} contentFit="contain" />
          </View>
        )}
      />
      <TouchableOpacity
        style={[styles.close, { top: insets.top + 8 }]}
        onPress={() => navigation.goBack()}
      >
        <Icon name="close" size={wp(6.5)} color={colors.white} />
      </TouchableOpacity>
    </View>
  );
}

export default ImageViewer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black
  },
  page: {
    width,
    height,
    alignItems: 'center',
    justifyContent: 'center'
  },
  image: {
    width,
    height: height * 0.8
  },
  close: {
    position: 'absolute',
    right: wp(4),
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center'
  }
});
