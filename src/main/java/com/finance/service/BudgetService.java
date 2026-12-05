package com.finance.service;

import com.finance.dto.BudgetRequest;
import com.finance.dto.BudgetResponse;
import java.util.List;

/** Contract for monthly budget operations; implemented by {@link com.finance.service.impl.BudgetServiceImpl}. */
public interface BudgetService {
    List<BudgetResponse> list(Long userId, String month);

    BudgetResponse create(Long userId, BudgetRequest request);

    BudgetResponse update(Long userId, Long id, BudgetRequest request);

    void delete(Long userId, Long id);
}
