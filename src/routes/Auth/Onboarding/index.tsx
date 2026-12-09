import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular, Medium, SemiBold, ExtraBold } from '@fonts';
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
      <View style={styles.glow} />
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
              <View style={styles.iconGlow}>
                <LinearGradient
                  colors={[colors.gradientStart, colors.gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.iconWrap}
                >
                  <Icon name={item.icon} size={wp(18)} color={colors.white} />
                </LinearGradient>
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
                    width: idx === index ? wp(7) : wp(2.2),
                  },
                ]}
              />
            ))}
          </View>
          <TouchableOpacity activeOpacity={0.9} style={styles.nextShadow} onPress={handleNext}>
            <LinearGradient
              colors={[colors.gradientStart, colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.nextBtn}
            >
              <Text style={styles.nextText}>
                {index === slides.length - 1 ? 'Get Started' : 'Next'}
              </Text>
              <Icon name="arrow-forward" size={wp(5)} color={colors.white} />
            </LinearGradient>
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
  glow: {
    position: 'absolute',
    top: -hp(10),
    alignSelf: 'center',
    width: wp(90),
    height: wp(90),
    borderRadius: wp(45),
    backgroundColor: colors.primary,
    opacity: 0.1
  },
  flex: {
    flex: 1
  },
  skip: {
    alignSelf: 'flex-end',
    marginHorizontal: wp(6),
    marginTop: hp(1),
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.9),
    borderRadius: wp(5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  skipText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.txtSecondary
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(10)
  },
  iconGlow: {
    borderRadius: wp(22),
    marginBottom: hp(6),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: wp(10),
    elevation: 18
  },
  iconWrap: {
    width: wp(42),
    height: wp(42),
    borderRadius: wp(22),
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontWeight: ExtraBold,
    fontSize: wp(8),
    color: colors.txtDark,
    textAlign: 'center',
    letterSpacing: 0.3,
    marginBottom: hp(2)
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(4),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(3.4)
  },
  footer: {
    paddingHorizontal: wp(6),
    paddingBottom: hp(4)
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(4)
  },
  dot: {
    height: wp(2.2),
    borderRadius: wp(1.1),
    marginHorizontal: wp(1)
  },
  nextShadow: {
    borderRadius: wp(4.5),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: hp(1) },
    shadowOpacity: 0.4,
    shadowRadius: wp(5),
    elevation: 10
  },
  nextBtn: {
    height: hp(7),
    borderRadius: wp(4.5),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  nextText: {
    fontWeight: Bold,
    fontSize: wp(4.4),
    color: colors.white,
    marginRight: wp(2),
    letterSpacing: 0.3
  }
});
