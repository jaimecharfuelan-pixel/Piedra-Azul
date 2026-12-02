import { Observable } from 'rxjs';
import {
  AgendarCitaCommand,
  Cita,
  ListadoCitas,
  ReagendarCitaCommand,
} from '../models/cita.model';
import { Consulta } from '../models/consulta.model';
import { HistorialCitasPorCedula } from '../models/historial-citas-cedula.model';
import { ReporteCitasAnual } from '../models/reporte-citas.model';
import { OrdenCitas } from '../models/orden-citas.enum';

/**
 * Puerto de salida hacia el módulo Citas del backend.
 * La clase abstracta hace de token de inyección; el adaptador HTTP la extiende.
 */
export abstract class CitaRepositoryPort {
  /** RF1: citas de un médico en una fecha, con cantidad y orden configurable. */
  abstract listarPorMedicoYFecha(
    medicoId: number,
    fecha: string,
    orden: OrdenCitas
  ): Observable<ListadoCitas>;

  /** Citas de un médico en un rango, para la vista de calendario. */
  abstract listarPorMedicoYRango(
    medicoId: number,
    desde: string,
    hasta: string
  ): Observable<Cita[]>;

  abstract listarPorPaciente(pacienteId: number): Observable<Cita[]>;

  /** Exportación CSV de la agenda del día. */
  abstract exportarCsv(medicoId: number, fecha: string): Observable<Blob>;

  /** RF7: citas del año agrupadas por médico y por mes. */
  abstract reporteAnual(anio: number): Observable<ReporteCitasAnual>;

  /** Par 2/2 sin JWT: historial de citas por cédula. */
  abstract listarPorCedula(cedula: string): Observable<HistorialCitasPorCedula>;

  abstract agendar(comando: AgendarCitaCommand): Observable<Cita>;

  abstract cancelar(citaId: number, motivo: string, detalle: string | null): Observable<Cita>;

  abstract reagendar(citaId: number, comando: ReagendarCitaCommand): Observable<Cita>;

  abstract marcarAtendida(citaId: number, observaciones: string): Observable<Consulta>;

  abstract historialPorPaciente(pacienteId: number): Observable<Consulta[]>;

  abstract historialPorMedico(medicoId: number): Observable<Consulta[]>;
}
