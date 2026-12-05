import type { VariantProps } from '@gluestack-ui/nativewind-utils';
import { tva } from '@gluestack-ui/nativewind-utils/tva';
import React from 'react';
import { View, type ViewProps } from 'react-native';

const boxStyle = tva({ base: '' });

type IBoxProps = ViewProps & VariantProps<typeof boxStyle> & { className?: string };

const Box = React.forwardRef<React.ComponentRef<typeof View>, IBoxProps>(function Box(
  { className, ...props },
  ref,
) {
  return <View ref={ref} {...props} className={boxStyle({ class: className })} />;
});

Box.displayName = 'Box';

export { Box };
