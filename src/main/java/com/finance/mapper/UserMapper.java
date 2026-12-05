package com.finance.mapper;

import com.finance.dto.UserResponse;
import com.finance.model.User;
import org.springframework.stereotype.Component;

/**
 * Converts {@link User} entities to safe public {@link UserResponse} DTOs (excluding password hashes).
 */
@Component
public class UserMapper {

    /** Maps a User entity to a response DTO containing only id and username. */
    public UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getUsername());
    }
}
