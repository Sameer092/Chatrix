import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '@colors';
import { Bold, Regular, SemiBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header } from '@components/common';
import { LEGAL_DOCS, SUPPORT_EMAIL } from '@config/legal';

// One screen for Help, Privacy Policy and Terms; `route.params.doc` picks the text.
function Legal({ navigation, route }) {
  const doc = LEGAL_DOCS[(route.params && route.params.doc) || 'help'] || LEGAL_DOCS.help;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title={doc.title} onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {doc.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
        {SUPPORT_EMAIL ? (
          <TouchableOpacity onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} activeOpacity={0.8}>
            <Text style={styles.contact}>Contact us: {SUPPORT_EMAIL}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

export default Legal;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: wp(5),
    paddingBottom: hp(6),
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(4.5),
    marginBottom: hp(1.6),
  },
  heading: {
    fontWeight: Bold,
    fontSize: wp(4.2),
    color: colors.txtDark,
    marginBottom: hp(0.8),
  },
  body: {
    fontWeight: Regular,
    fontSize: wp(3.7),
    color: colors.txtSecondary,
    lineHeight: hp(2.9),
  },
  contact: {
    fontWeight: SemiBold,
    fontSize: wp(3.8),
    color: colors.primary,
    textAlign: 'center',
    marginTop: hp(1.5),
  },
});
