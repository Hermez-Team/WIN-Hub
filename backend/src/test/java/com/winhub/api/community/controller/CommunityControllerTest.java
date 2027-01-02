package com.winhub.api.community.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;

import com.winhub.api.community.dto.CommunityLinkResponse;
import com.winhub.api.community.service.SiteSettingService;
import com.winhub.api.exception.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CommunityControllerTest {

    @Mock
    private SiteSettingService siteSettingService;

    private CommunityController controller;

    @BeforeEach
    void setUp() {
        controller = new CommunityController(siteSettingService);
    }

    @Test
    void acceptsValidHttpsWhatsappUrl() {
        String validUrl = "https://chat.whatsapp.com/AbCdEf123456";
        CommunityLinkResponse body = controller.updateWhatsappLink(
                new CommunityController.WhatsappUpdateRequest(validUrl)).getBody();

        assertEquals(validUrl, body.getWhatsappUrl());
        verify(siteSettingService).saveSetting(SiteSettingService.KEY_WHATSAPP_URL, validUrl);
    }

    @Test
    void rejectsJavascriptAndHttpUrls() {
        assertThrows(BadRequestException.class, () -> controller.updateWhatsappLink(
                new CommunityController.WhatsappUpdateRequest("javascript:alert(1)")));
        assertThrows(BadRequestException.class, () -> controller.updateWhatsappLink(
                new CommunityController.WhatsappUpdateRequest("http://chat.whatsapp.com/insecure")));
        assertThrows(BadRequestException.class, () -> controller.updateWhatsappLink(
                new CommunityController.WhatsappUpdateRequest("not a url")));
    }
}
