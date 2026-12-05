package com.finance.service.impl;

import com.finance.dto.LoginRequest;
import com.finance.dto.PasswordChangeRequest;
import com.finance.dto.RegisterRequest;
import com.finance.exception.BadRequestException;
import com.finance.exception.ConflictException;
import com.finance.exception.UnauthorizedException;
import com.finance.model.User;
import com.finance.repository.UserRepository;
import com.finance.security.PasswordHasher;
import com.finance.service.AuthService;
import com.finance.service.CategoryService;
import java.time.LocalDateTime;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * Business logic for account registration, credential verification, and password changes.
 */
@Service
public class AuthServiceImpl implements AuthService {
    private final UserRepository users;
    private final PasswordHasher hasher;
    private final CategoryService categories;

    public AuthServiceImpl(UserRepository users,
            PasswordHasher hasher, CategoryService categories) {
        this.users = users;
        this.hasher = hasher;
        this.categories = categories;
    }

    /**
     * Validates username/password, saves a new user with a salted PBKDF2 hash,
     * and seeds default categories.
     */
    @Override
    public User register(RegisterRequest request) {
        String username = request.username() == null ? "" : request.username().trim();
        String password = request.password() == null ? "" : request.password();

        if (username.length() < 3 || username.length() > 40) {
            throw new BadRequestException("Username must be 3-40 characters");
        }
        if (password.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        if (users.existsByUsername(username)) {
            throw new ConflictException("Username already taken");
        }

        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(hasher.hash(password));
        user.setCreatedAt(LocalDateTime.now());
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("Username already taken");
        }

        categories.seedDefaults(user.getId());
        return user;
    }

    /**
     * Looks up the user by trimmed username and checks the password hash, throwing 401 if invalid.
     */
    @Override
    public User login(LoginRequest request) {
        String username = request.username() == null ? "" : request.username().trim();
        String password = request.password() == null ? "" : request.password();

        return users.findByUsername(username)
                .filter(found -> hasher.matches(password, found.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid username or password"));
    }

    /**
     * Verifies the user's current password, validates the new password length, and saves the new hash.
     */
    @Override
    public void changePassword(Long userId, PasswordChangeRequest request) {
        User user = users.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Not logged in"));

        if (request.currentPassword() == null
                || !hasher.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        if (request.newPassword() == null || request.newPassword().length() < 6) {
            throw new BadRequestException("New password must be at least 6 characters");
        }

        user.setPasswordHash(hasher.hash(request.newPassword()));
        users.save(user);
    }
}
