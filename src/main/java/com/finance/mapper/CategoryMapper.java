package com.finance.mapper;

import com.finance.dto.CategoryRequest;
import com.finance.dto.CategoryResponse;
import com.finance.model.Category;
import java.time.LocalDateTime;
import org.springframework.stereotype.Component;

/**
 * Converts between {@link Category} database entities and API request/response DTOs.
 */
@Component
public class CategoryMapper {

    /** Builds a new Category entity with the validated color and owning userId. */
    public Category toEntity(CategoryRequest request, Long userId, String resolvedColor) {
        Category category = new Category();
        category.setUserId(userId);
        apply(request, category, resolvedColor);
        category.setCreatedAt(LocalDateTime.now());
        return category;
    }

    /** Copies updated type, trimmed name, and resolved color onto an existing Category entity. */
    public void apply(CategoryRequest request, Category category, String resolvedColor) {
        category.setType(request.type());
        category.setName(request.name().trim());
        category.setColor(resolvedColor);
    }

    /** Maps a Category entity to its public API response DTO. */
    public CategoryResponse toResponse(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getType(),
                category.getName(),
                category.getColor());
    }
}
