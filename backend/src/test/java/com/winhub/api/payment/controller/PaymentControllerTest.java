package com.winhub.api.payment.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.winhub.api.config.SecurityConfig;
import com.winhub.api.exception.GlobalExceptionHandler;
import com.winhub.api.exception.PaymentGatewayException;
import com.winhub.api.payment.paymob.PaymobConfigResponse;
import com.winhub.api.payment.paymob.PaymobService;
import com.winhub.api.payment.service.PaymentService;
import com.winhub.api.security.CustomUserDetailsService;
import com.winhub.api.security.JwtAuthenticationFilter;
import com.winhub.api.security.JwtService;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = PaymentController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, GlobalExceptionHandler.class})
class PaymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PaymentService paymentService;

    @MockitoBean
    private PaymobService paymobService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @Test
    void paymobConfigIsPubliclyReadable() throws Exception {
        when(paymobService.getPublicConfig()).thenReturn(
                new PaymobConfigResponse(true, "PAYMOB", "EGP", List.of("CARD", "MOBILE_WALLET")));

        mockMvc.perform(get("/api/v1/payments/paymob/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.provider").value("PAYMOB"));
    }

    @Test
    void initiateBookingCheckoutRequiresAuth() throws Exception {
        mockMvc.perform(post("/api/v1/payments/paymob/bookings/10"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void webhookEndpointAcceptsPaymobCallbackWithoutJwtWhenHmacValid() throws Exception {
        when(paymobService.handleWebhook(eq("valid-hmac"), any()))
                .thenReturn(Map.of("received", true, "paymentId", 42, "status", "COMPLETED"));

        mockMvc.perform(post("/api/v1/payments/paymob/webhook?hmac=valid-hmac")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TRANSACTION\",\"obj\":{\"id\":1}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }

    @Test
    void webhookEndpointReturns401OnInvalidHmac() throws Exception {
        when(paymobService.handleWebhook(eq("bad-hmac"), any()))
                .thenThrow(new PaymentGatewayException("payment.invalid_signature", HttpStatus.UNAUTHORIZED));

        mockMvc.perform(post("/api/v1/payments/paymob/webhook?hmac=bad-hmac")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TRANSACTION\",\"obj\":{\"id\":1}}"))
                .andExpect(status().isUnauthorized());
    }
}
