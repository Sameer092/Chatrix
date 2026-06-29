import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import colors from '@colors';
import { Bold } from '@fonts';
import { getInitials, avatarColor } from '@utils/utilities';

function Avatar({ uri, name, size = 44, online, onPress, borderColor, borderWidth = 0 }) {
  const Wrapper = onPress ? TouchableOpacity : View;
  const dotSize = size * 0.28;

  return (
    <Wrapper onPress={onPress} activeOpacity={onPress ? 0.8 : undefined}>
      <View style={[styles.container, { width: size, height: size, borderRadius: size / 2, borderColor, borderWidth }]}>
        {uri ? (
          <Image
            source={{ uri }}
            style={{ width: size, height: size, borderRadius: size / 2 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : (
          <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(name) }]}>
            <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{getInitials(name)}</Text>
          </View>
        )}
      </View>
      {online !== undefined ? (
        <View
          style={[
            styles.dot,
            { width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: online ? colors.online : colors.offline },
          ]}
        />
      ) : null}
    </Wrapper>
  );
}

export default Avatar;

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.white,
    fontWeight: Bold,
  },
  dot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: colors.background,
  },
});
