package com.piedraazul.citas.infraestructura.dto;

import java.util.List;

/**
 * RF7: citas del año, agrupadas por médico. Cada serie trae los doce meses.
 */
public record ReporteCitasAnualDTO(
        int anio,
        List<SerieMedicoReporteDTO> medicos
) {
}
