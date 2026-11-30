package com.piedraazul.citas.aplicacion.puertos.salida;

/**
 * Cuántas citas tiene un médico en un mes (1 = enero … 12 = diciembre).
 */
public record ConteoMensual(Long medicoId, int mes, long cantidad) {
}
