package com.piedraazul.citas.dominio;

import com.piedraazul.nucleo.dominio.EstadoCita;
import com.piedraazul.nucleo.dominio.TimeRange;
import com.piedraazul.nucleo.dominio.excepciones.ReglaDeNegocioException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;

/**
 * Cita médica reservada por un paciente con un médico (RF1, RF2, RF6).
 *
 * <p>Ciclo de vida: nace PROGRAMADA y desde ahí puede pasar a CANCELADA o a
 * ATENDIDA. Ninguno de esos dos estados finales se puede volver a modificar.
 * Cancelar (RF6, CR-01) exige un motivo de la lista y las horas de
 * anticipación que el administrador tenga configuradas en ese momento.</p>
 */
public class Cita {

    public static final int JUSTIFICACION_MAXIMO = 500;

    private Long id;
    private final Long pacienteId;
    private final Long medicoId;
    private LocalDate fecha;
    private TimeRange rango;
    private EstadoCita estado;
    private String justificacionCancelacion;

    private Cita(Long id, Long pacienteId, Long medicoId, LocalDate fecha, TimeRange rango, EstadoCita estado) {
        this.id = id;
        this.pacienteId = requerir(pacienteId, "CITA_PACIENTE_OBLIGATORIO", "La cita debe tener un paciente");
        this.medicoId = requerir(medicoId, "CITA_MEDICO_OBLIGATORIO", "La cita debe tener un médico");
        this.fecha = requerir(fecha, "CITA_FECHA_OBLIGATORIA", "La fecha de la cita es obligatoria");
        this.rango = requerir(rango, "CITA_RANGO_OBLIGATORIO", "La franja horaria de la cita es obligatoria");
        this.estado = requerir(estado, "CITA_ESTADO_OBLIGATORIO", "El estado de la cita es obligatorio");
    }

    public static Cita crear(Long pacienteId, Long medicoId, LocalDate fecha, TimeRange rango) {
        return new Cita(null, pacienteId, medicoId, fecha, rango, EstadoCita.PROGRAMADA);
    }

    public static Cita reconstituir(
            Long id,
            Long pacienteId,
            Long medicoId,
            LocalDate fecha,
            TimeRange rango,
            EstadoCita estado
    ) {
        return reconstituir(id, pacienteId, medicoId, fecha, rango, estado, null);
    }

    public static Cita reconstituir(
            Long id,
            Long pacienteId,
            Long medicoId,
            LocalDate fecha,
            TimeRange rango,
            EstadoCita estado,
            String justificacionCancelacion
    ) {
        Cita cita = new Cita(id, pacienteId, medicoId, fecha, rango, estado);
        cita.justificacionCancelacion = textoONulo(justificacionCancelacion);
        return cita;
    }

    /**
     * Libera la franja. El plazo no está fijo: {@code horasMinimas} llega de la
     * configuración vigente. La cita cabe si su inicio no es anterior a
     * {@code ahora} más esas horas.
     */
    public void cancelar(MotivoCancelacion motivo, String detalle, LocalDateTime ahora, int horasMinimas) {
        exigirProgramada("cancelar");
        if (ahora == null) {
            throw ReglaDeNegocioException.de("CANCELACION_FECHA_OBLIGATORIA", "La fecha de referencia es obligatoria");
        }
        if (horasMinimas < 0) {
            throw ReglaDeNegocioException.de(
                    "PLAZO_CANCELACION_INVALIDO",
                    "El plazo de cancelación no puede ser negativo"
            );
        }
        if (motivo == null) {
            throw ReglaDeNegocioException.de(
                    "CANCELACION_SIN_JUSTIFICACION",
                    "Elige un motivo: Viaje, Salud, Trabajo u Otro"
            );
        }
        String texto = textoDeMotivo(motivo, detalle);
        LocalDateTime inicio = fecha.atTime(rango.getHoraInicio());
        LocalDateTime limite = ahora.plusHours(horasMinimas);
        if (inicio.isBefore(limite)) {
            throw ReglaDeNegocioException.de(
                    "CANCELACION_FUERA_DE_PLAZO",
                    "Solo se puede cancelar si faltan al menos " + horasMinimas
                            + " horas. El plazo vigente es de " + horasMinimas
                            + " horas y la cita es el " + fecha + " a las " + rango.getHoraInicio()
            );
        }
        this.justificacionCancelacion = texto;
        this.estado = EstadoCita.CANCELADA;
    }

    private static String textoDeMotivo(MotivoCancelacion motivo, String detalle) {
        if (motivo != MotivoCancelacion.OTRO) {
            return motivo.etiqueta();
        }
        String texto = detalle == null ? "" : detalle.trim();
        if (texto.isEmpty()) {
            throw ReglaDeNegocioException.de(
                    "CANCELACION_SIN_JUSTIFICACION",
                    "Si eliges Otro, escribe el motivo"
            );
        }
        if (texto.length() > JUSTIFICACION_MAXIMO) {
            throw ReglaDeNegocioException.de(
                    "CANCELACION_JUSTIFICACION_LARGA",
                    "La justificación no puede superar " + JUSTIFICACION_MAXIMO + " caracteres"
            );
        }
        return texto;
    }

    public void reagendar(LocalDate nuevaFecha, TimeRange nuevoRango) {
        exigirProgramada("reagendar");
        this.fecha = requerir(nuevaFecha, "CITA_FECHA_OBLIGATORIA", "La nueva fecha de la cita es obligatoria");
        this.rango = requerir(nuevoRango, "CITA_RANGO_OBLIGATORIO", "La nueva franja horaria es obligatoria");
    }

    /**
     * La cita se cumplió. No se borra: queda ATENDIDA para trazabilidad y el
     * servicio crea además la Consulta que alimenta el historial.
     */
    public void marcarComoAtendida() {
        exigirProgramada("marcar como atendida");
        this.estado = EstadoCita.ATENDIDA;
    }

    public boolean estaProgramada() {
        return estado == EstadoCita.PROGRAMADA;
    }

    public Long getId() {
        return id;
    }

    public Long getMedicoId() {
        return medicoId;
    }

    public Long getPacienteId() {
        return pacienteId;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public TimeRange getRango() {
        return rango;
    }

    public EstadoCita getEstado() {
        return estado;
    }

    public String getJustificacionCancelacion() {
        return justificacionCancelacion;
    }

    private void exigirProgramada(String accion) {
        if (!estaProgramada()) {
            throw ReglaDeNegocioException.de(
                    "CITA_NO_MODIFICABLE",
                    "No se puede " + accion + " una cita que ya está " + estado
            );
        }
    }

    private static <T> T requerir(T valor, String codigo, String mensaje) {
        if (valor == null) {
            throw ReglaDeNegocioException.de(codigo, mensaje);
        }
        return valor;
    }

    private static String textoONulo(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.trim();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Cita that) || id == null || that.id == null) {
            return false;
        }
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
