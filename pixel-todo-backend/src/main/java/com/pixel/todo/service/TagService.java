package com.pixel.todo.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.pixel.todo.dto.CreateTagRequest;
import com.pixel.todo.entity.Tag;
import com.pixel.todo.entity.TodoTag;
import com.pixel.todo.mapper.TagMapper;
import com.pixel.todo.mapper.TodoTagMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class TagService {

    @Autowired
    private TagMapper tagMapper;

    @Autowired
    private TodoTagMapper todoTagMapper;

    public List<Tag> findByUserId(String userId) {
        return tagMapper.selectList(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getUserId, userId)
                .eq(Tag::getIsDeleted, 0)
                .orderByAsc(Tag::getCreateTime));
    }

    public Tag create(String userId, CreateTagRequest req) {
        Tag tag = new Tag();
        tag.setUserId(userId);
        tag.setName(req.getName());
        tag.setColor(req.getColor() != null ? req.getColor() : "#e8a040");
        tag.setIsDeleted(0);
        tagMapper.insert(tag);
        return tag;
    }

    public void delete(String id) {
        Tag tag = tagMapper.selectOne(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getId, id)
                .eq(Tag::getIsDeleted, 0));
        if (tag != null) {
            tag.setIsDeleted(1);
            tagMapper.updateById(tag);
            // 清理关联
            todoTagMapper.delete(new LambdaQueryWrapper<TodoTag>()
                    .eq(TodoTag::getTagId, id));
        }
    }

    public Map<String, List<Tag>> findTagsByTodoIds(List<String> todoIds) {
        if (todoIds == null || todoIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<TodoTag> todoTags = todoTagMapper.selectList(
                new LambdaQueryWrapper<TodoTag>().in(TodoTag::getTodoId, todoIds));
        if (todoTags.isEmpty()) {
            return Collections.emptyMap();
        }
        List<String> tagIds = todoTags.stream()
                .map(TodoTag::getTagId).distinct().collect(Collectors.toList());
        List<Tag> tags = tagMapper.selectList(
                new LambdaQueryWrapper<Tag>()
                        .in(Tag::getId, tagIds)
                        .eq(Tag::getIsDeleted, 0));
        Map<String, Tag> tagMap = tags.stream()
                .collect(Collectors.toMap(Tag::getId, t -> t));
        return todoTags.stream()
                .filter(tt -> tagMap.containsKey(tt.getTagId()))
                .collect(Collectors.groupingBy(
                        TodoTag::getTodoId,
                        Collectors.mapping(tt -> tagMap.get(tt.getTagId()), Collectors.toList())));
    }
}
