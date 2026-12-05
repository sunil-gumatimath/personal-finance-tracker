package com.finance.repository;

import com.finance.model.Budget;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for {@link Budget} entities.
 * Method names automatically generate SQL queries scoped by userId.
 */
public interface BudgetRepository extends JpaRepository<Budget, Long> {
    /** Lists a user's budgets for a single month (YYYY-MM), sorted alphabetically by category. */
    List<Budget> findAllByUserIdAndMonthOrderByCategory(Long userId, String month);

    /** Lists all budgets for a user, newest month first then category name. */
    List<Budget> findAllByUserIdOrderByMonthDescCategory(Long userId);

    /** Finds a budget only if it belongs to the given user (prevents cross-user access). */
    Optional<Budget> findByIdAndUserId(Long id, Long userId);

    /** Checks if a budget already exists for the user, category, and month. */
    boolean existsByUserIdAndCategoryAndMonth(Long userId, String category, String month);

    /** Bulk-updates the category name on matching budgets when an expense category is renamed. */
    @Modifying
    @Query("update Budget b set b.category = :newName where b.userId = :userId and b.category = :oldName")
    int renameCategory(
            @Param("userId") Long userId,
            @Param("oldName") String oldName,
            @Param("newName") String newName);
}
