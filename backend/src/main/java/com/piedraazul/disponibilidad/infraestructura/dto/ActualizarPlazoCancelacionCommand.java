package com.piedraazul.disponibilidad.infraestructura.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * CR-01: horas mínimas de anticipación para que un paciente cancele.
 */
public record ActualizarPlazoCancelacionCommand(

        @Min(value = 0, message = "El plazo no puede ser negativo")
        @Max(value = 720, message = "El plazo no puede pasar de 720 horas")
        int horas
) {
}
