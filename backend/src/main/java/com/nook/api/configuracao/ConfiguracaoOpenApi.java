package com.nook.api.configuracao;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ConfiguracaoOpenApi {

    @Bean
    public OpenAPI documentacaoApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Nook API")
                        .version("1.0.0")
                        .description("API do Nook para matérias, anotações, atividades, baralhos, questionários e sessões de estudo."));
    }
}
