package com.piedraazul.citas.aplicacion.servicio;

import com.piedraazul.citas.aplicacion.puertos.entrada.GenerarReporteCitasUseCase;
import com.piedraazul.citas.aplicacion.puertos.salida.CitaRepository;
import com.piedraazul.citas.aplicacion.puertos.salida.ConteoMensual;
import com.piedraazul.citas.infraestructura.dto.ReporteCitasAnualDTO;
import com.piedraazul.citas.infraestructura.dto.SerieMedicoReporteDTO;
import com.piedraazul.nucleo.dominio.excepciones.RecursoNoEncontradoException;
import com.piedraazul.nucleo.dominio.excepciones.ReglaDeNegocioException;
import com.piedraazul.personas.aplicacion.puertos.salida.CatalogoMedicosPort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Arma el reporte anual sin omitir meses. Un médico sin citas en marzo
 * queda en cero ese mes, para que el gráfico tenga siempre doce columnas.
 */
@Service
@Transactional(readOnly = true)
public class GenerarReporteCitasService implements GenerarReporteCitasUseCase {

    static final int ANIO_MINIMO = 2000;
    static final int ANIO_MAXIMO = 2100;

    private final CitaRepository citaRepository;
    private final CatalogoMedicosPort catalogoMedicosPort;

    public GenerarReporteCitasService(CitaRepository citaRepository, CatalogoMedicosPort catalogoMedicosPort) {
        this.citaRepository = citaRepository;
        this.catalogoMedicosPort = catalogoMedicosPort;
    }

    @Override
    public ReporteCitasAnualDTO generar(int anio) {
        if (anio < ANIO_MINIMO || anio > ANIO_MAXIMO) {
            throw ReglaDeNegocioException.de(
                    "ANIO_REPORTE_INVALIDO",
                    "El año del reporte debe estar entre " + ANIO_MINIMO + " y " + ANIO_MAXIMO
            );
        }

        Map<Long, int[]> porMedico = new LinkedHashMap<>();
        for (ConteoMensual conteo : citaRepository.contarPorMesEntre(
                LocalDate.of(anio, 1, 1),
                LocalDate.of(anio, 12, 31)
        )) {
            if (conteo.mes() < 1 || conteo.mes() > 12) {
                continue;
            }
            int[] meses = porMedico.computeIfAbsent(conteo.medicoId(), id -> new int[12]);
            meses[conteo.mes() - 1] += Math.toIntExact(conteo.cantidad());
        }

        List<SerieMedicoReporteDTO> series = new ArrayList<>();
        for (Map.Entry<Long, int[]> entrada : porMedico.entrySet()) {
            int[] meses = entrada.getValue();
            int total = Arrays.stream(meses).sum();
            List<Integer> cantidades = new ArrayList<>(12);
            for (int cantidad : meses) {
                cantidades.add(cantidad);
            }
            String nombre;
            try {
                nombre = catalogoMedicosPort.obtenerResumen(entrada.getKey()).nombreCompleto();
            } catch (RecursoNoEncontradoException ex) {
                nombre = "Médico #" + entrada.getKey();
            }
            series.add(new SerieMedicoReporteDTO(
                    entrada.getKey(),
                    nombre,
                    List.copyOf(cantidades),
                    total
            ));
        }
        series.sort(Comparator.comparing(SerieMedicoReporteDTO::medicoNombre, String.CASE_INSENSITIVE_ORDER));
        return new ReporteCitasAnualDTO(anio, List.copyOf(series));
    }
}
