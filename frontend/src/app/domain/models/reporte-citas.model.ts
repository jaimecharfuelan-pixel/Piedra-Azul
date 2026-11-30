/**
 * RF7: citas de un año, agrupadas por médico.
 * `cantidadesPorMes` siempre trae 12 números; el índice 0 es enero.
 */
export interface SerieMedicoReporte {
  readonly medicoId: number;
  readonly medicoNombre: string;
  readonly cantidadesPorMes: readonly number[];
  readonly total: number;
}

export interface ReporteCitasAnual {
  readonly anio: number;
  readonly medicos: readonly SerieMedicoReporte[];
}
