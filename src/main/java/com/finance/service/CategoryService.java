package com.finance.service;

import com.finance.dto.CategoryRequest;
import com.finance.dto.CategoryResponse;
import com.finance.model.TransactionType;
import java.util.List;

/** Contract for category management operations; implemented by {@link com.finance.service.impl.CategoryServiceImpl}. */
public interface CategoryService {
    List<CategoryResponse> list(Long userId, TransactionType type);

    CategoryResponse create(Long userId, CategoryRequest request);

    CategoryResponse update(Long userId, Long id, CategoryRequest request);

    void delete(Long userId, Long id);

    List<CategoryResponse> seedDefaults(Long userId);
}
