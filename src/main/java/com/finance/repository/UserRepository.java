package com.finance.repository;

import com.finance.model.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for {@link User} accounts.
 */
public interface UserRepository extends JpaRepository<User, Long> {
    /** Looks up a user account by exact username for login. */
    Optional<User> findByUsername(String username);

    /** Checks whether a username is already registered. */
    boolean existsByUsername(String username);
}
