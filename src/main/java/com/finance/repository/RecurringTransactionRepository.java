package com.finance.repository;

import com.finance.model.RecurringTransaction;
import com.finance.model.TransactionType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for {@link RecurringTransaction} templates.
 */
public interface RecurringTransactionRepository extends JpaRepository<RecurringTransaction, Long> {
    /** Lists a user's recurring rules with active ones first, then nearest nextDate. */
    List<RecurringTransaction> findAllByUserIdOrderByActiveDescNextDateAscIdDesc(Long userId);

    /** Finds all active recurring rules whose nextDate is on or before the given date. */
    List<RecurringTransaction> findAllByUserIdAndActiveTrueAndNextDateLessThanEqualOrderByNextDateAsc(
            Long userId, LocalDate date);

    /** Finds a recurring rule only if it belongs to the given user. */
    Optional<RecurringTransaction> findByIdAndUserId(Long id, Long userId);

    /** Bulk-updates the category name on matching recurring rules when a category is renamed. */
    @Modifying
    @Query("update RecurringTransaction r set r.category = :newName where r.userId = :userId and r.type = :type and r.category = :oldName")
    int renameCategory(
            @Param("userId") Long userId,
            @Param("type") TransactionType type,
            @Param("oldName") String oldName,
            @Param("newName") String newName);
}
