package com.piedraazul.citas.infraestructura.persistencia;

import com.piedraazul.citas.dominio.Cita;
import com.piedraazul.nucleo.dominio.EstadoCita;
import com.piedraazul.nucleo.dominio.TimeRange;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integración del agregado Cita con JPA: la justificación de RF6 sobrevive
 * el round-trip a la base, no solo a la memoria del dominio.
 */
@DataJpaTest
@Import(CitaRepositoryAdapter.class)
class CitaPersistenciaIntegracionTest {

    @Autowired
    private CitaRepositoryAdapter repositorio;

    @Test
    @DisplayName("guarda y recupera la justificación de una cita cancelada")
    void persisteJustificacionDeCancelacion() {
        LocalDate fecha = LocalDate.of(2026, 12, 15);
        Cita cita = Cita.crear(
                20L,
                7L,
                fecha,
                new TimeRange(LocalTime.of(9, 0), LocalTime.of(9, 30))
        );
        cita.cancelar(
                com.piedraazul.citas.dominio.MotivoCancelacion.TRABAJO,
                null,
                fecha.atTime(9, 0).minusHours(48),
                48
        );

        Cita guardada = repositorio.guardar(cita);
        Cita leida = repositorio.buscarPorId(guardada.getId()).orElseThrow();

        assertEquals(EstadoCita.CANCELADA, leida.getEstado());
        assertEquals("Trabajo", leida.getJustificacionCancelacion());
        assertTrue(leida.getId() != null && leida.getId() > 0);
    }
}
