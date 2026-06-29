import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import Button from '@components/common/Button';

function EmptyState({ icon = 'cube-outline', title, description, actionLabel, onAction }) {
  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <Icon name={icon} size={wp(11)} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} gradient buttonStyle={styles.action} />
      ) : null}
    </View>
  );
}

export default EmptyState;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(10),
  },
  iconBox: {
    width: wp(22),
    height: wp(22),
    borderRadius: wp(11),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(2),
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(5),
    color: colors.txtDark,
    textAlign: 'center',
    marginBottom: hp(1),
  },
  description: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(2.6),
  },
  action: {
    marginTop: hp(2.5),
    paddingHorizontal: wp(10),
  },
});
