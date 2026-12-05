import { vars } from 'nativewind';

// Tokens que não mudam entre claro/escuro (marca e estados).
const primary = {
  '--color-primary-0': '255 245 246',
  '--color-primary-50': '253 240 241',
  '--color-primary-100': '252 226 227',
  '--color-primary-200': '248 194 196',
  '--color-primary-300': '242 145 149',
  '--color-primary-400': '235 84 90',
  '--color-primary-500': '227 10 20',
  '--color-primary-600': '193 8 17',
  '--color-primary-700': '159 7 14',
  '--color-primary-800': '125 6 11',
  '--color-primary-900': '91 4 8',
  '--color-primary-950': '74 3 6',
};

const secondary = {
  '--color-secondary-0': '253 253 253',
  '--color-secondary-50': '251 251 251',
  '--color-secondary-100': '246 246 246',
  '--color-secondary-200': '242 242 242',
  '--color-secondary-300': '237 237 237',
  '--color-secondary-400': '230 230 231',
  '--color-secondary-500': '217 217 219',
  '--color-secondary-600': '198 199 199',
  '--color-secondary-700': '189 189 189',
  '--color-secondary-800': '177 177 177',
  '--color-secondary-900': '165 164 164',
  '--color-secondary-950': '157 157 157',
};

const tertiary = {
  '--color-tertiary-0': '255 250 245',
  '--color-tertiary-50': '255 242 229',
  '--color-tertiary-100': '255 233 213',
  '--color-tertiary-200': '254 209 170',
  '--color-tertiary-300': '253 180 116',
  '--color-tertiary-400': '251 157 75',
  '--color-tertiary-500': '231 129 40',
  '--color-tertiary-600': '215 117 31',
  '--color-tertiary-700': '180 98 26',
  '--color-tertiary-800': '130 73 23',
  '--color-tertiary-900': '108 61 19',
  '--color-tertiary-950': '84 49 18',
};

const error = {
  '--color-error-0': '254 242 242',
  '--color-error-50': '254 226 226',
  '--color-error-100': '254 202 202',
  '--color-error-200': '252 165 165',
  '--color-error-300': '248 113 113',
  '--color-error-400': '239 68 68',
  '--color-error-500': '180 35 24',
  '--color-error-600': '160 28 20',
  '--color-error-700': '140 24 16',
  '--color-error-800': '120 20 13',
  '--color-error-900': '100 16 11',
  '--color-error-950': '66 10 7',
};

const success = {
  '--color-success-0': '240 253 244',
  '--color-success-50': '220 252 231',
  '--color-success-100': '187 247 208',
  '--color-success-200': '134 239 172',
  '--color-success-300': '74 222 128',
  '--color-success-400': '34 197 94',
  '--color-success-500': '22 163 74',
  '--color-success-600': '21 128 61',
  '--color-success-700': '22 101 52',
  '--color-success-800': '20 83 45',
  '--color-success-900': '17 66 36',
  '--color-success-950': '5 46 22',
};

const warning = {
  '--color-warning-0': '255 251 245',
  '--color-warning-50': '255 251 235',
  '--color-warning-100': '254 243 199',
  '--color-warning-200': '253 230 138',
  '--color-warning-300': '252 211 77',
  '--color-warning-400': '251 146 60',
  '--color-warning-500': '217 119 6',
  '--color-warning-600': '180 83 9',
  '--color-warning-700': '146 64 14',
  '--color-warning-800': '120 53 15',
  '--color-warning-900': '104 46 14',
  '--color-warning-950': '62 26 8',
};

const info = {
  '--color-info-0': '236 248 254',
  '--color-info-50': '199 235 252',
  '--color-info-100': '162 221 250',
  '--color-info-200': '124 207 248',
  '--color-info-300': '87 194 246',
  '--color-info-400': '50 180 244',
  '--color-info-500': '13 166 242',
  '--color-info-600': '11 141 205',
  '--color-info-700': '9 115 168',
  '--color-info-800': '7 90 131',
  '--color-info-900': '5 64 93',
  '--color-info-950': '3 38 56',
};

const backgroundSpecial = {
  '--color-background-error': '254 241 241',
  '--color-background-warning': '255 243 234',
  '--color-background-success': '237 252 242',
  '--color-background-muted': '247 248 247',
  '--color-background-info': '235 248 254',
};

