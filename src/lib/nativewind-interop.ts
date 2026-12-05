import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';
import Animated from 'react-native-reanimated';

// Faz estes componentes aceitarem className (NativeWind), para que as classes
// de tamanho/posição/cor funcionem em iOS/Android e web. O Animated.View do
// Reanimated também precisa, senão as classes estáticas são ignoradas.
cssInterop(Image, { className: 'style' });
cssInterop(BlurView, { className: 'style' });
cssInterop(Animated.View, { className: 'style' });
