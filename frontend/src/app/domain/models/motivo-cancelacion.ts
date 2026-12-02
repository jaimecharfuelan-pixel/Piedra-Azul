/** CR-01: la justificación se elige de esta lista. Otro exige texto. */
export const MOTIVOS_CANCELACION = [
  { valor: 'VIAJE', etiqueta: 'Viaje' },
  { valor: 'SALUD', etiqueta: 'Salud' },
  { valor: 'TRABAJO', etiqueta: 'Trabajo' },
  { valor: 'OTRO', etiqueta: 'Otro' },
] as const;

export type MotivoCancelacion = (typeof MOTIVOS_CANCELACION)[number]['valor'];
