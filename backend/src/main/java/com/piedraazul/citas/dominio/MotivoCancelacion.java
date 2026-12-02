package com.piedraazul.citas.dominio;

/**
 * Motivos cerrados de cancelación (CR-01). «Otro» exige un texto libre.
 */
public enum MotivoCancelacion {
    VIAJE("Viaje"),
    SALUD("Salud"),
    TRABAJO("Trabajo"),
    OTRO("Otro");

    private final String etiqueta;

    MotivoCancelacion(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String etiqueta() {
        return etiqueta;
    }
}
