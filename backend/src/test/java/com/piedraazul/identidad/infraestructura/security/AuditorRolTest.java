package com.piedraazul.identidad.infraestructura.security;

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
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * CR-04: el auditor consulta el reporte y recibe 403 si intenta modificar.
 */
@SpringBootTest(properties = "app.seed.enabled=false")
@AutoConfigureMockMvc
class AuditorRolTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private GestionarUsuarioUseCase usuarios;

    private String tokenAuditor;

    @BeforeEach
    void crearAuditor() throws Exception {
        String username = "auditor_" + UUID.randomUUID().toString().substring(0, 8);
        usuarios.crear(new CrearUsuarioCommand(username, "demo1234", RolUsuario.AUDITOR, null));
        tokenAuditor = login(username);
    }

    @Test
    @DisplayName("El auditor consulta citas, historial y reporte anual")
    void consultaInformacionOperativa() throws Exception {
        mvc.perform(get("/api/citas/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor))
                .andExpect(result -> {
                    int responseStatus = result.getResponse().getStatus();
                    assertTrue(
                            responseStatus == HttpStatus.OK.value()
                                    || responseStatus == HttpStatus.NOT_FOUND.value(),
                            "El detalle de cita debe estar permitido para el auditor"
                    );
                });

        mvc.perform(get("/api/citas/historial/medico/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor))
                .andExpect(status().isOk());

        mvc.perform(get("/api/citas/reporte")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .param("anio", String.valueOf(LocalDate.now().getYear())))
                .andExpect(status().isOk());

        mvc.perform(get("/api/personas/medicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor))
                .andExpect(status().isOk());

        mvc.perform(get("/api/personas/pacientes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("El auditor no crea, modifica, cancela citas ni configura disponibilidad")
    void escrituraResponde403() throws Exception {
        mvc.perform(post("/api/citas")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/disponibilidad/configuracion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"semanas\":4}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/citas/1/cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"VIAJE\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/citas/1/reagendamiento")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/citas/1/atencion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/disponibilidad/configuracion/plazo-cancelacion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"horas\":24}"))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/disponibilidad/periodos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAuditor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    private String login(String username) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"demo1234\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = json.readTree(result.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}
