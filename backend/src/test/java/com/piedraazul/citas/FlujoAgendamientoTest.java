package com.piedraazul.citas;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.piedraazul.identidad.aplicacion.puertos.entrada.GestionarUsuarioUseCase;
import com.piedraazul.identidad.infraestructura.dto.CrearUsuarioCommand;
import com.piedraazul.nucleo.dominio.RolUsuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Recorre por HTTP el flujo completo de los tres requisitos funcionales con JWT.
 */
@SpringBootTest(properties = "app.seed.enabled=false")
@AutoConfigureMockMvc
class FlujoAgendamientoTest {

    private static final String PASSWORD = "demo1234";
    /** La misma zona que {@code RelojConfig}. GitHub corre en UTC y, de noche, ya es otro día. */
    private static final ZoneId ZONA_CLINICA = ZoneId.of("America/Bogota");

    private static LocalDate hoyClinica() {
        return LocalDate.now(ZONA_CLINICA);
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private GestionarUsuarioUseCase usuarios;

    private String tokenAdmin;
    private String tokenMedico;
    private Long medicoId;
    private Long pacienteId;
    private LocalDate fecha;

    @BeforeEach
    void prepararCatalogo() throws Exception {
        String sufijo = UUID.randomUUID().toString().substring(0, 8);
        // Solo dígitos: la cédula no admite letras del UUID
        String cedulaPaciente = String.format("1%09d", Math.floorMod(sufijo.hashCode(), 1_000_000_000));
        String adminUser = "admin_" + sufijo;
        String medicoUser = "medico_" + sufijo;

        usuarios.crear(new CrearUsuarioCommand(adminUser, PASSWORD, RolUsuario.ADMINISTRADOR, null));
        tokenAdmin = login(adminUser, PASSWORD);

        Long especialidadId = idDe(mvc.perform(post("/api/personas/especialidades")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Especialidad " + sufijo + "\"}"))
                .andExpect(status().isCreated())
                .andReturn());

        MvcResult medicoCreado = mvc.perform(post("/api/usuarios")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "password": "%s",
                                  "rol": "MEDICO",
                                  "datosPersona": {
                                    "nombreCompleto": "Dra. Prueba %s",
                                    "especialidadId": %d
                                  }
                                }
                                """.formatted(medicoUser, PASSWORD, sufijo, especialidadId)))
                .andExpect(status().isCreated())
                .andReturn();
        medicoId = leer(medicoCreado).get("personaId").asLong();
        tokenMedico = login(medicoUser, PASSWORD);

        pacienteId = idDe(mvc.perform(post("/api/personas/pacientes")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cedula\":\"" + cedulaPaciente + "\",\"nombreCompleto\":\"Paciente " + sufijo + "\",\"telefono\":\"3001112233\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombreCompleto").value("Paciente " + sufijo))
                .andExpect(jsonPath("$.cedula").value(cedulaPaciente))
                .andReturn());

        fecha = hoyClinica().plusDays(3);
    }

    @Test
    @DisplayName("RF3 configura, RF2 agenda sobre franjas reales y RF1 lista con cantidad y orden")
    void flujoCompleto() throws Exception {
        configurarVentana(4);
        configurarHorarioTodosLosDias(hoyClinica(), "08:00", "12:00", 30, 0);

        assertEquals(8, cantidadDeSlots(), "08:00 a 12:00 en pasos de 30 min son 8 franjas");

        Long primeraCita = idDe(agendar("08:00", "08:30").andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PROGRAMADA"))
                .andExpect(jsonPath("$.duracionMinutos").value(30))
                .andExpect(jsonPath("$.medicoId").value(medicoId))
                .andReturn());

        assertEquals(7, cantidadDeSlots(), "la franja agendada deja de ofrecerse");

        agendar("08:00", "08:30")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("SLOT_NO_DISPONIBLE"));

        agendar("08:15", "08:45")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("SLOT_NO_DISPONIBLE"));

        Long segundaCita = idDe(agendar("09:00", "09:30").andExpect(status().isCreated()).andReturn());

        mvc.perform(get("/api/citas")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .param("medicoId", String.valueOf(medicoId))
                        .param("fecha", fecha.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad").value(2))
                .andExpect(jsonPath("$.cantidadProgramadas").value(2))
                .andExpect(jsonPath("$.cantidadCanceladas").value(0))
                .andExpect(jsonPath("$.orden").value("HORA_ASC"))
                .andExpect(jsonPath("$.citas[0].horaInicio").value("08:00"))
                .andExpect(jsonPath("$.citas[0].pacienteNombre").isString());

        mvc.perform(get("/api/citas")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .param("medicoId", String.valueOf(medicoId))
                        .param("fecha", fecha.toString())
                        .param("orden", "HORA_DESC"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orden").value("HORA_DESC"))
                .andExpect(jsonPath("$.citas[0].horaInicio").value("09:00"));

        mvc.perform(put("/api/citas/" + primeraCita + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"VIAJE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADA"))
                .andExpect(jsonPath("$.justificacionCancelacion").value("Viaje"));

        assertEquals(7, cantidadDeSlots(), "cancelar libera la franja de las 08:00 pero sigue ocupada la de las 09:00");

        mvc.perform(put("/api/citas/" + segundaCita + "/atencion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenMedico))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"observaciones\":\"Paciente estable\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.citaId").value(segundaCita))
                .andExpect(jsonPath("$.observaciones").value("Paciente estable"));

        mvc.perform(get("/api/citas/historial/paciente/" + pacienteId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].citaId").value(segundaCita));

        mvc.perform(put("/api/citas/" + segundaCita + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"SALUD\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CITA_NO_MODIFICABLE"));
    }

    @Test
    @DisplayName("CR-01: el plazo en horas se configura y la justificación sale de la lista")
    void rf6CancelacionExigeJustificacionYDosDias() throws Exception {
        configurarVentana(4);
        configurarHorarioTodosLosDias(hoyClinica(), "08:00", "12:00", 30, 0);

        Long citaATiempo = idDe(agendarEn(fecha, "10:00", "10:30").andExpect(status().isCreated()).andReturn());
        Long citaProxima = idDe(agendarEn(hoyClinica().plusDays(1), "10:00", "10:30")
                .andExpect(status().isCreated())
                .andReturn());

        mvc.perform(put("/api/citas/" + citaATiempo + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"));

        mvc.perform(put("/api/citas/" + citaProxima + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"OTRO\",\"detalle\":\"Quiero cancelar mañana\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CANCELACION_FUERA_DE_PLAZO"));

        mvc.perform(put("/api/citas/" + citaATiempo + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"OTRO\",\"detalle\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("CANCELACION_SIN_JUSTIFICACION"));

        mvc.perform(put("/api/disponibilidad/configuracion/plazo-cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"horas\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.horasAnticipacionCancelacion").value(1));

        mvc.perform(put("/api/citas/" + citaProxima + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"TRABAJO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADA"))
                .andExpect(jsonPath("$.justificacionCancelacion").value("Trabajo"));

        mvc.perform(put("/api/disponibilidad/configuracion/plazo-cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"horas\":48}"))
                .andExpect(status().isOk());

        mvc.perform(put("/api/citas/" + citaATiempo + "/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"VIAJE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADA"));
    }

    @Test
    @DisplayName("RF7 el reporte anual trae doce meses y cuenta las citas del médico")
    void rf7ReporteCuentaCitasPorMes() throws Exception {
        configurarVentana(8);
        configurarHorarioTodosLosDias(hoyClinica(), "08:00", "12:00", 30, 0);

        LocalDate dia = hoyClinica().plusDays(2);
        agendarEn(dia, "08:00", "08:30").andExpect(status().isCreated());
        agendarEn(dia, "09:00", "09:30").andExpect(status().isCreated());

        mvc.perform(get("/api/citas/reporte").param("anio", "1999"))
                .andExpect(status().isUnauthorized());

        mvc.perform(get("/api/citas/reporte")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenMedico))
                        .param("anio", "1999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("ANIO_REPORTE_INVALIDO"));

        MvcResult reporte = mvc.perform(get("/api/citas/reporte")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenMedico))
                        .param("anio", String.valueOf(dia.getYear())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.anio").value(dia.getYear()))
                .andReturn();

        JsonNode serie = null;
        for (JsonNode medico : leer(reporte).get("medicos")) {
            if (medico.get("medicoId").asLong() == medicoId) {
                serie = medico;
            }
        }
        assertNotNull(serie, "el reporte debe incluir al médico de esta prueba");
        assertEquals(12, serie.get("cantidadesPorMes").size());
        assertEquals(2, serie.get("cantidadesPorMes").get(dia.getMonthValue() - 1).asInt());
        assertEquals(2, serie.get("total").asInt());
    }

    @Test
    @DisplayName("el descanso entre citas reduce la cantidad de franjas ofrecidas")
    void descansoEntreCitasSeparaLasFranjas() throws Exception {
        configurarVentana(4);
        configurarHorarioTodosLosDias(hoyClinica(), "14:00", "18:00", 45, 15);

        assertEquals(4, cantidadDeSlots(), "45 + 15 minutos de paso caben 4 veces en 4 horas");

        agendar("14:00", "14:45").andExpect(status().isCreated());
        agendar("14:45", "15:30")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("SLOT_NO_DISPONIBLE"));
    }

    @Test
    @DisplayName("registrar un horario nuevo cierra automáticamente el anterior")
    void elHorarioNuevoCierraElAnterior() throws Exception {
        LocalDate inicioViejo = hoyClinica();
        LocalDate inicioNuevo = inicioViejo.plusDays(10);

        configurarVentana(6);
        configurarHorarioTodosLosDias(inicioViejo, "08:00", "12:00", 30, 0);
        configurarHorarioTodosLosDias(inicioNuevo, "15:00", "18:00", 60, 0);

        MvcResult resultado = mvc.perform(get("/api/disponibilidad/periodos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .param("medicoId", String.valueOf(medicoId)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode periodos = leer(resultado);
        assertEquals(2, periodos.size());
        assertTrue(periodos.get(0).get("fechaFin").isNull(), "el periodo nuevo queda abierto");
        assertEquals(inicioNuevo.toString(), periodos.get(0).get("fechaInicio").asText());
        assertEquals(inicioViejo.plusDays(9).toString(), periodos.get(1).get("fechaFin").asText());
    }

    @Test
    @DisplayName("no se puede agendar más allá de la ventana configurada")
    void rechazaFechaFueraDeLaVentana() throws Exception {
        configurarVentana(1);
        configurarHorarioTodosLosDias(hoyClinica(), "08:00", "12:00", 30, 0);

        fecha = hoyClinica().plusWeeks(5);

        agendar("08:00", "08:30")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("FUERA_DE_VENTANA_AGENDAMIENTO"));

        mvc.perform(get("/api/disponibilidad/slots")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .param("medicoId", String.valueOf(medicoId))
                        .param("fecha", fecha.toString()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("FUERA_DE_VENTANA_AGENDAMIENTO"));
    }

    @Test
    @DisplayName("la validación de formulario responde con el detalle por campo")
    void validaElCuerpoDeLaPeticion() throws Exception {
        mvc.perform(post("/api/citas")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"medicoId\":null,\"pacienteId\":null,\"fecha\":null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"))
                .andExpect(jsonPath("$.extra.medicoId").exists());
    }

    @Test
    @DisplayName("RF2 exige registro de paciente con nombre y teléfono válidos")
    void rechazaRegistroDePacienteIncompleto() throws Exception {
        mvc.perform(post("/api/personas/pacientes")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cedula\":\"\",\"nombreCompleto\":\"\",\"telefono\":\"abc\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"))
                .andExpect(jsonPath("$.extra.cedula").exists())
                .andExpect(jsonPath("$.extra.nombreCompleto").exists())
                .andExpect(jsonPath("$.extra.telefono").exists());
    }

    private String login(String username, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return leer(result).get("accessToken").asText();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private void configurarVentana(int semanas) throws Exception {
        mvc.perform(put("/api/disponibilidad/configuracion")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"semanas\":" + semanas + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ventanaSemanas").value(semanas));
    }

    private void configurarHorarioTodosLosDias(
            LocalDate desde,
            String horaInicio,
            String horaFin,
            int duracion,
            int descanso
    ) throws Exception {
        String cuerpo = """
                {
                  "medicoId": %d,
                  "fechaInicio": "%s",
                  "diasAtencion": ["LUNES","MARTES","MIERCOLES","JUEVES","VIERNES","SABADO","DOMINGO"],
                  "horaInicio": "%s",
                  "horaFin": "%s",
                  "duracionCitaMinutos": %d,
                  "descansoEntreCitasMinutos": %d
                }
                """.formatted(medicoId, desde, horaInicio, horaFin, duracion, descanso);

        mvc.perform(post("/api/disponibilidad/periodos")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.duracionCitaMinutos").value(duracion))
                .andExpect(jsonPath("$.diasAtencion.length()").value(7));
    }

    private ResultActions agendar(String horaInicio, String horaFin) throws Exception {
        return agendarEn(fecha, horaInicio, horaFin);
    }

    private ResultActions agendarEn(LocalDate dia, String horaInicio, String horaFin) throws Exception {
        String cuerpo = """
                {
                  "pacienteId": %d,
                  "medicoId": %d,
                  "fecha": "%s",
                  "horaInicio": "%s",
                  "horaFin": "%s"
                }
                """.formatted(pacienteId, medicoId, dia, horaInicio, horaFin);

        return mvc.perform(post("/api/citas")
                .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                .contentType(MediaType.APPLICATION_JSON)
                .content(cuerpo));
    }

    private int cantidadDeSlots() throws Exception {
        MvcResult resultado = mvc.perform(get("/api/disponibilidad/slots")
                        .header(HttpHeaders.AUTHORIZATION, bearer(tokenAdmin))
                        .param("medicoId", String.valueOf(medicoId))
                        .param("fecha", fecha.toString()))
                .andExpect(status().isOk())
                .andReturn();
        return leer(resultado).size();
    }

    private JsonNode leer(MvcResult resultado) throws Exception {
        return json.readTree(resultado.getResponse().getContentAsString());
    }

    private Long idDe(MvcResult resultado) throws Exception {
        return leer(resultado).get("id").asLong();
    }
}
