package com.pixel.todo.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI pixelTodoOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("像素待办App API")
                        .version("1.0.0")
                        .description("像素待办App后端接口文档")
                        .contact(new Contact()
                                .name("Pixel Todo Team")));
    }
}
