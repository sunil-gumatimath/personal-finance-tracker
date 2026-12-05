package com.finance.repository;

import com.finance.model.Category;
import com.finance.model.TransactionType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for {@link Category} entities.
 */
public interface CategoryRepository extends JpaRepository<Category, Long> {
    /** Lists all categories for a user, grouped by type then sorted by name. */
    List<Category> findAllByUserIdOrderByTypeAscNameAsc(Long userId);

    /** Lists a user's categories for a single type (INCOME or EXPENSE), sorted by name. */
    List<Category> findAllByUserIdAndTypeOrderByNameAsc(Long userId, TransactionType type);

    /** Finds a category only if it belongs to the given user. */
    Optional<Category> findByIdAndUserId(Long id, Long userId);

    /** Checks for a duplicate category name (case-insensitive) within the same user and type. */
    boolean existsByUserIdAndTypeAndNameIgnoreCase(Long userId, TransactionType type, String name);

    /** Same uniqueness check as above, excluding the current category ID during updates. */
    boolean existsByUserIdAndTypeAndNameIgnoreCaseAndIdNot(
            Long userId, TransactionType type, String name, Long id);
}
