'use client';

import { setFlushStyles } from '@gluestack-ui/nativewind-utils/flush';
import { OverlayProvider } from '@gluestack-ui/overlay';
import { ToastProvider } from '@gluestack-ui/toast';
import type React from 'react';
import { useEffect, useLayoutEffect } from 'react';

import { config } from './config';

export type ModeType = 'light' | 'dark' | 'system';

const variableStyleTagId = 'nativewind-style';

const createStyle = (styleTagId: string) => {
  const style = document.createElement('style');
  style.id = styleTagId;
  style.appendChild(document.createTextNode(''));
  return style;
};

export const useSafeLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function GluestackUIProvider({ children }: { children?: React.ReactNode }) {
  let cssVariablesWithMode = '';
  Object.keys(config).forEach((configKey) => {
    cssVariablesWithMode += configKey === 'dark' ? '\n .dark {\n ' : '\n:root {\n';
    const cssVariables = Object.keys(config[configKey as keyof typeof config]).reduce(
      (acc: string, curr: string) => {
        acc += `${curr}:${config[configKey as keyof typeof config][curr]}; `;
        return acc;
      },
      '',
    );
    cssVariablesWithMode += `${cssVariables} \n}`;
  });

  setFlushStyles(cssVariablesWithMode);

  useSafeLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const documentElement = document.documentElement;
    if (!documentElement) return;

    // A app é sempre em modo claro.
    documentElement.classList.add('light');
    documentElement.classList.remove('dark');
    documentElement.style.colorScheme = 'light';

    const head = documentElement.querySelector('head');
    let style = head?.querySelector(`[id='${variableStyleTagId}']`);
    if (!style) {
      style = createStyle(variableStyleTagId);
      style.innerHTML = cssVariablesWithMode;
      if (head) head.appendChild(style);
    }
  }, []);

  return (
    <OverlayProvider>
      <ToastProvider>{children}</ToastProvider>
    </OverlayProvider>
  );
}
