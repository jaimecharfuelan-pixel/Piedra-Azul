package com.piedraazul.citas.infraestructura.dto;

import com.piedraazul.citas.dominio.MotivoCancelacion;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * CR-01: el motivo sale de la lista. El detalle solo hace falta si es OTRO.
 * El plazo en horas lo lee el servicio de la configuración, no este DTO.
 */
public record CancelarCitaCommand(

        @NotNull(message = "Elige un motivo: Viaje, Salud, Trabajo u Otro")
        MotivoCancelacion motivo,

        @Size(max = 500, message = "La justificación no puede superar 500 caracteres")
        String detalle
) {
}
