package com.piedraazul.citas.aplicacion.puertos.entrada;

import com.piedraazul.citas.infraestructura.dto.ReporteCitasAnualDTO;

/**
 * RF7: cantidad de citas por mes y por médico, para un año elegido.
 */
public interface GenerarReporteCitasUseCase {

    ReporteCitasAnualDTO generar(int anio);
}
