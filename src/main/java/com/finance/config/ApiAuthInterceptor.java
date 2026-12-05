package com.finance.config;

import com.finance.security.SessionUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Gatekeeper for protected /api/** endpoints.
 * Runs before the controller method to ensure the caller has an active logged-in session.
 */
public class ApiAuthInterceptor implements HandlerInterceptor {

    /**
     * Allows the request to reach the controller if logged in; otherwise returns HTTP 401 JSON.
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        if (isLoggedIn(request)) {
            return true;
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.getWriter().write("{\"message\":\"Please log in\"}");
        return false;
    }

    /** Checks whether an existing HTTP session is present and contains a logged-in userId. */
    static boolean isLoggedIn(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute(SessionUser.USER_ID) != null;
    }
}
