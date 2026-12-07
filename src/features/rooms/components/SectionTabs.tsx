import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { springs } from '@/theme/motion';

export type SectionKey = 'featured' | 'nearby' | 'recommended';

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'featured', label: 'Destaques' },
  { key: 'nearby', label: 'Perto de si' },
  { key: 'recommended', label: 'Recomendados' },
];

const PADDING = 4; // p-1 do contentor

export function SectionTabs({
  active,
  onChange,
}: {
  active: SectionKey;
  onChange: (key: SectionKey) => void;
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIndex = SECTIONS.findIndex((s) => s.key === active);
  const pill = useSharedValue(activeIndex);

  // Pílula desliza para o separador ativo (salta se "Reduzir movimento").
  useEffect(() => {
    pill.value = withSpring(activeIndex, springs.gentle);
  }, [activeIndex, pill]);

  const onLayout = (e: LayoutChangeEvent) => setContainerWidth(e.nativeEvent.layout.width);
  const tabWidth = containerWidth > 0 ? (containerWidth - PADDING * 2) / SECTIONS.length : 0;

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pill.value * tabWidth }],
  }));

  return (
    <Box
      onLayout={onLayout}
      className="border-outline-200 bg-background-0 w-full rounded-2xl border"
      style={{ padding: PADDING }}
    >
      {/* Pílula vermelha por trás (classe numa View normal; transform no Animated). */}
      <Animated.View pointerEvents="none" style={[styles.pill, { width: tabWidth }, pillStyle]}>
        <View style={StyleSheet.absoluteFill} className="bg-primary-500 rounded-xl" />
      </Animated.View>

      <HStack>
        {SECTIONS.map((section) => {
          const isActive = active === section.key;
          return (
            <Pressable
              key={section.key}
              onPress={() => onChange(section.key)}
              className="flex-1 items-center justify-center py-3"
            >
              <Text
                size="sm"
                className={cn(isActive ? 'text-typography-0' : 'text-typography-400')}
              >
                {section.label}
              </Text>
            </Pressable>
          );
        })}
      </HStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', left: PADDING, top: PADDING, bottom: PADDING },
});
