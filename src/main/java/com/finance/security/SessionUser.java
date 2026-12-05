package com.finance.security;

import com.finance.exception.UnauthorizedException;
import jakarta.servlet.http.HttpSession;

/**
 * Helper for reading the authenticated user's identity from the HTTP session.
 */
public final class SessionUser {
    public static final String USER_ID = "userId";
    public static final String USERNAME = "username";

    private SessionUser() {
    }

    /**
     * Returns the logged-in user's ID from the session, or throws 401 Unauthorized if missing.
     */
    public static Long id(HttpSession session) {
        Object id = session.getAttribute(USER_ID);
        if (id == null) {
            throw new UnauthorizedException("Please log in");
        }
        return (Long) id;
    }
}
