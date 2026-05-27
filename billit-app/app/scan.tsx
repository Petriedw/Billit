import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/theme';
import { useBillitStore } from '@/store/useBillitStore';
import { extractReceiptFromImage } from '@/utils/receiptAi';
import { formatRetryTime, reserveScanSubmission } from '@/utils/scanRateLimit';

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const setReceipt = useBillitStore((state) => state.setReceipt);

  const processImage = async (base64?: string, uri?: string) => {
    if (!base64) return Alert.alert('No image data', 'Please try again.');
    try {
      setLoading(true);
      const scanLimit = await reserveScanSubmission();
      if (!scanLimit.allowed) {
        const waitTime = scanLimit.retryAt ? formatRetryTime(scanLimit.retryAt) : 'later';
        Alert.alert('Scan limit reached', `You can scan 5 receipts every 24 hours. Try again in ${waitTime}, or use manual entry.`, [
          { text: 'Manual entry', onPress: () => router.replace('/manual') },
          { text: 'OK', style: 'cancel' },
        ]);
        return;
      }

      const parsed = await extractReceiptFromImage(base64);
      setReceipt(parsed, uri ?? null);
      router.replace('/claim');
    } catch (error) {
      Alert.alert('Could not read receipt', error instanceof Error ? error.message : 'Try another photo or enter manually.', [
        { text: 'Manual entry', onPress: () => router.replace('/manual') },
        { text: 'Retry', style: 'cancel' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const capture = async () => {
    const photo = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.8 });
    await processImage(photo?.base64, photo?.uri);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.85 });
    if (!result.canceled) await processImage(result.assets[0].base64 ?? undefined, result.assets[0].uri);
  };

  if (!permission?.granted) {
    return (
      <View className="flex-1 items-center justify-center bg-billit-bg px-5">
        <Ionicons name="camera-outline" size={56} color={COLORS.primary} />
        <Text className="mt-5 text-center text-2xl font-bold text-gray-900">Camera permission needed</Text>
        <Text className="mt-2 text-center text-gray-500">Billit uses your camera to scan restaurant receipts.</Text>
        <Pressable onPress={requestPermission} className="mt-6 rounded-2xl px-6 py-4" style={{ backgroundColor: COLORS.primary }}>
          <Text className="font-bold text-white">Allow camera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back">
        <View className="flex-1 px-6 pt-14" style={{ paddingBottom: Math.max(insets.bottom, 40) }}>
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => router.back()} className="rounded-full bg-black/40 p-3">
              <Ionicons name="arrow-back" size={22} color="white" />
            </Pressable>
            <Pressable disabled={loading} onPress={pickImage} className="rounded-full bg-black/40 p-3">
              <Ionicons name="image-outline" size={22} color="white" />
            </Pressable>
          </View>

          <View className="mt-24 h-96 rounded-3xl border-4 border-white/90 bg-white/5" />
          <Text className="mt-5 text-center text-base font-semibold text-white">Hold steady — align receipt within the frame</Text>

          <View className="flex-1" />
          {loading ? (
            <View className="items-center rounded-3xl bg-black/60 p-5">
              <ActivityIndicator color="white" />
              <Text className="mt-3 font-semibold text-white">Building your bill...</Text>
            </View>
          ) : (
            <Pressable disabled={loading} onPress={capture} className="mx-auto h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white/20">
              <View className="h-14 w-14 rounded-full bg-white" />
            </Pressable>
          )}
        </View>
      </CameraView>
    </View>
  );
}