const indicator = {
  '--color-indicator-primary': '227 10 20',
  '--color-indicator-info': '83 153 236',
  '--color-indicator-error': '180 35 24',
};

// Tipografia (Slate): escura em claro, clara em escuro. O "0" é sempre branco
// (texto sobre cores de marca, ex. botão primário).
const typographyLight = {
  '--color-typography-0': '255 255 255',
  '--color-typography-50': '248 250 252',
  '--color-typography-100': '241 245 249',
  '--color-typography-200': '226 232 240',
  '--color-typography-300': '203 213 225',
  '--color-typography-400': '148 163 184',
  '--color-typography-500': '100 116 139',
  '--color-typography-600': '71 85 105',
  '--color-typography-700': '51 65 85',
  '--color-typography-800': '30 41 59',
  '--color-typography-900': '15 23 42',
  '--color-typography-950': '2 6 23',
};

const typographyDark = {
  '--color-typography-0': '255 255 255',
  '--color-typography-50': '2 6 23',
  '--color-typography-100': '15 23 42',
  '--color-typography-200': '30 41 59',
  '--color-typography-300': '51 65 85',
  '--color-typography-400': '71 85 105',
  '--color-typography-500': '100 116 139',
  '--color-typography-600': '148 163 184',
  '--color-typography-700': '203 213 225',
  '--color-typography-800': '226 232 240',
  '--color-typography-900': '241 245 249',
  '--color-typography-950': '248 250 252',
};

const outlineLight = {
  '--color-outline-0': '248 250 252',
  '--color-outline-50': '241 245 249',
  '--color-outline-100': '226 232 240',
  '--color-outline-200': '203 213 225',
  '--color-outline-300': '203 213 225',
  '--color-outline-400': '148 163 184',
  '--color-outline-500': '100 116 139',
  '--color-outline-600': '71 85 105',
  '--color-outline-700': '51 65 85',
  '--color-outline-800': '30 41 59',
  '--color-outline-900': '15 23 42',
  '--color-outline-950': '2 6 23',
};

const outlineDark = {
  '--color-outline-0': '2 6 23',
  '--color-outline-50': '15 23 42',
  '--color-outline-100': '30 41 59',
  '--color-outline-200': '51 65 85',
  '--color-outline-300': '71 85 105',
  '--color-outline-400': '100 116 139',
  '--color-outline-500': '148 163 184',
  '--color-outline-600': '203 213 225',
  '--color-outline-700': '226 232 240',
  '--color-outline-800': '241 245 249',
  '--color-outline-900': '248 250 252',
  '--color-outline-950': '255 255 255',
};

const backgroundLight = {
  '--color-background-0': '255 255 255',
  '--color-background-50': '248 250 252',
  '--color-background-100': '241 245 249',
  '--color-background-200': '226 232 240',
  '--color-background-300': '203 213 225',
  '--color-background-400': '148 163 184',
  '--color-background-500': '100 116 139',
  '--color-background-600': '71 85 105',
  '--color-background-700': '51 65 85',
  '--color-background-800': '30 41 59',
  '--color-background-900': '15 23 42',
  '--color-background-950': '2 6 23',
};

const backgroundDark = {
  '--color-background-0': '2 6 23',
  '--color-background-50': '15 23 42',
  '--color-background-100': '30 41 59',
  '--color-background-200': '51 65 85',
  '--color-background-300': '71 85 105',
  '--color-background-400': '100 116 139',
  '--color-background-500': '148 163 184',
  '--color-background-600': '203 213 225',
  '--color-background-700': '226 232 240',
  '--color-background-800': '241 245 249',
  '--color-background-900': '248 250 252',
  '--color-background-950': '255 255 255',
};

const shared = {
  ...primary,
  ...secondary,
  ...tertiary,
  ...error,
  ...success,
  ...warning,
  ...info,
  ...backgroundSpecial,
  ...indicator,
};

export const config = {
  light: vars({
    ...shared,
    ...typographyLight,
    ...outlineLight,
    ...backgroundLight,
  }),
  dark: vars({
    ...shared,
    ...typographyDark,
    ...outlineDark,
    ...backgroundDark,
  }),
};
