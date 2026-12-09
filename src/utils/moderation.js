import { Alert } from 'react-native';

// Alerts are limited to three buttons on Android, so the reasons are kept to two plus Cancel.
export function promptReportReason(title, onReason) {
  Alert.alert(title, 'Why are you reporting this?', [
    { text: 'Spam or scam', onPress: () => onReason('spam') },
    { text: 'Abusive or inappropriate', onPress: () => onReason('abuse') },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

export function confirmBlock(name, onConfirm) {
  Alert.alert(
    `Block ${name || 'this user'}?`,
    'You will no longer see their posts or comments, you will be removed as friends, and neither of you can message the other.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: onConfirm },
    ],
  );
}
