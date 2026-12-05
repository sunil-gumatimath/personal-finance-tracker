package com.finance.mapper;

import com.finance.dto.TransactionRequest;
import com.finance.dto.TransactionResponse;
import com.finance.model.Transaction;
import org.springframework.stereotype.Component;

/**
 * Converts between {@link Transaction} entities and API request/response DTOs.
 */
@Component
public class TransactionMapper {

    /** Creates a new Transaction entity populated from the incoming request DTO. */
    public Transaction toEntity(TransactionRequest request) {
        Transaction transaction = new Transaction();
        apply(request, transaction);
        return transaction;
    }

    /** Copies editable transaction fields from a request DTO onto an existing entity. */
    public void apply(TransactionRequest request, Transaction transaction) {
        transaction.setType(request.type());
        transaction.setCategory(request.category().trim());
        transaction.setAmount(request.amount());
        transaction.setDate(request.date());
        transaction.setNote(request.note());
    }

    /** Maps a Transaction entity to its public API response DTO. */
    public TransactionResponse toResponse(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getType(),
                transaction.getCategory(),
                transaction.getAmount(),
                transaction.getDate(),
                transaction.getNote());
    }
}
