import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConsultarReporteCitasUseCase } from '../../../application/use-cases/consultar-reporte-citas.use-case';
import { ErrorDominio } from '../../../domain/models/error-dominio.model';
import { ReporteCitasAnual } from '../../../domain/models/reporte-citas.model';
import { aErrorDominio } from '../../../infrastructure/http/error-dominio.mapper';
import { UiAlertComponent } from '../../components/atoms/ui-alert.component';
import { UiButtonComponent } from '../../components/atoms/ui-button.component';
import { UiSpinnerComponent } from '../../components/atoms/ui-spinner.component';
import { UiEmptyStateComponent } from '../../components/molecules/ui-empty-state.component';
import { UiFieldComponent } from '../../components/molecules/ui-field.component';

/** Etiquetas de los doce índices que siempre envía la API. El 0 es enero. */
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] as const;

const MESES_LARGOS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const COLORES = ['#2170c4', '#0f7a4a', '#b45309', '#7c3aed', '#be123c', '#0e7490'];

const ANCHO = 960;
const ALTO = 320;
const MARGEN = { izq: 40, der: 12, arriba: 16, abajo: 32 };

interface BarraGrafico {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly color: string;
  readonly titulo: string;
}

interface MarcaEje {
  readonly y: number;
  readonly valor: number;
}

interface EtiquetaMes {
  readonly x: number;
  readonly texto: string;
}

interface SerieLeyenda {
  readonly nombre: string;
  readonly color: string;
  readonly total: number;
}

interface GraficoReporte {
  readonly barras: readonly BarraGrafico[];
  readonly guias: readonly MarcaEje[];
  readonly meses: readonly EtiquetaMes[];
  readonly leyenda: readonly SerieLeyenda[];
  readonly max: number;
}

@Component({
  selector: 'app-reporte-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    UiAlertComponent,
    UiButtonComponent,
    UiSpinnerComponent,
    UiEmptyStateComponent,
    UiFieldComponent,
  ],
  templateUrl: './reporte.page.html',
  styleUrl: './reporte.page.scss',
})
export class ReportePageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly consultar = inject(ConsultarReporteCitasUseCase);

  readonly mesesLargos = MESES_LARGOS;
  readonly ancho = ANCHO;
  readonly alto = ALTO;

  readonly cargando = signal(false);
  readonly error = signal<ErrorDominio | null>(null);
  readonly reporte = signal<ReporteCitasAnual | null>(null);

  readonly formulario = this.fb.nonNullable.group({
    anio: [
      new Date().getFullYear(),
      [Validators.required, Validators.min(2000), Validators.max(2100)],
    ],
  });

  readonly grafico = computed(() => armarGrafico(this.reporte()));

  ngOnInit(): void {
    this.cargar(this.formulario.getRawValue().anio);
  }

  consultarAnio(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set({
        codigo: 'ANIO_REPORTE_INVALIDO',
        mensaje: 'Elige un año entre 2000 y 2100.',
      });
      return;
    }
    this.cargar(this.formulario.getRawValue().anio);
  }

  private cargar(anio: number): void {
    this.cargando.set(true);
    this.error.set(null);
    this.consultar.execute(anio).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },
      error: (err) => {
        this.reporte.set(null);
        this.error.set(aErrorDominio(err));
        this.cargando.set(false);
      },
    });
  }
}

function armarGrafico(reporte: ReporteCitasAnual | null): GraficoReporte | null {
  if (!reporte || reporte.medicos.length === 0) {
    return null;
  }

  const series = reporte.medicos;
  const max = Math.max(1, ...series.flatMap((serie) => serie.cantidadesPorMes));
  const plotW = ANCHO - MARGEN.izq - MARGEN.der;
  const plotH = ALTO - MARGEN.arriba - MARGEN.abajo;
  const grupo = plotW / MESES.length;
  const hueco = grupo * 0.28;
  const anchoBarra = (grupo - hueco) / series.length;
  const base = MARGEN.arriba + plotH;

  const barras: BarraGrafico[] = [];
  series.forEach((serie, indiceSerie) => {
    const color = COLORES[indiceSerie % COLORES.length];
    serie.cantidadesPorMes.forEach((cantidad, mes) => {
      const alto = (cantidad / max) * plotH;
      const x = MARGEN.izq + mes * grupo + hueco / 2 + indiceSerie * anchoBarra;
      barras.push({
        x,
        y: base - alto,
        ancho: Math.max(anchoBarra - 2, 1),
        alto,
        color,
        titulo: `${serie.medicoNombre}, ${MESES_LARGOS[mes]}: ${cantidad}`,
      });
    });
  });

  const meses: EtiquetaMes[] = MESES.map((texto, mes) => ({
    texto,
    x: MARGEN.izq + mes * grupo + grupo / 2,
  }));

  const guias: MarcaEje[] = [0, Math.ceil(max / 2), max].map((valor) => ({
    valor,
    y: base - (valor / max) * plotH,
  }));

  return {
    barras,
    guias,
    meses,
    max,
    leyenda: series.map((serie, indice) => ({
      nombre: serie.medicoNombre,
      color: COLORES[indice % COLORES.length],
      total: serie.total,
    })),
  };
}
