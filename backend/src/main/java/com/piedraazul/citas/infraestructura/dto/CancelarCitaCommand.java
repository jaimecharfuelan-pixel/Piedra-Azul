package com.piedraazul.citas.infraestructura.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * RF6: el paciente explica por qué libera la franja. El plazo de dos días
 * lo valida el dominio, no este DTO.
 */
public record CancelarCitaCommand(

        @NotBlank(message = "La justificación de la cancelación es obligatoria")
        @Size(max = 500, message = "La justificación no puede superar 500 caracteres")
        String justificacion
) {
}
