// biome-ignore-all lint/suspicious/noExplicitAny: o wrapper gluestack `createActionsheet` tem
// 14 genéricos que o TypeScript não consegue inferir a partir de componentes tipados.

import { createActionsheet } from '@gluestack-ui/actionsheet';
import type { VariantProps } from '@gluestack-ui/nativewind-utils';
import { tva } from '@gluestack-ui/nativewind-utils/tva';
import { withStyleContext } from '@gluestack-ui/nativewind-utils/withStyleContext';
import { cssInterop } from 'nativewind';
import React from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
  VirtualizedList,
} from 'react-native';

import { Icon } from '../icon';
import { BackdropPressable, Presence, SheetContentView } from '../motion';

const SCOPE = 'ACTIONSHEET';

// `createActionsheet` tem 14 genéricos que o TypeScript não consegue inferir a
// partir de componentes fortemente tipados; passamos `any` e declaramos os
// tipos dos sub-componentes usados manualmente (ver `forwardRef` abaixo).
const UIActionsheet = createActionsheet<
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any
>({
  Root: withStyleContext(View, SCOPE),
  // Reanimated em vez do @legendapp/motion (que não animava: ecrã preto).
  Backdrop: BackdropPressable,
  Content: SheetContentView,
  DragIndicator: View,
  IndicatorWrapper: View,
  Item: withStyleContext(Pressable, SCOPE),
  ItemText: Text,
  Icon,
  ScrollView,
  VirtualizedList: VirtualizedList as any,
  FlatList,
  SectionList,
  SectionHeaderText: Text,
  AnimatePresence: Presence,
});

cssInterop(UIActionsheet, { className: 'style' });
cssInterop(UIActionsheet.Backdrop, { className: 'style' });
cssInterop(UIActionsheet.Content, { className: 'style' });
cssInterop(UIActionsheet.Item, { className: 'style' });
cssInterop(UIActionsheet.ItemText, { className: 'style' });
cssInterop(UIActionsheet.DragIndicator, { className: 'style' });
cssInterop(UIActionsheet.DragIndicatorWrapper, { className: 'style' });

const actionsheetStyle = tva({ base: 'h-full w-full' });
const actionsheetBackdropStyle = tva({
  base: 'absolute bottom-0 left-0 right-0 top-0 bg-background-950 web:cursor-default',
});
const actionsheetContentStyle = tva({
  base: 'absolute bottom-0 left-0 right-0 rounded-t-3xl bg-background-0',
});
const actionsheetDragIndicatorStyle = tva({
  base: 'h-1 w-16 rounded-full bg-background-400',
});
const actionsheetDragIndicatorWrapperStyle = tva({
  base: 'mt-2 w-full items-center py-1',
});

type IActionsheetProps = React.ComponentPropsWithoutRef<typeof UIActionsheet> &
  VariantProps<typeof actionsheetStyle>;

const Actionsheet = React.forwardRef<React.ComponentRef<typeof UIActionsheet>, IActionsheetProps>(
  function Actionsheet({ className, ...props }, ref) {
    return (
      <UIActionsheet ref={ref} className={actionsheetStyle({ class: className })} {...props} />
    );
  },
);

type IActionsheetBackdropProps = React.ComponentPropsWithoutRef<typeof UIActionsheet.Backdrop> &
  VariantProps<typeof actionsheetBackdropStyle>;

const ActionsheetBackdrop = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Backdrop>,
  IActionsheetBackdropProps
>(function ActionsheetBackdrop({ className, ...props }, ref) {
  return (
    <UIActionsheet.Backdrop
      ref={ref}
      className={actionsheetBackdropStyle({ class: className })}
      {...props}
    />
  );
});

type IActionsheetContentProps = React.ComponentPropsWithoutRef<typeof UIActionsheet.Content> &
  VariantProps<typeof actionsheetContentStyle>;

const ActionsheetContent = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Content>,
  IActionsheetContentProps
>(function ActionsheetContent({ className, ...props }, ref) {
  return (
    <UIActionsheet.Content
      ref={ref}
      className={actionsheetContentStyle({ class: className })}
      {...props}
    />
  );
});

type IActionsheetDragIndicatorProps = React.ComponentPropsWithoutRef<
  typeof UIActionsheet.DragIndicator
> &
  VariantProps<typeof actionsheetDragIndicatorStyle>;

const ActionsheetDragIndicator = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.DragIndicator>,
  IActionsheetDragIndicatorProps
>(function ActionsheetDragIndicator({ className, ...props }, ref) {
  return (
    <UIActionsheet.DragIndicator
      ref={ref}
      className={actionsheetDragIndicatorStyle({ class: className })}
      {...props}
    />
  );
});

type IActionsheetDragIndicatorWrapperProps = React.ComponentPropsWithoutRef<
  typeof UIActionsheet.DragIndicatorWrapper
> &
  VariantProps<typeof actionsheetDragIndicatorWrapperStyle>;

const ActionsheetDragIndicatorWrapper = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.DragIndicatorWrapper>,
  IActionsheetDragIndicatorWrapperProps
>(function ActionsheetDragIndicatorWrapper({ className, ...props }, ref) {
  return (
    <UIActionsheet.DragIndicatorWrapper
      ref={ref}
      className={actionsheetDragIndicatorWrapperStyle({ class: className })}
      {...props}
    />
  );
});

const ActionsheetItem = UIActionsheet.Item;
const ActionsheetItemText = UIActionsheet.ItemText;
const ActionsheetIcon = UIActionsheet.Icon;
const ActionsheetScrollView = UIActionsheet.ScrollView;
const ActionsheetVirtualizedList = UIActionsheet.VirtualizedList;
const ActionsheetFlatList = UIActionsheet.FlatList;
const ActionsheetSectionList = UIActionsheet.SectionList;
const ActionsheetSectionHeaderText = UIActionsheet.SectionHeaderText;

Actionsheet.displayName = 'Actionsheet';
ActionsheetBackdrop.displayName = 'ActionsheetBackdrop';
ActionsheetContent.displayName = 'ActionsheetContent';
ActionsheetDragIndicator.displayName = 'ActionsheetDragIndicator';
ActionsheetDragIndicatorWrapper.displayName = 'ActionsheetDragIndicatorWrapper';

export {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetFlatList,
  ActionsheetIcon,
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetScrollView,
  ActionsheetSectionHeaderText,
  ActionsheetSectionList,
  ActionsheetVirtualizedList,
};
