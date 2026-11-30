package com.piedraazul.citas.aplicacion.servicio;

import com.piedraazul.citas.aplicacion.puertos.salida.CitaRepository;
import com.piedraazul.citas.aplicacion.puertos.salida.ConteoMensual;
import com.piedraazul.citas.infraestructura.dto.ReporteCitasAnualDTO;
import com.piedraazul.nucleo.dominio.excepciones.ReglaDeNegocioException;
import com.piedraazul.personas.aplicacion.puertos.salida.CatalogoMedicosPort;
import com.piedraazul.personas.infraestructura.dto.MedicoResumenDTO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GenerarReporteCitasServiceTest {

    @Mock
    private CitaRepository citaRepository;
    @Mock
    private CatalogoMedicosPort catalogoMedicosPort;

    @InjectMocks
    private GenerarReporteCitasService servicio;

    @Test
    void completaLosDoceMesesYSumaSoloElMesConCitas() {
        when(citaRepository.contarPorMesEntre(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of(new ConteoMensual(1L, 3, 4), new ConteoMensual(1L, 11, 1)));
        when(catalogoMedicosPort.obtenerResumen(1L)).thenReturn(new MedicoResumenDTO(1L, "Ana"));

        ReporteCitasAnualDTO reporte = servicio.generar(2026);

        assertEquals(2026, reporte.anio());
        assertEquals(1, reporte.medicos().size());
        assertEquals("Ana", reporte.medicos().get(0).medicoNombre());
        assertEquals(0, reporte.medicos().get(0).cantidadesPorMes().get(0));
        assertEquals(4, reporte.medicos().get(0).cantidadesPorMes().get(2));
        assertEquals(1, reporte.medicos().get(0).cantidadesPorMes().get(10));
        assertEquals(12, reporte.medicos().get(0).cantidadesPorMes().size());
        assertEquals(5, reporte.medicos().get(0).total());
    }

    @Test
    void rechazaUnAnioFueraDeRango() {
        ReglaDeNegocioException ex = assertThrows(ReglaDeNegocioException.class, () -> servicio.generar(1999));
        assertEquals("ANIO_REPORTE_INVALIDO", ex.getCodigo());
    }
}
