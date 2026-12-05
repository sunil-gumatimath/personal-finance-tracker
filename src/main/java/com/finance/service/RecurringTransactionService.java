package com.finance.service;

import com.finance.dto.RecurringTransactionRequest;
import com.finance.dto.RecurringTransactionResponse;
import java.util.List;

/** Contract for recurring transaction operations; implemented by {@link com.finance.service.impl.RecurringTransactionServiceImpl}. */
public interface RecurringTransactionService {
    List<RecurringTransactionResponse> list(Long userId);

    RecurringTransactionResponse create(Long userId, RecurringTransactionRequest request);

    RecurringTransactionResponse update(Long userId, Long id, RecurringTransactionRequest request);

    RecurringTransactionResponse toggle(Long userId, Long id);

    RecurringTransactionResponse runNow(Long userId, Long id);

    int processDue(Long userId);

    void delete(Long userId, Long id);
}
