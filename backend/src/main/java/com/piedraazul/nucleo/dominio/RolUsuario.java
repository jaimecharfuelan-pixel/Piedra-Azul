package com.piedraazul.nucleo.dominio;

/**
 * Roles del sistema alineados con los actores de los requisitos funcionales:
 * administrador (RF3), agendador (RF1), médico y paciente (RF2).
 */
public enum RolUsuario {
    ADMINISTRADOR,
    AGENDADOR,
    MEDICO,
    PACIENTE,
    /** Consulta citas, historial y reporte. No crea, modifica ni cancela (CR-04). */
    AUDITOR
}
