package com.finance.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Gatekeeper for protected HTML pages (dashboard, transactions, budgets, etc.).
 * Redirects unauthenticated users to the login page and prevents browser back-button caching.
 */
public class PageAuthInterceptor implements HandlerInterceptor {

    /**
     * Disables caching for authenticated page responses, or redirects to /login.html if not logged in.
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if (ApiAuthInterceptor.isLoggedIn(request)) {
            response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            response.setHeader("Pragma", "no-cache");
            response.setDateHeader("Expires", 0);
            return true;
        }
        response.sendRedirect(request.getContextPath() + "/login.html");
        return false;
    }
}
