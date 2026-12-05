package com.finance.mapper;

import com.finance.dto.RecurringTransactionRequest;
import com.finance.dto.RecurringTransactionResponse;
import com.finance.model.RecurringTransaction;
import java.time.LocalDateTime;
import org.springframework.stereotype.Component;

/**
 * Converts between {@link RecurringTransaction} entities and API request/response DTOs.
 */
@Component
public class RecurringTransactionMapper {

    /** Builds a new RecurringTransaction entity from a request DTO and attaches the userId. */
    public RecurringTransaction toEntity(RecurringTransactionRequest request, Long userId) {
        RecurringTransaction item = new RecurringTransaction();
        item.setUserId(userId);
        item.setCreatedAt(LocalDateTime.now());
        apply(request, item);
        return item;
    }

    /** Copies updated schedule/amount fields from the request onto an existing entity. */
    public void apply(RecurringTransactionRequest request, RecurringTransaction item) {
        item.setTitle(request.title().trim());
        item.setType(request.type());
        item.setCategory(request.category().trim());
        item.setAmount(request.amount());
        item.setFrequency(request.frequency());
        item.setNextDate(request.nextDate());
        if (request.active() != null) {
            item.setActive(request.active());
        }
        item.setNote(request.note());
    }

    /** Maps a RecurringTransaction entity to its public API response DTO. */
    public RecurringTransactionResponse toResponse(RecurringTransaction item) {
        return new RecurringTransactionResponse(
                item.getId(),
                item.getTitle(),
                item.getType(),
                item.getCategory(),
                item.getAmount(),
                item.getFrequency(),
                item.getNextDate(),
                item.isActive(),
                item.getNote());
    }
}
