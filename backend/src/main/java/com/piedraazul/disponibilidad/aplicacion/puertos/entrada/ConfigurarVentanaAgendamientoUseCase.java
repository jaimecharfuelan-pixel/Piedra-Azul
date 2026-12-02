package com.piedraazul.disponibilidad.aplicacion.puertos.entrada;

import com.piedraazul.disponibilidad.infraestructura.dto.ConfiguracionSistemaResponseDTO;

/**
 * RF3: el administrador define cuántas semanas a futuro se habilitan las citas.
 */
public interface ConfigurarVentanaAgendamientoUseCase {

    ConfiguracionSistemaResponseDTO ejecutar(int semanas);

    /** CR-01: el administrador cambia las horas mínimas para cancelar. */
    ConfiguracionSistemaResponseDTO actualizarPlazoCancelacion(int horas);

    /** Lectura de la configuración actual para precargar el formulario. */
    ConfiguracionSistemaResponseDTO consultar();
}
