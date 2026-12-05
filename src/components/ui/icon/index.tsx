import type { IPrimitiveIcon } from '@gluestack-ui/icon';
import { createIcon, PrimitiveIcon, type Svg } from '@gluestack-ui/icon';
import type { VariantProps } from '@gluestack-ui/nativewind-utils';
import { tva } from '@gluestack-ui/nativewind-utils/tva';
import { cssInterop } from 'nativewind';
import React from 'react';

export const UIIcon = createIcon({
  Root: PrimitiveIcon,
}) as React.ForwardRefExoticComponent<
  React.ComponentPropsWithoutRef<typeof PrimitiveIcon> &
    React.RefAttributes<React.ComponentRef<typeof Svg>>
>;

const iconStyle = tva({
  base: 'text-typography-950 fill-none pointer-events-none',
  variants: {
    size: {
      '2xs': 'h-3 w-3',
      xs: 'h-3.5 w-3.5',
      sm: 'h-4 w-4',
      md: 'h-[18px] w-[18px]',
      lg: 'h-5 w-5',
      xl: 'h-6 w-6',
    },
  },
});

cssInterop(UIIcon, {
  className: {
    target: 'style',
    nativeStyleToProp: {
      height: true,
      width: true,
      fill: true,
      color: 'classNameColor',
      stroke: true,
    },
  },
});

type IIconProps = Omit<IPrimitiveIcon, 'size'> &
  Omit<VariantProps<typeof iconStyle>, 'size'> & {
    size?: number | '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  };

const Icon = React.forwardRef<React.ComponentRef<typeof UIIcon>, IIconProps>(function Icon(
  { size = 'md', className, ...props },
  ref,
) {
  if (typeof size === 'number') {
    return <UIIcon ref={ref} {...props} className={iconStyle({ class: className })} size={size} />;
  }
  return <UIIcon ref={ref} {...props} className={iconStyle({ size, class: className })} />;
});

Icon.displayName = 'Icon';

export { Icon };
