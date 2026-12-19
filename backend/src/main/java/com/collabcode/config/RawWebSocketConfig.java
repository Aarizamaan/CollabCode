package com.collabcode.config;

import com.collabcode.websocket.YjsHandshakeInterceptor;
import com.collabcode.websocket.YjsWebSocketHandler;
import jakarta.websocket.server.ServerContainer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.context.WebServerInitializedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.Arrays;

@Configuration
@EnableWebSocket
public class RawWebSocketConfig implements WebSocketConfigurer {

    private static final Logger log = LoggerFactory.getLogger(RawWebSocketConfig.class);

    private final YjsWebSocketHandler yjsWebSocketHandler;
    private final YjsHandshakeInterceptor yjsHandshakeInterceptor;
    private final String[] allowedOrigins;

    public RawWebSocketConfig(YjsWebSocketHandler yjsWebSocketHandler,
                              YjsHandshakeInterceptor yjsHandshakeInterceptor,
                              @Value("${app.cors.allowed-origins}") String allowedOrigins) {
        this.yjsWebSocketHandler = yjsWebSocketHandler;
        this.yjsHandshakeInterceptor = yjsHandshakeInterceptor;
        this.allowedOrigins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(yjsWebSocketHandler, "/ws/yjs/*")
                .addInterceptors(yjsHandshakeInterceptor)
                .setAllowedOrigins(allowedOrigins);
    }

    @Bean
    public ApplicationListener<WebServerInitializedEvent> webSocketContainerCustomizer(
            @Value("${app.yjs.max-binary-message-bytes:2097152}") int maxBinaryMessageBytes) {
        return event -> {
            if (event.getApplicationContext() instanceof WebApplicationContext wac
                    && wac.getServletContext() != null) {
                Object container = wac.getServletContext()
                        .getAttribute("jakarta.websocket.server.ServerContainer");
                if (container instanceof ServerContainer serverContainer) {
                    serverContainer.setDefaultMaxBinaryMessageBufferSize(maxBinaryMessageBytes);
                    serverContainer.setDefaultMaxTextMessageBufferSize(262_144);
                    serverContainer.setDefaultMaxSessionIdleTimeout(300_000L);
                    log.info("Configured WebSocket ServerContainer maxBinaryMessageBufferSize={} bytes",
                            maxBinaryMessageBytes);
                }
            }
        };
    }
}
