package com.finance.repository;

import com.finance.model.Transaction;
import com.finance.model.TransactionType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for {@link Transaction} records.
 */
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    /** Lists all transactions for a user from newest date/ID to oldest. */
    List<Transaction> findAllByUserIdOrderByDateDescIdDesc(Long userId);

    /** Finds a transaction only if it belongs to the given user. */
    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    /** Checks whether a transaction exists and is owned by the given user. */
    boolean existsByIdAndUserId(Long id, Long userId);

    /** Bulk-updates the category name on matching transactions when a category is renamed. */
    @Modifying
    @Query("update Transaction t set t.category = :newName where t.userId = :userId and t.type = :type and t.category = :oldName")
    int renameCategory(
            @Param("userId") Long userId,
            @Param("type") TransactionType type,
            @Param("oldName") String oldName,
            @Param("newName") String newName);
}
