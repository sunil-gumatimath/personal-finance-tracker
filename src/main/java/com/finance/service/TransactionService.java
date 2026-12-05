package com.finance.service;

import com.finance.dto.TransactionRequest;
import com.finance.dto.TransactionResponse;
import java.util.List;

/** Contract for transaction CRUD operations; implemented by {@link com.finance.service.impl.TransactionServiceImpl}. */
public interface TransactionService {
    List<TransactionResponse> list(Long userId);

    TransactionResponse get(Long userId, Long id);

    TransactionResponse create(Long userId, TransactionRequest request);

    TransactionResponse update(Long userId, Long id, TransactionRequest request);

    void delete(Long userId, Long id);
}
