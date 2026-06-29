import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header } from '@components/common';
import { uploadPostImage } from '@library/storage';
import { showHUD, hideHUD } from '@store/Loader/actions';
import * as PostActions from '@store/Posts/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions, showHUD, hideHUD });

function CreatePost({ navigation, user, createPost, showHUD, hideHUD }) {
  const [content, setContent] = useState('');
  const [images, setImages] = useState([]);
  const [posting, setPosting] = useState(false);

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 4,
    });
    if (!result.canceled) {
      setImages((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, 4));
    }
  };

  const removeImage = (idx) => setImages((prev) => prev.filter((_, i) => i !== idx));

  const submit = async () => {
    if (!user || posting) return;
    if (!content.trim() && images.length === 0) return;
    setPosting(true);
    showHUD();
    try {
      let imageUrls = [];
      if (images.length > 0) {
        const postId = `${Date.now()}`;
        imageUrls = await Promise.all(images.map((uri, idx) => uploadPostImage(user.id, postId, uri, idx)));
      }
      await createPost({ content: content.trim(), image_urls: imageUrls }, user.id);
      navigation.goBack();
    } catch (e) {
      showMessage({ message: 'Failed to create post. Please try again.', type: 'danger' });
    } finally {
      setPosting(false);
      hideHUD();
    }
  };

  const disabled = posting || (!content.trim() && images.length === 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="New Post"
        onBack={navigation.goBack}
        right={
          <TouchableOpacity onPress={submit} disabled={disabled}>
            <Text style={[styles.post, disabled && styles.postDisabled]}>{posting ? 'Posting' : 'Post'}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          placeholderTextColor={colors.placeholder}
          value={content}
          onChangeText={setContent}
          multiline
          autoFocus
          maxLength={500}
        />

        {images.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previews}>
            {images.map((uri, idx) => (
              <View key={idx} style={styles.previewBox}>
                <Image source={{ uri }} style={styles.preview} contentFit="cover" />
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => removeImage(idx)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Icon name="close" size={wp(4)} color={colors.white} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.mediaRow}>
          <TouchableOpacity style={styles.addPhoto} onPress={pickImages} disabled={images.length >= 4}>
            <Icon name="image-outline" size={wp(5.5)} color={colors.primary} />
            <Text style={styles.addPhotoText}>
              {images.length > 0 ? `Photos (${images.length}/4)` : 'Add Photo'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.counter}>{content.length}/500</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default enhancer(CreatePost);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  post: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary
  },
  postDisabled: {
    opacity: 0.4
  },
  body: {
    flex: 1
  },
  bodyContent: {
    padding: wp(5),
    paddingBottom: hp(4)
  },
  input: {
    fontWeight: Regular,
    fontSize: wp(4.6),
    lineHeight: hp(3.4),
    color: colors.txtDark,
    minHeight: hp(16),
    textAlignVertical: 'top'
  },
  previews: {
    marginTop: hp(2)
  },
  previewBox: {
    marginRight: wp(3),
    position: 'relative'
  },
  preview: {
    width: wp(30),
    height: wp(30),
    borderRadius: wp(3)
  },
  removeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: wp(6),
    height: wp(6),
    borderRadius: wp(3),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  mediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(3)
  },
  addPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: wp(6),
    paddingHorizontal: wp(4.5),
    paddingVertical: hp(1.1)
  },
  addPhotoText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.primary
  },
  counter: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtTertiary
  }
});
