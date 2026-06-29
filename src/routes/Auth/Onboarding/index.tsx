import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular, Medium } from '@fonts';
import { wp, hp } from '@utils/utilities';

const { width } = Dimensions.get('window');

const slides = [
  {
    id: '1',
    icon: 'chatbubbles',
    title: 'Real-Time Messaging',
    subtitle: 'Send messages that deliver instantly. Chat privately or in groups with end-to-end encryption.',
  },
  {
    id: '2',
    icon: 'people',
    title: 'Connect with Your World',
    subtitle: 'Build your social circle, create groups, and stay connected with friends and communities.',
  },
  {
    id: '3',
    icon: 'mic',
    title: 'Voice Notes & Media',
    subtitle: 'Record voice messages, share photos, and send files all in one seamless experience.',
  },
];

function Onboarding({ navigation }) {
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems[0]) setIndex(viewableItems[0].index || 0);
  }).current;

  const handleNext = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1 });
    } else {
      navigation.navigate('Login');
    }
  };

  return (
    <LinearGradient colors={[colors.background, colors.surface]} style={styles.container}>
      <SafeAreaView style={styles.flex}>
        <TouchableOpacity style={styles.skip} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        <FlatList
          ref={listRef}
          data={slides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width }]}>
              <View style={styles.iconWrap}>
                <Icon name={item.icon} size={wp(18)} color={colors.white} />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          )}
        />

        <View style={styles.footer}>
          <View style={styles.dots}>
            {slides.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  {
                    backgroundColor: idx === index ? colors.primary : colors.border,
                    width: idx === index ? wp(6) : wp(2),
                  },
                ]}
              />
            ))}
          </View>
          <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextText}>
              {index === slides.length - 1 ? 'Get Started' : 'Next'}
            </Text>
            <Icon name="arrow-forward" size={wp(5)} color={colors.white} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

export default Onboarding;

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  flex: {
    flex: 1
  },
  skip: {
    alignSelf: 'flex-end',
    paddingHorizontal: wp(6),
    paddingVertical: hp(1)
  },
  skipText: {
    fontWeight: Medium,
    fontSize: wp(3.8),
    color: colors.txtSecondary
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(10)
  },
  iconWrap: {
    width: wp(40),
    height: wp(40),
    borderRadius: wp(20),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(6)
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(8),
    color: colors.txtDark,
    textAlign: 'center',
    marginBottom: hp(2)
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(4),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(3.2)
  },
  footer: {
    paddingHorizontal: wp(6),
    paddingBottom: hp(3)
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(3)
  },
  dot: {
    height: wp(2),
    borderRadius: wp(1),
    marginHorizontal: wp(1)
  },
  nextBtn: {
    height: hp(6.5),
    borderRadius: wp(3.5),
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  nextText: {
    fontWeight: Bold,
    fontSize: wp(4.2),
    color: colors.white,
    marginRight: wp(2)
  }
});
