import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ReporteCitasAnual } from '../../domain/models/reporte-citas.model';
import { CitaRepositoryPort } from '../../domain/ports/cita.repository.port';

/** RF7: pide el reporte anual ya agrupado. No recalcula los meses. */
@Injectable({ providedIn: 'root' })
export class ConsultarReporteCitasUseCase {
  private readonly citas = inject(CitaRepositoryPort);

  execute(anio: number): Observable<ReporteCitasAnual> {
    return this.citas.reporteAnual(anio);
  }
}
