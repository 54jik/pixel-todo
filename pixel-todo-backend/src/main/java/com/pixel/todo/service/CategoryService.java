package com.pixel.todo.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.pixel.todo.dto.CreateCategoryRequest;
import com.pixel.todo.entity.Category;
import com.pixel.todo.mapper.CategoryMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CategoryService {

    @Autowired
    private CategoryMapper categoryMapper;

    public List<Category> findByUserId(String userId) {
        return categoryMapper.selectList(new LambdaQueryWrapper<Category>()
                .eq(Category::getUserId, userId)
                .eq(Category::getIsDeleted, 0)
                .orderByAsc(Category::getSortOrder));
    }

    public Category create(String userId, CreateCategoryRequest req) {
        Category category = new Category();
        category.setUserId(userId);
        category.setName(req.getName());
        category.setColor(req.getColor() != null ? req.getColor() : "#667eea");
        category.setSortOrder(req.getSortOrder() != null ? req.getSortOrder() : 0);
        category.setIsDeleted(0);
        categoryMapper.insert(category);
        return category;
    }

    public Category update(String id, Category req) {
        Category existing = categoryMapper.selectOne(new LambdaQueryWrapper<Category>()
                .eq(Category::getId, id)
                .eq(Category::getIsDeleted, 0));
        if (existing == null) {
            return null;
        }
        if (req.getName() != null) existing.setName(req.getName());
        if (req.getColor() != null) existing.setColor(req.getColor());
        if (req.getSortOrder() != null) existing.setSortOrder(req.getSortOrder());
        categoryMapper.updateById(existing);
        return existing;
    }

    public void delete(String id) {
        Category category = categoryMapper.selectOne(new LambdaQueryWrapper<Category>()
                .eq(Category::getId, id)
                .eq(Category::getIsDeleted, 0));
        if (category != null) {
            category.setIsDeleted(1);
            categoryMapper.updateById(category);
        }
    }

    public Optional<Category> findById(String id) {
        return Optional.ofNullable(categoryMapper.selectOne(new LambdaQueryWrapper<Category>()
                .eq(Category::getId, id)
                .eq(Category::getIsDeleted, 0)));
    }
}
