package com.piedraazul.citas.infraestructura.dto;

import java.util.List;

/**
 * Una serie del gráfico RF7: doce cantidades, enero en el índice 0.
 */
public record SerieMedicoReporteDTO(
        Long medicoId,
        String medicoNombre,
        List<Integer> cantidadesPorMes,
        int total
) {
}
