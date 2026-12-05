package com.finance.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Configures Spring MVC request interceptors that guard both API endpoints and HTML pages.
 */
@Configuration
public class SecurityConfig implements WebMvcConfigurer {

    /**
     * Registers two auth checks that run before controllers or static pages:
     * 1) Protects all /api/** routes except /api/auth/** (login/register/logout/me).
     * 2) Protects private HTML pages and redirects unauthenticated browsers to /login.html.
     */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new ApiAuthInterceptor())
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/auth/**");

        registry.addInterceptor(new PageAuthInterceptor())
                .addPathPatterns("/", "/index.html", "/transactions.html", "/budgets.html",
                        "/recurring.html", "/categories.html", "/reports.html", "/account.html");
    }
}
