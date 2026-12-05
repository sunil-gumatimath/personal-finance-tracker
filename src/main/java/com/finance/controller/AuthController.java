package com.finance.controller;

import com.finance.dto.LoginRequest;
import com.finance.dto.PasswordChangeRequest;
import com.finance.dto.RegisterRequest;
import com.finance.dto.SessionResponse;
import com.finance.dto.UserResponse;
import com.finance.exception.UnauthorizedException;
import com.finance.mapper.UserMapper;
import com.finance.model.User;
import com.finance.security.SessionUser;
import com.finance.service.AuthService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for user registration, login, session lookup, logout, and password updates.
 * Excluded from {@link com.finance.config.ApiAuthInterceptor} so unauthenticated users can log in or sign up.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final UserMapper userMapper;

    public AuthController(AuthService authService, UserMapper userMapper) {
        this.authService = authService;
        this.userMapper = userMapper;
    }

    /**
     * POST /api/auth/register — Registers a new user, starts their HTTP session immediately,
     * and returns the public user summary (HTTP 201 Created).
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request, HttpSession session) {
        User user = authService.register(request);
        signIn(session, user);
        return userMapper.toResponse(user);
    }

    /**
     * POST /api/auth/login — Verifies username/password, stores user details in the HTTP session,
     * and returns the public user summary.
     */
    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest request, HttpSession session) {
        User user = authService.login(request);
        signIn(session, user);
        return userMapper.toResponse(user);
    }

    /**
     * GET /api/auth/me — Returns the currently logged-in username from the session,
     * or throws 401 Unauthorized if not signed in.
     */
    @GetMapping("/me")
    public SessionResponse me(HttpSession session) {
        Object username = session.getAttribute(SessionUser.USERNAME);
        if (username == null) {
            throw new UnauthorizedException("Not logged in");
        }
        return new SessionResponse(username.toString());
    }

    /**
     * POST /api/auth/logout — Invalidates the current HTTP session (HTTP 204 No Content).
     */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpSession session) {
        session.invalidate();
    }

    /**
     * POST /api/auth/password — Changes the logged-in user's password after checking the current one.
     */
    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody PasswordChangeRequest request, HttpSession session) {
        authService.changePassword(SessionUser.id(session), request);
    }

    /** Saves the user's ID and username into the server-side HTTP session. */
    private void signIn(HttpSession session, User user) {
        session.setAttribute(SessionUser.USER_ID, user.getId());
        session.setAttribute(SessionUser.USERNAME, user.getUsername());
    }
}
